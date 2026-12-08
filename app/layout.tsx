import type { Metadata, Viewport } from "next";
import { Jost, Teko } from "next/font/google";
import "./globals.css";

const teko = Teko({ variable: "--font-teko", subsets: ["latin"], weight: ["500", "600"] });
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

// Na Vercel usa o domínio de produção; localmente, o servidor de desenvolvimento.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "arteblocos e artefatos — produção artesanal", template: "%s — arteblocos e artefatos" },
  description:
    "Peças de concreto feitas à mão em Jaraguá do Sul/SC: pisantes, bancos, capas de muro, vasos e blocos. Fale com a gente pelo WhatsApp.",
};

export const viewport: Viewport = { themeColor: "#3F4E41" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${teko.variable} ${jost.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-fundo text-texto font-body">{children}</body>
    </html>
  );
}
