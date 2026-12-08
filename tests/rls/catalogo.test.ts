import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import {
  buscarCategorias,
  buscarEmpresa,
  buscarProdutoPublico,
  buscarProdutosPublicos,
} from "@/lib/data/consultas-catalogo";

const visitante = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
  auth: { persistSession: false },
});

const temChave = (obj: unknown, chave: string): boolean =>
  JSON.stringify(obj).includes(`"${chave}"`);

describe("leituras públicas do catálogo", () => {
  it("lista os 8 produtos visíveis, sem o oculto", async () => {
    const produtos = await buscarProdutosPublicos(visitante);
    expect(produtos).toHaveLength(8);
    expect(produtos.map((p) => p.slug)).not.toContain("produto-oculto-seed");
    expect(produtos.every((p) => p.fotoPrincipal === null || typeof p.fotoPrincipal.caminho === "string")).toBe(true);
  });

  it("mostra os destaques primeiro", async () => {
    const produtos = await buscarProdutosPublicos(visitante);
    const primeiroNaoDestaque = produtos.findIndex((p) => !p.destaque);
    expect(produtos.slice(primeiroNaoDestaque).some((p) => p.destaque)).toBe(false);
  });

  it("filtra por categoria", async () => {
    const capas = await buscarProdutosPublicos(visitante, { categoriaSlug: "capas-de-muro" });
    expect(capas).toHaveLength(3);
  });

  it("categoria inexistente devolve lista vazia", async () => {
    expect(await buscarProdutosPublicos(visitante, { categoriaSlug: "nao-existe" })).toEqual([]);
  });

  it("respeita o limite", async () => {
    expect(await buscarProdutosPublicos(visitante, { limite: 4 })).toHaveLength(4);
  });

  it("produto oculto não é encontrado", async () => {
    expect(await buscarProdutoPublico(visitante, "produto-oculto-seed")).toBeNull();
  });

  it("produto do seed vem com fotos vazias e categoria", async () => {
    const p = await buscarProdutoPublico(visitante, "pisante-40x40");
    expect(p).not.toBeNull();
    expect(p!.fotos).toEqual([]);
    expect(p!.fotoPrincipal).toBeNull();
    expect(p!.categoria?.slug).toBe("pisantes");
  });

  it("nunca devolve preço nem estoque mínimo", async () => {
    const lista = await buscarProdutosPublicos(visitante);
    const um = await buscarProdutoPublico(visitante, "pisante-40x40");
    for (const obj of [lista, um]) {
      expect(temChave(obj, "preco_sugerido")).toBe(false);
      expect(temChave(obj, "estoque_minimo")).toBe(false);
    }
  });

  it("lista as categorias em ordem", async () => {
    const cats = await buscarCategorias(visitante);
    expect(cats.map((c) => c.slug)).toEqual(["pisantes", "bancos", "capas-de-muro", "vasos", "blocos"]);
  });

  it("lê os dados da empresa", async () => {
    const empresa = await buscarEmpresa(visitante);
    expect(empresa.whatsapp).toBe("47999266767");
    expect(empresa.mensagem_base.length).toBeGreaterThan(0);
  });
});

describe("textos do site", () => {
  it("visitante lê as perguntas frequentes, a história e o texto das categorias", async () => {
    const perguntas = await visitante.from("perguntas_frequentes").select("pergunta, resposta, ordem");
    expect(perguntas.error).toBeNull();
    const empresa = await visitante.from("config_empresa").select("sobre").eq("id", 1).single();
    expect(empresa.error).toBeNull();
    const categorias = await visitante.from("categorias").select("slug, descricao");
    expect(categorias.error).toBeNull();
  });

  it("visitante não grava perguntas", async () => {
    const { error } = await visitante.from("perguntas_frequentes").insert({ pergunta: "Teste?", resposta: "Não." });
    expect(error).not.toBeNull();
  });
});
