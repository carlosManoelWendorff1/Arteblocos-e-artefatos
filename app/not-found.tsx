import type { Metadata } from "next";
import Link from "next/link";
import { Monograma } from "@/components/brand/Monograma";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { obterEmpresa } from "@/lib/data/catalogo";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false } };

/** 404 de qualquer endereço que não existe, com o menu e o rodapé do site. */
export default async function NaoEncontrada() {
  const empresa = await obterEmpresa();
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">
        <section className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-5 py-16 text-center">
          <Monograma className="h-16 w-auto text-terracota/50" />
          <h1 className="font-display text-[40px] leading-none font-semibold text-verde">Página não encontrada</h1>
          <p className="text-texto-suave">Esse endereço não existe ou mudou. Veja os produtos no catálogo.</p>
          <Link href="/catalogo" className="inline-flex min-h-[52px] items-center rounded-md bg-terracota px-6 text-[17px] font-semibold text-superficie">
            Ver catálogo
          </Link>
        </section>
      </main>
      <Footer empresa={empresa} />
    </>
  );
}
