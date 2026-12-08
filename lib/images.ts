export const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPT = TIPOS_ACEITOS.join(",");

export function tipoAceito(mime: string): boolean {
  return (TIPOS_ACEITOS as readonly string[]).includes(mime);
}

/** Tamanho final: o lado maior fica com no máximo `max` px. Nunca amplia. */
export function dimensoesAlvo(w: number, h: number, max = 1600): { w: number; h: number } {
  const escala = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * escala), h: Math.round(h * escala) };
}

/** PNG e WebP viram WebP (mantém o fundo transparente das fotos de estúdio); JPEG continua JPEG. */
export function formatoSaida(mime: string): "image/webp" | "image/jpeg" {
  return mime === "image/jpeg" ? "image/jpeg" : "image/webp";
}

export function extensao(mime: string): string {
  return mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : "webp";
}

/** Reduz e recomprime a foto no próprio celular antes de enviar (fotos de 5 MB viram ~300 KB). */
export async function comprimirNoNavegador(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { w, h } = dimensoesAlvo(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu preparar a foto.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, formatoSaida(file.type), 0.82));
  // Alguns navegadores antigos não geram WebP e devolvem PNG; o tipo real do blob decide a extensão.
  if (!blob) throw new Error("Não foi possível preparar a foto.");
  return { blob, w, h };
}
