import Link from "next/link";
import { resumoCard } from "@/lib/format";
import type { ProdutoPublico } from "@/lib/types";
import { FotoOuPlaceholder } from "./FotoOuPlaceholder";

export function ProductCard({ produto }: { produto: ProdutoPublico }) {
  const resumo = resumoCard(produto);
  return (
    <Link
      href={`/produtos/${produto.slug}`}
      data-testid="card-produto"
      className="group flex flex-col overflow-hidden rounded-lg border border-borda bg-superficie transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3]">
        <FotoOuPlaceholder foto={produto.fotoPrincipal} alt={produto.nome} sizes="(min-width: 1024px) 25vw, 50vw" />
      </div>
      <div className="flex flex-col gap-0.5 px-3.5 pt-2.5 pb-3.5">
        <span className="font-display text-2xl leading-tight font-semibold text-verde group-hover:text-terracota-escuro">
          {produto.nome}
        </span>
        {resumo && <span className="text-sm text-texto-suave">{resumo}</span>}
      </div>
    </Link>
  );
}

export function GradeProdutos({ produtos }: { produtos: ProdutoPublico[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
      {produtos.map((p) => (
        <ProductCard key={p.id} produto={p} />
      ))}
    </div>
  );
}
