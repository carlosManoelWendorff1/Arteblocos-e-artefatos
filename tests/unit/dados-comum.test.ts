import { describe, expect, it } from "vitest";
import { COLUNAS_FOTO, falhou, termoBusca } from "@/lib/data/comum";

describe("termoBusca", () => {
  it("tira os curingas e separadores do PostgREST, inclusive o asterisco", () => {
    expect(termoBusca(" 50% off_(a,b)* ")).toBe("50  off  a b");
  });

  it("busca só com curinga vira busca vazia (não lista tudo por acidente)", () => {
    expect(termoBusca("*")).toBe("");
    expect(termoBusca("%")).toBe("");
  });

  it("sem busca devolve vazio", () => {
    expect(termoBusca(undefined)).toBe("");
  });
});

describe("falhou", () => {
  it("não faz nada sem erro e lança com a mensagem quando há erro", () => {
    expect(() => falhou(null, "os produtos")).not.toThrow();
    expect(() => falhou({ message: "timeout" }, "os produtos")).toThrow("Não foi possível ler os produtos: timeout");
  });
});

it("as colunas de foto são as mesmas em todo lugar", () => {
  expect(COLUNAS_FOTO).toBe("id, produto_id, caminho, tipo, ordem, largura, altura");
});
