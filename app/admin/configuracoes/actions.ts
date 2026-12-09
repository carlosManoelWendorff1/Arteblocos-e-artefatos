"use server";

import { updateTag } from "next/cache";
import { TAG_CATALOGO } from "@/lib/data/catalogo";
import { extensao, tipoAceito } from "@/lib/images";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { removerArquivo } from "@/lib/supabase/arquivos";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseEmpresaForm } from "@/lib/validation/empresa";
import { falha } from "@/lib/log";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";

export type EstadoEmpresa = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

const BUCKET = "fotos-produtos";
/** O envio pela action tem limite de 1 MB no total; logo é pequeno. */
const LOGO_MAX = 800 * 1024;

export async function salvarEmpresa(_prev: EstadoEmpresa, fd: FormData): Promise<EstadoEmpresa> {
  await exigirUsuario("/admin/configuracoes");
  const r = parseEmpresaForm(fd);
  if (!r.ok) return { erros: r.erros };

  const logo = fd.get("credito_logo");
  const temLogoNovo = logo instanceof File && logo.size > 0;
  if (temLogoNovo && !tipoAceito(logo.type)) return { erros: { credito_logo: "Envie o logo em PNG, JPG ou WebP" } };
  if (temLogoNovo && logo.size > LOGO_MAX) return { erros: { credito_logo: "Logo grande demais (até 800 KB)" } };
  const removerLogo = fd.get("credito_logo_remover") === "on";

  const db = await createServerSupabase();
  const { data: atual, error: erroAtual } = await db.from("config_empresa").select("credito_logo").eq("id", 1).maybeSingle();
  if (erroAtual) return falha("configuracoes.salvarEmpresa", erroAtual, { aviso: "Não foi possível salvar. Tente de novo." });
  if (!atual) return { aviso: AVISO_SUMIU };

  let credito_logo = atual.credito_logo;
  let enviado: string | null = null;
  if (temLogoNovo) {
    enviado = `site/credito-${crypto.randomUUID()}.${extensao(logo.type)}`;
    const { error } = await db.storage.from(BUCKET).upload(enviado, logo, { contentType: logo.type, cacheControl: "31536000" });
    if (error) return falha("configuracoes.enviarLogo", error, { aviso: "Não foi possível enviar o logo. Tente de novo." });
    credito_logo = enviado;
  } else if (removerLogo) {
    credito_logo = null;
  }

  const { data: mudou, error } = await db.from("config_empresa").update({ ...r.data, credito_logo }).eq("id", 1).select("id");
  if (error || nadaMudou(mudou)) {
    if (enviado) await removerArquivo(BUCKET, enviado, "configuracoes.salvarEmpresa");
    if (error) return falha("configuracoes.salvarEmpresa", error, { aviso: "Não foi possível salvar. Tente de novo." });
    return { aviso: AVISO_SUMIU };
  }
  if (atual.credito_logo && atual.credito_logo !== credito_logo) {
    await removerArquivo(BUCKET, atual.credito_logo, "configuracoes.salvarEmpresa");
  }
  updateTag(TAG_CATALOGO);
  return { ok: true };
}
