"use client";

import { useActionState, useId, useState, useTransition } from "react";
import { salvarOpcao } from "@/app/admin/configuracoes/cadastros-actions";
import { type EstadoVenda, salvarVenda } from "@/app/admin/vendas/actions";
import type { OpcoesVenda } from "@/lib/data/consultas-admin";
import { formatarReais } from "@/lib/format";
import { mascaraDecimal, mascaraInteiro, normalizarDecimal } from "@/lib/mascaras";
import type { Cliente } from "@/lib/types";
import { numeroBR } from "@/lib/validation/comum";
import { aReceber, totalSugerido, valorPagoAoDesmarcar } from "@/lib/vendas/calculo";
import { Interruptor, Opcao } from "./Opcao";
import { Quantidade } from "./Quantidade";
import { type ClienteEscolhido, SeletorCliente } from "./SeletorCliente";
import { ChaveEnvio } from "./ChaveEnvio";
import { Select } from "./Select";
import { SeletorProdutos } from "./SeletorProdutos";

export type VendaInicial = {
  id: string;
  data: string;
  cliente: ClienteEscolhido;
  itens: { produto_id: string; nome: string; quantidade: number; valor_unitario: number }[];
  frete_cobrado: boolean;
  frete_valor: number;
  total: number;
  forma_pagamento_id: string | null;
  parcelas: number;
  valor_pago: number;
  conta_id: string | null;
  pago: boolean;
  nota_emitida: boolean;
  entregue: boolean;
  observacao: string | null;
  /** Versão da venda quando a página abriu: o banco recusa se outra pessoa salvou depois. */
  atualizado_em: string;
};

type Props = OpcoesVenda & { clientes: Cliente[]; hoje: string; venda: VendaInicial | null; salvo?: boolean };

type ItemTela = { produto_id: string; nome: string; quantidade: number; valor: string };

/** 30 → "30,00" (como a pessoa digitaria). */
const dinheiro = (v: number) => v.toFixed(2).replace(".", ",");
/** "1.250,50" → 1250.5; vazio ou inválido → 0. */
function lerReais(s: string): number {
  const v = numeroBR(s.trim());
  return typeof v === "number" && v >= 0 ? v : 0;
}

const campo = "h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";
const rotulo = "text-[14px] font-medium text-texto-suave";

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <h2 className="font-display text-[24px] leading-none font-semibold text-verde">{titulo}</h2>
      {children}
    </section>
  );
}

const Erro = ({ texto }: { texto?: string }) => (texto ? <p className="text-[14px] font-medium text-alerta">{texto}</p> : null);

