"use server";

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

  const db = await createServerSupabase();
  const gravarItens = async (produtoId: string) =>
    (await db.rpc("definir_itens_por_peca", { p_produto: produtoId, p_itens: itens })).error;

  if (id) {
    // O slug não muda ao editar: links já enviados pelo WhatsApp continuam funcionando.
    const { error } = await db.from("produtos").update(dados).eq("id", id);
    if (error || (await gravarItens(id))) return { aviso: "Não foi possível salvar. Tente de novo." };
    updateTag(TAG_CATALOGO);
    revalidatePath("/admin/custos", "layout");
    return { ok: true };
  }

  const slug = await slugLivre("produtos", r.data.nome);
  const { data, error } = await db.from("produtos").insert({ ...dados, slug }).select("id").single();
  if (error) return falha("produtos.salvarProduto", error, { aviso: "Não foi possível salvar. Tente de novo." });
  // O produto já existe; se os itens por peça falharem, ela vê na tela de edição e salva de novo.
  await gravarItens(data.id);
  updateTag(TAG_CATALOGO);
  revalidatePath("/admin/custos", "layout");
  redirect(`/admin/produtos/${data.id}?salvo=1`);
}

export async function duplicarProduto(id: string): Promise<void> {
  await exigirUsuario(`/admin/produtos/${id}`);
  const db = await createServerSupabase();
  const { data: orig, error } = await db
    .from("produtos")
    .select("nome, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm, tamanho, peso_kg, preco_sugerido, estoque_minimo")
    .eq("id", id)
    .single();
  if (error || !orig) throw new Error("Produto não encontrado");

  const nome = `${orig.nome} (cópia)`;
  const slug = await slugLivre("produtos", nome);
  // A cópia começa escondida do site, para não aparecer "(cópia)" no catálogo antes de ser ajustada.
  const { data, error: e2 } = await db
    .from("produtos")
    .insert({ ...orig, nome, slug, visivel_site: false, destaque: false })
    .select("id")
    .single();
  if (e2) throw new Error(e2.message);
  redirect(`/admin/produtos/${data.id}`);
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
  const { data: ultima } = await db.from("categorias").select("ordem").order("ordem", { ascending: false }).limit(1).maybeSingle();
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
  if (!new RegExp(`^${produtoId}/[\\w-]+\\.(webp|jpg|png)$`).test(foto.caminho)) return { erro: "Caminho inválido" };

  const db = await createServerSupabase();
  const { data: ultima } = await db
    .from("produto_fotos")
    .select("ordem")
    .eq("produto_id", produtoId)
    .eq("tipo", foto.tipo)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await db.from("produto_fotos").insert({
    produto_id: produtoId,
    caminho: foto.caminho,
    tipo: foto.tipo,
    ordem: (ultima?.ordem ?? -1) + 1,
    largura: Math.round(foto.w),
    altura: Math.round(foto.h),
  });
  if (error) {
    await db.storage.from("fotos-produtos").remove([foto.caminho]);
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
  const { error } = await db.from("produto_fotos").delete().eq("id", fotoId);
  if (error) return falha("produtos.removerFoto", error, { erro: "Não foi possível remover a foto." });
  // Se o arquivo não sair do Storage, a foto já não aparece em lugar nenhum; não vale travar a mãe por isso.
  await db.storage.from("fotos-produtos").remove([foto.caminho]);
  updateTag(TAG_CATALOGO);
  return {};
}

export async function reordenarFotos(produtoId: string, ids: string[]): Promise<{ erro?: string }> {
  await exigirUsuario(`/admin/produtos/${produtoId}`);
  const db = await createServerSupabase();
  const resultados = await Promise.all(
    ids.map((id, ordem) => db.from("produto_fotos").update({ ordem }).eq("id", id).eq("produto_id", produtoId)),
  );
  if (resultados.some((r) => r.error)) return { erro: "Não foi possível mudar a ordem." };
  updateTag(TAG_CATALOGO);
  return {};
}
