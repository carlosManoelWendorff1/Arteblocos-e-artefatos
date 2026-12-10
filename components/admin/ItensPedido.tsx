"use client";

import { formatarReais } from "@/lib/format";
import { mascaraDecimal, normalizarDecimal } from "@/lib/mascaras";
import { campo, Erro, lerReais, rotulo } from "./PecasForm";
import { Quantidade } from "./Quantidade";

export type ItemTela = { produto_id: string; nome: string; quantidade: number; valor: string };

type Props = {
  itens: ItemTela[];
  erros: Record<string, string>;
  onMudar: (produtoId: string, mudanca: Partial<ItemTela>) => void;
  onTirar: (produtoId: string) => void;
};

/** Produtos escolhidos (venda ou proposta): quantidade, valor por peça e subtotal. */
export function ItensPedido({ itens, erros, onMudar, onTirar }: Props) {
  if (itens.length === 0) return null;
  return (
    <ul className="flex flex-col divide-y divide-borda rounded-md border border-borda">
      {itens.map((i, n) => (
        <li key={i.produto_id} className="flex flex-col gap-3 p-4">
          <input type="hidden" name="item_produto" value={i.produto_id} />
          <div className="flex items-start justify-between gap-3">
            <span className="font-semibold">{i.nome}</span>
            <button type="button" onClick={() => onTirar(i.produto_id)} className="min-h-10 px-2 font-medium text-alerta" aria-label={`Tirar ${i.nome}`}>
              Tirar
            </button>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1.5">
              <span className={rotulo}>Quantidade</span>
              <Quantidade name="item_qtd" rotulo={i.nome} valor={i.quantidade} onChange={(v) => onMudar(i.produto_id, { quantidade: v })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={rotulo}>Valor por peça</span>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-texto-suave">R$</span>
                <input
                  name="item_valor"
                  inputMode="decimal"
                  aria-label={`Valor por peça de ${i.nome}`}
                  value={i.valor}
                  onChange={(ev) => onMudar(i.produto_id, { valor: mascaraDecimal(ev.target.value) })}
                  onBlur={(ev) => onMudar(i.produto_id, { valor: normalizarDecimal(ev.target.value) })}
                  className={`${campo} w-36 pl-11`}
                />
              </div>
            </div>
            <span className="ml-auto pb-3 font-semibold">{formatarReais((Number.isNaN(i.quantidade) ? 0 : i.quantidade) * lerReais(i.valor))}</span>
          </div>
          <Erro texto={erros[`itens.${n}.quantidade`] ?? erros[`itens.${n}.valor_unitario`]} />
        </li>
      ))}
    </ul>
  );
}
