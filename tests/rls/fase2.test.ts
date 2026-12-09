import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { contarPendencias } from "@/lib/data/consultas-admin";
import { semErro } from "../sem-erro";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;
const MARCA = "teste-rls-fase2";

const visitante = createClient(url, publishableKey, { auth: { persistSession: false } });
const logado = createClient(url, publishableKey, { auth: { persistSession: false } });
const admin = createClient(url, secretKey, { auth: { persistSession: false } });

const ids: Record<string, string> = {};

async function idDoProduto(db: SupabaseClient, slug: string): Promise<string> {
  const { data, error } = await db.from("produtos").select("id").eq("slug", slug).single();
  if (error) throw error;
  return data.id as string;
}

async function estoque(produtoId: string): Promise<number> {
  const { data, error } = await logado.from("estoque_atual").select("quantidade").eq("produto_id", produtoId).single();
  if (error) throw error;
  return Number(data.quantidade);
}

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({
    email: process.env.E2E_EMAIL!,
    password: process.env.E2E_SENHA!,
  });
  if (error) throw error;
  ids.pisante = await idDoProduto(logado, "pisante-40x40");
  ids.banco = await idDoProduto(logado, "banco-de-jardim");
});

afterAll(async () => {
  const { data: vendas } = await admin.from("vendas").select("id").eq("observacao", MARCA);
  const vendaIds = (vendas ?? []).map((v) => v.id);
  if (vendaIds.length) {
    await semErro(admin.from("movimentos_estoque").delete().in("venda_id", vendaIds));
    await semErro(admin.from("vendas").delete().in("id", vendaIds));
  }
  const { data: producoes } = await admin.from("producoes").select("id").eq("observacao", MARCA);
  const producaoIds = (producoes ?? []).map((p) => p.id);
  if (producaoIds.length) {
    await semErro(admin.from("movimentos_estoque").delete().in("producao_id", producaoIds));
    await semErro(admin.from("producoes").delete().in("id", producaoIds));
  }
  await semErro(admin.from("movimentos_estoque").delete().eq("motivo", MARCA));
});

function novaVenda(itens: { produto_id: string; quantidade: number; valor_unitario: number }[], id: string | null = null) {
  return logado.rpc("salvar_venda", {
    p_id: id,
    p_venda: { observacao: MARCA, frete_cobrado: false, frete_valor: 0, total: 100 },
    p_itens: itens,
  });
}

describe("fase 2: visitante", () => {
  it("visitante não lê clientes, vendas, venda_itens nem movimentos_estoque", async () => {
    for (const tabela of ["clientes", "vendas", "venda_itens", "movimentos_estoque"]) {
      const { data, error } = await visitante.from(tabela).select("*").limit(1);
      expect(error !== null || (data ?? []).length === 0, tabela).toBe(true);
    }
  });

  it("visitante não baixa PDF do bucket notas", async () => {
    const { error } = await visitante.storage.from("notas").download("x/y.pdf");
    expect(error).not.toBeNull();
  });
});

