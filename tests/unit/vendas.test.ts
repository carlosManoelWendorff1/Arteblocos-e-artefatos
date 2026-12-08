import { describe, expect, it } from "vitest";
import { aReceber, totalProdutos, totalSugerido } from "@/lib/vendas/calculo";

describe("cálculo da venda", () => {
  it("totalProdutos soma quantidade × valor", () => {
    expect(totalProdutos([{ quantidade: 3, valor_unitario: 30 }, { quantidade: 2, valor_unitario: 12.5 }])).toBe(115);
  });

  it("totalProdutos arredonda a 2 casas", () => {
    expect(totalProdutos([{ quantidade: 3, valor_unitario: 0.1 }])).toBe(0.3);
  });

  it("totalSugerido soma o frete só quando cobrado", () => {
    const itens = [{ quantidade: 2, valor_unitario: 30 }];
    expect(totalSugerido({ itens, freteCobrado: true, freteValor: 50 })).toBe(110);
    expect(totalSugerido({ itens, freteCobrado: false, freteValor: 50 })).toBe(60);
  });

  it("aReceber", () => {
    expect(aReceber({ total: 100, valorPago: 40, pago: false })).toBe(60);
    expect(aReceber({ total: 100, valorPago: 150, pago: false })).toBe(0);
    expect(aReceber({ total: 100, valorPago: 0, pago: true })).toBe(0);
  });
});
