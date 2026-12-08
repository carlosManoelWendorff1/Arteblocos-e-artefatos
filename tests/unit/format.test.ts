import { describe, expect, it } from "vitest";
import { formatarMedidas, formatarPeso, resumoCard } from "@/lib/format";

describe("formatarMedidas", () => {
  it("três medidas", () => {
    expect(formatarMedidas({ comprimento_cm: 40, largura_cm: 40, altura_cm: 5 })).toBe("40 × 40 × 5 cm");
  });
  it("duas medidas", () => {
    expect(formatarMedidas({ comprimento_cm: 17, largura_cm: 50 })).toBe("17 × 50 cm");
  });
  it("decimais com vírgula", () => {
    expect(formatarMedidas({ comprimento_cm: 39.5, largura_cm: 19 })).toBe("39,5 × 19 cm");
  });
  it("sem medidas", () => {
    expect(formatarMedidas({})).toBeNull();
  });
});

describe("formatarPeso", () => {
  it("inteiro", () => expect(formatarPeso(18)).toBe("18 kg"));
  it("decimal com vírgula", () => expect(formatarPeso(2.5)).toBe("2,5 kg"));
  it("vazio", () => expect(formatarPeso(null)).toBeNull());
});

describe("resumoCard", () => {
  it("medidas e peso", () => {
    expect(resumoCard({ comprimento_cm: 40, largura_cm: 40, altura_cm: 5, peso_kg: 18 })).toBe("40 × 40 × 5 cm · 18 kg");
  });
  it("só peso", () => {
    expect(resumoCard({ peso_kg: 12 })).toBe("12 kg");
  });
  it("nada", () => {
    expect(resumoCard({})).toBe("");
  });
});
