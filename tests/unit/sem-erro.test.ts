import { describe, expect, it } from "vitest";
import { semErro } from "../sem-erro";

describe("semErro (limpeza dos testes)", () => {
  it("devolve o resultado quando o banco não reclamou", async () => {
    const r = await semErro(Promise.resolve({ data: [1], error: null }));
    expect(r.data).toEqual([1]);
  });

  it("falha alto quando o banco devolveu erro, em vez de deixar sujeira calada", async () => {
    await expect(semErro(Promise.resolve({ data: null, error: { message: "violates foreign key" } }))).rejects.toThrow(
      /violates foreign key/,
    );
  });
});
