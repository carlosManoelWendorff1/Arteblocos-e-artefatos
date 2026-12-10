import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FreteTipo, StatusProposta } from "@/lib/propostas/calculo";
import type { Cliente, FotoProduto } from "@/lib/types";
import { escolherFotoPrincipal } from "./consultas-catalogo";
import { COLUNAS_FOTO, falhou } from "./comum";
import { lerTudo } from "./paginar";

export type PropostaLista = {
  id: string;
  numero: string;
  data: string;
  validade: string;
  total: number;
  status: StatusProposta;
  venda_id: string | null;
  cliente_nome: string | null;
};

export type ItemProposta = {
  produto_id: string;
  nome: string;
  quantidade: number;
  valor_unitario: number;
  comprimento_cm: number | null;
  largura_cm: number | null;
  altura_cm: number | null;
  /** Foto de estúdio (ou a principal, se não houver de estúdio). */
  foto: string | null;
};

export type PropostaDetalhe = Omit<PropostaLista, "cliente_nome"> & {
  cliente: Cliente | null;
  frete_tipo: FreteTipo;
  frete_valor: number;
  total_produtos: number;
  entrega_texto: string | null;
  pagamento_texto: string | null;
  texto_explicativo: string | null;
  observacao: string | null;
  atualizado_em: string;
  itens: ItemProposta[];
};

const COLUNAS_LISTA = "id, numero, data, validade, total, status, venda_id, clientes(nome)";

export async function buscarPropostas(db: SupabaseClient, { clienteId }: { clienteId?: string } = {}): Promise<PropostaLista[]> {
  const data = await lerTudo((de, ate) => {
    let q = db.from("propostas").select(COLUNAS_LISTA).order("data", { ascending: false }).order("numero", { ascending: false });
    if (clienteId) q = q.eq("cliente_id", clienteId);
    return q.range(de, ate);
  }, "as propostas");
  type Linha = Omit<PropostaLista, "cliente_nome"> & { clientes: { nome: string } | null };
  return (data as unknown as Linha[]).map(({ clientes, ...p }) => ({ ...p, total: Number(p.total), cliente_nome: clientes?.nome ?? null }));
}

export async function buscarProposta(db: SupabaseClient, id: string): Promise<PropostaDetalhe | null> {
  const { data, error } = await db
    .from("propostas")
    .select(
      "id, numero, data, validade, total, total_produtos, status, venda_id, frete_tipo, frete_valor, entrega_texto, pagamento_texto, texto_explicativo, observacao, atualizado_em, clientes(id, nome, telefone, cpf_cnpj, cep, endereco, observacao, criado_em, atualizado_em), proposta_itens(produto_id, quantidade, valor_unitario, ordem, produtos(nome, comprimento_cm, largura_cm, altura_cm))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error?.code === "22P02") return null;
  falhou(error, "a proposta");
  if (!data) return null;

  type ItemLinha = { produto_id: string; quantidade: number; valor_unitario: number; ordem: number; produtos: { nome: string; comprimento_cm: number | null; largura_cm: number | null; altura_cm: number | null } | null };
  type Linha = Omit<PropostaDetalhe, "cliente" | "itens"> & { clientes: Cliente | null; proposta_itens: ItemLinha[] };
  const { clientes, proposta_itens, ...p } = data as unknown as Linha;

  const ids = proposta_itens.map((i) => i.produto_id);
  const { data: fotos, error: e2 } = ids.length ? await db.from("produto_fotos").select(COLUNAS_FOTO).in("produto_id", ids) : { data: [], error: null };
  falhou(e2, "as fotos");
  const fotoDe = (produtoId: string) => {
    const doProduto = ((fotos ?? []) as FotoProduto[]).filter((f) => f.produto_id === produtoId);
    return (escolherFotoPrincipal(doProduto.filter((f) => f.tipo === "estudio")) ?? escolherFotoPrincipal(doProduto))?.caminho ?? null;
  };
  const num = (v: unknown) => (v == null ? null : Number(v));

  return {
    ...p,
    total: Number(p.total),
    total_produtos: Number(p.total_produtos),
    frete_valor: Number(p.frete_valor),
    cliente: clientes,
    itens: [...proposta_itens]
      .sort((a, b) => a.ordem - b.ordem)
      .map((i) => ({
        produto_id: i.produto_id,
        nome: i.produtos?.nome ?? "Produto removido",
        quantidade: i.quantidade,
        valor_unitario: Number(i.valor_unitario),
        comprimento_cm: num(i.produtos?.comprimento_cm),
        largura_cm: num(i.produtos?.largura_cm),
        altura_cm: num(i.produtos?.altura_cm),
        foto: fotoDe(i.produto_id),
      })),
  };
}

export type PadroesProposta = {
  validadeDias: number;
  textoPadrao: string;
  entrega: string;
  pagamento: string;
  observacao: string;
  /** Pedido dos dados para a nota fiscal, no PDF. */
  notaTexto: string;
  /** Frase do "De acordo", no PDF. */
  acordoTexto: string;
};

export async function buscarPadroesProposta(db: SupabaseClient): Promise<PadroesProposta> {
  const { data, error } = await db
    .from("config_empresa")
    .select("proposta_validade_dias, proposta_texto_padrao, proposta_entrega_padrao, proposta_pagamento_padrao, proposta_observacao_padrao, proposta_nota_texto, proposta_acordo_texto")
    .limit(1)
    .maybeSingle();
  falhou(error, "os padrões da proposta");
  return {
    validadeDias: data?.proposta_validade_dias ?? 15,
    textoPadrao: data?.proposta_texto_padrao ?? "",
    entrega: data?.proposta_entrega_padrao ?? "",
    pagamento: data?.proposta_pagamento_padrao ?? "",
    observacao: data?.proposta_observacao_padrao ?? "",
    notaTexto: data?.proposta_nota_texto ?? "",
    acordoTexto: data?.proposta_acordo_texto ?? "",
  };
}
