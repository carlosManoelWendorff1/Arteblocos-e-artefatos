import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Categoria, FotoProduto, ProdutoAdmin } from "@/lib/types";
import { escolherFotoPrincipal, ordenarFotos } from "./consultas-catalogo";

const COLUNAS =
  "id, nome, slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm, tamanho, peso_kg, destaque, visivel_site, preco_sugerido, estoque_minimo, traco_id, kg_massa_por_peca, custo_manual, categorias(nome)";
const COLUNAS_FOTO = "id, produto_id, caminho, tipo, ordem, largura, altura";

type Linha = Omit<ProdutoAdmin, "categoria_nome" | "fotoPrincipal"> & { categorias: { nome: string } | null };

const montar = (l: Linha, fotos: FotoProduto[]): ProdutoAdmin => {
  const { categorias, ...resto } = l;
  return { ...resto, categoria_nome: categorias?.nome ?? null, fotoPrincipal: escolherFotoPrincipal(fotos) };
};

export async function listarProdutosAdmin(busca?: string): Promise<ProdutoAdmin[]> {
  const db = await createServerSupabase();
  let q = db.from("produtos").select(COLUNAS).order("nome").order("criado_em").order("id");
  const termo = busca?.trim().replace(/[%_,()]/g, " ");
  if (termo) q = q.ilike("nome", `%${termo}%`);
  const { data, error } = await q;
  if (error) throw new Error(`Não foi possível ler os produtos: ${error.message}`);
  const linhas = (data ?? []) as unknown as Linha[];
  if (linhas.length === 0) return [];
  const { data: fotos, error: e2 } = await db.from("produto_fotos").select(COLUNAS_FOTO).in("produto_id", linhas.map((l) => l.id));
  if (e2) throw new Error(`Não foi possível ler as fotos: ${e2.message}`);
  return linhas.map((l) => montar(l, ((fotos ?? []) as FotoProduto[]).filter((f) => f.produto_id === l.id)));
}

export async function obterProdutoAdmin(id: string): Promise<(ProdutoAdmin & { fotos: FotoProduto[] }) | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createServerSupabase();
  const { data, error } = await db.from("produtos").select(COLUNAS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Não foi possível ler o produto: ${error.message}`);
  if (!data) return null;
  const { data: fotos, error: e2 } = await db.from("produto_fotos").select(COLUNAS_FOTO).eq("produto_id", id);
  if (e2) throw new Error(`Não foi possível ler as fotos: ${e2.message}`);
  const ordenadas = ordenarFotos((fotos ?? []) as FotoProduto[]);
  return { ...montar(data as unknown as Linha, ordenadas), fotos: ordenadas };
}

export async function listarCategoriasAdmin(): Promise<Categoria[]> {
  const db = await createServerSupabase();
  const { data, error } = await db.from("categorias").select("id, nome, slug, ordem").order("ordem").order("nome");
  if (error) throw new Error(`Não foi possível ler as categorias: ${error.message}`);
  return (data ?? []) as Categoria[];
}
