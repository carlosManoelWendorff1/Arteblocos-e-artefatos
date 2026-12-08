"use client";

import { useActionState, useId, useRef, useState, useTransition } from "react";
import { alternarTraco, type EstadoCusto, salvarTraco } from "@/app/admin/custos/actions";
import { custoBetonada, custoPorKg, margem, massaAproveitada, rendimentoPorPecas } from "@/lib/custos/calculo";
import { plural } from "@/lib/custos/unidades";
import type { InsumoComUso, ProdutoMassa, TracoDetalhe } from "@/lib/data/custos";
import { formatarDecimal, formatarReais, formatarReaisPreciso } from "@/lib/format";
import { mascaraDecimal, normalizarDecimal } from "@/lib/mascaras";
import { numeroBR } from "@/lib/validation/comum";
import { Field } from "./Field";
import { Select } from "./Select";

type Props = { traco: TracoDetalhe | null; insumos: InsumoComUso[]; produtos: ProdutoMassa[]; salvo?: boolean };
type Linha = { chave: number; insumo_id: string; qtd: string };

const campo = "h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";
const rotulo = "text-[14px] font-medium text-texto-suave";
const Erro = ({ texto }: { texto?: string }) => (texto ? <p className="text-[14px] font-medium text-alerta">{texto}</p> : null);
const ler = (s: string) => {
  const v = numeroBR(s.trim());
  return typeof v === "number" ? v : null;
};

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <h2 className="font-display text-[24px] leading-none font-semibold text-verde">{titulo}</h2>
      {children}
    </section>
  );
}

