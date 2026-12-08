// Salvar e duplicar produto de uma vez só (M1, M2) e traço sem insumo sem custo inventado (M3).
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const MARCA = "teste-rls-produto-custo";
const logado = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const ids: Record<string, string> = {};
const FANTASMA = "00000000-0000-4000-8000-000000000000";

const produto = (sufixo: string, extra: Record<string, unknown> = {}) => ({
  nome: `${MARCA} ${sufixo}`,
  slug: `${MARCA}-${sufixo}`,
  descricao: "",
  preco_sugerido: 50,
  estoque_minimo: 0,
  visivel_site: true,
  destaque: true,
  ...extra,
});

async function custo(id: string): Promise<number | null> {
  const { data, error } = await logado.from("custo_produtos").select("custo_por_peca").eq("produto_id", id).single();
  if (error) throw error;
  return data.custo_por_peca === null ? null : Number(data.custo_por_peca);
}

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (error) throw error;
  const { data: u } = await logado.from("unidades_uso").select("id").eq("nome", "Saco").single();
  const { data: ins, error: ei } = await logado
    .from("insumos")
    .insert({ nome: `${MARCA} cimento`, unidade_compra: "saco", preco_compra: 40, unidade_uso_id: u!.id, fator_conversao: 1 })
    .select("id")
    .single();
  if (ei) throw ei;
  ids.insumo = ins.id;
  const { data: t, error: et } = await logado.rpc("salvar_traco", {
    p_id: null,
    p_traco: { nome: `${MARCA} traço`, rendimento_kg: 100, perda_percentual: 0, outros_custos: 0 },
    p_itens: [{ insumo_id: ids.insumo, quantidade: 1 }],
  });
  if (et) throw et;
  ids.traco = t as string;
});

afterAll(async () => {
  const erros: unknown[] = [];
  const passo = async (p: PromiseLike<{ error: unknown }>) => {
    const { error } = await p;
    if (error) erros.push(error);
  };
  await passo(admin.from("produtos").delete().like("slug", `${MARCA}%`));
  await passo(admin.from("tracos").delete().like("nome", `${MARCA}%`));
  await passo(admin.from("insumos").delete().like("nome", `${MARCA}%`));
  if (erros.length) throw new Error(`Limpeza falhou: ${JSON.stringify(erros)}`);
});

describe("salvar_produto grava tudo ou nada", () => {
  it("cria o produto com o custo e os itens por peça", async () => {
    const { data, error } = await logado.rpc("salvar_produto", {
      p_id: null,
      p_produto: produto("novo", { traco_id: ids.traco, kg_massa_por_peca: 10 }),
      p_itens: [{ insumo_id: ids.insumo, quantidade: 0.5 }],
    });
    expect(error).toBeNull();
    ids.novo = data as string;
    // 10 kg × (40 ÷ 100 kg) + 0,5 × 40 = 4 + 20
    expect(await custo(ids.novo)).toBeCloseTo(24, 6);
  });

  it("se um item por peça for inválido, o produto novo não é criado", async () => {
    const { error } = await logado.rpc("salvar_produto", {
      p_id: null,
      p_produto: produto("quebrado"),
      p_itens: [{ insumo_id: FANTASMA, quantidade: 1 }],
    });
    expect(error).not.toBeNull();
    const { data } = await admin.from("produtos").select("id").eq("slug", `${MARCA}-quebrado`);
    expect(data).toEqual([]);
  });

  it("se um item por peça for inválido na edição, nada muda", async () => {
    const { error } = await logado.rpc("salvar_produto", {
      p_id: ids.novo,
      p_produto: produto("novo", { nome: `${MARCA} renomeado`, traco_id: ids.traco, kg_massa_por_peca: 10 }),
      p_itens: [{ insumo_id: FANTASMA, quantidade: 1 }],
    });
    expect(error).not.toBeNull();
    const { data } = await admin.from("produtos").select("nome").eq("id", ids.novo).single();
    expect(data?.nome).toBe(`${MARCA} novo`);
    expect(await custo(ids.novo)).toBeCloseTo(24, 6);
  });

  it("editar não troca o slug (links já enviados continuam valendo)", async () => {
    const { error } = await logado.rpc("salvar_produto", {
      p_id: ids.novo,
      p_produto: produto("outro-slug", { nome: `${MARCA} novo`, traco_id: ids.traco, kg_massa_por_peca: 10 }),
      p_itens: [{ insumo_id: ids.insumo, quantidade: 0.5 }],
    });
    expect(error).toBeNull();
    const { data } = await admin.from("produtos").select("slug").eq("id", ids.novo).single();
    expect(data?.slug).toBe(`${MARCA}-novo`);
  });

  it("produto que não existe dá erro", async () => {
    const { error } = await logado.rpc("salvar_produto", { p_id: FANTASMA, p_produto: produto("x"), p_itens: [] });
    expect(error?.code).toBe("P0002");
  });
});

describe("duplicar_produto", () => {
  it("a cópia leva o custo, os itens por peça e começa escondida", async () => {
    const { data, error } = await logado.rpc("duplicar_produto", {
      p_id: ids.novo,
      p_nome: `${MARCA} novo (cópia)`,
      p_slug: `${MARCA}-novo-copia`,
    });
    expect(error).toBeNull();
    const copia = data as string;
    const { data: p } = await admin
      .from("produtos")
      .select("nome, slug, traco_id, kg_massa_por_peca, preco_sugerido, visivel_site, destaque")
      .eq("id", copia)
      .single();
    expect(p).toEqual({
      nome: `${MARCA} novo (cópia)`,
      slug: `${MARCA}-novo-copia`,
      traco_id: ids.traco,
      kg_massa_por_peca: 10,
      preco_sugerido: 50,
      visivel_site: false,
      destaque: false,
    });
    expect(await custo(copia)).toBeCloseTo(24, 6);
  });
});

describe("traço sem insumo", () => {
  it("só com outros custos, o custo é o dos outros custos", async () => {
    const { data: t, error } = await admin
      .from("tracos")
      .insert({ nome: `${MARCA} só energia`, rendimento_kg: 100, perda_percentual: 0, outros_custos: 20 })
      .select("id")
      .single();
    if (error) throw error;
    const { data: ct } = await logado.from("custo_tracos").select("custo_betonada").eq("traco_id", t.id).single();
    expect(Number(ct?.custo_betonada)).toBe(20);
  });

  it("sem outros custos, não tem custo (em vez de R$ 0,00 e margem de 100%)", async () => {
    const { data: t, error } = await admin
      .from("tracos")
      .insert({ nome: `${MARCA} vazio`, rendimento_kg: 100, perda_percentual: 0, outros_custos: 0 })
      .select("id")
      .single();
    if (error) throw error;
    const { data: ct } = await logado.from("custo_tracos").select("custo_betonada, custo_por_kg").eq("traco_id", t.id).single();
    expect(ct).toEqual({ custo_betonada: null, custo_por_kg: null });

    const { data: p, error: ep } = await logado.rpc("salvar_produto", {
      p_id: null,
      p_produto: produto("sem-custo", { traco_id: t.id, kg_massa_por_peca: 10 }),
      p_itens: [],
    });
    expect(ep).toBeNull();
    expect(await custo(p as string)).toBeNull();
  });
});
