"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseVendaForm } from "@/lib/validation/venda";

export type EstadoVenda = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

export async function salvarVenda(id: string | null, _prev: EstadoVenda, fd: FormData): Promise<EstadoVenda> {
  await exigirUsuario(id ? `/admin/vendas/${id}` : "/admin/vendas/nova");
  const r = parseVendaForm(fd);
  if (!r.ok) return { erros: r.erros };

  const { itens, ...venda } = r.data;
  const db = await createServerSupabase();
  const { data: novoId, error } = await db.rpc("salvar_venda", { p_id: id, p_venda: venda, p_itens: itens });
  if (error) {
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
