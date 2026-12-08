import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "arteblocos e artefatos — artefatos de cimento feitos à mão em Jaraguá do Sul/SC";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem que aparece ao compartilhar o site no WhatsApp e nas redes (quando a página não tem foto própria). */
export default async function Imagem() {
  const logo = await readFile(join(process.cwd(), "public/brand/logo-claro.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#F6F4F0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 560, height: "100%", background: "#FFFFFF" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} width={505} height={358} alt="" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 28, flex: 1, padding: "0 64px", background: "#3F4E41", color: "#F6F4F0" }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.05 }}>Artefatos de cimento feitos à mão</div>
          <div style={{ fontSize: 30, lineHeight: 1.35, color: "#F3E1D4" }}>Pisantes, bancos, capas de muro, vasos e blocos. Jaraguá do Sul, Santa Catarina.</div>
        </div>
      </div>
    ),
    size,
  );
}
