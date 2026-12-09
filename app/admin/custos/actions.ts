"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseInsumoForm, parseTracoForm } from "@/lib/validation/custos";
import { falha } from "@/lib/log";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";

export type EstadoCusto = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

/** Custos aparecem em vários lugares (lista, produtos, margens): revalida tudo de uma vez. */
function revalidarCustos() {
  revalidatePath("/admin/custos", "layout");
  revalidatePath("/admin/produtos", "layout");
}

export async function salvarInsumo(id: string | null, _prev: EstadoCusto, fd: FormData): Promise<EstadoCusto> {
  await exigirUsuario(id ? `/admin/custos/insumos/${id}` : "/admin/custos/insumos/novo");
  const r = parseInsumoForm(fd);
  if (!r.ok) return { erros: r.erros };
  const db = await createServerSupabase();
  const duplicado = (code?: string) => (code === "23505" ? { erros: { nome: "Já existe um insumo com esse nome" } } : null);
  if (id) {
    const { data: mudou, error } = await db.from("insumos").update(r.data).eq("id", id).select("id");
    if (error) return falha("custos.salvarInsumo", error, duplicado(error.code) ?? { aviso: "Não foi possível salvar. Tente de novo." });
    if (nadaMudou(mudou)) return { aviso: AVISO_SUMIU };
    revalidarCustos();
    return { ok: true };
  }
  const { data, error } = await db.from("insumos").insert(r.data).select("id").single();
  if (error) return falha("custos.salvarInsumo", error, duplicado(error.code) ?? { aviso: "Não foi possível salvar. Tente de novo." });
  revalidarCustos();
  redirect(`/admin/custos/insumos/${data.id}?salvo=1`);
}

/** Nada é apagado: desativar tira o insumo das listas de escolha, mas ele continua contando onde já é usado. */
export async function alternarInsumo(id: string, ativo: boolean): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/custos/insumos/${id}`);
  const db = await createServerSupabase();
  const { data: mudou, error } = await db.from("insumos").update({ ativo }).eq("id", id).select("id");
  if (error) return falha("custos.alternarInsumo", error, { erro: "Não foi possível salvar. Tente de novo." });
  if (nadaMudou(mudou)) return { erro: AVISO_SUMIU };
  revalidarCustos();
  return {};
}

export async function salvarTraco(id: string | null, _prev: EstadoCusto, fd: FormData): Promise<EstadoCusto> {
  await exigirUsuario(id ? `/admin/custos/tracos/${id}` : "/admin/custos/tracos/novo");
  const r = parseTracoForm(fd);
  if (!r.ok) return { erros: r.erros };
  const db = await createServerSupabase();
  const { data: novoId, error } = await db.rpc("salvar_traco", { p_id: id, p_traco: r.data.traco, p_itens: r.data.itens });
  if (error?.code === "23505") return { erros: { nome: "Já existe um traço com esse nome" } };
  if (error) return falha("custos.salvarTraco", error, { aviso: error.code === "P0002" ? AVISO_SUMIU : "Não foi possível salvar o traço. Tente de novo." });
  revalidarCustos();
  if (id) return { ok: true };
  redirect(`/admin/custos/tracos/${novoId}?salvo=1`);
}

export async function alternarTraco(id: string, ativo: boolean): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/custos/tracos/${id}`);
  const db = await createServerSupabase();
  const { data: mudou, error } = await db.from("tracos").update({ ativo }).eq("id", id).select("id");
  if (error) return falha("custos.alternarTraco", error, { erro: "Não foi possível salvar. Tente de novo." });
  if (nadaMudou(mudou)) return { erro: AVISO_SUMIU };
  revalidarCustos();
  return {};
}
