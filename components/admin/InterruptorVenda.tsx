"use client";

import { useOptimistic, useState, useTransition } from "react";
import { marcarVenda } from "@/app/admin/vendas/actions";

type Campo = "nota_emitida" | "entregue" | "pago";

export function InterruptorVenda({ id, campo, rotulo, valor, descricao }: { id: string; campo: Campo; rotulo: string; valor: boolean; descricao: string }) {
  const [ligado, setLigado] = useOptimistic(valor);
  const [salvando, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-center">
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-busy={salvando}
      aria-label={`${rotulo} — ${descricao}`}
      onClick={() =>
        iniciar(async () => {
          setErro(null);
          setLigado(!ligado);
          // Se não salvar, a chave volta sozinha ao valor antigo; o aviso explica o porquê.
          const r = await marcarVenda(id, campo, !ligado);
          if (r.erro) setErro(r.erro);
        })
      }
      className="flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[13px] font-medium text-texto-suave"
    >
      <span className={`relative h-7 w-12 rounded-full transition ${ligado ? "bg-sucesso" : "bg-borda"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-superficie shadow transition-all ${ligado ? "left-6" : "left-1"}`} />
      </span>
      <span aria-hidden>{rotulo}</span>
    </button>
    {erro && (
      <p role="alert" className="text-center text-[12px] leading-tight font-medium text-alerta">
        {erro}
      </p>
    )}
    </div>
  );
}
