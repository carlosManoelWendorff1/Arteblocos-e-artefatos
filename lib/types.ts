export type Categoria = { id: string; nome: string; slug: string; ordem: number };

export type TipoFoto = "estudio" | "ambiente" | "medidas";

export type FotoProduto = {
  id: string;
  produto_id: string;
  caminho: string;
  tipo: TipoFoto;
  ordem: number;
  largura: number | null;
  altura: number | null;
};

/** O que o visitante pode ver de um produto: nunca preço nem estoque. */
export type ProdutoPublico = {
  id: string;
  nome: string;
  slug: string;
  categoria_id: string | null;
  descricao: string;
  comprimento_cm: number | null;
  largura_cm: number | null;
  altura_cm: number | null;
  tamanho: string | null;
  peso_kg: number | null;
  destaque: boolean;
  fotoPrincipal: FotoProduto | null;
};

export type ProdutoPublicoDetalhe = ProdutoPublico & { fotos: FotoProduto[]; categoria: Categoria | null };

export type EmpresaConfig = {
  whatsapp: string;
  whatsapp_nome: string | null;
  whatsapp_2: string | null;
  whatsapp_2_nome: string | null;
  mensagem_base: string;
  email: string | null;
  instagram: string | null;
  facebook: string | null;
  endereco: string | null;
  cnpj: string | null;
};

/** Produto completo, como o admin vê (inclui preço e estoque mínimo). */
export type ProdutoAdmin = Omit<ProdutoPublico, "fotoPrincipal"> & {
  visivel_site: boolean;
  preco_sugerido: number | null;
  estoque_minimo: number;
  categoria_nome: string | null;
  fotoPrincipal: FotoProduto | null;
};
