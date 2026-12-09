import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { listarCategorias, listarProdutosPublicos, TAG_CATALOGO } from "@/lib/data/catalogo";
import { urlDoSite } from "@/lib/seo";

/** Só páginas públicas: produtos escondidos do site e o admin ficam de fora. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("hours");
  const site = urlDoSite();
  const [categorias, produtos] = await Promise.all([listarCategorias(), listarProdutosPublicos()]);
  return [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/catalogo`, changeFrequency: "weekly", priority: 0.9 },
    ...categorias.map((c) => ({ url: `${site}/catalogo/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...produtos.map((p) => ({ url: `${site}/produtos/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${site}/sobre`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${site}/contato`, changeFrequency: "yearly", priority: 0.6 },
  ];
}
