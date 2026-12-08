import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const anon = createClient(url, publishableKey, { auth: { persistSession: false } });

describe("regras de acesso para visitantes (chave anônima)", () => {
  it("lê produtos_publicos e não vê produto oculto", async () => {
    const { data, error } = await anon.from("produtos_publicos").select("slug");
    expect(error).toBeNull();
    const slugs = (data ?? []).map((p) => p.slug);
    expect(slugs).toContain("pisante-40x40");
    expect(slugs).not.toContain("produto-oculto-seed");
  });

  it("produtos_publicos não expõe preço nem estoque mínimo", async () => {
    const { data } = await anon.from("produtos_publicos").select("*").limit(1);
    expect(data?.[0]).toBeDefined();
    expect(data?.[0]).not.toHaveProperty("preco_sugerido");
    expect(data?.[0]).not.toHaveProperty("estoque_minimo");
  });

  it("não lê a tabela produtos diretamente (preços)", async () => {
    const { data } = await anon.from("produtos").select("preco_sugerido");
    expect(data ?? []).toHaveLength(0);
  });

  it("não insere produto", async () => {
    const { error } = await anon.from("produtos").insert({ nome: "Invasor", slug: "invasor" });
    expect(error?.code).toBe("42501");
  });

  it("não altera dados da empresa", async () => {
    const { data } = await anon.from("config_empresa").update({ whatsapp: "11999999999" }).eq("id", 1).select();
    expect(data ?? []).toHaveLength(0);
    const { data: depois } = await anon.from("config_empresa").select("whatsapp").single();
    expect(depois?.whatsapp).toBe("47999266767");
  });

  it("lê os dados públicos da empresa", async () => {
    const { data, error } = await anon.from("config_empresa").select("whatsapp, mensagem_base").single();
    expect(error).toBeNull();
    expect(data?.whatsapp).toBe("47999266767");
  });

  it("não envia arquivo para fotos-produtos", async () => {
    const { error } = await anon.storage
      .from("fotos-produtos")
      .upload(`teste/${Date.now()}.png`, new Blob(["x"], { type: "image/png" }), { contentType: "image/png" });
    expect(error?.message).toMatch(/row-level security/i);
  });
});
