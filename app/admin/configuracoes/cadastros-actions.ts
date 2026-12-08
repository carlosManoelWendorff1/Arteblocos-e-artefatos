"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";

export type TabelaOpcao = "formas_pagamento" | "contas_recebimento";
const TABELAS: TabelaOpcao[] = ["formas_pagamento", "contas_recebimento"];

export async function salvarOpcao(tabela: TabelaOpcao, id: string | null, nome: string): Promise<{ erro?: string; id?: string }> {
  await exigirUsuario("/admin/configuracoes");
  if (!TABELAS.includes(tabela)) return { erro: "Cadastro inválido" };
  const limpo = nome.trim();
  if (!limpo) return { erro: "Escreva o nome" };
  const db = await createServerSupabase();
  let error;
  let novoId: string | undefined;
  if (id) {
    ({ error } = await db.from(tabela).update({ nome: limpo }).eq("id", id));
  } else {
    const { data: ultima } = await db.from(tabela).select("ordem").order("ordem", { ascending: false }).limit(1).maybeSingle();
    const r = await db.from(tabela).insert({ nome: limpo, ordem: (ultima?.ordem ?? 0) + 1 }).select("id").single();
    error = r.error;
    novoId = r.data?.id;
  }
  if (error?.code === "23505") return { erro: "Já existe uma opção com esse nome" };
  if (error) return { erro: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/admin/configuracoes");
  revalidatePath("/admin/vendas", "layout");
  return { id: novoId };
}

export async function alternarOpcao(tabela: TabelaOpcao, id: string, ativo: boolean): Promise<{ erro?: string }> {
  await exigirUsuario("/admin/configuracoes");
  if (!TABELAS.includes(tabela)) return { erro: "Cadastro inválido" };
  const db = await createServerSupabase();
  const { error } = await db.from(tabela).update({ ativo }).eq("id", id);
  if (error) return { erro: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/admin/configuracoes");
  return {};
}
