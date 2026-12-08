import { describe, expect, it } from "vitest";
import { slugUnico, slugify } from "@/lib/slug";

describe("slugify", () => {
  it.each([
    ["Capa de muro 21", "capa-de-muro-21"],
    ["Pisante Ø40 — redondo", "pisante-o40-redondo"],
    ["  Banco  de   Jardim ", "banco-de-jardim"],
    ["Vaso cachepô", "vaso-cachepo"],
    ["Pisante 40×40", "pisante-40x40"],
  ])("%s → %s", (nome, esperado) => {
    expect(slugify(nome)).toBe(esperado);
  });
  it("nome só com símbolos vira 'produto'", () => {
    expect(slugify("—!!")).toBe("produto");
  });
});

describe("slugUnico", () => {
  it("mantém o slug quando está livre", () => {
    expect(slugUnico("capa-de-muro-21", ["outro"])).toBe("capa-de-muro-21");
  });
  it("acrescenta -2 quando já existe", () => {
    expect(slugUnico("capa-de-muro-21", ["capa-de-muro-21"])).toBe("capa-de-muro-21-2");
  });
  it("acrescenta o próximo número livre", () => {
    expect(slugUnico("capa-de-muro-21", ["capa-de-muro-21", "capa-de-muro-21-2"])).toBe("capa-de-muro-21-3");
  });
});
