import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicSupabase } from "@/lib/supabase/server";
import {
  buscarCategorias,
  buscarEmpresa,
  buscarPerguntas,
  buscarProdutoPublico,
  buscarProdutosPublicos,
} from "./consultas-catalogo";

/** Tag única do catálogo: toda gravação no admin chama updateTag(TAG_CATALOGO). */
// Gravações pelo app renovam na hora (updateTag). Edições fora do app (painel do Supabase,
// migração) aparecem em até 1 hora, pelo cacheLife("hours").
export const TAG_CATALOGO = "catalogo";

export async function listarCategorias() {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("hours");
  return buscarCategorias(createPublicSupabase());
}

export async function listarProdutosPublicos(opts: {
  categoriaSlug?: string;
  destaque?: boolean;
  limite?: number;
  excetoSlug?: string;
} = {}) {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("hours");
  return buscarProdutosPublicos(createPublicSupabase(), opts);
}

export async function obterProdutoPublico(slug: string) {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("hours");
  return buscarProdutoPublico(createPublicSupabase(), slug);
}

export async function listarPerguntas() {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("hours");
  return buscarPerguntas(createPublicSupabase());
}

export async function obterEmpresa() {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("hours");
  return buscarEmpresa(createPublicSupabase());
}

export { urlFoto } from "@/lib/fotos";
