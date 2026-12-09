import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GradeProdutos } from "@/components/site/ProductCard";
import { ProductGallery } from "@/components/site/ProductGallery";
import { SpecsTable } from "@/components/site/SpecsTable";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { Trilha } from "@/components/site/Trilha";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarProdutosPublicos, obterEmpresa, obterProdutoPublico } from "@/lib/data/catalogo";
import { urlFoto } from "@/lib/fotos";
import { NOME_EMPRESA } from "@/lib/seo";

// Slug inexistente: no next dev responde 404; no build (cacheComponents) a casca já saiu com 200,
// então o Next marca a página com noindex. O Google não indexa. Ver docs de loading → Status codes.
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
  const titulo = `${produto.nome} de cimento`;
  const descricao = produto.descricao || `${produto.nome} de cimento feito à mão em Jaraguá do Sul/SC. Preço e frete sob consulta pelo WhatsApp.`;
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: `/produtos/${produto.slug}` },
    // O openGraph da página substitui o herdado inteiro: sem foto, repete a imagem padrão do site.
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: NOME_EMPRESA,
      title: `${titulo} — ${NOME_EMPRESA}`,
      description: descricao,
      url: `/produtos/${produto.slug}`,
      images: produto.fotoPrincipal
        ? [{ url: urlFoto(produto.fotoPrincipal.caminho), alt: produto.nome }]
        : [{ url: "/opengraph-image", width: 1200, height: 630, alt: NOME_EMPRESA }],
    },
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
          <Trilha
            itens={[
              { nome: "Início", caminho: "/" },
              produto.categoria
                ? { nome: produto.categoria.nome, caminho: `/catalogo/${produto.categoria.slug}` }
                : { nome: "Catálogo", caminho: "/catalogo" },
              { nome: produto.nome, caminho: `/produtos/${produto.slug}` },
            ]}
          />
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
