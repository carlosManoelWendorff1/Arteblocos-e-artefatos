"use client";

import { useState } from "react";
import { ROTULO_TIPO_FOTO } from "@/lib/fotos";
import type { FotoProduto } from "@/lib/types";
import { FotoOuPlaceholder } from "./FotoOuPlaceholder";

/** Texto alternativo por tipo de foto: diz ao Google (e a quem usa leitor de tela) o que a foto mostra. */
const DESCRICAO_FOTO = { estudio: "de cimento", ambiente: "de cimento instalado", medidas: "com as medidas" } as const;

export function ProductGallery({ fotos, nome }: { fotos: FotoProduto[]; nome: string }) {
  const [atual, setAtual] = useState(0);
  const foto = fotos[atual] ?? null;
  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
        <FotoOuPlaceholder foto={foto} alt={foto ? `${nome} ${DESCRICAO_FOTO[foto.tipo]}` : nome} sizes="(min-width: 768px) 50vw, 100vw" prioridade />
      </div>
      {fotos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {fotos.map((f, i) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setAtual(i)}
              aria-pressed={i === atual}
              className={`flex w-20 shrink-0 flex-col items-center gap-1 rounded-md p-1 text-xs ${
                i === atual ? "bg-superficie ring-2 ring-terracota" : "text-texto-suave"
              }`}
            >
              <span className="relative block aspect-square w-full overflow-hidden rounded-sm">
                <FotoOuPlaceholder foto={f} alt="" sizes="80px" />
              </span>
              {ROTULO_TIPO_FOTO[f.tipo]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
