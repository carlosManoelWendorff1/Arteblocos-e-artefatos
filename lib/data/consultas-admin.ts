import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cliente, ContaRecebimento, EstoqueProduto, FormaPagamento, FotoProduto, MovimentoEstoque, Venda, VendaItem } from "@/lib/types";
import { aReceber } from "@/lib/vendas/calculo";
import { escolherFotoPrincipal } from "./consultas-catalogo";
import { lerTudo } from "./paginar";

const COLUNAS_CLIENTE = "id, nome, telefone, cpf_cnpj, endereco, observacao, criado_em, atualizado_em";

export type VendaResumo = { id: string; data: string; total: number; cancelada: boolean };
export type ClienteDetalhe = Cliente & { vendas: VendaResumo[] };

function falhou(error: { message: string } | null, oQue: string): void {
  if (error) throw new Error(`Não foi possível ler ${oQue}: ${error.message}`);
}

/** Termo seguro para ilike/or do PostgREST (tira curingas e separadores). */
export function termoBusca(busca?: string): string {
  return (busca ?? "").trim().replace(/[%_,()*]/g, " ").trim();
}

export async function buscarClientes(db: SupabaseClient, busca?: string): Promise<Cliente[]> {
  const termo = termoBusca(busca);
  const digitos = termo.replace(/\D/g, "");
  const consulta = () => {
    const q = db.from("clientes").select(COLUNAS_CLIENTE).order("nome").order("id");
    if (!termo) return q;
    return digitos.length >= 3
      ? q.or(`nome.ilike.%${termo}%,telefone.ilike.%${digitos}%,cpf_cnpj.ilike.%${digitos}%`)
      : q.ilike("nome", `%${termo}%`);
  };
  return (await lerTudo((de, ate) => consulta().range(de, ate), "os clientes")) as Cliente[];
}

export async function buscarCliente(db: SupabaseClient, id: string): Promise<ClienteDetalhe | null> {
  const { data, error } = await db.from("clientes").select(COLUNAS_CLIENTE).eq("id", id).maybeSingle();
  // id que não é uuid vira "não encontrado", não erro.
  if (error?.code === "22P02") return null;
  falhou(error, "o cliente");
  if (!data) return null;
  const vendas = await lerTudo(
    (de, ate) =>
      db
        .from("vendas")
        .select("id, data, total, cancelada")
        .eq("cliente_id", id)
        .order("data", { ascending: false })
        .order("criado_em", { ascending: false })
        .order("id")
        .range(de, ate),
    "as vendas do cliente",
  );
  return {
    ...(data as Cliente),
    vendas: (vendas as VendaResumo[]).map((v) => ({ ...v, total: Number(v.total) })),
  };
}

export type EstoqueComFoto = EstoqueProduto & { fotoPrincipal: FotoProduto | null };

const COLUNAS_FOTO = "id, produto_id, caminho, tipo, ordem, largura, altura";

/** Abaixo do mínimo, ou negativo (vendeu mais do que tinha registrado). */
export function estoqueBaixo(p: Pick<EstoqueProduto, "quantidade" | "estoque_minimo">): boolean {
  return p.quantidade < 0 || p.quantidade < p.estoque_minimo;
}

export async function buscarEstoque(db: SupabaseClient, { soBaixo = false }: { soBaixo?: boolean } = {}): Promise<EstoqueComFoto[]> {
  const data = await lerTudo(
    (de, ate) =>
      db.from("estoque_atual").select("produto_id, nome, slug, estoque_minimo, visivel_site, quantidade").order("nome").order("produto_id").range(de, ate),
    "o estoque",
  );
  let linhas = (data as EstoqueProduto[]).map((l) => ({ ...l, quantidade: Number(l.quantidade) }));
  if (soBaixo) linhas = linhas.filter(estoqueBaixo);
  if (linhas.length === 0) return [];
  const { data: fotos, error: e2 } = await db.from("produto_fotos").select(COLUNAS_FOTO).in("produto_id", linhas.map((l) => l.produto_id));
  falhou(e2, "as fotos");
  return linhas.map((l) => ({
    ...l,
    fotoPrincipal: escolherFotoPrincipal(((fotos ?? []) as FotoProduto[]).filter((f) => f.produto_id === l.produto_id)),
  }));
}

