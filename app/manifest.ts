import type { MetadataRoute } from "next";

/** Permite "Adicionar à tela inicial": abre direto no admin, como um aplicativo. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "arteblocos e artefatos",
    short_name: "Arteblocos",
    description: "Cadastro de produtos e vendas da arteblocos e artefatos",
    start_url: "/admin",
    scope: "/",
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
}
