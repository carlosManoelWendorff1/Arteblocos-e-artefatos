import { notFound } from "next/navigation";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeSite } from "@/components/admin/Icones";
import { ProductForm } from "@/components/admin/ProductForm";
import { listarCategoriasAdmin, obterProdutoAdmin } from "@/lib/data/produtos-admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { duplicarProduto } from "../actions";

export const instant = false;

export default async function EditarProduto({ params, searchParams }: PageProps<"/admin/produtos/[id]">) {
  const { id } = await params;
  await exigirUsuario(`/admin/produtos/${id}`);
  const [{ salvo }, produto, categorias] = await Promise.all([searchParams, obterProdutoAdmin(id), listarCategoriasAdmin()]);
  if (!produto) notFound();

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

        <section className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
          <h2 className="font-display text-[24px] leading-none font-semibold text-verde">Fotos</h2>
          {produto.fotos.length === 0 && <p className="text-texto-suave">Nenhuma foto ainda.</p>}
        </section>

        <ProductForm key={produto.id} produto={produto} categorias={categorias} salvo={salvo === "1"} />
      </ConteudoAdmin>
    </>
  );
}
