"use client";

import { useState, useTransition } from "react";
import { formatarDecimal } from "@/lib/format";
import { mascaraDecimal, normalizarDecimal } from "@/lib/mascaras";
import type { ContaRecebimento, FormaPagamento, UnidadeUso } from "@/lib/types";
import { numeroBR } from "@/lib/validation/comum";
import { alternarOpcao, salvarOpcao, type TabelaOpcao } from "./cadastros-actions";

type Opcao = FormaPagamento | ContaRecebimento | UnidadeUso;

function nomeComLitros(o: Opcao): string {
  return "volume_litros" in o && o.volume_litros ? `${o.nome} · ${formatarDecimal(Number(o.volume_litros))} L` : o.nome;
}

const campo = "h-12 min-w-0 flex-1 rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";

/** Lista editável de formas de pagamento ou contas. Nada é apagado: desativar tira das opções da venda. */
export function Cadastro({
  tabela,
  titulo,
  rotuloNovo,
  botaoNovo,
  feminino,
  opcoes,
  comLitros = false,
}: {
  tabela: TabelaOpcao;
  titulo: string;
  rotuloNovo: string;
  botaoNovo: string;
  feminino: boolean;
  opcoes: Opcao[];
  /** Unidades de medida: campo extra de litros (para converter compras em m³). */
  comLitros?: boolean;
}) {
  const [nome, setNome] = useState("");
  const [litros, setLitros] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const desativada = feminino ? "desativada" : "desativado";

  function adicionar() {
    iniciar(async () => {
      const l = numeroBR(litros);
      const r = await salvarOpcao(tabela, null, nome, comLitros && typeof l === "number" ? l : null);
      if (r.erro) return setErro(r.erro);
      setNome("");
      setLitros("");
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
              {nomeComLitros(o)}
              {!o.ativo && ` (${desativada})`}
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
      <div className="flex flex-wrap gap-2">
        <input aria-label={rotuloNovo} placeholder={rotuloNovo} value={nome} onChange={(e) => setNome(e.target.value)} className={campo} />
        {comLitros && (
          <input
            aria-label="Litros (opcional)"
            placeholder="Litros"
            inputMode="decimal"
            value={litros}
            onChange={(e) => setLitros(mascaraDecimal(e.target.value))}
            onBlur={(e) => setLitros(normalizarDecimal(e.target.value))}
            className={`${campo} max-w-28 flex-none`}
          />
        )}
        <button type="button" disabled={salvando} onClick={adicionar} aria-label={botaoNovo} className="min-h-12 rounded-md bg-verde px-4 font-semibold text-superficie disabled:opacity-60">
          Adicionar
        </button>
      </div>
      {erro && <p role="alert" className="font-medium text-alerta">{erro}</p>}
    </section>
  );
}
