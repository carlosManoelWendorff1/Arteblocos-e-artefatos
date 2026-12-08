// M19: casos de borda de venda e estoque que nenhum outro teste cobria.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { semErro } from "../sem-erro";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const MARCA = "teste-rls-bordas";
const logado = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

async function estoque(produtoId: string): Promise<number> {
  const { data, error } = await logado.from("estoque_atual").select("quantidade").eq("produto_id", produtoId).maybeSingle();
  if (error) throw error;
  return Number(data?.quantidade ?? 0);
}

/** Cria um produto de teste; sem custo_manual o custo dele é desconhecido. */
async function novoProduto(sufixo: string, custoManual: number | null): Promise<string> {
  const { data, error } = await logado.rpc("salvar_produto", {
    p_id: null,
    p_produto: {
      nome: `${MARCA} ${sufixo}`,
      slug: `${MARCA}-${sufixo}`,
      descricao: "",
      preco_sugerido: 20,
      estoque_minimo: 0,
      visivel_site: false,
      destaque: false,
      custo_manual: custoManual,
    },
    p_itens: [],
  });
  if (error) throw error;
  return data as string;
}

async function mudarCusto(produtoId: string, custo: number | null) {
  await semErro(admin.from("produtos").update({ custo_manual: custo }).eq("id", produtoId));
}

const venda = (itens: { produto_id: string; quantidade: number; valor_unitario: number }[], id: string | null = null, data?: string) =>
  logado.rpc("salvar_venda", { p_id: id, p_venda: { observacao: MARCA, total: 0, ...(data ? { data } : {}) }, p_itens: itens });

async function snapshots(vendaId: string): Promise<(number | null)[]> {
  const { data, error } = await logado.from("venda_itens").select("custo_unitario_snapshot").eq("venda_id", vendaId).order("id");
  if (error) throw error;
  return data.map((i) => (i.custo_unitario_snapshot === null ? null : Number(i.custo_unitario_snapshot)));
}

const diasAtras = (n: number) => {
  const d = new Date(Date.now() - n * 86_400_000);
  return d.toISOString().slice(0, 10);
};

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (error) throw error;
});

afterAll(async () => {
  const { data: vs } = await admin.from("vendas").select("id").eq("observacao", MARCA);
  const vids = (vs ?? []).map((v) => v.id);
  if (vids.length) {
    await semErro(admin.from("movimentos_estoque").delete().in("venda_id", vids));
    await semErro(admin.from("vendas").delete().in("id", vids));
  }
  const { data: ps } = await admin.from("producoes").select("id").eq("observacao", MARCA);
  const pids = (ps ?? []).map((p) => p.id);
  if (pids.length) {
    await semErro(admin.from("movimentos_estoque").delete().in("producao_id", pids));
    await semErro(admin.from("producoes").delete().in("id", pids));
  }
  const { data: prods } = await admin.from("produtos").select("id").like("slug", `${MARCA}%`);
  const prodIds = (prods ?? []).map((p) => p.id);
  if (prodIds.length) {
    await semErro(admin.from("movimentos_estoque").delete().in("produto_id", prodIds));
    await semErro(admin.from("produtos").delete().in("id", prodIds));
  }
});

describe("venda com o mesmo produto em duas linhas", () => {
  it("tira as duas quantidades do estoque e soma as duas linhas no total", async () => {
    const p = await novoProduto("repetido", 4);
    const { data: id, error } = await venda([
      { produto_id: p, quantidade: 3, valor_unitario: 10 },
      { produto_id: p, quantidade: 2, valor_unitario: 12 },
    ]);
    expect(error).toBeNull();
    expect(await estoque(p)).toBe(-5);
    const { data: v } = await logado.from("vendas").select("total_produtos").eq("id", id).single();
    expect(Number(v!.total_produtos)).toBe(3 * 10 + 2 * 12);
  });

  it("ao editar, as duas linhas mantêm o custo da época mesmo que o custo tenha subido", async () => {
    const p = await novoProduto("repetido-edicao", 5);
    const { data: id } = await venda([{ produto_id: p, quantidade: 1, valor_unitario: 10 }]);
    await mudarCusto(p, 9);
    const { error } = await venda(
      [
        { produto_id: p, quantidade: 1, valor_unitario: 10 },
        { produto_id: p, quantidade: 4, valor_unitario: 10 },
      ],
      id as string,
    );
    expect(error).toBeNull();
    expect(await snapshots(id as string)).toEqual([5, 5]);
    expect(await estoque(p)).toBe(-5);
  });
});

describe("quantidade zero", () => {
  it("item de venda com quantidade 0 é recusado e nada fica gravado", async () => {
    const p = await novoProduto("venda-zero", 4);
    const { error } = await venda([{ produto_id: p, quantidade: 0, valor_unitario: 10 }]);
    expect(error).not.toBeNull();
    const { data: itens } = await logado.from("venda_itens").select("id").eq("produto_id", p);
    expect(itens).toEqual([]);
    expect(await estoque(p)).toBe(0);
  });

  it("produção com quantidade 0 é recusada e nada fica gravado", async () => {
    const p = await novoProduto("producao-zero", 4);
    const { error } = await logado.rpc("registrar_producao", {
      p_data: null,
      p_betonadas: 1,
      p_observacao: MARCA,
      p_itens: [{ produto_id: p, quantidade: 0 }],
    });
    expect(error?.code).toBe("22023");
    const { data: producoes } = await logado.from("producoes").select("id").eq("observacao", MARCA);
    expect(producoes).toEqual([]);
    expect(await estoque(p)).toBe(0);
  });
});

describe("item vendido quando o produto ainda não tinha custo", () => {
  it("venda recente: ao editar depois que o custo foi cadastrado, o item passa a ter custo", async () => {
    const p = await novoProduto("sem-custo-recente", null);
    const { data: id } = await venda([{ produto_id: p, quantidade: 1, valor_unitario: 10 }]);
    expect(await snapshots(id as string)).toEqual([null]);
    await mudarCusto(p, 7);
    const { error } = await venda([{ produto_id: p, quantidade: 1, valor_unitario: 10 }], id as string);
    expect(error).toBeNull();
    expect(await snapshots(id as string)).toEqual([7]);
  });

  it("venda de mais de um mês: continua sem custo, para não usar o preço de hoje numa venda antiga", async () => {
    const p = await novoProduto("sem-custo-antiga", null);
    const data = diasAtras(60);
    const { data: id } = await venda([{ produto_id: p, quantidade: 1, valor_unitario: 10 }], null, data);
    await mudarCusto(p, 7);
    const { error } = await venda([{ produto_id: p, quantidade: 1, valor_unitario: 10 }], id as string, data);
    expect(error).toBeNull();
    expect(await snapshots(id as string)).toEqual([null]);
  });
});
