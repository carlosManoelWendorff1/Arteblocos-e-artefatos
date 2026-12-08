"use client";

import { useState, useTransition } from "react";
import type { ContaRecebimento, FormaPagamento } from "@/lib/types";
import { alternarOpcao, salvarOpcao, type TabelaOpcao } from "./cadastros-actions";

type Opcao = FormaPagamento | ContaRecebimento;

const campo = "h-12 min-w-0 flex-1 rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";

/** Lista editável de formas de pagamento ou contas. Nada é apagado: desativar tira das opções da venda. */
export function Cadastro({
  tabela,
  titulo,
  rotuloNovo,
  botaoNovo,
  feminino,
  opcoes,
}: {
  tabela: TabelaOpcao;
  titulo: string;
  rotuloNovo: string;
  botaoNovo: string;
  feminino: boolean;
  opcoes: Opcao[];
}) {
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const desativada = feminino ? "desativada" : "desativado";

  function adicionar() {
    iniciar(async () => {
      const r = await salvarOpcao(tabela, null, nome);
      if (r.erro) return setErro(r.erro);
      setNome("");
      setErro(null);
    });
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <h2 className="font-display text-[24px] leading-none font-semibold text-verde">{titulo}</h2>
      <ul className="divide-y divide-borda rounded-md border border-borda">
        {opcoes.map((o) => (
          <li key={o.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
            <span className={o.ativo ? "font-medium" : "text-texto-suave"}>
              {o.ativo ? o.nome : `${o.nome} (${desativada})`}
            </span>
            <button
              type="button"
              disabled={salvando}
              onClick={() => iniciar(async () => { const r = await alternarOpcao(tabela, o.id, !o.ativo); setErro(r.erro ?? null); })}
              aria-label={`${o.ativo ? "Desativar" : "Ativar"} ${o.nome}`}
              className={`min-h-11 rounded-md border-[1.5px] px-4 font-semibold disabled:opacity-60 ${o.ativo ? "border-borda text-texto-suave" : "border-verde text-verde"}`}
            >
              {o.ativo ? "Desativar" : "Ativar"}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input aria-label={rotuloNovo} placeholder={rotuloNovo} value={nome} onChange={(e) => setNome(e.target.value)} className={campo} />
        <button type="button" disabled={salvando} onClick={adicionar} aria-label={botaoNovo} className="min-h-12 rounded-md bg-verde px-4 font-semibold text-superficie disabled:opacity-60">
          Adicionar
        </button>
      </div>
      {erro && <p role="alert" className="font-medium text-alerta">{erro}</p>}
    </section>
  );
}
