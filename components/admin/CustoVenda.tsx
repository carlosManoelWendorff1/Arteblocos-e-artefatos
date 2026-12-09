"use client";

import { useRef, useState } from "react";
import { custoPorPeca } from "@/lib/custos/calculo";
import { plural } from "@/lib/custos/unidades";
import type { InsumoComUso, TracoComCusto } from "@/lib/data/custos";
import { formatarDecimal, formatarReais } from "@/lib/format";
import { mascaraDecimal, normalizarDecimal } from "@/lib/mascaras";
import type { ProdutoAdmin, TracoItem } from "@/lib/types";
import { numeroBR } from "@/lib/validation/comum";
import { CartoesCusto } from "./CartoesCusto";
import { Field } from "./Field";
import { Select } from "./Select";

type Props = {
  produto: ProdutoAdmin | null;
  tracos: TracoComCusto[];
  insumos: InsumoComUso[];
  itensPorPeca: TracoItem[];
  erros: Record<string, string>;
};
type Linha = { chave: number; insumo_id: string; qtd: string };

const ler = (s: string) => {
  const v = numeroBR(s.trim());
  return typeof v === "number" ? v : null;
};
const decimal = (v: number | null | undefined) => (v == null ? "" : formatarDecimal(v));
const dinheiro = (v: number | null | undefined) => (v == null ? "" : v.toFixed(2).replace(".", ","));

/** Bloco "Custo e venda" do cadastro de produto: traço, massa, custo manual, itens por peça e preço. */
export function CustoVenda({ produto, tracos, insumos, itensPorPeca, erros: e }: Props) {
  const [tracoId, setTracoId] = useState(produto?.traco_id ?? "");
  const [massa, setMassa] = useState(decimal(produto?.kg_massa_por_peca));
  const [manual, setManual] = useState(dinheiro(produto?.custo_manual));
  const [preco, setPreco] = useState(dinheiro(produto?.preco_sugerido));
  const proxima = useRef(itensPorPeca.length);
  const [linhas, setLinhas] = useState<Linha[]>(itensPorPeca.map((i, n) => ({ chave: n, insumo_id: i.insumo_id, qtd: formatarDecimal(i.quantidade) })));

  const usados = new Set(itensPorPeca.map((i) => i.insumo_id));
  const opcoesInsumo = insumos.filter((i) => i.ativo || usados.has(i.id));
  const opcoesTraco = tracos.filter((t) => t.ativo || t.id === produto?.traco_id);
  const insumoDe = (id: string) => insumos.find((i) => i.id === id);
  const traco = tracos.find((t) => t.id === tracoId);

  const itens = linhas.reduce((s, l) => s + (ler(l.qtd) ?? 0) * (insumoDe(l.insumo_id)?.custo_uso ?? 0), 0);
  const custo = custoPorPeca({
    custoPorKg: traco?.custo_por_kg ?? null,
    kgPorPeca: ler(massa) ?? produto?.peso_kg ?? null,
    custoManual: ler(manual),
    temTraco: Boolean(tracoId),
    itensPorPeca: itens,
  });

  const mudar = (chave: number, m: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.chave === chave ? { ...x, ...m } : x)));

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="traco" className="text-[14px] font-medium text-texto-suave">Traço</label>
          <Select id="traco" name="traco_id" value={tracoId} onChange={(ev) => setTracoId(ev.target.value)}>
            <option value="">Sem traço (comprado pronto)</option>
            {opcoesTraco.map((t) => (
              <option key={t.id} value={t.id}>{t.nome}</option>
            ))}
          </Select>
          {traco && <p className="text-[14px] text-texto-suave">{formatarReais(traco.custo_por_kg)} por kg de massa</p>}
        </div>
        {tracoId ? (
          <Field
            label="Massa por peça (kg)"
            name="kg_massa_por_peca"
            mascara="decimal"
            suffix="kg"
            valor={massa}
            onValor={setMassa}
            placeholder={produto?.peso_kg != null ? formatarDecimal(produto.peso_kg) : undefined}
            error={e.kg_massa_por_peca}
            dica="Vazio = usa o peso do produto."
          />
        ) : (
          <Field
            label="Custo por peça (R$)"
            name="custo_manual"
            mascara="dinheiro"
            valor={manual}
            onValor={setManual}
            placeholder="0,00"
            error={e.custo_manual}
            dica="Quanto custa comprar ou fazer uma peça."
          />
        )}
      </div>

      <details className="rounded-md bg-fundo p-3" open={linhas.length > 0 ? true : undefined}>
        <summary className="min-h-10 cursor-pointer py-2 font-medium">Itens por peça (opcional)</summary>
        <p className="pb-3 text-[14px] text-texto-suave">O que vai em cada peça além da massa. Ex.: ferro, 2 metros.</p>
        <ul className="flex flex-col gap-3">
          {linhas.map((l, n) => {
            const i = insumoDe(l.insumo_id);
            return (
              <li key={l.chave} className="flex flex-col gap-2">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-center">
                  <Select aria-label={`Item ${n + 1}`} name="peca_insumo" value={l.insumo_id} onChange={(ev) => mudar(l.chave, { insumo_id: ev.target.value })}>
                    <option value="">Escolha o insumo…</option>
                    {opcoesInsumo.map((o) => (
                      <option key={o.id} value={o.id}>{o.nome}</option>
                    ))}
                  </Select>
                  <div className="relative">
                    <input
                      aria-label={`Quantidade do item ${n + 1}`}
                      name="peca_qtd"
                      inputMode="decimal"
                      value={l.qtd}
                      onChange={(ev) => mudar(l.chave, { qtd: mascaraDecimal(ev.target.value, 3) })}
                      onBlur={(ev) => mudar(l.chave, { qtd: normalizarDecimal(ev.target.value, 3) })}
                      className="h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 pr-20 text-[17px] outline-none focus:border-verde"
                    />
                    {i && (
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[14px] text-texto-suave">
                        {plural(i.unidade_uso.nome)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setLinhas((x) => x.filter((y) => y.chave !== l.chave))}
                    aria-label={`Tirar item ${n + 1}`}
                    className="min-h-10 px-2 font-medium text-alerta"
                  >
                    Tirar
                  </button>
                </div>
                {(e[`itens.${n}.insumo`] ?? e[`itens.${n}.quantidade`]) && (
                  <p className="text-[14px] font-medium text-alerta">{e[`itens.${n}.insumo`] ?? e[`itens.${n}.quantidade`]}</p>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={() => setLinhas((l) => [...l, { chave: proxima.current++, insumo_id: "", qtd: "" }])}
          className="mt-3 min-h-12 rounded-md border-[1.5px] border-dashed border-verde px-5 font-semibold text-verde"
        >
          + Adicionar item
        </button>
      </details>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Preço sugerido"
          name="preco_sugerido"
          mascara="dinheiro"
          valor={preco}
          onValor={setPreco}
          error={e.preco_sugerido}
          placeholder="0,00"
          dica="Só para vocês — não aparece no site."
        />
      </div>

      <CartoesCusto custo={custo} preco={ler(preco)} />
    </>
  );
}
