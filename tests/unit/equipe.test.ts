import { describe, expect, it } from "vitest";
import { situacaoEquipe } from "@/lib/supabase/equipe";

const banco = (resposta: { data: unknown; error: unknown }) => ({ rpc: async () => resposta });

describe("situacaoEquipe", () => {
  it("equipe quando o banco confirma", async () => {
    expect(await situacaoEquipe(banco({ data: true, error: null }))).toBe("equipe");
  });
  it("fora quando o banco diz que não é da equipe", async () => {
    expect(await situacaoEquipe(banco({ data: false, error: null }))).toBe("fora");
  });
  it("erro quando o banco falha (não confundir com falta de acesso)", async () => {
    expect(await situacaoEquipe(banco({ data: null, error: { message: "timeout" } }))).toBe("erro");
  });
});
