import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { buscarCliente, buscarClientes } from "./consultas-admin";

export async function listarClientes(busca?: string) {
  return buscarClientes(await createServerSupabase(), busca);
}

export async function obterCliente(id: string) {
  return buscarCliente(await createServerSupabase(), id);
}
