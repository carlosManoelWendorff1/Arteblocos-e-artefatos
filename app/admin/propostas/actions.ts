"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { falha, logErro } from "@/lib/log";
import { STATUS_PROPOSTA, type StatusProposta } from "@/lib/propostas/calculo";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";
import { createServerSupabase } from "@/lib/supabase/server";
import { parsePropostaForm } from "@/lib/validation/proposta";

export type EstadoProposta = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

const AVISO_VIROU_VENDA = "Esta proposta já virou venda e não pode mais ser mudada.";

function avisoErro(error: { code?: string }): string {
  if (error.code === "P0002") return AVISO_SUMIU;
  if (error.code === "AV003") return AVISO_VIROU_VENDA;
  if (error.code === "AV002")
    return "Outra pessoa alterou esta proposta enquanto você editava. Recarregue a página para ver a versão nova e refaça a mudança.";
  return "Não foi possível salvar a proposta. Tente de novo.";
}

export async function salvarProposta(id: string | null, _prev: EstadoProposta, fd: FormData): Promise<EstadoProposta> {
  await exigirUsuario(id ? `/admin/propostas/${id}` : "/admin/propostas/nova");
  const r = parsePropostaForm(fd);
  if (!r.ok) return { erros: r.erros };
  const { itens, ...proposta } = r.data;
  const db = await createServerSupabase();
  const { data: novoId, error } = await db.rpc("salvar_proposta", { p_id: id, p_proposta: proposta, p_itens: itens });
  if (error) {
    logErro("propostas.salvarProposta", error);
    return { aviso: avisoErro(error) };
  }
  revalidatePath("/admin/propostas");
  if (id) {
    revalidatePath(`/admin/propostas/${id}`);
    return { ok: true };
  }
  redirect(`/admin/propostas/${novoId}?salvo=1`);
}

export async function mudarStatusProposta(id: string, status: StatusProposta): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/propostas/${id}`);
  if (!STATUS_PROPOSTA.includes(status)) return { erro: "Situação inválida" };
  const db = await createServerSupabase();
  const { data, error } = await db.from("propostas").update({ status }).eq("id", id).select("id");
  if (error) return falha("propostas.mudarStatus", error, { erro: error.code === "AV003" ? AVISO_VIROU_VENDA : "Não foi possível salvar. Tente de novo." });
  if (nadaMudou(data)) return { erro: AVISO_SUMIU };
  revalidatePath("/admin/propostas");
  revalidatePath(`/admin/propostas/${id}`);
  return {};
}

export async function transformarEmVenda(id: string): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/propostas/${id}`);
  const db = await createServerSupabase();
  const { data: vendaId, error } = await db.rpc("proposta_para_venda", { p_id: id });
  if (error) return falha("propostas.transformarEmVenda", error, { erro: error.code === "P0002" ? AVISO_SUMIU : "Não foi possível criar a venda. Tente de novo." });
  revalidatePath("/admin/propostas");
  revalidatePath(`/admin/propostas/${id}`);
  revalidatePath("/admin/vendas");
  revalidatePath("/admin/estoque");
  redirect(`/admin/vendas/${vendaId}?da_proposta=1`);
}

export async function excluirProposta(id: string): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/propostas/${id}`);
  const db = await createServerSupabase();
  const { data, error } = await db.from("propostas").delete().eq("id", id).is("venda_id", null).select("id");
  if (error) return falha("propostas.excluir", error, { erro: "Não foi possível excluir. Tente de novo." });
  if (nadaMudou(data)) return { erro: AVISO_VIROU_VENDA };
  revalidatePath("/admin/propostas");
  redirect("/admin/propostas");
}