describe("fase 2: equipe", () => {
  it("formas e contas iniciais", async () => {
    const { data: formas } = await logado.from("formas_pagamento").select("nome");
    expect((formas ?? []).map((f) => f.nome).sort()).toEqual(
      ["Boleto", "Cartão de crédito", "Cartão de débito", "Dinheiro", "Pix"].sort(),
    );
    const { data: contas } = await logado.from("contas_recebimento").select("nome");
    expect((contas ?? []).map((c) => c.nome).sort()).toEqual(["Caixa", "Dinheiro em mãos", "Viacred"].sort());
  });

  it("produção soma no estoque", async () => {
    const antes = await estoque(ids.pisante);
    const { error } = await logado.rpc("registrar_producao", {
      p_data: "2026-12-09",
      p_betonadas: 2,
      p_observacao: MARCA,
      p_itens: [{ produto_id: ids.pisante, quantidade: 10 }],
    });
    expect(error).toBeNull();
    expect(await estoque(ids.pisante)).toBe(antes + 10);
  });

  it("venda tira do estoque e editar refaz", async () => {
    const pisante0 = await estoque(ids.pisante);
    const banco0 = await estoque(ids.banco);
    const { data: id, error } = await novaVenda([{ produto_id: ids.pisante, quantidade: 3, valor_unitario: 11 }]);
    expect(error).toBeNull();
    expect(await estoque(ids.pisante)).toBe(pisante0 - 3);

    const { error: erroEdicao } = await novaVenda(
      [
        { produto_id: ids.pisante, quantidade: 1, valor_unitario: 11 },
        { produto_id: ids.banco, quantidade: 2, valor_unitario: 380 },
      ],
      id as string,
    );
    expect(erroEdicao).toBeNull();
    expect(await estoque(ids.pisante)).toBe(pisante0 - 1);
    expect(await estoque(ids.banco)).toBe(banco0 - 2);

    const { data: venda } = await logado.from("vendas").select("total_produtos").eq("id", id).single();
    expect(Number(venda!.total_produtos)).toBe(11 + 760);
  });

  it("cancelar devolve uma vez só", async () => {
    const pisante0 = await estoque(ids.pisante);
    const { data: id } = await novaVenda([{ produto_id: ids.pisante, quantidade: 4, valor_unitario: 11 }]);
    expect(await estoque(ids.pisante)).toBe(pisante0 - 4);

    expect((await logado.rpc("cancelar_venda", { p_id: id })).error).toBeNull();
    expect((await logado.rpc("cancelar_venda", { p_id: id })).error).toBeNull();
    expect(await estoque(ids.pisante)).toBe(pisante0);

    const { data: venda } = await logado.from("vendas").select("cancelada, cancelada_em").eq("id", id).single();
    expect(venda!.cancelada).toBe(true);
    expect(venda!.cancelada_em).not.toBeNull();
    ids.cancelada = id as string;
  });

  it("não edita venda cancelada", async () => {
    const { error } = await novaVenda([{ produto_id: ids.pisante, quantidade: 1, valor_unitario: 11 }], ids.cancelada);
    expect(error).not.toBeNull();
  });

  it("ajuste sem motivo é recusado", async () => {
    const { error } = await logado
      .from("movimentos_estoque")
      .insert({ produto_id: ids.pisante, tipo: "ajuste", quantidade: 1, motivo: "" });
    expect(error).not.toBeNull();
  });

  it("ajuste com motivo é aceito", async () => {
    const antes = await estoque(ids.pisante);
    const { error } = await logado
      .from("movimentos_estoque")
      .insert({ produto_id: ids.pisante, tipo: "ajuste", quantidade: -2, motivo: MARCA });
    expect(error).toBeNull();
    expect(await estoque(ids.pisante)).toBe(antes - 2);
  });

  it("venda sem itens é recusada", async () => {
    const { error } = await novaVenda([]);
    expect(error).not.toBeNull();
  });
});

describe("fase 2: pendências", () => {
  it("contarPendencias conta vendas de teste", async () => {
    const antes = await contarPendencias(logado);
    const { error } = await logado.rpc("salvar_venda", {
      p_id: null,
      p_venda: { observacao: MARCA, total: 100, valor_pago: 40 },
      p_itens: [{ produto_id: ids.pisante, quantidade: 1, valor_unitario: 100 }],
    });
    expect(error).toBeNull();
    const depois = await contarPendencias(logado);
    expect(depois.semNota).toBe(antes.semNota + 1);
    expect(depois.naoEntregue).toBe(antes.naoEntregue + 1);
    expect(depois.aReceber.quantidade).toBe(antes.aReceber.quantidade + 1);
    expect(depois.aReceber.valor).toBeCloseTo(antes.aReceber.valor + 60, 2);

    const { data: cancelada } = await logado.rpc("salvar_venda", {
      p_id: null,
      p_venda: { observacao: MARCA, total: 100 },
      p_itens: [{ produto_id: ids.pisante, quantidade: 1, valor_unitario: 100 }],
    });
    await logado.rpc("cancelar_venda", { p_id: cancelada });
    expect(await contarPendencias(logado)).toEqual(depois);
  });
});
