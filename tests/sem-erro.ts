/**
 * Espera uma operação do Supabase e falha se ela devolveu erro.
 * Usado nas limpezas dos testes: sem isso, uma limpeza que falha deixa lixo no banco calada.
 */
export async function semErro<T extends { error: { message: string } | null }>(operacao: PromiseLike<T>): Promise<T> {
  const r = await operacao;
  if (r.error) throw new Error(`Falha ao preparar/limpar dados do teste: ${r.error.message}`);
  return r;
}
