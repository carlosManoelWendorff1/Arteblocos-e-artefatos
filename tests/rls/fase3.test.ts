import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { semErro } from "../sem-erro";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;
const MARCA = "teste-rls-fase3";

const visitante = createClient(url, publishableKey, { auth: { persistSession: false } });
const logado = createClient(url, publishableKey, { auth: { persistSession: false } });
const admin = createClient(url, secretKey, { auth: { persistSession: false } });

const ids: Record<string, string> = {};
let pisanteOriginal: { traco_id: string | null; kg_massa_por_peca: number | null; custo_manual: number | null } | null = null;

async function unidade(nome: string): Promise<string> {
  const { data, error } = await logado.from("unidades_uso").select("id").eq("nome", nome).single();
  if (error) throw error;
  return data.id as string;
}

async function novoInsumo(nome: string, compra: string, preco: number, uso: string, fator: number): Promise<string> {
  const { data, error } = await logado
    .from("insumos")
    .insert({ nome: `${MARCA} ${nome}`, unidade_compra: compra, preco_compra: preco, unidade_uso_id: await unidade(uso), fator_conversao: fator })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

async function custoProduto(id: string): Promise<number | null> {
  const { data, error } = await logado.from("custo_produtos").select("custo_por_peca").eq("produto_id", id).single();
  if (error) throw error;
  return data.custo_por_peca === null ? null : Number(data.custo_por_peca);
}

function traco(nome: string, rendimento: number, perda: number) {
  return { nome: `${MARCA} ${nome}`, rendimento_kg: rendimento, perda_percentual: perda, outros_custos: 15, outros_descricao: "energia" };
}

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (error) throw error;

  const { data: p, error: ep } = await logado
    .from("produtos")
    .select("id, traco_id, kg_massa_por_peca, custo_manual")
    .eq("slug", "pisante-40x40")
    .single();
  if (ep) throw ep;
  ids.pisante = p.id;
  pisanteOriginal = { traco_id: p.traco_id, kg_massa_por_peca: p.kg_massa_por_peca, custo_manual: p.custo_manual };
  const { data: b } = await logado.from("produtos").select("id").eq("slug", "banco-de-jardim").single();
  ids.banco = b!.id;

  ids.cimento = await novoInsumo("Cimento", "saco", 38, "Saco", 1);
  ids.areia = await novoInsumo("Areia", "m³", 100, "Balde", 55);
  ids.brita = await novoInsumo("Brita", "m³", 110, "Balde", 55);

  const { data: t, error: et } = await logado.rpc("salvar_traco", {
    p_id: null,
    p_traco: traco("Massa", 600, 5),
    p_itens: [
      { insumo_id: ids.cimento, quantidade: 1 },
      { insumo_id: ids.areia, quantidade: 3 },
      { insumo_id: ids.brita, quantidade: 3 },
    ],
  });
  if (et) throw et;
  ids.traco = t as string;

  const { error: eu } = await logado.from("produtos").update({ traco_id: ids.traco, kg_massa_por_peca: 20, custo_manual: null }).eq("id", ids.pisante);
  if (eu) throw eu;
});

afterAll(async () => {
  if (pisanteOriginal) await admin.from("produtos").update(pisanteOriginal).eq("id", ids.pisante);
  const { data: vendas } = await admin.from("vendas").select("id").eq("observacao", MARCA);
  const vendaIds = (vendas ?? []).map((v) => v.id);
  if (vendaIds.length) {
    await semErro(admin.from("movimentos_estoque").delete().in("venda_id", vendaIds));
    await semErro(admin.from("vendas").delete().in("id", vendaIds));
  }
  await semErro(admin.from("produtos").delete().like("slug", `${MARCA}%`));
  const { data: tracos } = await admin.from("tracos").select("id").like("nome", `${MARCA}%`);
  const tracoIds = (tracos ?? []).map((t) => t.id);
  if (tracoIds.length) {
    await semErro(admin.from("produtos").update({ traco_id: null }).in("traco_id", tracoIds));
    await semErro(admin.from("tracos").delete().in("id", tracoIds));
  }
  const { data: insumos } = await admin.from("insumos").select("id").like("nome", `${MARCA}%`);
  const insumoIds = (insumos ?? []).map((i) => i.id);
  if (insumoIds.length) {
    await semErro(admin.from("insumo_precos_historico").delete().in("insumo_id", insumoIds));
    await semErro(admin.from("insumos").delete().in("id", insumoIds));
  }
});

describe("fase 3: visitante", () => {
  it("visitante não lê custos", async () => {
    for (const t of ["insumos", "insumo_precos_historico", "unidades_uso", "tracos", "traco_itens", "produto_itens_por_peca", "custo_tracos", "custo_produtos"]) {
      const { data, error } = await visitante.from(t).select("*").limit(1);
      expect(error !== null || (data ?? []).length === 0, t).toBe(true);
    }
    for (const coluna of ["custo_manual", "traco_id", "kg_massa_por_peca"]) {
      const { error } = await visitante.from("produtos").select(coluna).limit(1);
      expect(error, coluna).not.toBeNull();
    }
  });
});

