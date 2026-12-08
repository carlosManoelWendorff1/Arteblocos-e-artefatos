import type { Pendencias } from "@/lib/data/consultas-admin";
import { formatarReais } from "@/lib/format";

export type LinhaPendencia = { texto: string; href: string };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** As linhas da caixa "Pendências" no início do admin; as zeradas somem. */
export function linhasPendencias(p: Pendencias): LinhaPendencia[] {
  const linhas: (LinhaPendencia | null)[] = [
    p.semNota ? { texto: plural(p.semNota, "venda sem nota emitida", "vendas sem nota emitida"), href: "/admin/vendas?filtro=sem-nota" } : null,
    p.naoEntregue ? { texto: plural(p.naoEntregue, "venda não entregue", "vendas não entregues"), href: "/admin/vendas?filtro=nao-entregue" } : null,
    p.aReceber.quantidade
      ? {
          texto: `${plural(p.aReceber.quantidade, "venda a receber", "vendas a receber")} (${formatarReais(p.aReceber.valor)})`,
          href: "/admin/vendas?filtro=a-receber",
        }
      : null,
    p.estoqueBaixo ? { texto: plural(p.estoqueBaixo, "produto com estoque baixo", "produtos com estoque baixo"), href: "/admin/estoque?filtro=baixo" } : null,
  ];
  return linhas.filter((l): l is LinhaPendencia => l !== null);
}
