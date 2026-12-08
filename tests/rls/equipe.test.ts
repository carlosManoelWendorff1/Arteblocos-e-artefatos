import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Quem cria conta sozinho (cadastro aberto no Supabase) não pode ver nem mexer nos dados da empresa.
// Só quem está marcado como equipe em perfis tem acesso.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;

const admin = createClient(url, secretKey, { auth: { persistSession: false } });
const estranho = createClient(url, publishableKey, { auth: { persistSession: false } });
const equipe = createClient(url, publishableKey, { auth: { persistSession: false } });

const email = `estranho-${randomUUID()}@example.com`;
const senha = `S-${randomUUID()}`;
let estranhoId = "";
let vendaId = "";
let pisanteId = "";
const MARCA = "teste-rls-equipe";

beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error) throw error;
  estranhoId = data.user.id;
  const entrou = await estranho.auth.signInWithPassword({ email, password: senha });
  if (entrou.error) throw entrou.error;
  const daEquipe = await equipe.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (daEquipe.error) throw daEquipe.error;

  // Garante que há uma venda com item, para "não lê" não passar só porque a tabela está vazia.
  const produto = await admin.from("produtos").select("id").eq("slug", "pisante-40x40").single();
  if (produto.error) throw produto.error;
  pisanteId = produto.data.id;
  const cliente = await admin.from("clientes").insert({ nome: MARCA }).select("id").single();
  if (cliente.error) throw cliente.error;
  const venda = await admin.from("vendas").insert({ observacao: MARCA, total: 10, cliente_id: cliente.data.id }).select("id").single();
  if (venda.error) throw venda.error;
  vendaId = venda.data.id;
  const item = await admin.from("venda_itens").insert({ venda_id: vendaId, produto_id: pisanteId, quantidade: 1, valor_unitario: 10 });
  if (item.error) throw item.error;
});

afterAll(async () => {
  if (estranhoId) await admin.auth.admin.deleteUser(estranhoId);
  await admin.from("vendas").delete().eq("observacao", MARCA);
  await admin.from("clientes").delete().in("nome", [MARCA, "Invasor"]);
  for (const balde of ["notas", "fotos-produtos"]) {
    const { data } = await admin.storage.from(balde).list("invasor");
    if (data?.length) await admin.storage.from(balde).remove(data.map((f) => `invasor/${f.name}`));
  }
});

describe("conta que não é da equipe", () => {
  it("ganha perfil sem acesso de equipe", async () => {
    const { data } = await admin.from("perfis").select("equipe, is_admin").eq("id", estranhoId).single();
    expect(data).toEqual({ equipe: false, is_admin: false });
  });

  it.each(["clientes", "vendas", "venda_itens", "movimentos_estoque", "producoes", "insumos", "tracos", "formas_pagamento", "contas_recebimento"])(
    "não lê %s",
    async (tabela) => {
      const { data } = await estranho.from(tabela).select("id").limit(1);
      expect(data ?? []).toHaveLength(0);
    },
  );

  it("não vê preço de produto nem estoque", async () => {
    const { data: produtos } = await estranho.from("produtos").select("preco_sugerido").limit(1);
    expect(produtos ?? []).toHaveLength(0);
    const { data: estoque } = await estranho.from("estoque_atual").select("produto_id").limit(1);
    expect(estoque ?? []).toHaveLength(0);
  });

  it("não cadastra cliente", async () => {
    const { error } = await estranho.from("clientes").insert({ nome: "Invasor" });
    expect(error?.code).toBe("42501");
  });

  it("não registra venda pela função", async () => {
    const { error } = await estranho.rpc("salvar_venda", {
      p_id: null,
      p_venda: { observacao: MARCA, frete_cobrado: false, frete_valor: 0, total: 10 },
      p_itens: [{ produto_id: pisanteId, quantidade: 1, valor_unitario: 10 }],
    });
    expect(error?.code).toBe("42501");
  });

  it("não altera os dados da empresa", async () => {
    const { data } = await estranho.from("config_empresa").update({ whatsapp: "11999999999" }).eq("id", 1).select();
    expect(data ?? []).toHaveLength(0);
  });

  it("não se coloca na equipe", async () => {
    await estranho.from("perfis").update({ equipe: true, is_admin: true }).eq("id", estranhoId);
    const { data } = await admin.from("perfis").select("equipe, is_admin").eq("id", estranhoId).single();
    expect(data).toEqual({ equipe: false, is_admin: false });
  });

  it("não lista nem envia notas fiscais", async () => {
    const { data } = await estranho.storage.from("notas").list();
    expect(data ?? []).toHaveLength(0);
    const { error } = await estranho.storage
      .from("notas")
      .upload(`invasor/${randomUUID()}.pdf`, new Blob(["%PDF"], { type: "application/pdf" }));
    expect(error).not.toBeNull();
  });

  it("não envia foto de produto", async () => {
    const { error } = await estranho.storage
      .from("fotos-produtos")
      .upload(`invasor/${randomUUID()}.png`, new Blob(["x"], { type: "image/png" }));
    expect(error).not.toBeNull();
  });
});

describe("conta da equipe", () => {
  it("continua lendo clientes e a venda de teste", async () => {
    const clientes = await equipe.from("clientes").select("id").eq("nome", MARCA);
    expect(clientes.error).toBeNull();
    expect(clientes.data).toHaveLength(1);
    const venda = await equipe.from("vendas").select("id").eq("id", vendaId);
    expect(venda.data).toHaveLength(1);
    const itens = await equipe.from("venda_itens").select("id").eq("venda_id", vendaId);
    expect(itens.data).toHaveLength(1);
  });
});
