"use server";

import { caminhoDoDono } from "@/lib/validation/comum";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { TAG_CATALOGO } from "@/lib/data/catalogo";
import { slugify, slugUnico } from "@/lib/slug";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Categoria } from "@/lib/types";
import { parseCustoProduto } from "@/lib/validation/custos";
import { parseProdutoForm } from "@/lib/validation/produto";
import { falha } from "@/lib/log";
import { removerArquivo } from "@/lib/supabase/arquivos";
import { AVISO_SUMIU, nadaMudou } from "@/lib/supabase/linhas";

export type EstadoProduto = { erros?: Record<string, string>; ok?: boolean; aviso?: string };

async function slugLivre(tabela: "produtos" | "categorias", nome: string): Promise<string> {
  const db = await createServerSupabase();
  const base = slugify(nome);
  const { data, error } = await db.from(tabela).select("slug").like("slug", `${base}%`);
  if (error) throw new Error(error.message);
  return slugUnico(base, (data ?? []).map((l) => l.slug as string));
}

export async function salvarProduto(id: string | null, _prev: EstadoProduto, fd: FormData): Promise<EstadoProduto> {
  await exigirUsuario(id ? `/admin/produtos/${id}` : "/admin/produtos/novo");
  const r = parseProdutoForm(fd);
  const c = parseCustoProduto(fd);
  if (!r.ok || !c.ok) return { erros: { ...(r.ok ? {} : r.erros), ...(c.ok ? {} : c.erros) } };
  const { itens, ...custo } = c.data;
  const dados = { ...r.data, ...custo };

  // Produto e itens por peça numa transação só (salvar_produto): ou grava tudo, ou nada.
  // O slug só é escolhido na criação; ao editar ele não muda (links já enviados continuam valendo).
  const produto = id ? dados : { ...dados, slug: await slugLivre("produtos", r.data.nome) };
  const db = await createServerSupabase();
  const { data: produtoId, error } = await db.rpc("salvar_produto", { p_id: id, p_produto: produto, p_itens: itens });
  if (error) return falha("produtos.salvarProduto", error, { aviso: error.code === "P0002" ? AVISO_SUMIU : "Não foi possível salvar. Tente de novo." });
  updateTag(TAG_CATALOGO);
  revalidatePath("/admin/custos", "layout");
  if (id) return { ok: true };
  redirect(`/admin/produtos/${produtoId}?salvo=1`);
}

export async function duplicarProduto(id: string): Promise<void> {
  await exigirUsuario(`/admin/produtos/${id}`);
  const db = await createServerSupabase();
  const { data: orig, error } = await db.from("produtos").select("nome").eq("id", id).single();
  if (error || !orig) throw new Error("Produto não encontrado", { cause: error });

  const nome = `${orig.nome} (cópia)`;
  // A cópia leva custo e itens por peça e começa escondida do site (duplicar_produto).
  const { data: copia, error: e2 } = await db.rpc("duplicar_produto", { p_id: id, p_nome: nome, p_slug: await slugLivre("produtos", nome) });
  if (e2) throw new Error("Não foi possível duplicar o produto", { cause: e2 });
  redirect(`/admin/produtos/${copia}`);
}

export async function alternarVisivel(id: string, visivel: boolean): Promise<{ erro?: string }> {
  await exigirUsuario("/admin/produtos");
  const db = await createServerSupabase();
  const { data, error } = await db.from("produtos").update({ visivel_site: visivel }).eq("id", id).select("id");
  if (error) return falha("produtos.alternarVisivel", error, { erro: "Não foi possível salvar. Tente de novo." });
  if (!data?.length) return { erro: "Este produto não existe mais. Recarregue a lista." };
  updateTag(TAG_CATALOGO);
  return {};
}

