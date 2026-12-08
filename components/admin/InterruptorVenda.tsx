"use client";

import { useOptimistic, useTransition } from "react";
import { marcarVenda } from "@/app/admin/vendas/actions";

type Campo = "nota_emitida" | "entregue" | "pago";

export function InterruptorVenda({ id, campo, rotulo, valor, descricao }: { id: string; campo: Campo; rotulo: string; valor: boolean; descricao: string }) {
  const [ligado, setLigado] = useOptimistic(valor);
  const [salvando, iniciar] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-busy={salvando}
      aria-label={`${rotulo} — ${descricao}`}
      onClick={() =>
        iniciar(async () => {
          setLigado(!ligado);
          await marcarVenda(id, campo, !ligado);
        })
      }
      className="flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[13px] font-medium text-texto-suave"
    >
      <span className={`relative h-7 w-12 rounded-full transition ${ligado ? "bg-sucesso" : "bg-borda"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-superficie shadow transition-all ${ligado ? "left-6" : "left-1"}`} />
      </span>
      <span aria-hidden>{rotulo}</span>
    </button>
  );
}
