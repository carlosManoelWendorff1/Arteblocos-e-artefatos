import Link from "next/link";
import { Monograma } from "@/components/brand/Monograma";

export default function ProdutoNaoEncontrado() {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-5 py-16 text-center">
      <Monograma className="h-16 w-auto text-terracota/50" />
      <h1 className="font-display text-[40px] leading-none font-semibold text-verde">Produto não encontrado</h1>
      <p className="text-texto-suave">Esse produto pode ter saído do catálogo. Veja os outros que temos.</p>
      <Link href="/catalogo" className="inline-flex min-h-[52px] items-center rounded-md bg-terracota px-6 text-[17px] font-semibold text-superficie">
        Ver catálogo
      </Link>
    </section>
  );
}
