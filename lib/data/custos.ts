import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { custoPorUnidadeUso } from "@/lib/custos/calculo";
import type { Insumo, PrecoAnterior, Traco, TracoItem, UnidadeUso } from "@/lib/types";

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

export type InsumoComUso = Insumo & { unidade_uso: { nome: string; volume_litros: number | null }; custo_uso: number };
export type InsumoDetalhe = InsumoComUso & { historico: PrecoAnterior[] };
export type TracoComCusto = Traco & { custo_betonada: number; massa_aproveitada_kg: number; custo_por_kg: number };

const COLUNAS_INSUMO = "id, nome, unidade_compra, preco_compra, unidade_uso_id, fator_conversao, ativo, unidades_uso(nome, volume_litros)";
const COLUNAS_TRACO = "id, nome, rendimento_kg, perda_percentual, outros_custos, outros_descricao, ativo";

type LinhaInsumo = Omit<Insumo, "preco_compra" | "fator_conversao"> & {
  preco_compra: unknown;
  fator_conversao: unknown;
  unidades_uso: { nome: string; volume_litros: unknown } | null;
};

function normalizarInsumo(l: LinhaInsumo): InsumoComUso {
  const { unidades_uso, ...resto } = l;
  const preco = Number(l.preco_compra);
  const fator = Number(l.fator_conversao);
  return {
    ...resto,
    preco_compra: preco,
    fator_conversao: fator,
    unidade_uso: { nome: unidades_uso?.nome ?? "", volume_litros: num(unidades_uso?.volume_litros) },
    custo_uso: custoPorUnidadeUso(preco, fator) ?? 0,
  };
}

function normalizarTraco(l: Record<string, unknown>): Traco {
  return {
    id: l.id as string,
    nome: l.nome as string,
    rendimento_kg: Number(l.rendimento_kg),
    perda_percentual: Number(l.perda_percentual),
    outros_custos: Number(l.outros_custos),
    outros_descricao: (l.outros_descricao as string | null) ?? null,
    ativo: l.ativo as boolean,
  };
}

export async function buscarUnidades(db: SupabaseClient, { ativas = false }: { ativas?: boolean } = {}): Promise<UnidadeUso[]> {
  let q = db.from("unidades_uso").select("id, nome, volume_litros, ativo, ordem").order("ordem").order("nome");
  if (ativas) q = q.eq("ativo", true);
  const { data, error } = await q;
  if (error) throw new Error(`Não foi possível ler as unidades: ${error.message}`);
  return (data ?? []).map((u) => ({ ...u, volume_litros: num(u.volume_litros) })) as UnidadeUso[];
}

export async function buscarInsumos(db: SupabaseClient, { ativos = false }: { ativos?: boolean } = {}): Promise<InsumoComUso[]> {
  let q = db.from("insumos").select(COLUNAS_INSUMO).order("nome");
  if (ativos) q = q.eq("ativo", true);
  const { data, error } = await q;
  if (error) throw new Error(`Não foi possível ler os insumos: ${error.message}`);
  return ((data ?? []) as unknown as LinhaInsumo[]).map(normalizarInsumo);
}

export async function buscarInsumo(db: SupabaseClient, id: string): Promise<InsumoDetalhe | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [{ data, error }, hist] = await Promise.all([
    db.from("insumos").select(COLUNAS_INSUMO).eq("id", id).maybeSingle(),
    db.from("insumo_precos_historico").select("preco, valido_ate").eq("insumo_id", id).order("valido_ate", { ascending: false }),
  ]);
  if (error || hist.error) throw new Error("Não foi possível ler o insumo", { cause: error || hist.error });
  if (!data) return null;
  return {
    ...normalizarInsumo(data as unknown as LinhaInsumo),
    historico: (hist.data ?? []).map((h) => ({ preco: Number(h.preco), valido_ate: h.valido_ate as string })),
  };
}

export async function buscarTracos(db: SupabaseClient): Promise<TracoComCusto[]> {
  const [tracos, custos] = await Promise.all([
    db.from("tracos").select(COLUNAS_TRACO).order("nome"),
    db.from("custo_tracos").select("traco_id, custo_betonada, massa_aproveitada_kg, custo_por_kg"),
  ]);
  if (tracos.error || custos.error) throw new Error("Não foi possível ler os traços", { cause: tracos.error || custos.error });
  const porId = new Map((custos.data ?? []).map((c) => [c.traco_id as string, c]));
  return (tracos.data ?? []).map((t) => {
    const c = porId.get(t.id as string);
    return {
      ...normalizarTraco(t),
      custo_betonada: Number(c?.custo_betonada ?? 0),
      massa_aproveitada_kg: Number(c?.massa_aproveitada_kg ?? 0),
      custo_por_kg: Number(c?.custo_por_kg ?? 0),
    };
  });
}

export type ProdutoDoTraco = { id: string; nome: string; preco_sugerido: number | null; custo_por_peca: number | null };
export type TracoDetalhe = TracoComCusto & { itens: { insumo_id: string; quantidade: number }[]; produtos: ProdutoDoTraco[] };
/** Produto com a massa de uma peça (massa por peça, ou o peso), para o assistente de rendimento. */
export type ProdutoMassa = { id: string; nome: string; kg: number | null };

