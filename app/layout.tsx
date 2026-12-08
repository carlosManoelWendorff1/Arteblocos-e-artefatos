import type { Metadata, Viewport } from "next";
import { Jost, Teko } from "next/font/google";
import { NOME_EMPRESA, urlDoSite } from "@/lib/seo";
import "./globals.css";

const teko = Teko({ variable: "--font-teko", subsets: ["latin"], weight: ["500", "600"] });
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(urlDoSite()),
  title: { default: "arteblocos e artefatos — produção artesanal", template: "%s — arteblocos e artefatos" },
  description:
    "Peças de concreto feitas à mão em Jaraguá do Sul/SC: pisantes, bancos, capas de muro, vasos e blocos. Fale com a gente pelo WhatsApp.",
  openGraph: { type: "website", locale: "pt_BR", siteName: NOME_EMPRESA },
  twitter: { card: "summary_large_image" },
  // Código do Google Search Console: pôr GOOGLE_SITE_VERIFICATION na Vercel quando o domínio for comprado.
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
};

export const viewport: Viewport = { themeColor: "#3F4E41" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${teko.variable} ${jost.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-fundo text-texto font-body">{children}</body>
    </html>
  );
}
