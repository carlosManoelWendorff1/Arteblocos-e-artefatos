import { describe, expect, it } from "vitest";
import { mascaraCep, mascaraCnpj, mascaraCpfCnpj, mascaraDecimal, mascaraInteiro, mascaraTelefone, normalizarDecimal } from "@/lib/mascaras";

describe("mascaraInteiro", () => {
  it("só deixa dígitos", () => {
    expect(mascaraInteiro("abc")).toBe("");
    expect(mascaraInteiro("1a2b3")).toBe("123");
    expect(mascaraInteiro("-5,5")).toBe("55");
  });
});

describe("mascaraDecimal", () => {
  it("recusa letras", () => {
    expect(mascaraDecimal("abc")).toBe("");
    expect(mascaraDecimal("as12d")).toBe("12");
  });
  it("aceita uma vírgula", () => {
    expect(mascaraDecimal("24,5")).toBe("24,5");
    expect(mascaraDecimal("1,2,3")).toBe("1,23");
  });
  it("mantém o ponto enquanto a pessoa digita (pode ser milhar)", () => {
    expect(mascaraDecimal("1.200", 3)).toBe("1.200");
    expect(mascaraDecimal("1.500", 2)).toBe("1.500");
    expect(mascaraDecimal("1.250,50", 2)).toBe("1.250,50");
    expect(mascaraDecimal("24.5")).toBe("24.5");
  });
  it("depois da vírgula não aceita ponto", () => {
    expect(mascaraDecimal("1,2.5", 3)).toBe("1,25");
  });
  it("limita as casas decimais", () => {
    expect(mascaraDecimal("10,999", 2)).toBe("10,99");
    expect(mascaraDecimal("1,23456", 3)).toBe("1,234");
  });
  it("vírgula no começo vira 0,", () => {
    expect(mascaraDecimal(",5")).toBe("0,5");
  });
});

describe("normalizarDecimal (ao sair do campo)", () => {
  it("ponto de milhar vira número inteiro", () => {
    expect(normalizarDecimal("1.200", 3)).toBe("1200");
    expect(normalizarDecimal("1.500", 2)).toBe("1500");
    expect(normalizarDecimal("1.250,50", 2)).toBe("1250,5");
    expect(normalizarDecimal("12.345.678", 2)).toBe("12345678");
  });
  it("ponto que não é milhar vira vírgula decimal", () => {
    expect(normalizarDecimal("24.5", 3)).toBe("24,5");
    expect(normalizarDecimal("0.250", 3)).toBe("0,25");
    expect(normalizarDecimal("1.25", 2)).toBe("1,25");
  });
  it("deixa vazio e vírgula pendurada como estão", () => {
    expect(normalizarDecimal("", 2)).toBe("");
    expect(normalizarDecimal("12,", 2)).toBe("12");
  });
});

describe("mascaraTelefone", () => {
  it("formata aos poucos", () => {
    expect(mascaraTelefone("4")).toBe("(4");
    expect(mascaraTelefone("47")).toBe("(47");
    expect(mascaraTelefone("479")).toBe("(47) 9");
    expect(mascaraTelefone("4799990")).toBe("(47) 99990");
  });
  it("fixo e celular", () => {
    expect(mascaraTelefone("4733334444")).toBe("(47) 3333-4444");
    expect(mascaraTelefone("47999990000")).toBe("(47) 99999-0000");
  });
  it("ignora letras e corta no 11º dígito", () => {
    expect(mascaraTelefone("ab47x999990000999")).toBe("(47) 99999-0000");
    expect(mascaraTelefone("abc")).toBe("");
  });
  it("colado com +55 tira o código do país", () => {
    expect(mascaraTelefone("+55 47 99999-0000")).toBe("(47) 99999-0000");
  });
});

describe("mascaraCpfCnpj", () => {
  it("CPF até 11 dígitos", () => {
    expect(mascaraCpfCnpj("123")).toBe("123");
    expect(mascaraCpfCnpj("1234")).toBe("123.4");
    expect(mascaraCpfCnpj("12345678901")).toBe("123.456.789-01");
  });
  it("vira CNPJ com mais dígitos", () => {
    expect(mascaraCpfCnpj("12345678000199")).toBe("12.345.678/0001-99");
    expect(mascaraCpfCnpj("123456780001999")).toBe("12.345.678/0001-99");
  });
  it("ignora letras", () => {
    expect(mascaraCpfCnpj("abc")).toBe("");
  });
});

describe("mascaraCnpj", () => {
  it("formata aos poucos", () => {
    expect(mascaraCnpj("12")).toBe("12");
    expect(mascaraCnpj("123")).toBe("12.3");
    expect(mascaraCnpj("12345678000199")).toBe("12.345.678/0001-99");
    expect(mascaraCnpj("x")).toBe("");
  });
});

describe("mascaraCep", () => {
  it("formata 00000-000 e corta o excesso", () => {
    expect(mascaraCep("89253000")).toBe("89253-000");
    expect(mascaraCep("8925")).toBe("8925");
    expect(mascaraCep("89253-0001")).toBe("89253-000");
  });
});
