import { describe, expect, it } from "vitest";
import { quantidadeComSinal, rotuloMovimento } from "@/lib/estoque";

describe("estoque", () => {
  it("quantidade com sinal", () => {
    expect(quantidadeComSinal(12)).toBe("+12");
    expect(quantidadeComSinal(-2)).toBe("−2");
  });
  it("rótulo do movimento", () => {
    expect(rotuloMovimento({ tipo: "ajuste", motivo: "Quebra" })).toBe("Ajuste — Quebra");
    expect(rotuloMovimento({ tipo: "producao", motivo: null })).toBe("Produção");
    expect(rotuloMovimento({ tipo: "cancelamento", motivo: null })).toBe("Venda cancelada");
  });
});