export function TracoForm({ traco, insumos, produtos, salvo = false }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoCusto, FormData>(salvarTraco.bind(null, traco?.id ?? null), salvo ? { ok: true } : {});
  const e = estado.erros ?? {};
  const idProduto = useId();
  const proxima = useRef(traco?.itens.length ?? 0);

  const [linhas, setLinhas] = useState<Linha[]>(
    traco?.itens.map((i, n) => ({ chave: n, insumo_id: i.insumo_id, qtd: formatarDecimal(i.quantidade) })) ?? [],
  );
  const [outros, setOutros] = useState(traco ? formatarDecimal(traco.outros_custos, 2) : "");
  const [rendimento, setRendimento] = useState(traco ? formatarDecimal(traco.rendimento_kg) : "");
  const [perda, setPerda] = useState(traco ? formatarDecimal(traco.perda_percentual) : "");
  const [produtoId, setProdutoId] = useState("");
  const [kgPeca, setKgPeca] = useState("");
  const [pecas, setPecas] = useState("");

  const insumoDe = (id: string) => insumos.find((i) => i.id === id);
  const usados = new Set(traco?.itens.map((i) => i.insumo_id));
  const opcoes = insumos.filter((i) => i.ativo || usados.has(i.id));

  const custoLinha = (l: Linha) => {
    const i = insumoDe(l.insumo_id);
    const q = ler(l.qtd);
    return i && q !== null ? q * i.custo_uso : null;
  };
  const betonada = custoBetonada(
    linhas.map((l) => ({ quantidade: ler(l.qtd) ?? 0, custoUso: insumoDe(l.insumo_id)?.custo_uso ?? 0 })),
    ler(outros) ?? 0,
  );
  const massa = massaAproveitada(ler(rendimento) ?? 0, ler(perda) ?? 0);
  const porKg = custoPorKg(betonada, massa);

  function adicionar() {
    setLinhas((l) => [...l, { chave: proxima.current++, insumo_id: "", qtd: "" }]);
  }
  const mudar = (chave: number, m: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.chave === chave ? { ...x, ...m } : x)));

  function escolherProduto(id: string) {
    setProdutoId(id);
    const kg = produtos.find((p) => p.id === id)?.kg;
    setKgPeca(kg ? formatarDecimal(kg) : "");
  }
  const rendimentoAssistente = (() => {
    const n = ler(pecas);
    const kg = ler(kgPeca);
    return n && kg ? rendimentoPorPecas(n, kg) : null;
  })();

  return (
    <form action={acao} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start" noValidate>
      <div className="flex flex-col gap-5">
        <Bloco titulo="Traço">
          <Field label="Nome do traço" name="nome" defaultValue={traco?.nome} error={e.nome} placeholder="Ex.: Massa padrão" />
        </Bloco>

        <Bloco titulo="O que vai em 1 betonada">
          {linhas.length > 0 && (
            <ul className="flex flex-col gap-3">
              {linhas.map((l, n) => {
                const i = insumoDe(l.insumo_id);
                const custo = custoLinha(l);
                return (
                  <li key={l.chave} className="flex flex-col gap-2 rounded-md bg-fundo p-3">
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-center">
                      <Select aria-label={`Insumo ${n + 1}`} name="item_insumo" value={l.insumo_id} onChange={(ev) => mudar(l.chave, { insumo_id: ev.target.value })}>
                        <option value="">Escolha o insumo…</option>
                        {opcoes.map((o) => (
                          <option key={o.id} value={o.id}>{o.nome}</option>
                        ))}
                      </Select>
                      <div className="relative">
                        <input
                          aria-label={`Quantidade ${n + 1}`}
                          name="item_qtd"
                          inputMode="decimal"
                          value={l.qtd}
                          onChange={(ev) => mudar(l.chave, { qtd: mascaraDecimal(ev.target.value, 3) })}
                          onBlur={(ev) => mudar(l.chave, { qtd: normalizarDecimal(ev.target.value, 3) })}
                          className={`${campo} pr-20`}
                        />
                        {i && (
                          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[14px] text-texto-suave">
                            {plural(i.unidade_uso.nome)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="font-semibold">{custo === null ? "—" : formatarReais(custo)}</span>
                        <button
                          type="button"
                          onClick={() => setLinhas((x) => x.filter((y) => y.chave !== l.chave))}
                          aria-label={`Tirar linha ${n + 1}`}
                          className="min-h-10 px-2 font-medium text-alerta"
                        >
                          Tirar
                        </button>
                      </div>
                    </div>
                    {i && (
                      <p className="text-[14px] text-texto-suave">
                        {formatarReais(i.preco_compra)} / {i.unidade_compra} · {formatarReais(i.custo_uso)} por {i.unidade_uso.nome.toLowerCase()}
                      </p>
                    )}
                    <Erro texto={e[`itens.${n}.insumo`] ?? e[`itens.${n}.quantidade`]} />
                  </li>
                );
              })}
            </ul>
          )}
          <Erro texto={e.itens} />
          <button type="button" onClick={adicionar} className="min-h-12 rounded-md border-[1.5px] border-dashed border-verde px-5 font-semibold text-verde">
            + Adicionar insumo
          </button>
          <div className="grid gap-4 border-t border-borda pt-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <Field
              label="Descrição dos outros custos"
              name="outros_descricao"
              defaultValue={traco?.outros_descricao}
              placeholder="Ex.: energia, desmoldante"
            />
            <Field label="Valor dos outros custos" name="outros_custos" mascara="dinheiro" valor={outros} onValor={setOutros} placeholder="0,00" error={e.outros_custos} />
          </div>
        </Bloco>

        <Bloco titulo="Rendimento">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="1 betonada rende (kg de massa)"
              name="rendimento_kg"
              mascara="decimal"
              valor={rendimento}
              onValor={setRendimento}
              suffix="kg"
              error={e.rendimento_kg}
            />
            <Field
              label="Perda por betonada (%)"
              name="perda_percentual"
              mascara="decimal"
              valor={perda}
              onValor={setPerda}
              suffix="%"
              placeholder="0"
              error={e.perda_percentual}
              dica="Massa que sobra, cai ou é jogada fora."
            />
          </div>
          <div className="flex flex-col gap-3 rounded-md bg-terracota-claro p-4">
            <p>Não sabe em kg? Diga quantas peças uma betonada enche:</p>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={idProduto} className={rotulo}>Produto que a betonada enche</label>
              <Select id={idProduto} value={produtoId} onChange={(ev) => escolherProduto(ev.target.value)}>
                <option value="">Escolha o produto…</option>
                {produtos.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantas peças" name="" mascara="inteiro" valor={pecas} onValor={setPecas} />
              <Field label="kg por peça" name="" mascara="decimal" valor={kgPeca} onValor={setKgPeca} suffix="kg" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{rendimentoAssistente === null ? "" : `= ${formatarDecimal(rendimentoAssistente)} kg`}</span>
              <button
                type="button"
                disabled={rendimentoAssistente === null}
                onClick={() => rendimentoAssistente !== null && setRendimento(formatarDecimal(rendimentoAssistente))}
                className="min-h-12 rounded-md bg-verde px-5 font-semibold text-superficie disabled:opacity-50"
              >
                Usar
              </button>
            </div>
          </div>
        </Bloco>
      </div>

      <div className="flex flex-col gap-5 lg:sticky lg:top-6">
        <section aria-labelledby="resumo-traco" className="flex flex-col gap-3 rounded-lg bg-verde p-5 text-superficie">
          <h2 id="resumo-traco" className="font-display text-[24px] leading-none font-semibold">Resumo</h2>
          <dl className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-verde-claro">Custo da betonada</dt>
              <dd className="font-display text-[28px] leading-none font-semibold">{betonada === null ? "—" : formatarReais(betonada)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-verde-claro">Massa aproveitada</dt>
              <dd className="font-semibold">{massa === null ? "—" : `${formatarDecimal(massa)} kg`}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-verde-claro">Custo por kg</dt>
              <dd className="font-semibold">{porKg === null ? "—" : `${formatarReaisPreciso(porKg)} por kg`}</dd>
            </div>
          </dl>
          {traco && traco.produtos.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-white/20 pt-3">
              <p className="text-[14px] text-verde-claro">Produtos que usam este traço</p>
              <ul className="flex flex-col gap-1.5">
                {traco.produtos.map((p) => {
                  const m = margem(p.preco_sugerido, p.custo_por_peca);
                  return (
                    <li key={p.id} className="flex items-baseline justify-between gap-3">
                      <span>{p.nome}</span>
                      <span className="font-semibold">
                        {p.custo_por_peca === null ? "—" : formatarReais(p.custo_por_peca)}
                        {m && <span className="ml-2 text-verde-claro">{m.percentual}%</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:static">
          {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Traço salvo</p>}
          {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
          {Object.keys(e).length > 0 && <p role="alert" className="px-1 text-alerta">Confira os campos marcados.</p>}
          <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
            {salvando ? "Salvando…" : "Salvar traço"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function AlternarTraco({ id, ativo }: { id: string; ativo: boolean }) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={salvando}
        onClick={() => iniciar(async () => setErro((await alternarTraco(id, !ativo)).erro ?? null))}
        className={`min-h-12 self-start rounded-md border-[1.5px] px-5 font-semibold disabled:opacity-60 ${ativo ? "border-borda text-texto-suave" : "border-verde text-verde"}`}
      >
        {ativo ? "Desativar traço" : "Ativar traço"}
      </button>
      {erro && <p role="alert" className="text-alerta">{erro}</p>}
    </div>
  );
}
