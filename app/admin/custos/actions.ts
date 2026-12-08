"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseInsumoForm } from "@/lib/validation/custos";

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
    const { error } = await db.from("insumos").update(r.data).eq("id", id);
    if (error) return duplicado(error.code) ?? { aviso: "Não foi possível salvar. Tente de novo." };
    revalidarCustos();
    return { ok: true };
  }
  const { data, error } = await db.from("insumos").insert(r.data).select("id").single();
  if (error) return duplicado(error.code) ?? { aviso: "Não foi possível salvar. Tente de novo." };
  revalidarCustos();
  redirect(`/admin/custos/insumos/${data.id}?salvo=1`);
}

/** Nada é apagado: desativar tira o insumo das listas de escolha, mas ele continua contando onde já é usado. */
export async function alternarInsumo(id: string, ativo: boolean): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/custos/insumos/${id}`);
  const db = await createServerSupabase();
  const { error } = await db.from("insumos").update({ ativo }).eq("id", id);
  if (error) return { erro: "Não foi possível salvar. Tente de novo." };
  revalidarCustos();
  return {};
}