export async function buscarTraco(db: SupabaseClient, id: string): Promise<TracoDetalhe | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [traco, custo, itens, produtos] = await Promise.all([
    db.from("tracos").select(COLUNAS_TRACO).eq("id", id).maybeSingle(),
    db.from("custo_tracos").select("custo_betonada, massa_aproveitada_kg, custo_por_kg").eq("traco_id", id).maybeSingle(),
    db.from("traco_itens").select("insumo_id, quantidade").eq("traco_id", id),
    db.from("produtos").select("id, nome, preco_sugerido").eq("traco_id", id).order("nome"),
  ]);
  if (traco.error || custo.error || itens.error || produtos.error) throw new Error("Não foi possível ler o traço", { cause: traco.error || custo.error || itens.error || produtos.error });
  if (!traco.data) return null;
  const ids = (produtos.data ?? []).map((p) => p.id as string);
  const custos = ids.length ? await db.from("custo_produtos").select("produto_id, custo_por_peca").in("produto_id", ids) : { data: [], error: null };
  if (custos.error) throw new Error("Não foi possível ler os custos", { cause: custos.error });
  const custoDe = new Map((custos.data ?? []).map((c) => [c.produto_id as string, num(c.custo_por_peca)]));
  return {
    ...normalizarTraco(traco.data),
    custo_betonada: Number(custo.data?.custo_betonada ?? 0),
    massa_aproveitada_kg: Number(custo.data?.massa_aproveitada_kg ?? 0),
    custo_por_kg: Number(custo.data?.custo_por_kg ?? 0),
    itens: (itens.data ?? []).map((i) => ({ insumo_id: i.insumo_id as string, quantidade: Number(i.quantidade) })),
    produtos: (produtos.data ?? []).map((p) => ({
      id: p.id as string,
      nome: p.nome as string,
      preco_sugerido: num(p.preco_sugerido),
      custo_por_peca: custoDe.get(p.id as string) ?? null,
    })),
  };
}

export async function buscarProdutosMassa(db: SupabaseClient): Promise<ProdutoMassa[]> {
  const { data, error } = await db.from("produtos").select("id, nome, peso_kg, kg_massa_por_peca").order("nome");
  if (error) throw new Error(`Não foi possível ler os produtos: ${error.message}`);
  return (data ?? []).map((p) => ({ id: p.id as string, nome: p.nome as string, kg: num(p.kg_massa_por_peca) ?? num(p.peso_kg) }));
}

export async function buscarItensPorPeca(db: SupabaseClient, produtoId: string): Promise<TracoItem[]> {
  const { data, error } = await db.from("produto_itens_por_peca").select("insumo_id, quantidade").eq("produto_id", produtoId);
  if (error) throw new Error(`Não foi possível ler os itens por peça: ${error.message}`);
  return (data ?? []).map((i) => ({ insumo_id: i.insumo_id as string, quantidade: Number(i.quantidade) }));
}

export type MargemProduto = { id: string; nome: string; preco_sugerido: number | null; custo_por_peca: number | null; traco_nome: string | null };

export async function buscarMargens(db: SupabaseClient): Promise<MargemProduto[]> {
  const [produtos, custos] = await Promise.all([
    db.from("produtos").select("id, nome, preco_sugerido, tracos(nome)").order("nome"),
    db.from("custo_produtos").select("produto_id, custo_por_peca"),
  ]);
  if (produtos.error || custos.error) throw new Error("Não foi possível ler as margens", { cause: produtos.error || custos.error });
  const custo = new Map((custos.data ?? []).map((c) => [c.produto_id as string, num(c.custo_por_peca)]));
  return (produtos.data ?? []).map((p) => {
    const traco = p.tracos as unknown as { nome: string } | null;
    return {
      id: p.id as string,
      nome: p.nome as string,
      preco_sugerido: num(p.preco_sugerido),
      custo_por_peca: custo.get(p.id as string) ?? null,
      traco_nome: traco?.nome ?? null,
    };
  });
}

export type InfoTraco = { tracoId: string; tracoNome: string; kgPorPeca: number; massaKg: number };

/** Produtos com traço e massa conhecidos, para sugerir quantas peças uma betonada rende. */
export async function buscarInfoTraco(db: SupabaseClient): Promise<Record<string, InfoTraco>> {
  const [produtos, custos] = await Promise.all([
    db.from("produtos").select("id, peso_kg, kg_massa_por_peca, traco_id, tracos(nome)").not("traco_id", "is", null),
    db.from("custo_tracos").select("traco_id, massa_aproveitada_kg"),
  ]);
  if (produtos.error || custos.error) throw new Error("Não foi possível ler os traços dos produtos", { cause: produtos.error || custos.error });
  const massa = new Map((custos.data ?? []).map((c) => [c.traco_id as string, num(c.massa_aproveitada_kg)]));
  const info: Record<string, InfoTraco> = {};
  for (const p of produtos.data ?? []) {
    const kg = num(p.kg_massa_por_peca) ?? num(p.peso_kg);
    const m = massa.get(p.traco_id as string);
    const traco = p.tracos as unknown as { nome: string } | null;
    if (kg && kg > 0 && m && m > 0 && traco) info[p.id as string] = { tracoId: p.traco_id as string, tracoNome: traco.nome, kgPorPeca: kg, massaKg: m };
  }
  return info;
}
