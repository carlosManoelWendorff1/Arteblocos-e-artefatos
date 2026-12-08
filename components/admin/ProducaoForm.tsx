"use client";

import { useActionState, useId, useState } from "react";
import { type EstadoEstoque, registrarProducao } from "@/app/admin/estoque/actions";
import { Quantidade } from "./Quantidade";
import { type OpcaoProduto, SeletorProdutos } from "./SeletorProdutos";
import { mascaraInteiro } from "@/lib/mascaras";

export function ProducaoForm({ produtos, hoje }: { produtos: OpcaoProduto[]; hoje: string }) {
  const [estado, acao, salvando] = useActionState<EstadoEstoque, FormData>(registrarProducao, {});
  const [qtds, setQtds] = useState<Record<string, number>>({});
  const [ordem, setOrdem] = useState<string[]>([]);
  const idData = useId();
  const idBet = useId();
  const idObs = useId();
  const e = estado.erros ?? {};

  function alternar(id: string) {
    if (ordem.includes(id)) {
      setOrdem((o) => o.filter((x) => x !== id));
    } else {
      setOrdem((o) => [...o, id]);
      setQtds((q) => ({ ...q, [id]: q[id] ?? 1 }));
    }
  }

  const escolhidos = ordem.map((id) => produtos.find((p) => p.id === id)!).filter(Boolean);
  const campo = "h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-[24px] font-semibold text-verde">1. O que você fez?</h2>
        <SeletorProdutos produtos={produtos} selecionados={ordem} onAlternar={alternar} />
        {e.itens && <p role="alert" className="font-medium text-alerta">{e.itens}</p>}
      </section>

      {escolhidos.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[24px] font-semibold text-verde">2. Quantas peças?</h2>
          <ul className="flex flex-col divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
            {escolhidos.map((p, i) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <input type="hidden" name="item_produto" value={p.id} />
                <span className="font-semibold">{p.nome}</span>
                <Quantidade name="item_qtd" rotulo={p.nome} valor={qtds[p.id] ?? 1} onChange={(v) => setQtds((q) => ({ ...q, [p.id]: v }))} />
                {e[`itens.${i}.quantidade`] && <p className="w-full text-[14px] font-medium text-alerta">{e[`itens.${i}.quantidade`]}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="rounded-lg border border-borda bg-superficie p-4">
        <summary className="min-h-10 cursor-pointer font-medium text-texto-suave">Mais detalhes (opcional)</summary>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={idData} className="text-[14px] font-medium text-texto-suave">Data</label>
            <input id={idData} name="data" type="date" defaultValue={hoje} className={campo} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={idBet} className="text-[14px] font-medium text-texto-suave">Betonadas</label>
            <input id={idBet} name="betonadas" type="text" inputMode="numeric" onChange={(ev) => { ev.target.value = mascaraInteiro(ev.target.value); }} className={campo} aria-invalid={e.betonadas ? true : undefined} />
            {e.betonadas && <p className="text-[14px] font-medium text-alerta">{e.betonadas}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={idObs} className="text-[14px] font-medium text-texto-suave">Observação</label>
            <input id={idObs} name="observacao" type="text" className={campo} />
          </div>
        </div>
      </details>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:bottom-0">
        {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
        <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Salvando…" : "Salvar produção"}
        </button>
      </div>
    </form>
  );
}