export async function criarCategoria(nome: string): Promise<Categoria | { erro: string }> {
  await exigirUsuario("/admin/produtos");
  const limpo = nome.trim();
  if (!limpo) return { erro: "Escreva o nome da categoria" };
  const db = await createServerSupabase();
  const { data: ultima, error: erroOrdem } = await db.from("categorias").select("ordem").order("ordem", { ascending: false }).limit(1).maybeSingle();
  if (erroOrdem) return falha("produtos.criarCategoria", erroOrdem, { erro: "Não foi possível criar a categoria. Tente de novo." });
  const slug = await slugLivre("categorias", limpo);
  const { data, error } = await db
    .from("categorias")
    .insert({ nome: limpo, slug, ordem: (ultima?.ordem ?? 0) + 1 })
    .select("id, nome, slug, ordem")
    .single();
  if (error) return falha("produtos.criarCategoria", error, { erro: "Não foi possível criar a categoria" });
  updateTag(TAG_CATALOGO);
  return data as Categoria;
}

// ---------- Fotos ----------

const TIPOS_FOTO = ["estudio", "ambiente", "medidas"] as const;
type TipoFoto = (typeof TIPOS_FOTO)[number];

export async function registrarFoto(
  produtoId: string,
  foto: { caminho: string; tipo: TipoFoto; w: number; h: number },
): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/produtos/${produtoId}`);
  if (!TIPOS_FOTO.includes(foto.tipo)) return { erro: "Tipo de foto inválido" };
  // O arquivo tem de estar na pasta do próprio produto.
  if (!caminhoDoDono(produtoId, foto.caminho, ["webp", "jpg", "png"])) return { erro: "Caminho inválido" };

  const db = await createServerSupabase();
  const { data: ultima, error: erroOrdem } = await db
    .from("produto_fotos")
    .select("ordem")
    .eq("produto_id", produtoId)
    .eq("tipo", foto.tipo)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (erroOrdem) {
    await removerArquivo("fotos-produtos", foto.caminho, "produtos.registrarFoto");
    return falha("produtos.registrarFoto", erroOrdem, { erro: "Não foi possível salvar a foto. Tente de novo." });
  }
  const { error } = await db.from("produto_fotos").insert({
    produto_id: produtoId,
    caminho: foto.caminho,
    tipo: foto.tipo,
    ordem: (ultima?.ordem ?? -1) + 1,
    largura: Math.round(foto.w),
    altura: Math.round(foto.h),
  });
  if (error) {
    await removerArquivo("fotos-produtos", foto.caminho, "produtos.registrarFoto");
    return falha("produtos.registrarFoto", error, { erro: "Não foi possível salvar a foto. Tente de novo." });
  }
  updateTag(TAG_CATALOGO);
  return {};
}

export async function removerFoto(fotoId: string): Promise<{ erro?: string }> {
  await exigirUsuario("/admin/produtos");
  const db = await createServerSupabase();
  const { data: foto } = await db.from("produto_fotos").select("caminho").eq("id", fotoId).maybeSingle();
  if (!foto) return {};
  const { data: apagou, error } = await db.from("produto_fotos").delete().eq("id", fotoId).select("id");
  if (error) return falha("produtos.removerFoto", error, { erro: "Não foi possível remover a foto." });
  // A foto existia (lida acima) e nada foi apagado: o banco recusou. Não dizer que deu certo.
  if (nadaMudou(apagou)) return { erro: "Não foi possível remover a foto. Recarregue a página e tente de novo." };
  // Se o arquivo não sair do Storage, a foto já não aparece em lugar nenhum; não vale travar a mãe
  // por isso, mas fica no log para limpar depois.
  await removerArquivo("fotos-produtos", foto.caminho, "produtos.removerFoto");
  updateTag(TAG_CATALOGO);
  return {};
}

export async function reordenarFotos(produtoId: string, ids: string[]): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/produtos/${produtoId}`);
  const db = await createServerSupabase();
  const { error } = await db.rpc("reordenar_fotos", { p_produto: produtoId, p_ids: ids });
  if (error) return falha("produtos.reordenarFotos", error, { erro: "Não foi possível mudar a ordem." });
  updateTag(TAG_CATALOGO);
  return {};
}
