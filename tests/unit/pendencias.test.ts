import { describe, expect, it } from "vitest";
import { linhasPendencias } from "@/lib/pendencias";

describe("linhasPendencias", () => {
  it("plural e links", () => {
    expect(linhasPendencias({ semNota: 3, naoEntregue: 2, aReceber: { quantidade: 2, valor: 1250.5 }, estoqueBaixo: 2 })).toEqual([
      { texto: "3 vendas sem nota emitida", href: "/admin/vendas?filtro=sem-nota" },
      { texto: "2 vendas não entregues", href: "/admin/vendas?filtro=nao-entregue" },
      { texto: "2 vendas a receber (R$ 1.250,50)", href: "/admin/vendas?filtro=a-receber" },
      { texto: "2 produtos com estoque baixo", href: "/admin/estoque?filtro=baixo" },
    ]);
  });

  it("singular", () => {
    expect(linhasPendencias({ semNota: 1, naoEntregue: 1, aReceber: { quantidade: 1, valor: 450 }, estoqueBaixo: 1 }).map((l) => l.texto)).toEqual([
      "1 venda sem nota emitida",
      "1 venda não entregue",
      "1 venda a receber (R$ 450,00)",
      "1 produto com estoque baixo",
    ]);
  });

  it("zeradas somem", () => {
    expect(linhasPendencias({ semNota: 0, naoEntregue: 0, aReceber: { quantidade: 0, valor: 0 }, estoqueBaixo: 0 })).toEqual([]);
  });
});
