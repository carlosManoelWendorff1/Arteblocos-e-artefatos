import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GradeProdutos } from "@/components/site/ProductCard";
import { ProductGallery } from "@/components/site/ProductGallery";
import { SpecsTable } from "@/components/site/SpecsTable";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarProdutosPublicos, obterEmpresa, obterProdutoPublico } from "@/lib/data/catalogo";
import { urlFoto } from "@/lib/fotos";

// Bloqueia em vez de fazer streaming: assim um produto oculto ou inexistente responde 404 de verdade
// (com streaming o status já teria saído como 200). Os produtos são pré-gerados e os dados ficam em cache.
export const instant = false;

export async function generateStaticParams() {
  const produtos = await listarProdutosPublicos();
  // Com Cache Components a lista não pode ser vazia; os outros produtos são gerados no primeiro acesso.
  return produtos.length > 0 ? produtos.map((p) => ({ slug: p.slug })) : [{ slug: "exemplo" }];
}

export async function generateMetadata({ params }: PageProps<"/produtos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const produto = await obterProdutoPublico(slug);
  if (!produto) return { title: "Produto não encontrado" };
  const imagem = produto.fotoPrincipal ? urlFoto(produto.fotoPrincipal.caminho) : "/brand/logo-verde.png";
  return {
    title: produto.nome,
    description: produto.descricao || `${produto.nome} — artefato de cimento feito à mão.`,
    openGraph: { title: `${produto.nome} — arteblocos e artefatos`, images: [imagem] },
  };
}

export default async function PaginaProduto({ params }: PageProps<"/produtos/[slug]">) {
  const { slug } = await params;
  const [produto, empresa] = await Promise.all([obterProdutoPublico(slug), obterEmpresa()]);
  if (!produto) notFound();

  const parecidos = produto.categoria
    ? await listarProdutosPublicos({ categoriaSlug: produto.categoria.slug, excetoSlug: produto.slug, limite: 2 })
    : [];

  return (
    <>
      <article className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-6 md:grid-cols-2 md:gap-10 md:py-10">
        <ProductGallery fotos={produto.fotos} nome={produto.nome} />
        <div className="flex flex-col gap-4">
          {produto.categoria && (
            <Link
              href={`/catalogo?categoria=${produto.categoria.slug}`}
              className="self-start text-sm font-medium tracking-wide text-terracota-escuro uppercase hover:underline"
            >
              {produto.categoria.nome}
            </Link>
          )}
          <h1 className="font-display text-[56px] leading-[0.9] font-semibold text-verde">{produto.nome}</h1>
          {produto.descricao && <p className="text-lg whitespace-pre-line">{produto.descricao}</p>}
          <SpecsTable produto={produto} />
          <p className="rounded-md bg-terracota-claro px-4 py-3">
            Preço e frete sob consulta — fale com a gente e faça seu orçamento.
          </p>
          <div className="hidden md:block">
            <WhatsAppButton empresa={empresa} produto={produto.nome} />
          </div>
        </div>
      </article>

      {parecidos.length > 0 && (
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pb-10">
          <h2 className="font-display text-[30px] leading-none font-semibold text-verde">Veja também</h2>
          <GradeProdutos produtos={parecidos} />
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-superficie/95 p-3 backdrop-blur md:hidden">
        <WhatsAppButton empresa={empresa} produto={produto.nome} className="w-full" />
      </div>
      <WhatsAppFab empresa={empresa} soComputador />
    </>
  );
}
