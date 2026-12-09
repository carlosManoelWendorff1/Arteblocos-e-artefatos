"use client";

import { useOptimistic, useState, useTransition } from "react";
import { alternarVisivel } from "@/app/admin/produtos/actions";

export function InterruptorSite({ id, nome, visivel }: { id: string; nome: string; visivel: boolean }) {
  const [ligado, setLigado] = useOptimistic(visivel);
  const [salvando, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="flex flex-col">
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-busy={salvando}
      aria-label={`Mostrar ${nome} no site`}
      onClick={() =>
        iniciar(async () => {
          setErro(null);
          setLigado(!ligado);
          const r = await alternarVisivel(id, !ligado);
          if (r.erro) setErro(r.erro);
        })
      }
      className="flex min-h-12 items-center gap-2 text-[14px] text-texto-suave"
    >
      <span className={`relative h-7 w-12 rounded-full transition ${ligado ? "bg-sucesso" : "bg-borda"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-superficie shadow transition-all ${ligado ? "left-6" : "left-1"}`} />
      </span>
      <span aria-hidden>{salvando ? "Salvando…" : ligado ? "No site" : "Escondido"}</span>
    </button>
    {erro && <p role="alert" className="text-[13px] font-medium text-alerta">{erro}</p>}
    </div>
  );
}
