import type { MetadataRoute } from "next";

/** "Adicionar à tela inicial" a partir do site abre o site. O admin tem o próprio (manifest-admin.webmanifest). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "arteblocos e artefatos",
    short_name: "Arteblocos",
    description: "Artefatos de cimento feitos à mão em Jaraguá do Sul/SC",
    start_url: "/",
    scope: "/",
    display: "standalone",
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
