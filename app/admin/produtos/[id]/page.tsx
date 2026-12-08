import { notFound } from "next/navigation";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeSite } from "@/components/admin/Icones";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { ProductForm } from "@/components/admin/ProductForm";
import { listarInsumos, listarItensPorPeca, listarTracos } from "@/lib/data/admin";
import { listarCategoriasAdmin, obterProdutoAdmin } from "@/lib/data/produtos-admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { duplicarProduto } from "../actions";

export const instant = false;

export default async function EditarProduto({ params, searchParams }: PageProps<"/admin/produtos/[id]">) {
  const { id } = await params;
  await exigirUsuario(`/admin/produtos/${id}`);
  const [{ salvo }, produto, categorias, tracos, insumos] = await Promise.all([
    searchParams,
    obterProdutoAdmin(id),
    listarCategoriasAdmin(),
    listarTracos(),
    listarInsumos(),
  ]);
  if (!produto) notFound();
  const itensPorPeca = await listarItensPorPeca(produto.id);

  return (
    <>
      <CabecalhoPagina titulo={produto.nome} subtitulo="Editar produto" />
      <ConteudoAdmin>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/produtos/${produto.slug}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-12 items-center gap-2 rounded-md border-[1.5px] border-verde px-4 font-semibold text-verde"
          >
            <IconeSite className="h-5 w-5" /> Ver no site
          </a>
          <form action={duplicarProduto.bind(null, produto.id)}>
            <button type="submit" className="min-h-12 rounded-md border-[1.5px] border-borda bg-superficie px-4 font-semibold text-texto">
              Duplicar
            </button>
          </form>
        </div>

        <PhotoManager produtoId={produto.id} fotos={produto.fotos} />

        <ProductForm
          key={produto.id}
          produto={produto}
          categorias={categorias}
          tracos={tracos}
          insumos={insumos}
          itensPorPeca={itensPorPeca}
          salvo={salvo === "1"}
        />
      </ConteudoAdmin>
    </>
  );
}
