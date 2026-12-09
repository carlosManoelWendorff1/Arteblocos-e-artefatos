import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryChips } from "@/components/site/CategoryChips";
import { GradeProdutos } from "@/components/site/ProductCard";
import { Trilha } from "@/components/site/Trilha";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarCategorias, listarProdutosPublicos, obterEmpresa } from "@/lib/data/catalogo";

// Slug inexistente: no next dev responde 404; no build (cacheComponents) a casca já saiu com 200,
// então o Next marca a página com noindex. O Google não indexa. Ver docs de loading → Status codes.
export const instant = false;

async function categoriaDe(slug: string) {
  return (await listarCategorias()).find((c) => c.slug === slug) ?? null;
}

const descricaoPadrao = (nome: string) =>
  `${nome} de cimento feitos à mão em Jaraguá do Sul/SC. Preço e frete sob consulta — peça seu orçamento pelo WhatsApp.`;

export async function generateStaticParams() {
  const categorias = await listarCategorias();
  return categorias.length > 0 ? categorias.map((c) => ({ categoria: c.slug })) : [{ categoria: "exemplo" }];
}

export async function generateMetadata({ params }: PageProps<"/catalogo/[categoria]">): Promise<Metadata> {
  const { categoria: slug } = await params;
  const categoria = await categoriaDe(slug);
  if (!categoria) return { title: "Categoria não encontrada" };
  return {
    title: `${categoria.nome} de cimento em Jaraguá do Sul`,
    description: categoria.descricao?.trim() || descricaoPadrao(categoria.nome),
    alternates: { canonical: `/catalogo/${categoria.slug}` },
  };
}

export default async function PaginaCategoria({ params }: PageProps<"/catalogo/[categoria]">) {
  const { categoria: slug } = await params;
  const [categoria, categorias, empresa] = await Promise.all([categoriaDe(slug), listarCategorias(), obterEmpresa()]);
  if (!categoria) notFound();
  const produtos = await listarProdutosPublicos({ categoriaSlug: categoria.slug });
  const texto = categoria.descricao?.trim();

  return (
    <>
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-8">
        <Trilha
          itens={[
            { nome: "Início", caminho: "/" },
            { nome: "Catálogo", caminho: "/catalogo" },
            { nome: categoria.nome, caminho: `/catalogo/${categoria.slug}` },
          ]}
        />
        <h1 className="font-display text-[56px] leading-none font-semibold text-verde">{categoria.nome}</h1>
        {texto ? (
          <div className="-mt-1 flex max-w-2xl flex-col gap-3 text-lg">
            {texto.split(/\n\s*\n/).map((p) => <p key={p}>{p}</p>)}
          </div>
        ) : (
          <p className="-mt-2 text-texto-suave">Preço e frete sob consulta — fale com a gente e faça seu orçamento.</p>
        )}
        <CategoryChips categorias={categorias} ativa={categoria.slug} />
        {produtos.length > 0 ? (
          <GradeProdutos produtos={produtos} />
        ) : (
          <p className="rounded-lg border border-borda bg-superficie p-6 text-texto-suave">Nenhum produto nesta categoria por enquanto.</p>
        )}
      </section>
      <WhatsAppFab empresa={empresa} />
    </>
  );
}
