"use client";

import { useActionState, useId, useState, useTransition } from "react";
import { alternarInsumo, type EstadoCusto, salvarInsumo } from "@/app/admin/custos/actions";
import { custoPorUnidadeUso } from "@/lib/custos/calculo";
import { fatorSugerido, plural, UNIDADES_COMPRA } from "@/lib/custos/unidades";
import type { InsumoComUso } from "@/lib/data/custos";
import { formatarDecimal, formatarReais } from "@/lib/format";
import type { UnidadeCompra, UnidadeUso } from "@/lib/types";
import { numeroBR } from "@/lib/validation/comum";
import { Field } from "./Field";
import { Select } from "./Select";

type Props = { insumo: InsumoComUso | null; unidades: UnidadeUso[]; salvo?: boolean };

const rotulo = "text-[14px] font-medium text-texto-suave";
const Erro = ({ texto }: { texto?: string }) => (texto ? <p className="text-[14px] font-medium text-alerta">{texto}</p> : null);
const lerNumero = (s: string) => {
  const v = numeroBR(s.trim());
  return typeof v === "number" ? v : null;
};

export function InsumoForm({ insumo, unidades, salvo = false }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoCusto, FormData>(salvarInsumo.bind(null, insumo?.id ?? null), salvo ? { ok: true } : {});
  const e = estado.erros ?? {};
  const ids = { compra: useId(), uso: useId() };

  const [compra, setCompra] = useState<UnidadeCompra | "">(insumo?.unidade_compra ?? "");
  const [usoId, setUsoId] = useState(insumo?.unidade_uso_id ?? "");
  const [preco, setPreco] = useState(insumo ? formatarDecimal(insumo.preco_compra, 2) : "");
  const [fator, setFator] = useState(insumo ? formatarDecimal(insumo.fator_conversao, 4) : "");
  // Depois que a pessoa digita o fator, não mexemos mais nele.
  const [fatorDigitado, setFatorDigitado] = useState(insumo !== null);

  const uso = unidades.find((u) => u.id === usoId) ?? null;
  const sugerido = compra && uso ? fatorSugerido(compra, uso) : null;

  function mudar(novaCompra: UnidadeCompra | "", novoUsoId: string) {
    setCompra(novaCompra);
    setUsoId(novoUsoId);
    const novoUso = unidades.find((u) => u.id === novoUsoId);
    if (fatorDigitado || !novaCompra || !novoUso) return;
    const s = fatorSugerido(novaCompra, novoUso);
    setFator(s === null ? "" : formatarDecimal(s));
  }

  const custoUso = (() => {
    const p = lerNumero(preco);
    const f = lerNumero(fator);
    return p === null || f === null ? null : custoPorUnidadeUso(p, f);
  })();
  const nomeUso = uso?.nome.toLowerCase() ?? "unidade de uso";
  const opcoesUso = unidades.filter((u) => u.ativo || u.id === insumo?.unidade_uso_id);

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <h2 className="font-display text-[24px] leading-none font-semibold text-verde">Insumo</h2>
        <Field label="Nome do insumo" name="nome" defaultValue={insumo?.nome} error={e.nome} placeholder="Ex.: Cimento, Areia, Brita" />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.compra} className={rotulo}>Unidade de compra</label>
            <Select id={ids.compra} name="unidade_compra" value={compra} onChange={(ev) => mudar(ev.target.value as UnidadeCompra, usoId)}>
              <option value="">Como vocês compram?</option>
              {UNIDADES_COMPRA.map((u) => (
                <option key={u.valor} value={u.valor}>{u.rotulo}</option>
              ))}
            </Select>
            <Erro texto={e.unidade_compra} />
          </div>
          <Field
            label="Preço de compra"
            name="preco_compra"
            mascara="dinheiro"
            valor={preco}
            onValor={setPreco}
            suffix={compra ? `/ ${compra}` : undefined}
            placeholder="0,00"
            error={e.preco_compra}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <h2 className="font-display text-[24px] leading-none font-semibold text-verde">Na massa</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.uso} className={rotulo}>Unidade de uso</label>
            <Select id={ids.uso} name="unidade_uso_id" value={usoId} onChange={(ev) => mudar(compra, ev.target.value)}>
              <option value="">Como vocês medem na massa?</option>
              {opcoesUso.map((u) => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </Select>
            <Erro texto={e.unidade_uso_id} />
          </div>
          <Field
            label={compra && uso ? `Quantos ${plural(uso.nome)} cabem em 1 ${compra}` : "Quantas unidades de uso cabem em 1 unidade de compra"}
            name="fator_conversao"
            mascara="decimal"
            valor={fator}
            onValor={(v) => {
              setFator(v);
              setFatorDigitado(true);
            }}
            error={e.fator_conversao}
            dica={
              sugerido !== null && compra === "m³" && uso?.volume_litros
                ? `1 m³ = 1000 litros ÷ ${formatarDecimal(uso.volume_litros)} litros. Pode corrigir se na prática for diferente.`
                : "Ex.: comprado em saco e usado em saco = 1."
            }
          />
        </div>
        <p className="rounded-md bg-verde-claro px-4 py-3 font-semibold text-verde">
          {custoUso === null ? "Preencha preço e quantidade para ver o custo." : `${formatarReais(custoUso)} por ${nomeUso}`}
        </p>
      </section>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:bottom-0">
        {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Insumo salvo</p>}
        {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
        {Object.keys(e).length > 0 && <p role="alert" className="px-1 text-alerta">Confira os campos marcados.</p>}
        <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Salvando…" : "Salvar insumo"}
        </button>
      </div>
    </form>
  );
}

/** Desativar/ativar: some das listas de escolha, mas continua valendo onde já é usado. */
export function AlternarInsumo({ id, ativo }: { id: string; ativo: boolean }) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={salvando}
        onClick={() => iniciar(async () => setErro((await alternarInsumo(id, !ativo)).erro ?? null))}
        className={`min-h-12 self-start rounded-md border-[1.5px] px-5 font-semibold disabled:opacity-60 ${ativo ? "border-borda text-texto-suave" : "border-verde text-verde"}`}
      >
        {ativo ? "Desativar insumo" : "Ativar insumo"}
      </button>
      {erro && <p role="alert" className="text-alerta">{erro}</p>}
    </div>
  );
}
