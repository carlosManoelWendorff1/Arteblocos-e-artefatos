"use server";

import { updateTag } from "next/cache";
import { TAG_CATALOGO } from "@/lib/data/catalogo";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseEmpresaForm } from "@/lib/validation/empresa";
import { falha } from "@/lib/log";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";

export type EstadoEmpresa = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

export async function salvarEmpresa(_prev: EstadoEmpresa, fd: FormData): Promise<EstadoEmpresa> {
  await exigirUsuario("/admin/configuracoes");
  const r = parseEmpresaForm(fd);
  if (!r.ok) return { erros: r.erros };
  const db = await createServerSupabase();
  const { data: mudou, error } = await db.from("config_empresa").update(r.data).eq("id", 1).select("id");
  if (error) return falha("configuracoes.salvarEmpresa", error, { aviso: "Não foi possível salvar. Tente de novo." });
  if (nadaMudou(mudou)) return { aviso: AVISO_SUMIU };
  updateTag(TAG_CATALOGO);
  return { ok: true };
}
