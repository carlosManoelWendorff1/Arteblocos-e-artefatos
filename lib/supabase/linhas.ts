/**
 * O PostgREST não dá erro quando um update não acha a linha (outra pessoa apagou, ou o id é
 * de outra coisa). Quem grava pede `.select("id")` e, se voltar vazio, mostra este aviso em
 * vez de "salvo".
 */
export const AVISO_SUMIU = "Este cadastro não existe mais (outra pessoa pode ter apagado). Recarregue a página.";

export function nadaMudou(linhas: unknown[] | null | undefined): boolean {
  return !linhas || linhas.length === 0;
}
