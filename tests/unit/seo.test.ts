import { afterEach, describe, expect, it, vi } from "vitest";
import { enderecoPostal, jsonLdBreadcrumb, jsonLdEmpresa, jsonLdPerguntas, linkFacebook, urlDoSite } from "@/lib/seo";
import type { EmpresaConfig } from "@/lib/types";

const empresa: EmpresaConfig = {
  whatsapp: "47999266767",
  whatsapp_nome: null,
  whatsapp_2: null,
  whatsapp_2_nome: null,
  mensagem_base: "Olá!",
  email: "contato@exemplo.com",
  instagram: "@arteblocos",
  facebook: "https://www.facebook.com/arteblocos",
  endereco: "Rua José Titz, 130, Três Rios do Sul, Jaraguá do Sul/SC, 89254-190",
  cnpj: null,
  sobre: null,
  credito_nome: null,
  credito_link: null,
  credito_logo: null,
};

describe("urlDoSite", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("usa NEXT_PUBLIC_SITE_URL sem barra no fim", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.arteblocos.com.br/");
    expect(urlDoSite()).toBe("https://www.arteblocos.com.br");
  });

  it("em produção sem variável, usa o endereço da Vercel — nunca localhost", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(urlDoSite()).toBe("https://arteblocos-e-artefatos.vercel.app");
  });

  it("em desenvolvimento, localhost", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(urlDoSite()).toBe("http://localhost:3000");
  });

  it("domínio sem https:// ganha o https (antes derrubava todas as páginas)", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "www.arteblocos.com.br");
    expect(urlDoSite()).toBe("https://www.arteblocos.com.br");
  });

  it("valor que não é endereço é ignorado e cai no padrão", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "não sei ainda");
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(urlDoSite()).toBe("https://arteblocos-e-artefatos.vercel.app");
  });
});

describe("enderecoPostal", () => {
  it("separa rua, cidade, estado e CEP", () => {
    expect(enderecoPostal(empresa.endereco!)).toEqual({
      "@type": "PostalAddress",
      streetAddress: "Rua José Titz, 130, Três Rios do Sul",
      addressLocality: "Jaraguá do Sul",
      addressRegion: "SC",
      postalCode: "89254-190",
      addressCountry: "BR",
    });
  });

  it("endereço fora do padrão vai inteiro na rua", () => {
    expect(enderecoPostal("Sítio do seu Zé")).toEqual({ "@type": "PostalAddress", streetAddress: "Sítio do seu Zé", addressCountry: "BR" });
  });
});

describe("linkFacebook", () => {
  it("aceita link e nome de usuário; texto solto não vira link", () => {
    expect(linkFacebook("https://www.facebook.com/arteblocos")).toBe("https://www.facebook.com/arteblocos");
    expect(linkFacebook("facebook.com/arteblocos")).toBe("https://facebook.com/arteblocos");
    expect(linkFacebook("arteblocos.artefatos")).toBe("https://www.facebook.com/arteblocos.artefatos");
    expect(linkFacebook("Arteblocos Artefatos")).toBeNull();
    expect(linkFacebook(null)).toBeNull();
  });
});

describe("dados estruturados", () => {
  it("empresa com endereço, redes e site", () => {
    const j = jsonLdEmpresa(empresa, "https://site.test");
    expect(j["@type"]).toBe("HomeAndConstructionBusiness");
    expect(j.url).toBe("https://site.test");
    expect(j.telephone).toBe("+5547999266767");
    expect(j.sameAs).toEqual(["https://instagram.com/arteblocos", "https://www.facebook.com/arteblocos"]);
    expect(j.address).toMatchObject({ addressLocality: "Jaraguá do Sul", addressRegion: "SC" });
  });

  it("breadcrumb com posições e endereços completos", () => {
    expect(jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Pisantes", caminho: "/catalogo/pisantes" }], "https://site.test")).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: "https://site.test/" },
        { "@type": "ListItem", position: 2, name: "Pisantes", item: "https://site.test/catalogo/pisantes" },
      ],
    });
  });

  it("perguntas frequentes", () => {
    expect(jsonLdPerguntas([{ pergunta: "Entregam?", resposta: "Sim." }]).mainEntity).toEqual([
      { "@type": "Question", name: "Entregam?", acceptedAnswer: { "@type": "Answer", text: "Sim." } },
    ]);
  });
});

describe("jsonLdSeguro", () => {
  it("não deixa texto fechar a tag <script>", async () => {
    const { jsonLdSeguro } = await import("@/lib/seo");
    const saida = jsonLdSeguro({ resposta: "</script><script>alert(1)</script> & <!--" });
    expect(saida).not.toMatch(/[<>&]/);
    expect(JSON.parse(saida)).toEqual({ resposta: "</script><script>alert(1)</script> & <!--" });
  });
  it("escapa separadores de linha que quebram JavaScript antigo", async () => {
    const { jsonLdSeguro } = await import("@/lib/seo");
    const ls = String.fromCharCode(0x2028);
    const ps = String.fromCharCode(0x2029);
    const saida = jsonLdSeguro({ a: `x${ls}y${ps}z` });
    expect(saida.includes(ls) || saida.includes(ps)).toBe(false);
    expect(JSON.parse(saida)).toEqual({ a: `x${ls}y${ps}z` });
  });
});
