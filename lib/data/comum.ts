/** Peças comuns às consultas de dados (site e admin). */

export const COLUNAS_FOTO = "id, produto_id, caminho, tipo, ordem, largura, altura";

export function falhou(error: { message: string } | null, oQue: string): void {
  if (error) throw new Error(`Não foi possível ler ${oQue}: ${error.message}`);
}

/** Termo seguro para ilike/or do PostgREST (tira curingas e separadores). */
export function termoBusca(busca?: string): string {
  return (busca ?? "").trim().replace(/[%_,()*]/g, " ").trim();
}
