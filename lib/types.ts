export type Categoria = { id: string; nome: string; slug: string; ordem: number; descricao?: string | null };

export type PerguntaFrequente = { id: string; pergunta: string; resposta: string; ordem: number };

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
  /** História da família, na página Sobre. Vazio = texto padrão. */
  sobre: string | null;
  /** Quem fez o site, no rodapé. Sem nome, o crédito não aparece. */
  credito_nome: string | null;
  credito_link: string | null;
  /** Caminho do logo no bucket fotos-produtos. */
  credito_logo: string | null;
};

/** Produto completo, como o admin vê (inclui preço e estoque mínimo). */
export type ProdutoAdmin = Omit<ProdutoPublico, "fotoPrincipal"> & {
  visivel_site: boolean;
  preco_sugerido: number | null;
  estoque_minimo: number;
  categoria_nome: string | null;
  fotoPrincipal: FotoProduto | null;
  traco_id: string | null;
  kg_massa_por_peca: number | null;
  custo_manual: number | null;
};

/** Unidade em que o insumo é usado na massa (balde, saco…); com litros quando dá para converter de m³. */
export type UnidadeUso = { id: string; nome: string; volume_litros: number | null; ativo: boolean; ordem: number };

export type UnidadeCompra = "m³" | "saco" | "kg" | "litro" | "metro" | "unidade";

export type Insumo = {
  id: string;
  nome: string;
  unidade_compra: UnidadeCompra;
  preco_compra: number;
  unidade_uso_id: string;
  fator_conversao: number;
  ativo: boolean;
};

export type PrecoAnterior = { preco: number; valido_ate: string };

export type Traco = {
  id: string;
  nome: string;
  rendimento_kg: number;
  perda_percentual: number;
  outros_custos: number;
  outros_descricao: string | null;
  ativo: boolean;
};

export type TracoItem = { insumo_id: string; quantidade: number };

export type CustoProduto = { produto_id: string; custo_por_peca: number | null };

export type TipoMovimento = "producao" | "venda" | "ajuste" | "cancelamento";

export type Cliente = {
  id: string;
  nome: string;
  telefone: string | null;
  cpf_cnpj: string | null;
  /** Só os 8 números. */
  cep: string | null;
  endereco: string | null;
  observacao: string | null;
  criado_em: string;
  atualizado_em: string;
};

export type FormaPagamento = { id: string; nome: string; ativo: boolean; ordem: number };
export type ContaRecebimento = { id: string; nome: string; ativo: boolean; ordem: number };

export type Venda = {
  id: string;
  data: string;
  cliente_id: string | null;
  total_produtos: number;
  frete_cobrado: boolean;
  frete_valor: number;
  total: number;
  forma_pagamento_id: string | null;
  parcelas: number;
  valor_pago: number;
  conta_id: string | null;
  pago: boolean;
  nota_emitida: boolean;
  nota_pdf_caminho: string | null;
  entregue: boolean;
  observacao: string | null;
  cancelada: boolean;
  cancelada_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

export type VendaItem = {
  id: string;
  venda_id: string;
  produto_id: string;
  quantidade: number;
  valor_unitario: number;
  custo_unitario_snapshot: number | null;
};

export type MovimentoEstoque = {
  id: string;
  produto_id: string;
  tipo: TipoMovimento;
  quantidade: number;
  producao_id: string | null;
  venda_id: string | null;
  motivo: string | null;
  data: string;
  criado_em: string;
};

export type EstoqueProduto = {
  produto_id: string;
  nome: string;
  slug: string;
  estoque_minimo: number;
  visivel_site: boolean;
  quantidade: number;
};
