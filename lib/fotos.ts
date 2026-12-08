/** URL pública de uma foto no bucket (o bucket é público; só a gravação é protegida). */
export function urlFoto(caminho: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/fotos-produtos/${caminho.split("/").map(encodeURIComponent).join("/")}`;
}

export const ROTULO_TIPO_FOTO = { estudio: "Estúdio", ambiente: "Instalada", medidas: "Medidas" } as const;
