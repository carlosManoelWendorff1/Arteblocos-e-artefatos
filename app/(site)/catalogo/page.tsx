import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryChips } from "@/components/site/CategoryChips";
import { GradeProdutos } from "@/components/site/ProductCard";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarCategorias, listarProdutosPublicos, obterEmpresa } from "@/lib/data/catalogo";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Veja todos os artefatos de cimento: pisantes, bancos, capas de muro, vasos e blocos.",
};

export default async function Catalogo({ searchParams }: PageProps<"/catalogo">) {
  const empresa = await obterEmpresa();
  return (
    <>
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-8">
        <h1 className="font-display text-[56px] leading-none font-semibold text-verde">Catálogo</h1>
        <p className="-mt-2 text-texto-suave">Preço e frete sob consulta — fale com a gente e faça seu orçamento.</p>
        <Suspense fallback={<CarregandoGrade />}>
          <ListaFiltrada searchParams={searchParams} />
        </Suspense>
      </section>
      <WhatsAppFab empresa={empresa} />
    </>
  );
}

async function ListaFiltrada({ searchParams }: Pick<PageProps<"/catalogo">, "searchParams">) {
  const { categoria } = await searchParams;
  const slug = typeof categoria === "string" ? categoria : undefined;
  const [categorias, produtos] = await Promise.all([
    listarCategorias(),
    listarProdutosPublicos({ categoriaSlug: slug }),
  ]);
  return (
    <>
      <CategoryChips categorias={categorias} ativa={slug ?? null} />
      {produtos.length > 0 ? (
        <GradeProdutos produtos={produtos} />
      ) : (
        <p className="rounded-lg border border-borda bg-superficie p-6 text-texto-suave">
          Nenhum produto nesta categoria por enquanto.
        </p>
      )}
    </>
  );
}

function CarregandoGrade() {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-terracota-claro/60" />
      ))}
    </div>
  );
}
