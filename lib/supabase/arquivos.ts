import { logErro } from "@/lib/log";
import { createServerSupabase } from "./server";

/**
 * Apaga um arquivo do Storage sem travar quem chamou: se falhar, o arquivo fica sobrando
 * (ninguém mais aponta para ele) e o caminho vai para o log, para limpar depois.
 */
export async function removerArquivo(bucket: "notas" | "fotos-produtos", caminho: string, contexto: string): Promise<void> {
  const db = await createServerSupabase();
  const { error } = await db.storage.from(bucket).remove([caminho]);
  if (error) logErro(`${contexto}: arquivo sobrando em ${bucket}/${caminho}`, error);
}