describe("fase 3: custos", () => {
  it("custo do traço bate com o design", async () => {
    const { data, error } = await logado.from("custo_tracos").select("*").eq("traco_id", ids.traco).single();
    expect(error).toBeNull();
    expect(Number(data!.custo_betonada)).toBeCloseTo(64.4545, 3);
    expect(Number(data!.massa_aproveitada_kg)).toBe(570);
    expect(Number(data!.custo_por_kg)).toBeCloseTo(0.11308, 4);
  });

  it("custo do pisante bate com o design", async () => {
    expect(await custoProduto(ids.pisante)).toBeCloseTo(2.2615, 3);
  });

  it("rendimento zero é recusado", async () => {
    const { error } = await logado.rpc("salvar_traco", { p_id: null, p_traco: traco("Zero", 0, 0), p_itens: [] });
    expect(error).not.toBeNull();
  });

  it("perda de 100% é recusada", async () => {
    const { error } = await logado.rpc("salvar_traco", { p_id: null, p_traco: traco("Cem", 600, 100), p_itens: [] });
    expect(error).not.toBeNull();
  });

  it("salvar traço de novo troca os itens", async () => {
    const { data: id } = await logado.rpc("salvar_traco", {
      p_id: null,
      p_traco: traco("Troca", 100, 0),
      p_itens: [{ insumo_id: ids.cimento, quantidade: 1 }],
    });
    const { error } = await logado.rpc("salvar_traco", {
      p_id: id,
      p_traco: traco("Troca", 100, 0),
      p_itens: [{ insumo_id: ids.areia, quantidade: 2 }],
    });
    expect(error).toBeNull();
    const { data: itens } = await logado.from("traco_itens").select("insumo_id, quantidade").eq("traco_id", id);
    expect(itens).toEqual([{ insumo_id: ids.areia, quantidade: 2 }]);
  });

  it("produto com traço sem massa nem peso fica sem custo", async () => {
    const { data, error } = await logado
      .from("produtos")
      .insert({ nome: `${MARCA} sem peso`, slug: `${MARCA}-sem-peso`, visivel_site: false, traco_id: ids.traco })
      .select("id")
      .single();
    expect(error).toBeNull();
    expect(await custoProduto(data!.id)).toBeNull();
  });

  it("produto sem traço usa custo manual", async () => {
    const { data } = await logado
      .from("produtos")
      .insert({ nome: `${MARCA} revenda`, slug: `${MARCA}-revenda`, visivel_site: false, custo_manual: 7.5 })
      .select("id")
      .single();
    expect(await custoProduto(data!.id)).toBe(7.5);
    await semErro(logado.from("produtos").update({ custo_manual: null }).eq("id", data!.id));
    expect(await custoProduto(data!.id)).toBeNull();
  });

  it("itens por peça somam no custo", async () => {
    const { data } = await logado
      .from("produtos")
      .insert({ nome: `${MARCA} com ferro`, slug: `${MARCA}-ferro`, visivel_site: false, custo_manual: 1 })
      .select("id")
      .single();
    const { error } = await logado.rpc("definir_itens_por_peca", { p_produto: data!.id, p_itens: [{ insumo_id: ids.cimento, quantidade: 0.5 }] });
    expect(error).toBeNull();
    expect(await custoProduto(data!.id)).toBeCloseTo(1 + 19, 5);
  });

  it("mudar preço guarda o anterior e recalcula", async () => {
    const antes = (await custoProduto(ids.pisante))!;
    const { error } = await logado.from("insumos").update({ preco_compra: 42 }).eq("id", ids.cimento);
    expect(error).toBeNull();
    const { data: hist } = await logado.from("insumo_precos_historico").select("preco").eq("insumo_id", ids.cimento);
    expect((hist ?? []).map((h) => Number(h.preco))).toEqual([38]);
    expect((await custoProduto(ids.pisante))!).toBeGreaterThan(antes);
  });

  it("venda guarda custo da época", async () => {
    const custoPisante = Math.round((await custoProduto(ids.pisante))! * 10000) / 10000;
    const { data: vendaId, error } = await logado.rpc("salvar_venda", {
      p_id: null,
      p_venda: { observacao: MARCA, total: 11 },
      p_itens: [{ produto_id: ids.pisante, quantidade: 1, valor_unitario: 11 }],
    });
    expect(error).toBeNull();
    const snap = async (produto: string) => {
      const { data } = await logado.from("venda_itens").select("custo_unitario_snapshot").eq("venda_id", vendaId).eq("produto_id", produto).single();
      return data!.custo_unitario_snapshot === null ? null : Number(data!.custo_unitario_snapshot);
    };
    expect(await snap(ids.pisante)).toBe(custoPisante);

    await semErro(logado.from("insumos").update({ preco_compra: 50 }).eq("id", ids.cimento));
    const custoBanco = await custoProduto(ids.banco);
    const { error: e2 } = await logado.rpc("salvar_venda", {
      p_id: vendaId,
      p_venda: { observacao: MARCA, total: 400 },
      p_itens: [
        { produto_id: ids.pisante, quantidade: 1, valor_unitario: 11 },
        { produto_id: ids.banco, quantidade: 1, valor_unitario: 380 },
      ],
    });
    expect(e2).toBeNull();
    expect(await snap(ids.pisante)).toBe(custoPisante);
    expect(await snap(ids.banco)).toBe(custoBanco === null ? null : Math.round(custoBanco * 10000) / 10000);
  });
});