export async function buscarEstoqueProduto(db: SupabaseClient, produtoId: string): Promise<EstoqueProduto | null> {
  const { data, error } = await db
    .from("estoque_atual")
    .select("produto_id, nome, slug, estoque_minimo, visivel_site, quantidade")
    .eq("produto_id", produtoId)
    .maybeSingle();
  if (error?.code === "22P02") return null;
  falhou(error, "o estoque do produto");
  return data ? { ...(data as EstoqueProduto), quantidade: Number(data.quantidade) } : null;
}

export async function buscarMovimentos(db: SupabaseClient, produtoId: string, limite = 50): Promise<MovimentoEstoque[]> {
  const { data, error } = await db
    .from("movimentos_estoque")
    .select("id, produto_id, tipo, quantidade, producao_id, venda_id, motivo, data, criado_em")
    .eq("produto_id", produtoId)
    .order("criado_em", { ascending: false })
    .order("id")
    .limit(limite);
  falhou(error, "o histórico do estoque");
  return (data ?? []) as MovimentoEstoque[];
}

export type ItemVendaDetalhe = VendaItem & { nome: string };
export type VendaDetalhe = Venda & { itens: ItemVendaDetalhe[]; cliente: Cliente | null; forma: string | null; conta: string | null };
export type ProdutoVenda = { id: string; nome: string; preco_sugerido: number | null; fotoPrincipal: FotoProduto | null };
export type OpcoesVenda = { produtos: ProdutoVenda[]; formas: FormaPagamento[]; contas: ContaRecebimento[] };

const COLUNAS_VENDA =
  "id, data, cliente_id, total_produtos, frete_cobrado, frete_valor, total, forma_pagamento_id, parcelas, valor_pago, conta_id, pago, nota_emitida, nota_pdf_caminho, entregue, observacao, cancelada, cancelada_em, criado_em, atualizado_em";
const NUMEROS_VENDA = ["total_produtos", "frete_valor", "total", "valor_pago"] as const;

/** O PostgREST devolve numeric como string; aqui vira number. */
export function normalizarVenda<T extends Partial<Record<(typeof NUMEROS_VENDA)[number], unknown>>>(v: T): T {
  const r = { ...v } as Record<string, unknown>;
  for (const k of NUMEROS_VENDA) if (k in r && r[k] != null) r[k] = Number(r[k]);
  return r as T;
}

