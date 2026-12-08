"use client";

import { FotoOuPlaceholder } from "@/components/site/FotoOuPlaceholder";
import type { FotoProduto } from "@/lib/types";

export type OpcaoProduto = { id: string; nome: string; fotoPrincipal: FotoProduto | null };

type Props = {
  produtos: OpcaoProduto[];
  selecionados: string[];
  onAlternar: (id: string) => void;
};

/** Grade de produtos com foto: um toque marca, outro desmarca. */
export function SeletorProdutos({ produtos, selecionados, onAlternar }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {produtos.map((p) => {
        const marcado = selecionados.includes(p.id);
        return (
          <li key={p.id}>
            <button
              type="button"
              aria-pressed={marcado}
              aria-label={p.nome}
              onClick={() => onAlternar(p.id)}
              className={`flex w-full flex-col overflow-hidden rounded-lg border-2 bg-superficie text-left transition ${
                marcado ? "border-terracota ring-2 ring-terracota/30" : "border-borda"
              }`}
            >
              <span className="relative block aspect-[4/3] w-full">
                <FotoOuPlaceholder foto={p.fotoPrincipal} alt="" sizes="(min-width: 1024px) 220px, 45vw" />
                {marcado && (
                  <span className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-terracota text-[18px] font-bold text-superficie">
                    ✓
                  </span>
                )}
              </span>
              <span className="flex min-h-12 items-center px-3 py-2 text-[16px] leading-tight font-semibold">{p.nome}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
