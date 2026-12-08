import type { MetadataRoute } from "next";

// Fica fora de /admin de propósito: o navegador baixa o manifesto sem login, e o proxy mandaria para /entrar.
const manifesto: MetadataRoute.Manifest = {
  id: "/admin",
  name: "arteblocos — admin",
  short_name: "Arteblocos admin",
  description: "Cadastro de produtos, vendas e estoque da arteblocos e artefatos",
  start_url: "/admin",
  scope: "/admin",
  display: "standalone",
  orientation: "portrait",
  lang: "pt-BR",
  theme_color: "#3F4E41",
  background_color: "#F6F4F0",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

export function GET() {
  return Response.json(manifesto, { headers: { "Content-Type": "application/manifest+json" } });
}