export function VendaForm({ produtos, formas, contas: contasIniciais, clientes, hoje, venda, salvo = false }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoVenda, FormData>(
    salvarVenda.bind(null, venda?.id ?? null),
    salvo ? { ok: true } : {},
  );
  const e = estado.erros ?? {};
  const ids = { data: useId(), total: useId(), frete: useId(), pago: useId(), conta: useId(), parcelas: useId(), obs: useId() };

  const [cliente, setCliente] = useState<ClienteEscolhido>(venda?.cliente ?? null);
  const [itens, setItens] = useState<ItemTela[]>(
    venda?.itens.map((i) => ({ produto_id: i.produto_id, nome: i.nome, quantidade: i.quantidade, valor: dinheiro(i.valor_unitario) })) ?? [],
  );
  const [freteCobrado, setFreteCobrado] = useState(venda?.frete_cobrado ?? false);
  const [freteValor, setFreteValor] = useState(venda?.frete_cobrado ? dinheiro(venda.frete_valor) : "");
  const [forma, setForma] = useState(venda?.forma_pagamento_id ?? "");
  const [parcelado, setParcelado] = useState((venda?.parcelas ?? 1) > 1);
  const [parcelas, setParcelas] = useState(String(Math.max(venda?.parcelas ?? 2, 2)));
  const [conta, setConta] = useState(venda?.conta_id ?? "");
  const [contas, setContas] = useState(contasIniciais);
  const [novaConta, setNovaConta] = useState<string | null>(null);
  const [erroConta, setErroConta] = useState<string | null>(null);
  const [criandoConta, iniciarConta] = useTransition();

  function criarConta() {
    const nome = (novaConta ?? "").trim();
    iniciarConta(async () => {
      const r = await salvarOpcao("contas_recebimento", null, nome);
      if (r.erro || !r.id) return setErroConta(r.erro ?? "Não foi possível salvar. Tente de novo.");
      setContas((l) => [...l, { id: r.id!, nome, ativo: true, ordem: l.length + 1 }]);
      setConta(r.id);
      setNovaConta(null);
      setErroConta(null);
    });
  }
  const [pago, setPago] = useState(venda?.pago ?? false);
  const [valorPago, setValorPago] = useState(venda && venda.valor_pago > 0 ? dinheiro(venda.valor_pago) : "");
  const [notaEmitida, setNotaEmitida] = useState(venda?.nota_emitida ?? false);
  const [entregue, setEntregue] = useState(venda?.entregue ?? false);

  const numItens = itens.map((i) => ({ quantidade: Number.isNaN(i.quantidade) ? 0 : i.quantidade, valor_unitario: lerReais(i.valor) }));
  const sugerido = totalSugerido({ itens: numItens, freteCobrado, freteValor: lerReais(freteValor) });
  const [totalDigitado, setTotalDigitado] = useState<string | null>(() => {
    if (!venda) return null;
    const original = totalSugerido({
      itens: venda.itens,
      freteCobrado: venda.frete_cobrado,
      freteValor: venda.frete_valor,
    });
    return Math.abs(original - venda.total) > 0.004 ? dinheiro(venda.total) : null;
  });
  const total = totalDigitado === null ? sugerido : lerReais(totalDigitado);
  const diferenca = Math.round((sugerido - total) * 100) / 100;
  // "Já está pago" quer dizer pago tudo: o valor pago é sempre o total (o servidor confere de novo).
  const valorPagoTela = pago ? dinheiro(total) : valorPago;
  const falta = aReceber({ total, valorPago: lerReais(valorPagoTela), pago });
  // Total calculado quando a pessoa digitou o total final. Se os produtos ou o frete mudarem
  // depois, o desconto/acréscimo muda sem ela perceber: avisa para conferir.
  const [sugeridoAoDigitar, setSugeridoAoDigitar] = useState<number | null>(() =>
    venda ? totalSugerido({ itens: venda.itens, freteCobrado: venda.frete_cobrado, freteValor: venda.frete_valor }) : null,
  );
  const totalDesatualizado = totalDigitado !== null && sugeridoAoDigitar !== null && Math.abs(sugeridoAoDigitar - sugerido) > 0.004;

  function alternarProduto(id: string) {
    if (itens.some((i) => i.produto_id === id)) {
      setItens((l) => l.filter((i) => i.produto_id !== id));
      return;
    }
    const p = produtos.find((x) => x.id === id);
    if (!p) return;
    setItens((l) => [...l, { produto_id: id, nome: p.nome, quantidade: 1, valor: p.preco_sugerido == null ? "" : dinheiro(p.preco_sugerido) }]);
  }

  const mudarItem = (id: string, mudanca: Partial<ItemTela>) => setItens((l) => l.map((i) => (i.produto_id === id ? { ...i, ...mudanca } : i)));

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      {venda ? <input type="hidden" name="atualizado_em" value={venda.atualizado_em} /> : <ChaveEnvio />}
      <Bloco titulo="Data e cliente">
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <label htmlFor={ids.data} className={rotulo}>Data</label>
          <input id={ids.data} name="data" type="date" defaultValue={venda?.data ?? hoje} className={campo} />
          <Erro texto={e.data} />
        </div>
        <SeletorCliente clientes={clientes} valor={cliente} onChange={setCliente} />
      </Bloco>

      <Bloco titulo="Produtos">
        <SeletorProdutos produtos={produtos} selecionados={itens.map((i) => i.produto_id)} onAlternar={alternarProduto} />
        <Erro texto={e.itens} />
        {itens.length > 0 && (
          <ul className="flex flex-col divide-y divide-borda rounded-md border border-borda">
            {itens.map((i, n) => (
              <li key={i.produto_id} className="flex flex-col gap-3 p-4">
                <input type="hidden" name="item_produto" value={i.produto_id} />
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold">{i.nome}</span>
                  <button type="button" onClick={() => alternarProduto(i.produto_id)} className="min-h-10 px-2 font-medium text-alerta" aria-label={`Tirar ${i.nome}`}>
                    Tirar
                  </button>
                </div>
                <div className="flex flex-wrap items-end gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span className={rotulo}>Quantidade</span>
                    <Quantidade name="item_qtd" rotulo={i.nome} valor={i.quantidade} onChange={(v) => mudarItem(i.produto_id, { quantidade: v })} />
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
                        onChange={(ev) => mudarItem(i.produto_id, { valor: mascaraDecimal(ev.target.value) })}
                        onBlur={(ev) => mudarItem(i.produto_id, { valor: normalizarDecimal(ev.target.value) })}
                        className={`${campo} w-36 pl-11`}
                      />
                    </div>
                  </div>
                  <span className="ml-auto pb-3 font-semibold">{formatarReais(numItens[n].quantidade * numItens[n].valor_unitario)}</span>
                </div>
                <Erro texto={e[`itens.${n}.quantidade`] ?? e[`itens.${n}.valor_unitario`]} />
              </li>
            ))}
          </ul>
        )}
      </Bloco>

      <Bloco titulo="Frete">
        <Interruptor name="frete_cobrado" rotulo="Cobrar frete" checked={freteCobrado} onChange={setFreteCobrado} />
        {freteCobrado && (
          <div className="flex flex-col gap-1.5 sm:max-w-xs">
            <label htmlFor={ids.frete} className={rotulo}>Valor do frete</label>
            <input id={ids.frete} name="frete_valor" inputMode="decimal" placeholder="0,00" value={freteValor} onChange={(ev) => setFreteValor(mascaraDecimal(ev.target.value))} onBlur={(ev) => setFreteValor(normalizarDecimal(ev.target.value))} className={campo} />
            <Erro texto={e.frete_valor} />
          </div>
        )}
      </Bloco>

      <Bloco titulo="Total">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-texto-suave">Produtos{freteCobrado ? " + frete" : ""}</span>
          <span data-testid="total-sugerido" className="font-display text-[32px] leading-none font-semibold text-verde">{formatarReais(sugerido)}</span>
        </div>
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <label htmlFor={ids.total} className={rotulo}>Total final</label>
          <input
            id={ids.total}
            name="total"
            inputMode="decimal"
            value={totalDigitado ?? dinheiro(sugerido)}
            onChange={(ev) => {
              setTotalDigitado(mascaraDecimal(ev.target.value));
              setSugeridoAoDigitar(sugerido);
            }}
            onBlur={(ev) => {
              const v = normalizarDecimal(ev.target.value);
              if (v !== ev.target.value) setTotalDigitado(v);
            }}
            className={campo}
          />
          <Erro texto={e.total} />
        </div>
        {totalDesatualizado && (
          <p role="alert" className="rounded-md bg-alerta/10 px-3 py-2 font-medium text-alerta">
            Os produtos ou o frete mudaram depois que você digitou o total. Confira o total final.
          </p>
        )}
        {totalDigitado !== null && diferenca !== 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="rounded-md bg-terracota/15 px-3 py-2 font-medium text-terracota-escuro">
              {diferenca > 0 ? `Desconto de ${formatarReais(diferenca)}` : `Acréscimo de ${formatarReais(-diferenca)}`}
            </p>
            <button
              type="button"
              onClick={() => {
                setTotalDigitado(null);
                setSugeridoAoDigitar(null);
              }}
              className="min-h-10 font-medium text-verde underline"
            >
              Usar o total calculado
            </button>
          </div>
        )}
      </Bloco>

      <Bloco titulo="Pagamento">
        <fieldset className="flex flex-col gap-2">
          <legend className={`${rotulo} mb-2`}>Forma de pagamento</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {formas.map((f) => (
              <Opcao key={f.id} name="forma_pagamento_id" value={f.id} rotulo={f.nome} checked={forma === f.id} onChange={() => setForma(f.id)} />
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className={`${rotulo} mb-2`}>Condição</legend>
          <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
            <Opcao name="condicao" value="avista" rotulo="À vista" checked={!parcelado} onChange={() => setParcelado(false)} />
            <Opcao name="condicao" value="parcelado" rotulo="Parcelado" checked={parcelado} onChange={() => setParcelado(true)} />
          </div>
          {parcelado ? (
            <div className="flex flex-col gap-1.5 sm:max-w-[10rem]">
              <label htmlFor={ids.parcelas} className={rotulo}>Nº de parcelas</label>
              <input id={ids.parcelas} name="parcelas" type="text" inputMode="numeric" value={parcelas} onChange={(ev) => setParcelas(mascaraInteiro(ev.target.value).slice(0, 2))} className={campo} />
              <Erro texto={e.parcelas} />
            </div>
          ) : (
            <input type="hidden" name="parcelas" value="1" />
          )}
        </fieldset>

        <Interruptor
          name="pago"
          rotulo="Já está pago"
          dica="Ligue quando o cliente pagou tudo."
          checked={pago}
          onChange={(v) => {
            setPago(v);
            // Ao desligar, o valor que estava na tela era o total: volta a zero (valorPagoAoDesmarcar).
            if (!v) {
              const resto = valorPagoAoDesmarcar({ valorPago: lerReais(valorPagoTela), total });
              setValorPago(resto > 0 ? dinheiro(resto) : "");
            }
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.pago} className={rotulo}>Valor pago</label>
            <input
              id={ids.pago}
              name="valor_pago"
              inputMode="decimal"
              placeholder="0,00"
              value={valorPagoTela}
              readOnly={pago}
              aria-describedby={pago ? `${ids.pago}-dica` : undefined}
              onChange={(ev) => setValorPago(mascaraDecimal(ev.target.value))}
              onBlur={(ev) => !pago && setValorPago(normalizarDecimal(ev.target.value))}
              className={`${campo} read-only:bg-fundo read-only:text-texto-suave`}
            />
            {pago && <p id={`${ids.pago}-dica`} className="text-[14px] text-texto-suave">Igual ao total, porque está pago.</p>}
            <Erro texto={e.valor_pago} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.conta} className={rotulo}>Conta que recebeu</label>
            <Select id={ids.conta} name="conta_id" value={conta} onChange={(ev) => setConta(ev.target.value)}>
              <option value="">Escolha…</option>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </Select>
            {novaConta === null ? (
              <button type="button" onClick={() => setNovaConta("")} className="self-start py-2 text-[15px] font-medium text-terracota-escuro">
                + Nova conta
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  aria-label="Nome da nova conta"
                  placeholder="Ex.: Banco do Brasil"
                  value={novaConta}
                  onChange={(ev) => setNovaConta(ev.target.value)}
                  className={`${campo} basis-full`}
                />
                <button type="button" onClick={criarConta} disabled={criandoConta} className="h-12 flex-1 rounded-md bg-verde px-4 font-semibold text-superficie disabled:opacity-60">
                  {criandoConta ? "Criando…" : "Criar conta"}
                </button>
                <button type="button" onClick={() => { setNovaConta(null); setErroConta(null); }} className="h-12 px-3 text-texto-suave">Cancelar</button>
                {erroConta && <p role="alert" className="w-full text-[14px] font-medium text-alerta">{erroConta}</p>}
              </div>
            )}
          </div>
        </div>
        {falta > 0 && <p className="font-medium text-terracota-escuro">Falta receber {formatarReais(falta)}</p>}
      </Bloco>

      <Bloco titulo="Nota e entrega">
        <Interruptor name="nota_emitida" rotulo="Nota emitida" checked={notaEmitida} onChange={setNotaEmitida} />
        <Interruptor name="entregue" rotulo="Entregue" checked={entregue} onChange={setEntregue} />
      </Bloco>

      <Bloco titulo="Observação">
        <label htmlFor={ids.obs} className="sr-only">Observação</label>
        <textarea
          id={ids.obs}
          name="observacao"
          rows={3}
          defaultValue={venda?.observacao ?? ""}
          placeholder="Ex.: entregar no sábado de manhã"
          className="rounded-md border-[1.5px] border-borda bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde"
        />
      </Bloco>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:bottom-0">
        {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Venda salva</p>}
        {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
        {Object.keys(e).length > 0 && <p role="alert" className="px-1 text-alerta">Confira os campos marcados.</p>}
        <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Salvando…" : `Salvar venda · ${formatarReais(total)}`}
        </button>
      </div>
    </form>
  );
}
