import type { Metadata } from "next";
import Link from "next/link";
import { Monograma } from "@/components/brand/Monograma";
import { CategoryChips } from "@/components/site/CategoryChips";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { listarCategorias, obterEmpresa } from "@/lib/data/catalogo";

export const metadata: Metadata = {
  title: "Sobre nós",
  description: "Empresa de família que faz artefatos de cimento à mão em Jaraguá do Sul/SC.",
  alternates: { canonical: "/sobre" },
};

const TEXTO_PADRAO = [
  "Somos uma empresa de família em Jaraguá do Sul/SC. Cada peça é moldada, curada e acabada à mão, aqui mesmo, uma por uma.",
  "Fazemos pisantes, bancos, capas de muro, vasos e blocos decorativos de cimento para casas, jardins e obras. Os preços variam com a quantidade e o frete — chame no WhatsApp e faça seu orçamento.",
];

export default async function Sobre() {
  const [empresa, categorias] = await Promise.all([obterEmpresa(), listarCategorias()]);
  return (
    <>
      <section className="bg-terracota-claro">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 md:grid-cols-[1fr_auto] md:py-16">
          <div className="flex flex-col gap-4">
            <p className="font-light tracking-[0.18em] text-terracota-escuro italic">— produção artesanal —</p>
            <h1 className="font-display text-[56px] leading-none font-semibold text-verde">Sobre nós</h1>
            {/* A história vem do admin (Configurações › Textos do site); sem ela, fica o texto padrão. */}
            {(empresa.sobre?.trim() ? empresa.sobre.trim().split(/\n\s*\n/) : TEXTO_PADRAO).map((p) => (
              <p key={p} className="max-w-2xl text-lg whitespace-pre-line">{p}</p>
            ))}
          </div>
          <Monograma className="hidden h-56 w-auto text-terracota md:block" />
        </div>
      </section>
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-10">
        <h2 className="font-display text-[40px] leading-none font-semibold text-verde">O que fazemos</h2>
        <CategoryChips categorias={categorias} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/catalogo" className="inline-flex min-h-[52px] items-center justify-center rounded-md bg-terracota px-6 text-[17px] font-semibold text-superficie">
            Ver catálogo
          </Link>
          <WhatsAppButton empresa={empresa} rotulo="Pedir orçamento no WhatsApp" />
        </div>
      </section>
      <WhatsAppFab empresa={empresa} />
    </>
  );
}
