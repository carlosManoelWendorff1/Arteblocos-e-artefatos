"use client";

import { useActionState, useId, useState } from "react";
import { type EstadoEstoque, registrarProducao } from "@/app/admin/estoque/actions";
import { sugestaoBetonada } from "@/lib/custos/calculo";
import type { InfoTraco } from "@/lib/data/custos";
import { mascaraInteiro } from "@/lib/mascaras";
import { ChaveEnvio } from "./ChaveEnvio";
import { Quantidade } from "./Quantidade";
import { type OpcaoProduto, SeletorProdutos } from "./SeletorProdutos";

const kg = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const lista = (partes: string[]) => (partes.length < 2 ? partes.join("") : `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}`);

type Props = { produtos: OpcaoProduto[]; hoje: string; infoTraco?: Record<string, InfoTraco> };

export function ProducaoForm({ produtos, hoje, infoTraco = {} }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoEstoque, FormData>(registrarProducao, {});
  const [qtds, setQtds] = useState<Record<string, number>>({});
  const [ordem, setOrdem] = useState<string[]>([]);
  const [betonadas, setBetonadas] = useState("");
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
  const total = escolhidos.reduce((s, p) => s + (qtds[p.id] ?? 1), 0);

  // Só sugere quando todos os produtos escolhidos usam o mesmo traço. Nada é preenchido sozinho.
  const infos = escolhidos.map((p) => infoTraco[p.id]);
  const mesmoTraco = infos.length > 0 && infos.every((i) => i && i.tracoId === infos[0]!.tracoId);
  const nBet = Math.max(1, Number(betonadas) || 1);
  const sugestao = mesmoTraco ? sugestaoBetonada(infos[0]!.massaKg, nBet, infos.map((i) => i!.kgPorPeca)) : [];
  const temSugestao = sugestao.length > 0 && sugestao.some((n) => n > 0);
  const textoSugestao = temSugestao
    ? `${nBet === 1 ? "Uma betonada" : `${nBet} betonadas`} da ${infos[0]!.tracoNome} ${nBet === 1 ? "rende" : "rendem"} cerca de ${kg.format(infos[0]!.massaKg * nBet)} kg — sugerimos ${lista(escolhidos.map((p, i) => `${sugestao[i]} ${p.nome}`))}.`
    : null;

  function usarSugestao() {
    setQtds((q) => ({ ...q, ...Object.fromEntries(escolhidos.map((p, i) => [p.id, Math.max(1, sugestao[i])])) }));
  }

  const campo = "h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      <ChaveEnvio />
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
          {textoSugestao && (
            <div className="flex flex-col gap-3 rounded-lg bg-terracota-claro p-4 sm:flex-row sm:items-center sm:justify-between">
              <p>{textoSugestao}</p>
              <button type="button" onClick={usarSugestao} className="min-h-12 shrink-0 rounded-md bg-verde px-5 font-semibold text-superficie">
                Usar sugestão
              </button>
            </div>
          )}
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
            <input id={idBet} name="betonadas" type="text" inputMode="numeric" value={betonadas} onChange={(ev) => setBetonadas(mascaraInteiro(ev.target.value))} className={campo} aria-invalid={e.betonadas ? true : undefined} />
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
          {salvando ? (
            "Salvando…"
          ) : (
            <>
              Salvar produção
              {total > 0 && <span className="ml-2 font-normal opacity-90">· +{total} {total === 1 ? "peça" : "peças"} no estoque</span>}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
