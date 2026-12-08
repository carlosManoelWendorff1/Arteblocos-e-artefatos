import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hojeSP } from "@/lib/datas";
import { semErro } from "../sem-erro";

// Duas pessoas no celular, internet instável: nada pode ser gravado em dobro
// nem sobrescrever em silêncio o que a outra pessoa acabou de salvar.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const logado = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });

const MARCA = `teste-rls-concorrencia-${randomUUID().slice(0, 8)}`;
const ids: Record<string, string> = {};

function diasAtras(n: number): string {
  const d = new Date(`${hojeSP()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (error) throw error;
  const cat = await admin.from("categorias").select("id").limit(1).single();
  const un = await admin.from("unidades_uso").insert({ nome: MARCA }).select("id").single();
  if (un.error) throw un.error;
  // Insumo de R$ 1 que rende 3 usos: R$ 0,3333… por peça.
  const ins = await admin
    .from("insumos")
    .insert({ nome: MARCA, unidade_compra: "unidade", preco_compra: 1, unidade_uso_id: un.data.id, fator_conversao: 3 })
    .select("id")
    .single();
  if (ins.error) throw ins.error;
  const prod = await admin
    .from("produtos")
    .insert({ nome: MARCA, slug: MARCA, categoria_id: cat.data!.id, custo_manual: 0 })
    .select("id")
    .single();
  if (prod.error) throw prod.error;
  ids.produto = prod.data.id;
  ids.insumo = ins.data.id;
  ids.unidade = un.data.id;
  const ipp = await admin.from("produto_itens_por_peca").insert({ produto_id: ids.produto, insumo_id: ids.insumo, quantidade: 1 });
  if (ipp.error) throw ipp.error;
});

afterAll(async () => {
  await semErro(admin.from("vendas").delete().eq("observacao", MARCA));
  const { data: prods } = await admin.from("producoes").select("id").eq("observacao", MARCA);
  const pids = (prods ?? []).map((p) => p.id);
  if (pids.length) await admin.from("producoes").delete().in("id", pids);
  await semErro(admin.from("movimentos_estoque").delete().eq("motivo", MARCA));
  await semErro(admin.from("movimentos_estoque").delete().eq("produto_id", ids.produto));
  await semErro(admin.from("produtos").delete().eq("id", ids.produto));
  await semErro(admin.from("insumos").delete().eq("id", ids.insumo));
  await semErro(admin.from("unidades_uso").delete().eq("id", ids.unidade));
});

const item = (q = 1) => [{ produto_id: ids.produto, quantidade: q, valor_unitario: 10 }];

async function novaVenda(extra: Record<string, unknown> = {}) {
  return logado.rpc("salvar_venda", { p_id: null, p_venda: { observacao: MARCA, total: 10, ...extra }, p_itens: item() });
}

describe("salvar_venda", () => {
  it("mesma chave de envio não cria venda em dobro", async () => {
    const chave = randomUUID();
    const a = await novaVenda({ chave_envio: chave });
    const b = await novaVenda({ chave_envio: chave });
    expect(a.error).toBeNull();
    expect(b.error).toBeNull();
    expect(b.data).toBe(a.data);
    const { data } = await admin.from("vendas").select("id").eq("chave_envio", chave);
    expect(data).toHaveLength(1);
    const { data: movs } = await admin.from("movimentos_estoque").select("id").eq("venda_id", a.data);
    expect(movs).toHaveLength(1);
  });

  it("salvar por cima de uma alteração de outra pessoa é recusado e não desfaz o 'Pago'", async () => {
    const { data: id } = await novaVenda();
    const { data: aberta } = await admin.from("vendas").select("atualizado_em").eq("id", id).single();
    // Outra pessoa marca "Pago" na lista enquanto o formulário está aberto.
    await semErro(logado.from("vendas").update({ pago: true, valor_pago: 10 }).eq("id", id));
    const { error } = await logado.rpc("salvar_venda", {
      p_id: id,
      p_venda: { observacao: MARCA, total: 10, atualizado_em: aberta!.atualizado_em },
      p_itens: item(),
    });
    expect(error?.code).toBe("AV002");
    const { data } = await admin.from("vendas").select("pago").eq("id", id).single();
    expect(data?.pago).toBe(true);
  });

  it("salvar com a versão atual funciona", async () => {
    const { data: id } = await novaVenda();
    const { data: aberta } = await admin.from("vendas").select("atualizado_em").eq("id", id).single();
    const { error } = await logado.rpc("salvar_venda", {
      p_id: id,
      p_venda: { observacao: MARCA, total: 20, atualizado_em: aberta!.atualizado_em },
      p_itens: item(2),
    });
    expect(error).toBeNull();
  });

  it("editar venda cancelada tem código próprio", async () => {
    const { data: id } = await novaVenda();
    await logado.rpc("cancelar_venda", { p_id: id });
    const { error } = await logado.rpc("salvar_venda", { p_id: id, p_venda: { observacao: MARCA, total: 10 }, p_itens: item() });
    expect(error?.code).toBe("AV001");
  });

  it("guarda o custo com 4 casas (peças baratas não perdem centavos)", async () => {
    const { data: id } = await novaVenda();
    const { data } = await admin.from("venda_itens").select("custo_unitario_snapshot").eq("venda_id", id).single();
    expect(Number(data!.custo_unitario_snapshot)).toBe(0.3333);
  });

  it("venda com data antiga não recebe o custo de hoje", async () => {
    const { data: id, error } = await novaVenda({ data: diasAtras(90) });
    expect(error).toBeNull();
    const { data } = await admin.from("venda_itens").select("custo_unitario_snapshot").eq("venda_id", id).single();
    expect(data!.custo_unitario_snapshot).toBeNull();
  });

  it("venda recente recebe o custo de hoje", async () => {
    const { data: id } = await novaVenda({ data: diasAtras(10) });
    const { data } = await admin.from("venda_itens").select("custo_unitario_snapshot").eq("venda_id", id).single();
    expect(Number(data!.custo_unitario_snapshot)).toBe(0.3333);
  });
});

describe("registrar_producao", () => {
  it("mesma chave de envio não registra a produção em dobro", async () => {
    const chave = randomUUID();
    const args = { p_data: hojeSP(), p_betonadas: 1, p_observacao: MARCA, p_itens: item(5), p_chave: chave };
    const a = await logado.rpc("registrar_producao", args);
    const b = await logado.rpc("registrar_producao", args);
    expect(a.error).toBeNull();
    expect(b.error).toBeNull();
    expect(b.data).toBe(a.data);
    const { data } = await admin.from("producoes").select("id").eq("chave_envio", chave);
    expect(data).toHaveLength(1);
  });
});

describe("ajuste de estoque", () => {
  it("mesma chave de envio não ajusta em dobro", async () => {
    const chave = randomUUID();
    const linha = { produto_id: ids.produto, tipo: "ajuste", quantidade: 2, motivo: MARCA, chave_envio: chave };
    const a = await logado.from("movimentos_estoque").insert(linha);
    const b = await logado.from("movimentos_estoque").insert(linha);
    expect(a.error).toBeNull();
    expect(b.error?.code).toBe("23505");
    const { data } = await admin.from("movimentos_estoque").select("id").eq("chave_envio", chave);
    expect(data).toHaveLength(1);
  });
});
