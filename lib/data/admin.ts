import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { buscarCliente, buscarClientes, buscarEstoque, buscarEstoqueProduto, buscarMovimentos } from "./consultas-admin";

export async function listarClientes(busca?: string) {
  return buscarClientes(await createServerSupabase(), busca);
}

export async function obterCliente(id: string) {
  return buscarCliente(await createServerSupabase(), id);
}

export async function listarEstoque(opcoes: { soBaixo?: boolean } = {}) {
  return buscarEstoque(await createServerSupabase(), opcoes);
}

export async function obterEstoqueProduto(produtoId: string) {
  const db = await createServerSupabase();
  const [estoque, movimentos] = await Promise.all([buscarEstoqueProduto(db, produtoId), buscarMovimentos(db, produtoId)]);
  return estoque ? { estoque, movimentos } : null;
}
