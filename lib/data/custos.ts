import type { SupabaseClient } from "@supabase/supabase-js";
import { custoPorUnidadeUso } from "@/lib/custos/calculo";
import type { Insumo, PrecoAnterior, Traco, UnidadeUso } from "@/lib/types";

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
  if (error || hist.error) throw new Error("Não foi possível ler o insumo");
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
  if (tracos.error || custos.error) throw new Error("Não foi possível ler os traços");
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
