import Link from "next/link";
import { jsonLdBreadcrumb, urlDoSite } from "@/lib/seo";
import { JsonLd } from "./JsonLd";

export type ItemTrilha = { nome: string; caminho: string };

/** Caminho de navegação (Início › Catálogo › …): ajuda o visitante e aparece no resultado do Google. */
export function Trilha({ itens }: { itens: ItemTrilha[] }) {
  return (
    <>
      <nav aria-label="Você está em" className="text-[15px] text-texto-suave">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {itens.map((item, n) => {
            const ultimo = n === itens.length - 1;
            return (
              <li key={item.caminho} className="flex items-center gap-2">
                {ultimo ? (
                  <span aria-current="page" className="text-texto">{item.nome}</span>
                ) : (
                  <>
                    <Link href={item.caminho} className="underline-offset-4 hover:text-verde hover:underline">{item.nome}</Link>
                    <span aria-hidden>›</span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd dados={jsonLdBreadcrumb(itens, urlDoSite())} />
    </>
  );
}
