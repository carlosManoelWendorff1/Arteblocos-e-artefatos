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
export const TAG_CATALOGO = "catalogo";

export async function listarCategorias() {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("days");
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
  cacheLife("days");
  return buscarProdutosPublicos(createPublicSupabase(), opts);
}

export async function obterProdutoPublico(slug: string) {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("days");
  return buscarProdutoPublico(createPublicSupabase(), slug);
}

export async function listarPerguntas() {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("days");
  return buscarPerguntas(createPublicSupabase());
}

export async function obterEmpresa() {
  "use cache";
  cacheTag(TAG_CATALOGO);
  cacheLife("days");
  return buscarEmpresa(createPublicSupabase());
}

export { urlFoto } from "@/lib/fotos";
