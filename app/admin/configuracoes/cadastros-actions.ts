"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { falha } from "@/lib/log";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";

export type TabelaOpcao = "formas_pagamento" | "contas_recebimento" | "unidades_uso";
const TABELAS: TabelaOpcao[] = ["formas_pagamento", "contas_recebimento", "unidades_uso"];

/** Salva uma opção. `litros` só vale para unidades de medida (vazio = não converte de m³). */
export async function salvarOpcao(
  tabela: TabelaOpcao,
  id: string | null,
  nome: string,
  litros?: number | null,
): Promise<{ erro?: string; id?: string }> {
  await exigirUsuario("/admin/configuracoes");
  if (!TABELAS.includes(tabela)) return { erro: "Cadastro inválido" };
  const limpo = nome.trim();
  if (!limpo) return { erro: "Escreva o nome" };
  if (litros != null && !(litros > 0)) return { erro: "Os litros precisam ser maiores que zero" };
  // As três tabelas têm nome e ordem; volume_litros só vai para unidades_uso (o cast abaixo é só para o tipo).
  const extra = tabela === "unidades_uso" ? { volume_litros: litros ?? null } : {};
  const db = await createServerSupabase();
  let error;
  let novoId: string | undefined;
  if (id) {
    const r = await db.from(tabela as "unidades_uso").update({ nome: limpo, ...extra }).eq("id", id).select("id");
    error = r.error;
    if (!error && nadaMudou(r.data)) return { erro: AVISO_SUMIU };
  } else {
    const { data: ultima, error: erroOrdem } = await db.from(tabela).select("ordem").order("ordem", { ascending: false }).limit(1).maybeSingle();
    if (erroOrdem) return falha("configuracoes.salvarOpcao", erroOrdem, { erro: "Não foi possível salvar. Tente de novo." });
    const r = await db.from(tabela as "unidades_uso").insert({ nome: limpo, ordem: (ultima?.ordem ?? 0) + 1, ...extra }).select("id").single();
    error = r.error;
    novoId = r.data?.id;
  }
  if (error?.code === "23505") return { erro: "Já existe uma opção com esse nome" };
  if (error) return falha("cadastros.salvarOpcao", error, { erro: "Não foi possível salvar. Tente de novo." });
  revalidatePath("/admin/configuracoes");
  revalidatePath("/admin/vendas", "layout");
  revalidatePath("/admin/custos", "layout");
  return { id: novoId };
}

export async function alternarOpcao(tabela: TabelaOpcao, id: string, ativo: boolean): Promise<{ erro?: string }> {
  await exigirUsuario("/admin/configuracoes");
  if (!TABELAS.includes(tabela)) return { erro: "Cadastro inválido" };
  const db = await createServerSupabase();
  const { data: mudou, error } = await db.from(tabela as "unidades_uso").update({ ativo }).eq("id", id).select("id");
  if (error) return falha("cadastros.alternarOpcao", error, { erro: "Não foi possível salvar. Tente de novo." });
  if (nadaMudou(mudou)) return { erro: AVISO_SUMIU };
  revalidatePath("/admin/configuracoes");
  revalidatePath("/admin/custos", "layout");
  return {};
}
