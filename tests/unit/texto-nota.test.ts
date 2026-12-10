import { describe, expect, it } from "vitest";
import type { Cliente } from "@/lib/types";
import { textoParaNota } from "@/lib/vendas/texto-nota";

const maria: Cliente = {
  id: "c1",
  nome: "Maria Souza",
  telefone: "47999990000",
  cpf_cnpj: "12345678909",
  cep: "89253000",
  endereco: "Rua A, 10, Jaraguá do Sul/SC",
  observacao: null,
  criado_em: "",
  atualizado_em: "",
};

const itens = [{ nome: "Pisante 40×40", quantidade: 2, valor_unitario: 30 }];

describe("textoParaNota", () => {
  it("cliente completo, com frete", () => {
    expect(
      textoParaNota({ cliente: maria, itens, freteCobrado: true, freteValor: 50, total: 110, observacao: null }),
    ).toBe(
      [
        "CLIENTE",
        "Nome: Maria Souza",
        "CPF/CNPJ: 123.456.789-09",
        "Telefone: (47) 99999-0000",
        "Endereço: Rua A, 10, Jaraguá do Sul/SC",
        "CEP: 89253-000",
        "",
        "ITENS",
        "2 × Pisante 40×40 — R$ 30,00 cada — R$ 60,00",
        "",
        "Frete: R$ 50,00",
        "TOTAL: R$ 110,00",
      ].join("\n"),
    );
  });

  it("cliente avulso, sem frete, com observação", () => {
    const t = textoParaNota({ cliente: null, itens, freteCobrado: false, freteValor: 0, total: 60, observacao: "Entregar sábado" });
    expect(t.startsWith("CLIENTE\nCliente avulso (sem cadastro)")).toBe(true);
    expect(t).not.toContain("Frete");
    expect(t.endsWith("Observação: Entregar sábado")).toBe(true);
  });

  it("omite campos vazios do cliente", () => {
    const t = textoParaNota({
      cliente: { ...maria, cpf_cnpj: null, endereco: null },
      itens,
      freteCobrado: false,
      freteValor: 0,
      total: 60,
      observacao: null,
    });
    expect(t).not.toContain("CPF/CNPJ");
    expect(t).not.toContain("Endereço");
    expect(t).toContain("Telefone: (47) 99999-0000");
  });

  it("formata CNPJ", () => {
    const t = textoParaNota({ cliente: { ...maria, cpf_cnpj: "12345678000195" }, itens, freteCobrado: false, freteValor: 0, total: 60, observacao: null });
    expect(t).toContain("CPF/CNPJ: 12.345.678/0001-95");
  });
});
