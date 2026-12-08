import type { SupabaseClient } from "@supabase/supabase-js";
import type { Categoria, EmpresaConfig, FotoProduto, PerguntaFrequente, ProdutoPublico, ProdutoPublicoDetalhe } from "@/lib/types";

const COLUNAS_PRODUTO =
  "id, nome, slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm, tamanho, peso_kg, destaque";
const COLUNAS_FOTO = "id, produto_id, caminho, tipo, ordem, largura, altura";
const ORDEM_TIPO: Record<FotoProduto["tipo"], number> = { estudio: 0, ambiente: 1, medidas: 2 };

type LinhaProduto = Omit<ProdutoPublico, "fotoPrincipal">;

function falhou(error: { message: string } | null, oQue: string): void {
  if (error) throw new Error(`Não foi possível ler ${oQue}: ${error.message}`);
}

/** Estúdio primeiro, depois ambiente e medidas; dentro do tipo, pela ordem escolhida. */
export function ordenarFotos(fotos: FotoProduto[]): FotoProduto[] {
  return [...fotos].sort((a, b) => ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo] || a.ordem - b.ordem);
}

/** A foto do card: a primeira de estúdio; sem estúdio, a primeira que houver. */
export function escolherFotoPrincipal(fotos: FotoProduto[]): FotoProduto | null {
  return ordenarFotos(fotos)[0] ?? null;
}

async function fotosDe(db: SupabaseClient, ids: string[]): Promise<FotoProduto[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db.from("produto_fotos").select(COLUNAS_FOTO).in("produto_id", ids);
  falhou(error, "as fotos");
  return (data ?? []) as FotoProduto[];
}

export async function buscarCategorias(db: SupabaseClient): Promise<Categoria[]> {
  const { data, error } = await db.from("categorias").select("id, nome, slug, ordem, descricao").order("ordem").order("nome");
  falhou(error, "as categorias");
  return (data ?? []) as Categoria[];
}

export async function buscarPerguntas(db: SupabaseClient): Promise<PerguntaFrequente[]> {
  const { data, error } = await db.from("perguntas_frequentes").select("id, pergunta, resposta, ordem").order("ordem").order("criado_em");
  falhou(error, "as perguntas frequentes");
  return (data ?? []) as PerguntaFrequente[];
}

export async function buscarProdutosPublicos(
  db: SupabaseClient,
  opts: { categoriaSlug?: string; destaque?: boolean; limite?: number; excetoSlug?: string } = {},
): Promise<ProdutoPublico[]> {
  let consulta = db
    .from("produtos_publicos")
    .select(COLUNAS_PRODUTO)
    .order("destaque", { ascending: false })
    .order("nome")
    .order("slug"); // desempate estável para nomes iguais

  if (opts.categoriaSlug) {
    const { data: cat, error } = await db.from("categorias").select("id").eq("slug", opts.categoriaSlug).maybeSingle();
    falhou(error, "a categoria");
    if (!cat) return [];
    consulta = consulta.eq("categoria_id", cat.id);
  }
  if (opts.destaque) consulta = consulta.eq("destaque", true);
  if (opts.excetoSlug) consulta = consulta.neq("slug", opts.excetoSlug);
  if (opts.limite) consulta = consulta.limit(opts.limite);

  const { data, error } = await consulta;
  falhou(error, "os produtos");
  const produtos = (data ?? []) as LinhaProduto[];

  const fotos = await fotosDe(db, produtos.map((p) => p.id));
  return produtos.map((p) => ({
    ...p,
    fotoPrincipal: escolherFotoPrincipal(fotos.filter((f) => f.produto_id === p.id)),
  }));
}

export async function buscarProdutoPublico(db: SupabaseClient, slug: string): Promise<ProdutoPublicoDetalhe | null> {
  const { data, error } = await db.from("produtos_publicos").select(COLUNAS_PRODUTO).eq("slug", slug).maybeSingle();
  falhou(error, "o produto");
  if (!data) return null;
  const produto = data as LinhaProduto;

  const [fotos, categoria] = await Promise.all([
    fotosDe(db, [produto.id]).then(ordenarFotos),
    produto.categoria_id
      ? db
          .from("categorias")
          .select("id, nome, slug, ordem")
          .eq("id", produto.categoria_id)
          .maybeSingle()
          .then(({ data: c, error: e }) => {
            falhou(e, "a categoria");
            return (c as Categoria | null) ?? null;
          })
      : Promise.resolve(null),
  ]);

  return { ...produto, fotos, fotoPrincipal: fotos[0] ?? null, categoria };
}

export async function buscarEmpresa(db: SupabaseClient): Promise<EmpresaConfig> {
  const { data, error } = await db
    .from("config_empresa")
    .select("whatsapp, whatsapp_nome, whatsapp_2, whatsapp_2_nome, mensagem_base, email, instagram, facebook, endereco, cnpj, sobre")
    .eq("id", 1)
    .single();
  falhou(error, "os dados da empresa");
  return data as EmpresaConfig;
}
