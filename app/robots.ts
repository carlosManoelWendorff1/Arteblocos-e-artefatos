import type { MetadataRoute } from "next";
import { urlDoSite } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const site = urlDoSite();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/entrar", "/api"] },
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
