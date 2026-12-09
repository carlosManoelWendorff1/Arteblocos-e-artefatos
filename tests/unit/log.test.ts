import { afterEach, describe, expect, it, vi } from "vitest";
import { falha, logErro } from "@/lib/log";

afterEach(() => vi.restoreAllMocks());

describe("logErro", () => {
  it("registra o contexto e os campos do erro do Supabase", () => {
    const espiao = vi.spyOn(console, "error").mockImplementation(() => {});
    logErro("vendas.salvar", { code: "42501", message: "permission denied", details: null, hint: null });
    expect(espiao).toHaveBeenCalledTimes(1);
    const [rotulo, detalhe] = espiao.mock.calls[0];
    expect(rotulo).toBe("[erro] vendas.salvar");
    expect(detalhe).toMatchObject({ code: "42501", message: "permission denied" });
  });
  it("aceita Error comum", () => {
    const espiao = vi.spyOn(console, "error").mockImplementation(() => {});
    logErro("x", new Error("caiu"));
    expect(espiao.mock.calls[0][1]).toMatchObject({ message: "caiu" });
  });
});

describe("falha", () => {
  it("registra e devolve a resposta amigável", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(falha("clientes.salvar", { message: "x" }, { aviso: "Tente de novo" })).toEqual({ aviso: "Tente de novo" });
    expect(console.error).toHaveBeenCalled();
  });
});
