import { describe, expect, it } from "vitest";
import { lerTudo } from "@/lib/data/paginar";

/** Finge o PostgREST: devolve no máximo 1000 linhas por pedido, como o max_rows do Supabase. */
function tabela(total: number, falharNaPagina?: number) {
  const pedidos: [number, number][] = [];
  const pagina = async (de: number, ate: number) => {
    pedidos.push([de, ate]);
    if (falharNaPagina !== undefined && pedidos.length === falharNaPagina) return { data: null, error: { message: "caiu" } };
    const fim = Math.min(ate + 1, total, de + 1000);
    return { data: Array.from({ length: Math.max(0, fim - de) }, (_, i) => de + i), error: null };
  };
  return { pagina, pedidos };
}

describe("lerTudo", () => {
  it("passa das 1000 linhas", async () => {
    const t = tabela(2005);
    const linhas = await lerTudo(t.pagina, "as vendas");
    expect(linhas).toHaveLength(2005);
    expect(linhas.at(-1)).toBe(2004);
    expect(t.pedidos).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it("exatamente 1000 linhas pede mais uma página (vazia) e para", async () => {
    const t = tabela(1000);
    expect(await lerTudo(t.pagina, "x")).toHaveLength(1000);
    expect(t.pedidos).toHaveLength(2);
  });

  it("erro em qualquer página vira erro com o que estava sendo lido", async () => {
    const t = tabela(2005, 2);
    await expect(lerTudo(t.pagina, "as vendas")).rejects.toThrow("Não foi possível ler as vendas: caiu");
  });
});
