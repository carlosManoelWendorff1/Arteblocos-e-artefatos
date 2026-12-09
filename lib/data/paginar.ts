/** O Supabase devolve no máximo 1000 linhas por pedido (max_rows) sem avisar que cortou. */
export const LINHAS_POR_PAGINA = 1000;

type Pagina<T> = (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/**
 * Lê todas as linhas, de 1000 em 1000. `pagina` monta a consulta com `.range(de, ate)` e uma
 * ordem que não empata (termine em `.order("id")`), senão linhas podem repetir ou sumir entre páginas.
 */
export async function lerTudo<T>(pagina: Pagina<T>, oQue: string): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; ; de += LINHAS_POR_PAGINA) {
    const { data, error } = await pagina(de, de + LINHAS_POR_PAGINA - 1);
    if (error) throw new Error(`Não foi possível ler ${oQue}: ${error.message}`, { cause: error });
    linhas.push(...(data ?? []));
    if (!data || data.length < LINHAS_POR_PAGINA) return linhas;
  }
}
