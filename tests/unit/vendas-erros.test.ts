import { describe, expect, it } from "vitest";
import { avisoErroVenda, envioRepetido } from "@/lib/vendas/erros";

describe("avisoErroVenda", () => {
  it("venda cancelada (AV001)", () => {
    expect(avisoErroVenda({ code: "AV001", message: "x" })).toBe("Esta venda foi cancelada e não pode mais ser editada.");
  });
  it("outra pessoa alterou (AV002)", () => {
    expect(avisoErroVenda({ code: "AV002", message: "x" })).toMatch(/^Outra pessoa alterou esta venda/);
  });
  it("venda apagada (P0002)", () => {
    expect(avisoErroVenda({ code: "P0002", message: "x" })).toMatch(/não existe mais/);
  });
  it("qualquer outro erro", () => {
    expect(avisoErroVenda({ code: "XX000", message: "cancelada" })).toBe("Não foi possível salvar a venda. Tente de novo.");
  });
});

describe("envioRepetido", () => {
  it("só a chave única (23505) conta como envio repetido", () => {
    expect(envioRepetido({ code: "23505", message: "duplicate key" })).toBe(true);
    expect(envioRepetido({ code: "23503", message: "fk" })).toBe(false);
  });
});
