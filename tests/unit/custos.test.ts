import { describe, expect, it } from "vitest";
import {
  custoBetonada,
  custoPorKg,
  custoPorPeca,
  custoPorUnidadeUso,
  margem,
  massaAproveitada,
  rendimentoPorPecas,
  sugestaoBetonada,
} from "@/lib/custos/calculo";
import { fatorSugerido, UNIDADES_COMPRA } from "@/lib/custos/unidades";

// Fixture do design (página 5): Massa padrão.
const itensDesign = [
  { quantidade: 1, custoUso: custoPorUnidadeUso(38, 1)! },
  { quantidade: 3, custoUso: custoPorUnidadeUso(100, 55)! },
  { quantidade: 3, custoUso: custoPorUnidadeUso(110, 55)! },
];

describe("custo do traço", () => {
  it("custo por unidade de uso", () => {
    expect(custoPorUnidadeUso(100, 55)).toBeCloseTo(1.8182, 4);
    expect(custoPorUnidadeUso(38, 0)).toBeNull();
  });

  it("betonada, massa e custo por kg do design", () => {
    const betonada = custoBetonada(itensDesign, 15);
    expect(betonada).toBeCloseTo(64.4545, 3);
    expect(massaAproveitada(600, 5)).toBe(570);
    expect(custoPorKg(betonada, 570)).toBeCloseTo(0.11308, 4);
  });

  it("sem insumo e sem outros custos não tem custo (igual à view custo_tracos)", () => {
    expect(custoBetonada([], 0)).toBeNull();
    expect(custoBetonada([], 15)).toBe(15);
    expect(custoPorKg(null, 570)).toBeNull();
  });

  it("rendimento zero ou perda de 100% não tem massa", () => {
    expect(massaAproveitada(0, 0)).toBeNull();
    expect(massaAproveitada(600, 100)).toBeNull();
    expect(custoPorKg(64, null)).toBeNull();
  });
});

describe("custo por peça", () => {
  const kg = custoPorKg(custoBetonada(itensDesign, 15), 570);

  it("pisante de 20 kg", () => {
    expect(custoPorPeca({ custoPorKg: kg, kgPorPeca: 20, custoManual: null, temTraco: true, itensPorPeca: 0 })).toBeCloseTo(2.2615, 3);
  });

  it("com traço mas sem massa fica sem custo", () => {
    expect(custoPorPeca({ custoPorKg: kg, kgPorPeca: null, custoManual: null, temTraco: true, itensPorPeca: 0 })).toBeNull();
  });

  it("sem traço usa custo manual mais itens", () => {
    expect(custoPorPeca({ custoPorKg: null, kgPorPeca: null, custoManual: 7.5, temTraco: false, itensPorPeca: 1.2 })).toBeCloseTo(8.7, 5);
    expect(custoPorPeca({ custoPorKg: null, kgPorPeca: 20, custoManual: null, temTraco: false, itensPorPeca: 0 })).toBeNull();
  });
});

describe("margem", () => {
  it("arredonda o percentual para baixo", () => {
    const m = margem(11, 2.2615)!;
    expect(m.reais).toBeCloseTo(8.7385, 4);
    expect(m.percentual).toBe(79);
    expect(margem(24, 1.07)!.percentual).toBe(95);
  });

  it("negativa quando o custo passa do preço", () => {
    expect(margem(10, 12)).toEqual({ reais: -2, percentual: -20 });
  });

  it("sem preço ou sem custo não tem margem", () => {
    expect(margem(null, 2)).toBeNull();
    expect(margem(0, 2)).toBeNull();
    expect(margem(10, null)).toBeNull();
  });
});

describe("rendimento e sugestão da betonada", () => {
  it("rendimento por peças", () => {
    expect(rendimentoPorPecas(30, 20)).toBe(600);
  });

  it("divide a massa igualmente entre os produtos", () => {
    expect(sugestaoBetonada(570, 1, [20, 25])).toEqual([14, 11]);
    expect(sugestaoBetonada(570, 2, [20, 25])).toEqual([28, 22]);
    expect(sugestaoBetonada(570, 2, [20])).toEqual([57]);
    expect(sugestaoBetonada(570, 1, [])).toEqual([]);
  });
});

describe("unidades de compra", () => {
  it("lista fixa com litros de m³ e litro", () => {
    expect(UNIDADES_COMPRA.map((u) => u.valor)).toEqual(["m³", "saco", "kg", "litro", "metro", "unidade"]);
    expect(UNIDADES_COMPRA.find((u) => u.valor === "m³")!.litros).toBe(1000);
  });

  it("fator sugerido", () => {
    expect(fatorSugerido("m³", { nome: "Balde", volume_litros: 18 })).toBeCloseTo(55.556, 3);
    expect(fatorSugerido("litro", { nome: "Carrinho", volume_litros: 60 })).toBeCloseTo(1 / 60, 5);
    expect(fatorSugerido("saco", { nome: "Saco", volume_litros: null })).toBe(1);
    expect(fatorSugerido("kg", { nome: "kg", volume_litros: null })).toBe(1);
    expect(fatorSugerido("kg", { nome: "Balde", volume_litros: 18 })).toBeNull();
  });
});