export async function buscarVenda(db: SupabaseClient, id: string): Promise<VendaDetalhe | null> {
  const { data, error } = await db
    .from("vendas")
    .select(`${COLUNAS_VENDA}, clientes(${COLUNAS_CLIENTE}), formas_pagamento(nome), contas_recebimento(nome), venda_itens(id, venda_id, produto_id, quantidade, valor_unitario, custo_unitario_snapshot, produtos(nome))`)
    .eq("id", id)
    .maybeSingle();
  if (error?.code === "22P02") return null;
  falhou(error, "a venda");
  if (!data) return null;
  type Linha = Venda & {
    clientes: Cliente | null;
    formas_pagamento: { nome: string } | null;
    contas_recebimento: { nome: string } | null;
    venda_itens: (VendaItem & { produtos: { nome: string } | null })[];
  };
  const { clientes, formas_pagamento, contas_recebimento, venda_itens, ...venda } = data as unknown as Linha;
  return {
    ...normalizarVenda(venda),
    cliente: clientes,
    forma: formas_pagamento?.nome ?? null,
    conta: contas_recebimento?.nome ?? null,
    itens: venda_itens
      .map(({ produtos, ...i }) => ({
        ...i,
        valor_unitario: Number(i.valor_unitario),
        custo_unitario_snapshot: i.custo_unitario_snapshot == null ? null : Number(i.custo_unitario_snapshot),
        nome: produtos?.nome ?? "Produto removido",
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  };
}

export async function buscarOpcoesVenda(db: SupabaseClient): Promise<OpcoesVenda> {
  const [produtos, formas, contas] = await Promise.all([
    db.from("produtos").select("id, nome, preco_sugerido").order("nome").order("id"),
    db.from("formas_pagamento").select("id, nome, ativo, ordem").eq("ativo", true).order("ordem").order("nome"),
    db.from("contas_recebimento").select("id, nome, ativo, ordem").eq("ativo", true).order("ordem").order("nome"),
  ]);
  falhou(produtos.error, "os produtos");
  falhou(formas.error, "as formas de pagamento");
  falhou(contas.error, "as contas");
  const lista = (produtos.data ?? []) as { id: string; nome: string; preco_sugerido: number | null }[];
  const { data: fotos, error } = lista.length
    ? await db.from("produto_fotos").select(COLUNAS_FOTO).in("produto_id", lista.map((p) => p.id))
    : { data: [], error: null };
  falhou(error, "as fotos");
  return {
    produtos: lista.map((p) => ({
      ...p,
      preco_sugerido: p.preco_sugerido == null ? null : Number(p.preco_sugerido),
      fotoPrincipal: escolherFotoPrincipal(((fotos ?? []) as FotoProduto[]).filter((f) => f.produto_id === p.id)),
    })),
    formas: (formas.data ?? []) as FormaPagamento[],
    contas: (contas.data ?? []) as ContaRecebimento[],
  };
}

export type FiltroVendas = "sem-nota" | "nao-entregue" | "a-receber";
export type VendaLista = Pick<
  Venda,
  "id" | "data" | "total" | "valor_pago" | "pago" | "nota_emitida" | "entregue" | "cancelada" | "cliente_id"
> & { cliente_nome: string | null };

/** '2026-12' → ['2026-12-01', '2027-01-01'] (intervalo semiaberto). */
export function intervaloDoMes(mes: string): [string, string] {
  const [a, m] = mes.split("-").map(Number);
  const prox = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  return [`${mes}-01`, `${prox}-01`];
}

export async function buscarVendas(
  db: SupabaseClient,
  { mes, clienteId, filtro, canceladas = false }: { mes?: string; clienteId?: string; filtro?: FiltroVendas; canceladas?: boolean },
): Promise<VendaLista[]> {
  const consulta = (de: number, ate: number) => {
    let q = db
      .from("vendas")
      .select("id, data, total, valor_pago, pago, nota_emitida, entregue, cancelada, cliente_id, clientes(nome)")
      .order("data", { ascending: false })
      .order("criado_em", { ascending: false })
      .order("id");
    if (mes) {
      const [inicio, fim] = intervaloDoMes(mes);
      q = q.gte("data", inicio).lt("data", fim);
    }
    if (!canceladas) q = q.eq("cancelada", false);
    if (clienteId) q = q.eq("cliente_id", clienteId);
    if (filtro === "sem-nota") q = q.eq("nota_emitida", false);
    if (filtro === "nao-entregue") q = q.eq("entregue", false);
    if (filtro === "a-receber") q = q.eq("pago", false);
    return q.range(de, ate);
  };
  const data = await lerTudo(consulta, "as vendas");
  type Linha = Omit<VendaLista, "cliente_nome"> & { clientes: { nome: string } | null };
  const lista = (data as unknown as Linha[]).map(({ clientes, ...v }) => ({
    ...normalizarVenda(v),
    cliente_nome: clientes?.nome ?? null,
  }));
  return filtro === "a-receber" ? lista.filter((v) => v.total - v.valor_pago > 0.004) : lista;
}

export type Pendencias = {
  semNota: number;
  naoEntregue: number;
  aReceber: { quantidade: number; valor: number };
  estoqueBaixo: number;
};

/** O que está faltando, de todas as datas; vendas canceladas não contam. */
export async function contarPendencias(db: SupabaseClient): Promise<Pendencias> {
  const contar = (campo: "nota_emitida" | "entregue") =>
    db.from("vendas").select("id", { count: "exact", head: true }).eq("cancelada", false).eq(campo, false);
  const [semNota, naoEntregue, abertas, estoque] = await Promise.all([
    contar("nota_emitida"),
    contar("entregue"),
    lerTudo(
      (de, ate) => db.from("vendas").select("total, valor_pago").eq("cancelada", false).eq("pago", false).order("id").range(de, ate),
      "as vendas a receber",
    ),
    lerTudo((de, ate) => db.from("estoque_atual").select("quantidade, estoque_minimo").order("produto_id").range(de, ate), "o estoque"),
  ]);
  falhou(semNota.error, "as vendas sem nota");
  falhou(naoEntregue.error, "as vendas não entregues");

  const faltas = abertas
    .map((v) => aReceber({ total: Number(v.total), valorPago: Number(v.valor_pago), pago: false }))
    .filter((f) => f > 0);
  return {
    semNota: semNota.count ?? 0,
    naoEntregue: naoEntregue.count ?? 0,
    aReceber: { quantidade: faltas.length, valor: Math.round(faltas.reduce((s, f) => s + f, 0) * 100) / 100 },
    estoqueBaixo: estoque.filter((e) => estoqueBaixo({ quantidade: Number(e.quantidade), estoque_minimo: e.estoque_minimo })).length,
  };
}
