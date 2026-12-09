"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseAjusteForm, parseProducaoForm } from "@/lib/validation/movimento";
import { envioRepetido } from "@/lib/vendas/erros";
import { falha } from "@/lib/log";

export type EstadoEstoque = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

export async function registrarProducao(_prev: EstadoEstoque, fd: FormData): Promise<EstadoEstoque> {
  await exigirUsuario("/admin/estoque/producao");
  const r = parseProducaoForm(fd);
  if (!r.ok) return { erros: r.erros };
  const db = await createServerSupabase();
  const { error } = await db.rpc("registrar_producao", {
    p_data: r.data.data,
    p_betonadas: r.data.betonadas,
    p_observacao: r.data.observacao,
    p_itens: r.data.itens,
    p_chave: r.data.chave_envio,
  });
  if (error) return falha("estoque.registrarProducao", error, { aviso: "Não foi possível registrar. Tente de novo." });
  revalidatePath("/admin/estoque");
  redirect("/admin/estoque?producao=ok");
}

export async function registrarAjuste(produtoId: string, _prev: EstadoEstoque, fd: FormData): Promise<EstadoEstoque> {
  await exigirUsuario(`/admin/estoque/${produtoId}`);
  fd.set("produto_id", produtoId);
  const r = parseAjusteForm(fd);
  if (!r.ok) return { erros: r.erros };
  const db = await createServerSupabase();
  const { error } = await db.from("movimentos_estoque").insert({ ...r.data, tipo: "ajuste" });
  // Chave repetida = o mesmo ajuste enviado duas vezes (duplo toque, internet voltando): o primeiro já valeu.
  if (error && !envioRepetido(error)) return falha("estoque.registrarAjuste", error, { aviso: "Não foi possível ajustar. Tente de novo." });
  revalidatePath(`/admin/estoque/${produtoId}`);
  revalidatePath("/admin/estoque");
  return { ok: true };
}
