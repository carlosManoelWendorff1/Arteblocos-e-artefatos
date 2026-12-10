"use client";

import { useActionState, useId, useState } from "react";
import { type EstadoProposta, salvarProposta } from "@/app/admin/propostas/actions";
import type { ProdutoVenda } from "@/lib/data/consultas-admin";
import type { PadroesProposta } from "@/lib/data/propostas";
import { formatarReais } from "@/lib/format";
import { mascaraDecimal, normalizarDecimal } from "@/lib/mascaras";
import { FRETE_TIPOS, type FreteTipo, ROTULO_FRETE, somarDias, totaisProposta } from "@/lib/propostas/calculo";
import type { Cliente } from "@/lib/types";
import { ChaveEnvio } from "./ChaveEnvio";
import { ItensPedido, type ItemTela } from "./ItensPedido";
import { Opcao } from "./Opcao";
import { Bloco, campo, dinheiro, Erro, lerReais, rotulo } from "./PecasForm";
import { type ClienteEscolhido, SeletorCliente } from "./SeletorCliente";
import { SeletorProdutos } from "./SeletorProdutos";

export type PropostaInicial = {
  id: string;
  data: string;
  validade: string;
  cliente: ClienteEscolhido;
  itens: { produto_id: string; nome: string; quantidade: number; valor_unitario: number }[];
  frete_tipo: FreteTipo;
  frete_valor: number;
  entrega_texto: string | null;
  pagamento_texto: string | null;
  texto_explicativo: string | null;
  observacao: string | null;
  atualizado_em: string;
};

type Props = {
  produtos: ProdutoVenda[];
  clientes: Cliente[];
  hoje: string;
  padroes: PadroesProposta;
  proposta: PropostaInicial | null;
  salvo?: boolean;
};

const areaTexto = "rounded-md border-[1.5px] border-borda bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde";

export function PropostaForm({ produtos, clientes, hoje, padroes, proposta, salvo = false }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoProposta, FormData>(
    salvarProposta.bind(null, proposta?.id ?? null),
    salvo ? { ok: true } : {},
  );
  const e = estado.erros ?? {};
  const ids = { data: useId(), validade: useId(), frete: useId(), entrega: useId(), pagamento: useId(), texto: useId(), obs: useId() };

  const [data, setData] = useState(proposta?.data ?? hoje);
  const [validade, setValidade] = useState(proposta?.validade ?? somarDias(hoje, padroes.validadeDias));
  const [cliente, setCliente] = useState<ClienteEscolhido>(proposta?.cliente ?? null);
  const [itens, setItens] = useState<ItemTela[]>(
    proposta?.itens.map((i) => ({ produto_id: i.produto_id, nome: i.nome, quantidade: i.quantidade, valor: dinheiro(i.valor_unitario) })) ?? [],
  );
  const [freteTipo, setFreteTipo] = useState<FreteTipo>(proposta?.frete_tipo ?? "nao_cobrado");
  const [freteValor, setFreteValor] = useState(proposta?.frete_tipo === "cobrado" ? dinheiro(proposta.frete_valor) : "");

  const totais = totaisProposta({
    itens: itens.map((i) => ({ quantidade: Number.isNaN(i.quantidade) ? 0 : i.quantidade, valor_unitario: lerReais(i.valor) })),
    freteTipo,
    freteValor: lerReais(freteValor),
  });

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
      {proposta ? <input type="hidden" name="atualizado_em" value={proposta.atualizado_em} /> : <ChaveEnvio />}
      <p className="text-[15px] text-texto-suave">Os textos já vêm das Configurações. O que mudar aqui vale só para esta proposta.</p>
      <Bloco titulo="Cliente e datas">
        <SeletorCliente clientes={clientes} valor={cliente} onChange={setCliente} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.data} className={rotulo}>Data da proposta</label>
            <input
              id={ids.data}
              name="data"
              type="date"
              value={data}
              onChange={(ev) => {
                // Proposta nova: a validade acompanha a data.
                if (!proposta && ev.target.value) setValidade(somarDias(ev.target.value, padroes.validadeDias));
                setData(ev.target.value);
              }}
              className={campo}
            />
            <Erro texto={e.data} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.validade} className={rotulo}>Válida até</label>
            <input id={ids.validade} name="validade" type="date" value={validade} onChange={(ev) => setValidade(ev.target.value)} className={campo} />
            <Erro texto={e.validade} />
          </div>
        </div>
      </Bloco>

      <Bloco titulo="Produtos">
        <SeletorProdutos produtos={produtos} selecionados={itens.map((i) => i.produto_id)} onAlternar={alternarProduto} />
        <Erro texto={e.itens} />
        <ItensPedido itens={itens} erros={e} onMudar={mudarItem} onTirar={alternarProduto} />
      </Bloco>

      <Bloco titulo="Frete e entrega">
        <fieldset className="flex flex-col gap-2">
          <legend className={`${rotulo} mb-2`}>Frete</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {FRETE_TIPOS.map((t) => (
              <Opcao key={t} name="frete_tipo" value={t} rotulo={ROTULO_FRETE[t]} checked={freteTipo === t} onChange={() => setFreteTipo(t)} />
            ))}
          </div>
          <Erro texto={e.frete_tipo} />
        </fieldset>
        {freteTipo === "cobrado" && (
          <div className="flex flex-col gap-1.5 sm:max-w-xs">
            <label htmlFor={ids.frete} className={rotulo}>Valor do frete</label>
            <input id={ids.frete} name="frete_valor" inputMode="decimal" placeholder="0,00" value={freteValor} onChange={(ev) => setFreteValor(mascaraDecimal(ev.target.value))} onBlur={(ev) => setFreteValor(normalizarDecimal(ev.target.value))} className={campo} />
            <Erro texto={e.frete_valor} />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.entrega} className={rotulo}>Prazo e informações de entrega</label>
          <textarea id={ids.entrega} name="entrega_texto" rows={2} defaultValue={proposta ? (proposta.entrega_texto ?? "") : padroes.entrega} placeholder="Ex.: entrega em até 15 dias depois da aprovação" className={areaTexto} />
        </div>
      </Bloco>

      <Bloco titulo="Pagamento">
        <label htmlFor={ids.pagamento} className="sr-only">Forma e condição de pagamento</label>
        <textarea id={ids.pagamento} name="pagamento_texto" rows={2} defaultValue={proposta ? (proposta.pagamento_texto ?? "") : padroes.pagamento} placeholder="Ex.: Pix à vista, ou 50% na encomenda e 50% na entrega" className={areaTexto} />
      </Bloco>

      <Bloco titulo="Como trabalhamos">
                <label htmlFor={ids.texto} className="sr-only">Texto explicativo</label>
        <textarea id={ids.texto} name="texto_explicativo" rows={8} defaultValue={proposta ? (proposta.texto_explicativo ?? "") : padroes.textoPadrao} className={areaTexto} />
      </Bloco>

      <Bloco titulo="Observações">
        <label htmlFor={ids.obs} className="sr-only">Observações</label>
        <textarea id={ids.obs} name="observacao" rows={2} defaultValue={proposta ? (proposta.observacao ?? "") : padroes.observacao} placeholder="Aparece no fim da proposta" className={areaTexto} />
      </Bloco>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:bottom-0">
        {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Proposta salva</p>}
        {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
        {Object.keys(e).length > 0 && <p role="alert" className="px-1 text-alerta">Confira os campos marcados.</p>}
        <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Salvando…" : `Salvar proposta · ${formatarReais(totais.total)}`}
        </button>
      </div>
    </form>
  );
}
