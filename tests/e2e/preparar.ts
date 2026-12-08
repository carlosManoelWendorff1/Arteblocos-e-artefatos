import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

/** Gera tests/e2e/fixtures/grande.jpg (> 4 MB, parecido com uma foto de celular). Não vai para o git. */
export default async function preparar() {
  const destino = path.join(__dirname, "fixtures", "grande.jpg");
  if (existsSync(destino)) return;
  const w = 6000;
  const h = 4500;
  const px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const grao = (Math.random() - 0.5) * 24;
      px[i] = Math.max(0, Math.min(255, 120 + (x / w) * 90 + grao));
      px[i + 1] = Math.max(0, Math.min(255, 110 + (y / h) * 60 + grao));
      px[i + 2] = Math.max(0, Math.min(255, 90 + grao));
    }
  }
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 98 }).toFile(destino);
}
