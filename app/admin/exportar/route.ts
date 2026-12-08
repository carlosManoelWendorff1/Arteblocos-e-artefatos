import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buscarInsumos, buscarMargens, buscarTracos } from "@/lib/data/custos";
import { hojeSP } from "@/lib/datas";
import { situacaoEquipe } from "@/lib/supabase/equipe";
import { rotuloMovimento } from "@/lib/estoque";
import { type DadosPlanilha, montarPlanilha } from "@/lib/exportar/planilha";
import { createServerSupabase } from "@/lib/supabase/server";
import type { TipoMovimento } from "@/lib/types";

/** Lê todas as linhas, de 1000 em 1000 (limite do PostgREST). */
async function tudo<T>(db: SupabaseClient, tabela: string, colunas: string, ordem: string): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await db.from(tabela).select(colunas).order(ordem).order("id").range(de, de + 999);
    if (error) throw new Error(`Não foi possível ler ${tabela}: ${error.message}`);
    linhas.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return linhas;
  }
}

type Nome = { nome: string } | null;

export async function GET() {
  const db = await createServerSupabase();
  const { data: auth } = await db.auth.getClaims();
  if (!auth?.claims) return new NextResponse("Entre no sistema para baixar a planilha.", { status: 401 });
  const situacao = await situacaoEquipe(db);
  if (situacao === "erro") return new NextResponse("Não foi possível conferir o acesso agora. Tente de novo.", { status: 503 });
  if (situacao === "fora") return new NextResponse("Esta conta não tem acesso à planilha.", { status: 403 });

  const [vendas, itens, clientes, produtos, estoque, movimentos, insumos, tracos, margens] = await Promise.all([
    tudo<{
      id: string; data: string; total_produtos: number; frete_valor: number; total: number; parcelas: number; valor_pago: number;
      pago: boolean; nota_emitida: boolean; entregue: boolean; cancelada: boolean; observacao: string | null;
      clientes: Nome; formas_pagamento: Nome; contas_recebimento: Nome;
    }>(
      db,
      "vendas",
      "id, data, total_produtos, frete_valor, total, parcelas, valor_pago, pago, nota_emitida, entregue, cancelada, observacao, clientes(nome), formas_pagamento(nome), contas_recebimento(nome)",
      "data",
    ),
    tudo<{
      venda_id: string; quantidade: number; valor_unitario: number; custo_unitario_snapshot: number | null; produtos: Nome; vendas: { data: string } | null;
    }>(
      db,
      "venda_itens",
      "id, venda_id, quantidade, valor_unitario, custo_unitario_snapshot, produtos(nome), vendas(data)",
      "venda_id",
    ),
    tudo<DadosPlanilha["clientes"][number]>(db, "clientes", "id, nome, telefone, cpf_cnpj, endereco, observacao", "nome"),
    tudo<{ id: string; nome: string; preco_sugerido: number | null; estoque_minimo: number; visivel_site: boolean; categorias: Nome }>(
      db,
      "produtos",
      "id, nome, preco_sugerido, estoque_minimo, visivel_site, categorias(nome)",
      "nome",
    ),
    db.from("estoque_atual").select("nome, quantidade, estoque_minimo").order("nome"),
    tudo<{ data: string; tipo: TipoMovimento; quantidade: number; motivo: string | null; produtos: Nome }>(
      db,
      "movimentos_estoque",
      "id, data, tipo, quantidade, motivo, produtos(nome)",
      "data",
    ),
    buscarInsumos(db),
    buscarTracos(db),
    buscarMargens(db),
  ]);
  if (estoque.error) throw new Error(`Não foi possível ler o estoque: ${estoque.error.message}`);

  const porProduto = new Map(margens.map((m) => [m.id, m]));
  const custoDe = (id: string) => ({ traco: porProduto.get(id)?.traco_nome ?? null, custo_por_peca: porProduto.get(id)?.custo_por_peca ?? null });

  const buffer = await montarPlanilha({
    vendas: vendas.map((v) => ({
      id: v.id,
      data: v.data,
      cliente: v.clientes?.nome ?? null,
      total_produtos: Number(v.total_produtos),
      frete_valor: Number(v.frete_valor),
      total: Number(v.total),
      forma: v.formas_pagamento?.nome ?? null,
      parcelas: v.parcelas,
      valor_pago: Number(v.valor_pago),
      conta: v.contas_recebimento?.nome ?? null,
      pago: v.pago,
      nota_emitida: v.nota_emitida,
      entregue: v.entregue,
      cancelada: v.cancelada,
      observacao: v.observacao,
    })),
    itens: itens.map((i) => ({
      venda_id: i.venda_id,
      data: i.vendas?.data ?? "",
      produto: i.produtos?.nome ?? "",
      quantidade: i.quantidade,
      valor_unitario: Number(i.valor_unitario),
      custo_unitario: i.custo_unitario_snapshot == null ? null : Number(i.custo_unitario_snapshot),
    })),
    clientes: clientes.map(({ nome, telefone, cpf_cnpj, endereco, observacao }) => ({ nome, telefone, cpf_cnpj, endereco, observacao })),
    produtos: produtos.map((p) => ({
      ...custoDe(p.id),
      nome: p.nome,
      categoria: p.categorias?.nome ?? null,
      preco_sugerido: p.preco_sugerido == null ? null : Number(p.preco_sugerido),
      estoque_minimo: p.estoque_minimo,
      visivel_site: p.visivel_site,
    })),
    estoque: (estoque.data ?? []).map((e) => ({ nome: e.nome, quantidade: Number(e.quantidade), estoque_minimo: e.estoque_minimo })),
    movimentos: movimentos.map((m) => ({
      data: m.data,
      produto: m.produtos?.nome ?? "",
      tipo: rotuloMovimento(m),
      quantidade: m.quantidade,
      motivo: m.motivo,
    })),
    insumos: insumos.map((i) => ({
      nome: i.nome,
      unidade_compra: i.unidade_compra,
      preco_compra: i.preco_compra,
      unidade_uso: i.unidade_uso.nome,
      fator_conversao: i.fator_conversao,
      custo_uso: i.custo_uso,
      ativo: i.ativo,
    })),
    tracos: tracos.map((t) => ({
      nome: t.nome,
      rendimento_kg: t.rendimento_kg,
      perda_percentual: t.perda_percentual,
      outros_custos: t.outros_custos,
      custo_por_kg: t.custo_por_kg,
    })),
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="arteblocos-${hojeSP()}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
