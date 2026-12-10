import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EntradaRelatorio, VendaRelatorio } from "@/lib/relatorio/mensal";
import { falhou } from "./comum";
import { intervaloDoMes } from "./consultas-admin";
import { lerTudo } from "./paginar";

/** Início do dia em São Paulo, para comparar com colunas timestamptz. */
const inicioSP = (dia: string) => `${dia}T00:00:00-03:00`;

function diaAnterior(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export async function buscarDadosRelatorio(db: SupabaseClient, mes: string): Promise<EntradaRelatorio> {
  const [inicio, fim] = intervaloDoMes(mes);
  const contar = (coluna: "enviada_em" | "aceita_em") =>
    db.from("propostas").select("id", { count: "exact", head: true }).gte(coluna, inicioSP(inicio)).lt(coluna, inicioSP(fim));

  const [vendas, producao, enviadas, aceitas, estoque] = await Promise.all([
    lerTudo(
      (de, ate) =>
        db
          .from("vendas")
          .select("id, total, frete_cobrado, frete_valor, valor_pago, pago, nota_emitida, entregue, formas_pagamento(nome), contas_recebimento(nome), venda_itens(produto_id, quantidade, valor_unitario, custo_unitario_snapshot, produtos(nome))")
          .eq("cancelada", false)
          .gte("data", inicio)
          .lt("data", fim)
          .order("id")
          .range(de, ate),
      "as vendas do mês",
    ),
    lerTudo(
      (de, ate) => db.from("movimentos_estoque").select("id, quantidade, produtos(nome)").eq("tipo", "producao").gte("data", inicio).lt("data", fim).order("id").range(de, ate),
      "a produção do mês",
    ),
    contar("enviada_em"),
    contar("aceita_em"),
    db.rpc("estoque_em", { p_data: diaAnterior(fim) }),
  ]);
  falhou(enviadas.error ?? aceitas.error, "as propostas do mês");
  falhou(estoque.error, "o estoque do fim do mês");

  type ItemLinha = { produto_id: string; quantidade: number; valor_unitario: number; custo_unitario_snapshot: number | null; produtos: { nome: string } | null };
  type VendaLinha = Omit<VendaRelatorio, "forma" | "conta" | "itens"> & {
    formas_pagamento: { nome: string } | null;
    contas_recebimento: { nome: string } | null;
    venda_itens: ItemLinha[];
  };
  return {
    vendas: (vendas as unknown as VendaLinha[]).map((v) => ({
      total: Number(v.total),
      frete_cobrado: v.frete_cobrado,
      frete_valor: Number(v.frete_valor),
      valor_pago: Number(v.valor_pago),
      pago: v.pago,
      nota_emitida: v.nota_emitida,
      entregue: v.entregue,
      forma: v.formas_pagamento?.nome ?? null,
      conta: v.contas_recebimento?.nome ?? null,
      itens: v.venda_itens.map((i) => ({
        produto_id: i.produto_id,
        nome: i.produtos?.nome ?? "Produto removido",
        quantidade: i.quantidade,
        valor_unitario: Number(i.valor_unitario),
        custo_unitario_snapshot: i.custo_unitario_snapshot == null ? null : Number(i.custo_unitario_snapshot),
      })),
    })),
    producao: (producao as unknown as { quantidade: number; produtos: { nome: string } | null }[]).map((m) => ({ nome: m.produtos?.nome ?? "Produto removido", quantidade: m.quantidade })),
    propostas: { enviadas: enviadas.count ?? 0, aceitas: aceitas.count ?? 0 },
    estoqueFim: ((estoque.data ?? []) as { nome: string; quantidade: number }[]).map((e) => ({ nome: e.nome, quantidade: e.quantidade })),
  };
}
