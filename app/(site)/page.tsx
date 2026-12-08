import type { Metadata } from "next";
import Link from "next/link";
import { Monograma } from "@/components/brand/Monograma";
import { CategoryChips } from "@/components/site/CategoryChips";
import { FotoOuPlaceholder } from "@/components/site/FotoOuPlaceholder";
import { GradeProdutos } from "@/components/site/ProductCard";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarCategorias, listarProdutosPublicos, obterEmpresa } from "@/lib/data/catalogo";
import type { ProdutoPublico } from "@/lib/types";
import { formatarTelefone } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: { absolute: "arteblocos e artefatos — produção artesanal" },
  description:
    "Pisantes, bancos de jardim, capas de muro, vasos e blocos decorativos de cimento, feitos à mão em Jaraguá do Sul/SC. Peça seu orçamento pelo WhatsApp.",
};

export default async function Inicio() {
  const [empresa, categorias, produtos] = await Promise.all([
    obterEmpresa(),
    listarCategorias(),
    listarProdutosPublicos({ limite: 8 }),
  ]);
  const mapa = empresa.endereco
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(empresa.endereco)}`
    : null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "arteblocos e artefatos",
    description: "Artefatos de cimento feitos à mão",
    telephone: `+55${empresa.whatsapp}`,
    email: empresa.email ?? undefined,
    address: empresa.endereco ?? undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="relative overflow-hidden bg-verde text-superficie">
        <div aria-hidden className="textura-marca absolute inset-0 opacity-[0.08]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-[1fr_minmax(0,400px)] md:py-20">
          <div className="flex flex-col gap-5">
          <p className="font-light italic tracking-[0.18em] text-terracota-claro">— produção artesanal —</p>
          <h1 className="max-w-2xl font-display text-[44px] leading-[0.95] font-semibold md:text-[72px]">
            Artefatos de cimento feitos à mão para a sua casa e o seu jardim
          </h1>
          <p className="max-w-xl text-lg text-verde-claro">
            Pisantes, bancos, capas de muro, vasos e blocos — peça por peça, em Jaraguá do Sul.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <WhatsAppButton empresa={empresa} />
            <Link
              href="/catalogo"
              className="inline-flex min-h-[52px] items-center justify-center rounded-md border-2 border-verde-claro/70 px-6 text-[17px] font-semibold text-superficie hover:bg-white/10"
            >
              Ver catálogo
            </Link>
          </div>
          </div>
          <ImagemDestaque produto={produtos.find((p) => p.fotoPrincipal) ?? null} />
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pt-8">
        <CategoryChips categorias={categorias} />
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-8">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-[40px] leading-none font-semibold text-verde">Mais procurados</h2>
          <Link href="/catalogo" className="min-h-12 content-center font-medium text-terracota-escuro hover:underline">
            Ver todos
          </Link>
        </div>
        <GradeProdutos produtos={produtos} />
      </section>

      <section id="sobre" className="scroll-mt-20 bg-terracota-claro">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-12 md:py-16">
          <h2 className="font-display text-[40px] leading-none font-semibold text-verde">Feito à mão, peça por peça</h2>
          <p className="max-w-2xl text-lg">
            Cada peça é moldada, curada e acabada aqui mesmo, por uma empresa de família. Fazemos sob medida e
            entregamos na região. Os preços variam com a quantidade e o frete — chame no WhatsApp e faça seu orçamento.
          </p>
        </div>
      </section>

      <section id="contato" className="mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col gap-5 px-5 py-12">
        <h2 className="font-display text-[40px] leading-none font-semibold text-verde">Fale com a gente</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
            <p className="text-lg">WhatsApp <strong>{formatarTelefone(empresa.whatsapp)}</strong></p>
            {empresa.email && <p className="text-texto-suave">{empresa.email}</p>}
            <WhatsAppButton empresa={empresa} rotulo="Chamar no WhatsApp" className="mt-2 self-start" />
          </div>
          {mapa && (
            <a
              href={mapa}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex min-h-44 flex-col justify-end overflow-hidden rounded-lg bg-verde p-5 text-superficie"
            >
              <div aria-hidden className="textura-marca absolute inset-0 opacity-[0.08]" />
              <span className="relative text-sm text-verde-claro">Onde estamos</span>
              <span className="relative text-lg">{empresa.endereco}</span>
              <span className="relative mt-2 font-semibold text-terracota-claro group-hover:underline">Abrir no mapa →</span>
            </a>
          )}
        </div>
      </section>

      <WhatsAppFab empresa={empresa} />
    </>
  );
}

/** Lado direito do destaque: a foto de um produto em destaque; sem fotos ainda, o monograma da marca. */
function ImagemDestaque({ produto }: { produto: ProdutoPublico | null }) {
  if (produto) {
    return (
      <Link
        href={`/produtos/${produto.slug}`}
        className="group relative hidden aspect-[4/5] overflow-hidden rounded-lg shadow-2xl shadow-black/30 md:block"
      >
        <FotoOuPlaceholder foto={produto.fotoPrincipal} alt={produto.nome} sizes="400px" prioridade />
        <span className="absolute inset-x-3 bottom-3 rounded-md bg-superficie/95 px-4 py-2 font-display text-2xl font-semibold text-verde">
          {produto.nome}
        </span>
      </Link>
    );
  }
  return (
    <div aria-hidden className="relative hidden aspect-[4/5] items-center justify-center rounded-lg bg-terracota-claro shadow-2xl shadow-black/30 md:flex">
      <Monograma className="h-1/2 w-auto text-terracota" />
      <span className="absolute bottom-5 font-light tracking-[0.18em] text-verde italic">feito à mão, peça por peça</span>
    </div>
  );
}
