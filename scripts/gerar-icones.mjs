// Gera os ícones do app a partir do monograma (rodar: node scripts/gerar-icones.mjs).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const caminho = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const MONOGRAMA = `<rect x="13" y="0" width="12" height="42"/><rect x="0" y="53" width="64" height="12"/><rect x="13" y="76" width="12" height="72"/><rect x="43" y="0" width="12" height="148"/><path fill-rule="evenodd" d="M43 53H138V148H43Z M55 65V136H126V65Z"/><rect x="68" y="76" width="47" height="47"/>`;

/** Fundo verde, monograma terracota ocupando `escala` do lado. */
function svg(tamanho, escala, raio) {
  const h = tamanho * escala;
  const w = (h * 138) / 148;
  const x = (tamanho - w) / 2;
  const y = (tamanho - h) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamanho}" height="${tamanho}" viewBox="0 0 ${tamanho} ${tamanho}">
  <rect width="${tamanho}" height="${tamanho}" rx="${raio}" fill="#3F4E41"/>
  <g fill="#D18A5C" transform="translate(${x} ${y}) scale(${h / 148})">${MONOGRAMA}</g>
</svg>`;
}

await sharp(Buffer.from(svg(192, 0.56, 0))).png().toFile(caminho("public/icons/icon-192.png"));
await sharp(Buffer.from(svg(512, 0.56, 0))).png().toFile(caminho("public/icons/icon-512.png"));
// Maskable: o sistema recorta em círculo/forma própria; o desenho fica dentro da zona segura (80%).
await sharp(Buffer.from(svg(512, 0.44, 0))).png().toFile(caminho("public/icons/maskable-512.png"));
await sharp(Buffer.from(svg(180, 0.56, 0))).png().toFile(caminho("app/apple-icon.png"));
writeFileSync(caminho("app/icon.svg"), svg(64, 0.62, 14));
console.log("ícones gerados");
