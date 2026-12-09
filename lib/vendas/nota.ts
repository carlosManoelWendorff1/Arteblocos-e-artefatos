import type { SupabaseClient } from "@supabase/supabase-js";
import { logErro } from "@/lib/log";

export type NotaAberta = { tipo: "ok"; url: string } | { tipo: "sem-nota" } | { tipo: "erro" };

/** Link temporário (60 s) para o PDF da nota, que fica num bucket privado. Falha não vira "não encontrada". */
export async function abrirNota(db: SupabaseClient, vendaId: string): Promise<NotaAberta> {
  const { data, error } = await db.from("vendas").select("nota_pdf_caminho").eq("id", vendaId).maybeSingle();
  // id que não é uuid é "não existe", não falha.
  if (error && error.code !== "22P02") {
    logErro("vendas.abrirNota", error);
    return { tipo: "erro" };
  }
  if (!data?.nota_pdf_caminho) return { tipo: "sem-nota" };
  const { data: assinado, error: e2 } = await db.storage.from("notas").createSignedUrl(data.nota_pdf_caminho, 60);
  if (e2 || !assinado) {
    if (e2 && /not found/i.test(e2.message)) return { tipo: "sem-nota" };
    logErro("vendas.abrirNota", e2 ?? new Error("link assinado vazio"));
    return { tipo: "erro" };
  }
  return { tipo: "ok", url: assinado.signedUrl };
}
