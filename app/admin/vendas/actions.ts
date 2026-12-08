"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseVendaForm } from "@/lib/validation/venda";
import { valorPagoAoDesmarcar } from "@/lib/vendas/calculo";
import { falha, logErro } from "@/lib/log";

export type EstadoVenda = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

export async function salvarVenda(id: string | null, _prev: EstadoVenda, fd: FormData): Promise<EstadoVenda> {
  await exigirUsuario(id ? `/admin/vendas/${id}` : "/admin/vendas/nova");
  const r = parseVendaForm(fd);
  if (!r.ok) return { erros: r.erros };

  const { itens, ...venda } = r.data;
  const db = await createServerSupabase();
  const { data: novoId, error } = await db.rpc("salvar_venda", { p_id: id, p_venda: venda, p_itens: itens });
  if (error) {
    logErro("vendas.salvarVenda", error);
    if (error.message.includes("cancelada")) return { aviso: "Esta venda foi cancelada e não pode mais ser editada." };
    return { aviso: "Não foi possível salvar a venda. Tente de novo." };
  }
  revalidatePath("/admin/vendas");
  revalidatePath("/admin/estoque");
  if (id) {
    revalidatePath(`/admin/vendas/${id}`);
    return { ok: true };
  }
  redirect(`/admin/vendas/${novoId}?salvo=1`);
}

const CAMPOS_MARCAVEIS = ["nota_emitida", "entregue", "pago"] as const;
type CampoMarcavel = (typeof CAMPOS_MARCAVEIS)[number];

/** Liga/desliga Nota, Entregue ou Pago. Marcar "pago" também registra o valor pago = total. */
export async function marcarVenda(id: string, campo: CampoMarcavel, valor: boolean): Promise<{ erro?: string }> {
  await exigirUsuario("/admin/vendas");
  if (!CAMPOS_MARCAVEIS.includes(campo)) return { erro: "Campo inválido" };
  const db = await createServerSupabase();
  let mudanca: Record<string, unknown> = { [campo]: valor };
  if (campo === "pago") {
    const { data, error } = await db.from("vendas").select("total, valor_pago").eq("id", id).single();
    if (error) return falha("vendas.marcarVenda", error, { erro: "Venda não encontrada" });
    const total = Number(data.total);
    mudanca = { pago: valor, valor_pago: valor ? total : valorPagoAoDesmarcar({ valorPago: Number(data.valor_pago), total }) };
  }
  const { data: mudou, error } = await db.from("vendas").update(mudanca).eq("id", id).eq("cancelada", false).select("id");
  if (error) return falha("vendas.marcarVenda", error, { erro: "Não foi possível salvar. Tente de novo." });
  // Nenhuma linha mudou: a venda foi cancelada (ou apagada) por outra pessoa depois que a lista abriu.
  if (!mudou?.length) return { erro: "Esta venda foi cancelada. Recarregue a lista." };
  revalidatePath("/admin/vendas");
  revalidatePath(`/admin/vendas/${id}`);
  return {};
}

export async function cancelarVenda(id: string): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/vendas/${id}`);
  const db = await createServerSupabase();
  const { error } = await db.rpc("cancelar_venda", { p_id: id });
  if (error) return falha("vendas.cancelarVenda", error, { erro: "Não foi possível cancelar. Tente de novo." });
  revalidatePath("/admin/vendas");
  revalidatePath(`/admin/vendas/${id}`);
  revalidatePath("/admin/estoque");
  return {};
}

export async function registrarNotaPdf(vendaId: string, caminho: string): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/vendas/${vendaId}`);
  // O arquivo tem de estar na pasta da própria venda.
  if (!new RegExp(`^${vendaId}/[\\w-]+\\.pdf$`).test(caminho)) return { erro: "Caminho inválido" };
  const db = await createServerSupabase();
  const { data: antiga } = await db.from("vendas").select("nota_pdf_caminho").eq("id", vendaId).single();
  // Só guarda o arquivo; a marcação "Nota emitida" fica com o formulário da venda (senão um salvar depois desfaria).
  const { error } = await db.from("vendas").update({ nota_pdf_caminho: caminho }).eq("id", vendaId);
  if (error) return falha("vendas.registrarNotaPdf", error, { erro: "Não foi possível salvar a nota. Tente de novo." });
  if (antiga?.nota_pdf_caminho && antiga.nota_pdf_caminho !== caminho) {
    await db.storage.from("notas").remove([antiga.nota_pdf_caminho]);
  }
  revalidatePath(`/admin/vendas/${vendaId}`);
  return {};
}

export async function removerNotaPdf(vendaId: string): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/vendas/${vendaId}`);
  const db = await createServerSupabase();
  const { data } = await db.from("vendas").select("nota_pdf_caminho").eq("id", vendaId).single();
  const { error } = await db.from("vendas").update({ nota_pdf_caminho: null }).eq("id", vendaId);
  if (error) return falha("vendas.removerNotaPdf", error, { erro: "Não foi possível remover. Tente de novo." });
  if (data?.nota_pdf_caminho) await db.storage.from("notas").remove([data.nota_pdf_caminho]);
  revalidatePath(`/admin/vendas/${vendaId}`);
  return {};
}

/** Link temporário (60 s) para abrir o PDF da nota, que fica num bucket privado. */
export async function linkNotaPdf(vendaId: string): Promise<string | null> {
  await exigirUsuario(`/admin/vendas/${vendaId}`);
  const db = await createServerSupabase();
  const { data } = await db.from("vendas").select("nota_pdf_caminho").eq("id", vendaId).single();
  if (!data?.nota_pdf_caminho) return null;
  const { data: assinado } = await db.storage.from("notas").createSignedUrl(data.nota_pdf_caminho, 60);
  return assinado?.signedUrl ?? null;
}
