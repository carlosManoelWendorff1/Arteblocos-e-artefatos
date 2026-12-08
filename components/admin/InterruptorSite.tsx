"use client";

import { useOptimistic, useTransition } from "react";
import { alternarVisivel } from "@/app/admin/produtos/actions";

export function InterruptorSite({ id, nome, visivel }: { id: string; nome: string; visivel: boolean }) {
  const [ligado, setLigado] = useOptimistic(visivel);
  const [salvando, iniciar] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-busy={salvando}
      aria-label={`Mostrar ${nome} no site`}
      onClick={() =>
        iniciar(async () => {
          setLigado(!ligado);
          await alternarVisivel(id, !ligado);
        })
      }
      className="flex min-h-12 items-center gap-2 text-[14px] text-texto-suave"
    >
      <span className={`relative h-7 w-12 rounded-full transition ${ligado ? "bg-sucesso" : "bg-borda"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-superficie shadow transition-all ${ligado ? "left-6" : "left-1"}`} />
      </span>
      <span aria-hidden>{salvando ? "Salvando…" : ligado ? "No site" : "Escondido"}</span>
    </button>
  );
}
