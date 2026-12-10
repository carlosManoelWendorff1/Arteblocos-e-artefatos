// Fase 4 (spec): propostas, numeração, virar venda, estoque no fim do mês.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { semErro } from "../sem-erro";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const visitante = createClient(url, chave, { auth: { persistSession: false } });
const logado = createClient(url, chave, { auth: { persistSession: false } });
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const MARCA = "teste-rls-propostas";
let pisante = "";

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (error) throw error;
  const { data } = await semErro(admin.from("produtos").select("id").eq("slug", "pisante-40x40").single());
  pisante = data!.id;
});

afterAll(async () => {
  const { data: vendas } = await admin.from("vendas").select("id").like("observacao", `%${MARCA}%`);
  const vendaIds = (vendas ?? []).map((v) => v.id);
  if (vendaIds.length) {
    await semErro(admin.from("movimentos_estoque").delete().in("venda_id", vendaIds));
    await semErro(admin.from("vendas").delete().in("id", vendaIds));
  }
  await semErro(admin.from("propostas").delete().eq("observacao", MARCA));
});

function salvar(id: string | null, extra: Record<string, unknown> = {}, quantidade = 2) {
  return logado.rpc("salvar_proposta", {
    p_id: id,
    p_proposta: { observacao: MARCA, data: "2026-12-09", validade: "2026-12-24", frete_tipo: "cobrado", frete_valor: 50, ...extra },
    p_itens: [{ produto_id: pisante, quantidade, valor_unitario: 30 }],
  });
}

describe("propostas", () => {
  it("visitante não lê propostas nem itens", async () => {
    for (const tabela of ["propostas", "proposta_itens"]) {
      const { data } = await visitante.from(tabela).select("*").limit(1);
      expect(data ?? []).toEqual([]);
    }
    expect((await visitante.rpc("salvar_proposta", { p_id: null, p_proposta: {}, p_itens: [] })).error).not.toBeNull();
  });

  it("numera em sequência no ano e calcula o total", async () => {
    const a = await semErro(salvar(null));
    const b = await semErro(salvar(null));
    const { data } = await semErro(admin.from("propostas").select("id, numero, total, status").in("id", [a.data!, b.data!]).order("numero"));
    const [na, nb] = data!.map((p) => p.numero as string);
    expect(na).toMatch(/^2026-\d{3}$/);
    expect(Number(nb.slice(5))).toBe(Number(na.slice(5)) + 1);
    expect(Number(data![0].total)).toBe(110); // 2 × 30 + frete 50
    expect(data![0].status).toBe("rascunho");
  });

  it("mesma chave de envio não cria outra proposta", async () => {
    const chave_envio = crypto.randomUUID();
    const a = await semErro(salvar(null, { chave_envio }));
    const b = await semErro(salvar(null, { chave_envio }));
    expect(b.data).toBe(a.data);
  });

  it("frete não cobrado não entra no total", async () => {
    const { data: id } = await semErro(salvar(null, { frete_tipo: "retirada", frete_valor: 80 }));
    const { data } = await semErro(admin.from("propostas").select("total, frete_valor").eq("id", id!).single());
    expect(Number(data!.total)).toBe(60);
    expect(Number(data!.frete_valor)).toBe(0);
  });

  it("vira venda uma vez só, tira do estoque e trava a proposta", async () => {
    const { data: id } = await semErro(salvar(null));
    const antes = await estoque();
    const v1 = await semErro(logado.rpc("proposta_para_venda", { p_id: id! }));
    const v2 = await semErro(logado.rpc("proposta_para_venda", { p_id: id! }));
    expect(v2.data).toBe(v1.data);
    expect(await estoque()).toBe(antes - 2);

    const { data: venda } = await semErro(admin.from("vendas").select("proposta_id, total, frete_cobrado").eq("id", v1.data!).single());
    expect(venda).toMatchObject({ proposta_id: id, frete_cobrado: true });
    expect(Number(venda!.total)).toBe(110);
    const { data: p } = await semErro(admin.from("propostas").select("status, aceita_em, venda_id").eq("id", id!).single());
    expect(p).toMatchObject({ status: "aceita", venda_id: v1.data });
    expect(p!.aceita_em).not.toBeNull();

    const { error } = await salvar(id!, {}, 5);
    expect(error?.code).toBe("AV003");
  });

  it("estoque_em soma só os movimentos até a data", async () => {
    const { data } = await semErro(logado.rpc("estoque_em", { p_data: "1999-12-31" }));
    const linha = (data as { produto_id: string; quantidade: number }[]).find((l) => l.produto_id === pisante);
    expect(linha?.quantidade).toBe(0);
  });
});

async function estoque(): Promise<number> {
  const { data } = await semErro(logado.from("estoque_atual").select("quantidade").eq("produto_id", pisante).single());
  return Number(data!.quantidade);
}
