import type { EmpresaConfig } from "@/lib/types";

const PRODUCAO = "https://arteblocos-e-artefatos.vercel.app";
export const NOME_EMPRESA = "arteblocos e artefatos";

/**
 * Endereço público do site, sem barra no fim. Quando o domínio próprio for comprado, basta pôr
 * NEXT_PUBLIC_SITE_URL na Vercel. O site é montado no GitHub Actions, fora da Vercel, então as
 * variáveis automáticas da Vercel não existem na hora do build — por isso o endereço fixo.
 */
export function urlDoSite(): string {
  const definida = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (definida) {
    const comProtocolo = /^https?:\/\//i.test(definida) ? definida : `https://${definida}`;
    try {
      const url = new URL(comProtocolo);
      if (url.hostname.includes(".") || url.hostname === "localhost") return comProtocolo.replace(/\/+$/, "");
    } catch {
      // cai no aviso abaixo
    }
    console.error(`NEXT_PUBLIC_SITE_URL inválido (${definida}); usando o endereço padrão.`);
  }
  return process.env.NODE_ENV === "production" ? PRODUCAO : "http://localhost:3000";
}

type Endereco = {
  "@type": "PostalAddress";
  streetAddress: string;
  addressLocality?: string;
  addressRegion?: string;
  postalCode?: string;
  addressCountry: "BR";
};

/** "Rua X, 130, Bairro, Cidade/UF, 00000-000" → endereço estruturado; fora do padrão vai inteiro na rua. */
export function enderecoPostal(texto: string): Endereco {
  const partes = texto.split(",").map((p) => p.trim()).filter(Boolean);
  const cep = partes.findIndex((p) => /^\d{5}-?\d{3}$/.test(p));
  const cidade = partes.findIndex((p) => /^[^/]+\/[A-Za-z]{2}$/.test(p));
  if (cidade < 1) return { "@type": "PostalAddress", streetAddress: texto.trim(), addressCountry: "BR" };
  const [localidade, uf] = partes[cidade].split("/").map((s) => s.trim());
  return {
    "@type": "PostalAddress",
    streetAddress: partes.slice(0, cidade).join(", "),
    addressLocality: localidade,
    addressRegion: uf.toUpperCase(),
    ...(cep >= 0 ? { postalCode: partes[cep].replace(/^(\d{5})(\d{3})$/, "$1-$2") } : {}),
    addressCountry: "BR",
  };
}

/** Link da página no Facebook, ou null quando o que está salvo é só um nome (não dá para adivinhar o link). */
export function linkFacebook(valor: string | null | undefined): string | null {
  const v = valor?.trim();
  if (!v) return null;
  if (/^https?:\/\/([\w-]+\.)?facebook\.com\/\S+$/i.test(v)) return v;
  if (/^(www\.)?facebook\.com\/\S+$/i.test(v)) return `https://${v}`;
  if (/^[\w.]+$/.test(v)) return `https://www.facebook.com/${v}`;
  return null;
}

export function linkInstagram(valor: string | null | undefined): string | null {
  const v = valor?.trim().replace(/^@/, "");
  return v ? `https://instagram.com/${v}` : null;
}

export function jsonLdEmpresa(empresa: EmpresaConfig, site: string) {
  const redes = [linkInstagram(empresa.instagram), linkFacebook(empresa.facebook)].filter((x): x is string => Boolean(x));
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "@id": `${site}/#empresa`,
    name: NOME_EMPRESA,
    description: "Artefatos de cimento feitos à mão: pisantes, bancos de jardim, capas de muro, vasos e blocos decorativos.",
    url: site,
    logo: `${site}/brand/logo-verde.png`,
    image: `${site}/opengraph-image`,
    telephone: `+55${empresa.whatsapp}`,
    ...(empresa.email ? { email: empresa.email } : {}),
    ...(empresa.endereco ? { address: enderecoPostal(empresa.endereco) } : {}),
    ...(redes.length ? { sameAs: redes } : {}),
  };
}

export function jsonLdBreadcrumb(itens: { nome: string; caminho: string }[], site: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: itens.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.nome, item: `${site}${i.caminho}` })),
  };
}

export function jsonLdPerguntas(perguntas: { pergunta: string; resposta: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: perguntas.map((p) => ({ "@type": "Question", name: p.pergunta, acceptedAnswer: { "@type": "Answer", text: p.resposta } })),
  };
}

/**
 * JSON para colocar dentro de <script type="application/ld+json">.
 * Escapa <, > e & (senão um texto com "</script>" fecharia a tag e rodaria código no site)
 * e os separadores de linha U+2028/U+2029.
 */
export const jsonLdSeguro = (dados: unknown) =>
  JSON.stringify(dados)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
