import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { semErro } from "../sem-erro";

// Quem cria conta sozinho (cadastro aberto no Supabase) não pode ver nem mexer nos dados da empresa.
// Só quem está marcado como equipe em perfis tem acesso.
// Cada tabela recebe uma linha marcada: a equipe precisa ler essa linha e o estranho não,
// para o teste não passar só porque a tabela está vazia no banco de desenvolvimento.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;

const admin = createClient(url, secretKey, { auth: { persistSession: false } });
const estranho = createClient(url, publishableKey, { auth: { persistSession: false } });
const equipe = createClient(url, publishableKey, { auth: { persistSession: false } });

const MARCA = `teste-rls-equipe-${randomUUID().slice(0, 8)}`;
const email = `estranho-${randomUUID()}@example.com`;
const senha = `S-${randomUUID()}`;
const PASTA = `teste-equipe-${randomUUID()}`;
let estranhoId = "";
let pisanteId = "";
const ids: Record<string, string> = {};

async function inserir(tabela: string, linha: Record<string, unknown>): Promise<string> {
  const { data, error } = await admin.from(tabela).insert(linha).select("id").single();
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data.id as string;
}

beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error) throw error;
  estranhoId = data.user.id;
  const entrou = await estranho.auth.signInWithPassword({ email, password: senha });
  if (entrou.error) throw entrou.error;
  const daEquipe = await equipe.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (daEquipe.error) throw daEquipe.error;

  const produto = await admin.from("produtos").select("id").eq("slug", "pisante-40x40").single();
  if (produto.error) throw produto.error;
  pisanteId = produto.data.id;

  ids.clientes = await inserir("clientes", { nome: MARCA });
  ids.formas_pagamento = await inserir("formas_pagamento", { nome: MARCA });
  ids.contas_recebimento = await inserir("contas_recebimento", { nome: MARCA });
  ids.vendas = await inserir("vendas", { observacao: MARCA, total: 10, cliente_id: ids.clientes });
  ids.venda_itens = await inserir("venda_itens", { venda_id: ids.vendas, produto_id: pisanteId, quantidade: 1, valor_unitario: 10 });
  ids.producoes = await inserir("producoes", { observacao: MARCA });
  ids.movimentos_estoque = await inserir("movimentos_estoque", { produto_id: pisanteId, tipo: "ajuste", quantidade: 1, motivo: MARCA });
  ids.unidades_uso = await inserir("unidades_uso", { nome: MARCA });
  ids.insumos = await inserir("insumos", { nome: MARCA, unidade_compra: "kg", preco_compra: 1, unidade_uso_id: ids.unidades_uso, fator_conversao: 1 });
  ids.tracos = await inserir("tracos", { nome: MARCA, rendimento_kg: 100 });

  const nota = await admin.storage.from("notas").upload(`${PASTA}/nota.pdf`, new Blob(["%PDF"], { type: "application/pdf" }));
  if (nota.error) throw nota.error;
});

afterAll(async () => {
  if (estranhoId) await admin.auth.admin.deleteUser(estranhoId);
  const erros: string[] = [];
  const apagar = async (tabela: string, coluna: string, valor: string) => {
    const { error } = await admin.from(tabela).delete().eq(coluna, valor);
    if (error) erros.push(`${tabela}: ${error.message}`);
  };
  await apagar("movimentos_estoque", "motivo", MARCA);
  await apagar("vendas", "observacao", MARCA);
  await apagar("producoes", "observacao", MARCA);
  await apagar("tracos", "nome", MARCA);
  await apagar("insumos", "nome", MARCA);
  await apagar("unidades_uso", "nome", MARCA);
  await apagar("clientes", "nome", MARCA);
  await apagar("formas_pagamento", "nome", MARCA);
  await apagar("contas_recebimento", "nome", MARCA);
  await semErro(admin.from("clientes").delete().eq("nome", "Invasor"));
  for (const balde of ["notas", "fotos-produtos"]) {
    for (const pasta of [PASTA, "invasor"]) {
      const { data } = await admin.storage.from(balde).list(pasta);
      if (data?.length) await admin.storage.from(balde).remove(data.map((f) => `${pasta}/${f.name}`));
    }
  }
  if (erros.length) throw new Error(`Limpeza incompleta: ${erros.join("; ")}`);
});

const TABELAS = [
  "clientes",
  "vendas",
  "venda_itens",
  "movimentos_estoque",
  "producoes",
  "insumos",
  "tracos",
  "unidades_uso",
  "formas_pagamento",
  "contas_recebimento",
];

describe("conta que não é da equipe", () => {
  it("ganha perfil sem acesso de equipe", async () => {
    const { data } = await admin.from("perfis").select("equipe, is_admin").eq("id", estranhoId).single();
    expect(data).toEqual({ equipe: false, is_admin: false });
  });

  it.each(TABELAS)("não lê %s (a equipe lê a mesma linha)", async (tabela) => {
    const daEquipe = await equipe.from(tabela).select("id").eq("id", ids[tabela]);
    expect(daEquipe.error).toBeNull();
    expect(daEquipe.data).toHaveLength(1);
    const deFora = await estranho.from(tabela).select("id").eq("id", ids[tabela]);
    expect(deFora.error).toBeNull();
    expect(deFora.data).toHaveLength(0);
  });

  it("não vê preço de produto nem estoque", async () => {
    const produtos = await estranho.from("produtos").select("preco_sugerido").eq("id", pisanteId);
    expect(produtos.error).toBeNull();
    expect(produtos.data).toHaveLength(0);
    const estoque = await estranho.from("estoque_atual").select("produto_id").eq("produto_id", pisanteId);
    expect(estoque.error).toBeNull();
    expect(estoque.data).toHaveLength(0);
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
    const antes = await admin.from("config_empresa").select("whatsapp").eq("id", 1).single();
    const { data } = await estranho.from("config_empresa").update({ whatsapp: "11999999999" }).eq("id", 1).select();
    expect(data ?? []).toHaveLength(0);
    const depois = await admin.from("config_empresa").select("whatsapp").eq("id", 1).single();
    expect(depois.data?.whatsapp).toBe(antes.data?.whatsapp);
  });

  it("não se coloca na equipe", async () => {
    await estranho.from("perfis").update({ equipe: true, is_admin: true }).eq("id", estranhoId);
    const { data } = await admin.from("perfis").select("equipe, is_admin").eq("id", estranhoId).single();
    expect(data).toEqual({ equipe: false, is_admin: false });
  });

  it("não lista nem baixa notas fiscais (a equipe lista)", async () => {
    const daEquipe = await equipe.storage.from("notas").list(PASTA);
    expect(daEquipe.data?.map((f) => f.name)).toEqual(["nota.pdf"]);
    const lista = await estranho.storage.from("notas").list(PASTA);
    expect(lista.data ?? []).toHaveLength(0);
    const baixar = await estranho.storage.from("notas").download(`${PASTA}/nota.pdf`);
    expect(baixar.error).not.toBeNull();
  });

  it("não envia nota fiscal", async () => {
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
