import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { abrirNota } from "@/lib/vendas/nota";

type Resp<T> = { data: T; error: { message: string; code?: string } | null };

function banco(venda: Resp<{ nota_pdf_caminho: string | null } | null>, link?: Resp<{ signedUrl: string } | null>) {
  return {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => venda }) }) }),
    storage: { from: () => ({ createSignedUrl: vi.fn(async () => link ?? { data: null, error: null }) }) },
  } as unknown as SupabaseClient;
}

describe("abrirNota", () => {
  it("com PDF, devolve o link assinado", async () => {
    const db = banco({ data: { nota_pdf_caminho: "v/n.pdf" }, error: null }, { data: { signedUrl: "https://x/assinado" }, error: null });
    expect(await abrirNota(db, "v")).toEqual({ tipo: "ok", url: "https://x/assinado" });
  });

  it("venda sem PDF ou que não existe é 'sem nota'", async () => {
    expect(await abrirNota(banco({ data: { nota_pdf_caminho: null }, error: null }), "v")).toEqual({ tipo: "sem-nota" });
    expect(await abrirNota(banco({ data: null, error: null }), "v")).toEqual({ tipo: "sem-nota" });
    expect(await abrirNota(banco({ data: null, error: { message: "uuid", code: "22P02" } }), "x")).toEqual({ tipo: "sem-nota" });
  });

  it("falha do banco é 'erro', não 'sem nota'", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await abrirNota(banco({ data: null, error: { message: "timeout" } }), "v")).toEqual({ tipo: "erro" });
    log.mockRestore();
  });

  it("arquivo que sumiu do armazenamento é 'sem nota'; outra falha do armazenamento é 'erro'", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const comPdf = { data: { nota_pdf_caminho: "v/n.pdf" }, error: null };
    expect(await abrirNota(banco(comPdf, { data: null, error: { message: "Object not found" } }), "v")).toEqual({ tipo: "sem-nota" });
    expect(await abrirNota(banco(comPdf, { data: null, error: { message: "fetch failed" } }), "v")).toEqual({ tipo: "erro" });
    log.mockRestore();
  });
});
