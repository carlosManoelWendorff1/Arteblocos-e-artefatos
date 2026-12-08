import type { Metadata } from "next";
import { CategoryChips } from "@/components/site/CategoryChips";
import { GradeProdutos } from "@/components/site/ProductCard";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarCategorias, listarProdutosPublicos, obterEmpresa } from "@/lib/data/catalogo";

export const metadata: Metadata = {
  title: "Catálogo de artefatos de cimento",
  description: "Veja todos os artefatos de cimento feitos à mão em Jaraguá do Sul/SC: pisantes, bancos, capas de muro, vasos e blocos.",
  alternates: { canonical: "/catalogo" },
};

export default async function Catalogo() {
  const [empresa, categorias, produtos] = await Promise.all([obterEmpresa(), listarCategorias(), listarProdutosPublicos()]);
  return (
    <>
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-8">
        <h1 className="font-display text-[56px] leading-none font-semibold text-verde">Catálogo</h1>
        <p className="-mt-2 text-texto-suave">Preço e frete sob consulta — fale com a gente e faça seu orçamento.</p>
        <CategoryChips categorias={categorias} ativa={null} />
        <GradeProdutos produtos={produtos} />
      </section>
      <WhatsAppFab empresa={empresa} />
    </>
  );
}
