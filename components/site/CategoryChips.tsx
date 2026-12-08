import Link from "next/link";
import type { Categoria } from "@/lib/types";

type Props = { categorias: Categoria[]; ativa?: string | null; base?: string };

export function CategoryChips({ categorias, ativa = null, base = "/catalogo" }: Props) {
  const chip = (ativo: boolean) =>
    `inline-flex min-h-12 shrink-0 items-center rounded-full border px-5 text-[15px] font-medium transition ${
      ativo ? "border-verde bg-verde text-superficie" : "border-borda bg-superficie text-texto hover:border-verde"
    }`;
  return (
    <nav aria-label="Categorias" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
      <Link href={base} className={chip(!ativa)} aria-current={!ativa ? "page" : undefined}>
        Todos
      </Link>
      {categorias.map((c) => (
        <Link
          key={c.id}
          href={`${base}?categoria=${c.slug}`}
          className={chip(ativa === c.slug)}
          aria-current={ativa === c.slug ? "page" : undefined}
        >
          {c.nome}
        </Link>
      ))}
    </nav>
  );
}
