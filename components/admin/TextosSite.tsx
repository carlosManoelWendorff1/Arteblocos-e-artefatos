"use client";

import { useActionState, useId, useState, useTransition } from "react";
import {
  adicionarPergunta,
  type EstadoTexto,
  moverPergunta,
  removerPergunta,
  salvarHistoria,
  salvarPergunta,
  salvarTextoCategoria,
} from "@/app/admin/site/actions";
import type { Categoria, PerguntaFrequente } from "@/lib/types";

const caixa = "w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde";
const botao = "min-h-12 self-start rounded-md bg-verde px-5 font-semibold text-superficie disabled:opacity-60";
const rotulo = "text-[14px] font-medium text-texto-suave";

function Aviso({ estado, pendente, ok }: { estado: EstadoTexto; pendente: boolean; ok: string }) {
  if (pendente) return null;
  if (estado.erro) return <p role="alert" className="font-medium text-alerta">{estado.erro}</p>;
  if (estado.ok) return <p role="status" className="font-medium text-sucesso">{ok}</p>;
  return null;
}

export function Bloco({ titulo, dica, children }: { titulo: string; dica: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-[24px] leading-none font-semibold text-verde">{titulo}</h2>
        <p className="text-[15px] text-texto-suave">{dica}</p>
      </div>
      {children}
    </section>
  );
}

export function FormHistoria({ sobre }: { sobre: string | null }) {
  const [estado, acao, pendente] = useActionState(salvarHistoria, {});
  const id = useId();
  return (
    <form action={acao} className="flex flex-col gap-3">
      <label htmlFor={id} className={rotulo}>Nossa história</label>
      <textarea id={id} name="sobre" rows={8} defaultValue={sobre ?? ""} className={caixa} placeholder="Como a empresa começou, quem faz as peças, há quanto tempo…" />
      <p className="text-[14px] text-texto-suave">Deixe uma linha em branco entre os parágrafos. Vazio = o site mostra um texto curto padrão.</p>
      <Aviso estado={estado} pendente={pendente} ok="História salva" />
      <button type="submit" disabled={pendente} className={botao}>{pendente ? "Salvando…" : "Salvar história"}</button>
    </form>
  );
}

export function FormCategoria({ categoria }: { categoria: Categoria }) {
  const [estado, acao, pendente] = useActionState(salvarTextoCategoria.bind(null, categoria.id), {});
  return (
    <form action={acao} className="flex flex-col gap-2 border-t border-borda pt-4 first:border-0 first:pt-0">
      <h3 className="font-semibold">{categoria.nome}</h3>
      <textarea
        aria-label={`Texto da categoria ${categoria.nome}`}
        name="descricao"
        rows={3}
        defaultValue={categoria.descricao ?? ""}
        className={caixa}
        placeholder={`Para que servem os ${categoria.nome.toLowerCase()}, tamanhos, acabamento…`}
      />
      <Aviso estado={estado} pendente={pendente} ok={`Texto de ${categoria.nome} salvo`} />
      <button type="submit" disabled={pendente} className={botao} aria-label={`Salvar texto de ${categoria.nome}`}>
        {pendente ? "Salvando…" : "Salvar"}
      </button>
    </form>
  );
}

function ItemPergunta({ p, n, total }: { p: PerguntaFrequente; n: number; total: number }) {
  const [estado, acao, pendente] = useActionState(salvarPergunta.bind(null, p.id), {});
  const [mexendo, iniciar] = useTransition();
  const [erroMexer, setErroMexer] = useState<string | null>(null);
  // Subir, descer e tirar mostram o erro se não salvar (antes o resultado era ignorado).
  const mexer = (acaoMexer: () => Promise<EstadoTexto>) =>
    iniciar(async () => {
      setErroMexer(null);
      const r = await acaoMexer();
      if (r.erro) setErroMexer(r.erro);
    });
  return (
    <li className="flex flex-col gap-2 border-t border-borda pt-4 first:border-0 first:pt-0">
      <form action={acao} className="flex flex-col gap-2">
        <input aria-label={`Pergunta ${n}`} name="pergunta" defaultValue={p.pergunta} className={`${caixa} h-12 py-0 font-semibold`} />
        <textarea aria-label={`Resposta ${n}`} name="resposta" rows={3} defaultValue={p.resposta} className={caixa} />
        <Aviso estado={estado} pendente={pendente} ok="Pergunta salva" />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={pendente} className={botao}>{pendente ? "Salvando…" : "Salvar"}</button>
          <button type="button" disabled={mexendo || n === 1} onClick={() => mexer(() => moverPergunta(p.id, -1))} aria-label={`Subir pergunta ${n}`} className="min-h-12 rounded-md border-[1.5px] border-borda px-4 disabled:opacity-40">↑</button>
          <button type="button" disabled={mexendo || n === total} onClick={() => mexer(() => moverPergunta(p.id, 1))} aria-label={`Descer pergunta ${n}`} className="min-h-12 rounded-md border-[1.5px] border-borda px-4 disabled:opacity-40">↓</button>
          <button
            type="button"
            disabled={mexendo}
            onClick={() => confirm("Tirar esta pergunta do site?") && mexer(() => removerPergunta(p.id))}
            className="min-h-12 px-3 font-medium text-alerta disabled:opacity-40"
          >
            Tirar
          </button>
        </div>
        {erroMexer && <p role="alert" className="font-medium text-alerta">{erroMexer}</p>}
      </form>
    </li>
  );
}

export function Perguntas({ perguntas }: { perguntas: PerguntaFrequente[] }) {
  const [estado, acao, pendente] = useActionState(adicionarPergunta, {});
  const idP = useId();
  const idR = useId();
  return (
    <div className="flex flex-col gap-5">
      {perguntas.length > 0 && (
        <ol className="flex flex-col gap-4">
          {perguntas.map((p, i) => <ItemPergunta key={p.id} p={p} n={i + 1} total={perguntas.length} />)}
        </ol>
      )}
      <form action={acao} key={perguntas.length} className="flex flex-col gap-2 rounded-md bg-fundo p-4">
        <label htmlFor={idP} className={rotulo}>Nova pergunta</label>
        <input id={idP} name="pergunta" className={`${caixa} h-12 py-0`} placeholder="Ex.: Vocês entregam?" />
        <label htmlFor={idR} className={rotulo}>Resposta da nova pergunta</label>
        <textarea id={idR} name="resposta" rows={3} className={caixa} placeholder="Ex.: Entregamos em Jaraguá do Sul e região, com frete combinado." />
        <Aviso estado={estado} pendente={pendente} ok="Pergunta adicionada" />
        <button type="submit" disabled={pendente} className={botao}>{pendente ? "Adicionando…" : "Adicionar pergunta"}</button>
      </form>
    </div>
  );
}
