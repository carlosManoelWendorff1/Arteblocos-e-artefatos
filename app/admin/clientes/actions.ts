"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Cliente } from "@/lib/types";
import { parseClienteForm } from "@/lib/validation/cliente";
import { falha } from "@/lib/log";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";

export type EstadoCliente = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

const COLUNAS = "id, nome, telefone, cpf_cnpj, cep, endereco, observacao, criado_em, atualizado_em";

export async function salvarCliente(id: string | null, _prev: EstadoCliente, fd: FormData): Promise<EstadoCliente> {
  await exigirUsuario(id ? `/admin/clientes/${id}` : "/admin/clientes/novo");
  const r = parseClienteForm(fd);
  if (!r.ok) return { erros: r.erros };

  const db = await createServerSupabase();
  if (id) {
    const { data: mudou, error } = await db.from("clientes").update(r.data).eq("id", id).select("id");
    if (error) return falha("clientes.salvarCliente", error, { aviso: "Não foi possível salvar. Tente de novo." });
    if (nadaMudou(mudou)) return { aviso: AVISO_SUMIU };
    revalidatePath(`/admin/clientes/${id}`);
    return { ok: true };
  }
  const { data, error } = await db.from("clientes").insert(r.data).select("id").single();
  if (error) return falha("clientes.salvarCliente", error, { aviso: "Não foi possível salvar. Tente de novo." });
  redirect(`/admin/clientes/${data.id}?salvo=1`);
}

/** Cadastro rápido de dentro da venda: só nome e telefone. */
export type ClienteRapido = { nome: string; telefone?: string; cpf_cnpj?: string; cep?: string; endereco?: string; observacao?: string };

export async function criarClienteRapido(dados: ClienteRapido): Promise<Cliente | { erro: string }> {
  await exigirUsuario("/admin/vendas/nova");
  const fd = new FormData();
  for (const [campo, valor] of Object.entries(dados)) if (typeof valor === "string" && valor) fd.set(campo, valor);
  const r = parseClienteForm(fd);
  if (!r.ok) return { erro: Object.values(r.erros)[0] };
  const db = await createServerSupabase();
  const { data, error } = await db.from("clientes").insert(r.data).select(COLUNAS).single();
  if (error) return falha("clientes.criarClienteRapido", error, { erro: "Não foi possível cadastrar. Tente de novo." });
  return data as Cliente;
}
