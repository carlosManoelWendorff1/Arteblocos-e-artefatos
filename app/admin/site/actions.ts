"use server";

import { revalidatePath, updateTag } from "next/cache";
import { TAG_CATALOGO } from "@/lib/data/catalogo";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { falha } from "@/lib/log";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";

export type EstadoTexto = { ok?: boolean; erro?: string };

const LIMITE = 4000;
const limpo = (fd: FormData, campo: string) => String(fd.get(campo) ?? "").replace(/\r\n/g, "\n").trim();
const falhou: EstadoTexto = { erro: "Não foi possível salvar. Tente de novo." };

function publicado() {
  updateTag(TAG_CATALOGO);
  revalidatePath("/admin/site");
}

export async function salvarHistoria(_prev: EstadoTexto, fd: FormData): Promise<EstadoTexto> {
  await exigirUsuario("/admin/site");
  const sobre = limpo(fd, "sobre");
  if (sobre.length > LIMITE) return { erro: `Use no máximo ${LIMITE} letras.` };
  const db = await createServerSupabase();
  const { data: mudou, error } = await db.from("config_empresa").update({ sobre: sobre || null }).eq("id", 1).select("id");
  if (error) return falha("site.salvarHistoria", error, falhou);
  if (nadaMudou(mudou)) return { erro: AVISO_SUMIU };
  publicado();
  return { ok: true };
}

export async function salvarTextoCategoria(id: string, _prev: EstadoTexto, fd: FormData): Promise<EstadoTexto> {
  await exigirUsuario("/admin/site");
  const descricao = limpo(fd, "descricao");
  if (descricao.length > LIMITE) return { erro: `Use no máximo ${LIMITE} letras.` };
  const db = await createServerSupabase();
  const { data: mudou, error } = await db.from("categorias").update({ descricao: descricao || null }).eq("id", id).select("id");
  if (error) return falha("site.salvarTextoCategoria", error, falhou);
  if (nadaMudou(mudou)) return { erro: AVISO_SUMIU };
  publicado();
  return { ok: true };
}

function lerPergunta(fd: FormData): { pergunta: string; resposta: string } | { erro: string } {
  const pergunta = limpo(fd, "pergunta");
  const resposta = limpo(fd, "resposta");
  if (!pergunta || !resposta) return { erro: "Escreva a pergunta e a resposta." };
  if (pergunta.length > 300 || resposta.length > LIMITE) return { erro: "Texto longo demais." };
  return { pergunta, resposta };
}

export async function adicionarPergunta(_prev: EstadoTexto, fd: FormData): Promise<EstadoTexto> {
  await exigirUsuario("/admin/site");
  const p = lerPergunta(fd);
  if ("erro" in p) return p;
  const db = await createServerSupabase();
  const { data: ultima, error: erroOrdem } = await db.from("perguntas_frequentes").select("ordem").order("ordem", { ascending: false }).limit(1).maybeSingle();
  if (erroOrdem) return falha("site.adicionarPergunta", erroOrdem, falhou);
  const { error } = await db.from("perguntas_frequentes").insert({ ...p, ordem: (ultima?.ordem ?? 0) + 1 });
  if (error) return falha("site.adicionarPergunta", error, falhou);
  publicado();
  return { ok: true };
}

export async function salvarPergunta(id: string, _prev: EstadoTexto, fd: FormData): Promise<EstadoTexto> {
  await exigirUsuario("/admin/site");
  const p = lerPergunta(fd);
  if ("erro" in p) return p;
  const db = await createServerSupabase();
  const { data: mudou, error } = await db.from("perguntas_frequentes").update(p).eq("id", id).select("id");
  if (error) return falha("site.salvarPergunta", error, falhou);
  if (nadaMudou(mudou)) return { erro: AVISO_SUMIU };
  publicado();
  return { ok: true };
}

export async function removerPergunta(id: string): Promise<EstadoTexto> {
  await exigirUsuario("/admin/site");
  const db = await createServerSupabase();
  const { error } = await db.from("perguntas_frequentes").delete().eq("id", id);
  if (error) return falha("site.removerPergunta", error, falhou);
  publicado();
  return {};
}

/** Troca a pergunta de lugar com a vizinha (para cima ou para baixo). */
export async function moverPergunta(id: string, direcao: -1 | 1): Promise<EstadoTexto> {
  await exigirUsuario("/admin/site");
  const db = await createServerSupabase();
  const { data, error } = await db.from("perguntas_frequentes").select("id, ordem").order("ordem").order("criado_em");
  if (error || !data) return falha("site.moverPergunta", error, falhou);
  const i = data.findIndex((p) => p.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= data.length) return {};
  const lista = [...data];
  [lista[i], lista[j]] = [lista[j], lista[i]];
  const { error: erroOrdem } = await db.rpc("reordenar_perguntas", { p_ids: lista.map((p) => p.id) });
  if (erroOrdem) return falha("site.moverPergunta", erroOrdem, falhou);
  publicado();
  return {};
}
