"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { criarClienteRapido } from "@/app/admin/clientes/actions";
import type { Cliente } from "@/lib/types";
import { mascaraCep, mascaraCpfCnpj, mascaraTelefone } from "@/lib/mascaras";
import { formatarTelefone } from "@/lib/whatsapp";

export type ClienteEscolhido = { id: string; nome: string } | null;

type Props = { clientes: Cliente[]; valor: ClienteEscolhido; onChange: (c: ClienteEscolhido) => void };

const campo = "h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";
const botaoSec = "min-h-12 rounded-md border-[1.5px] border-borda bg-superficie px-4 font-semibold";

/** Cliente da venda: sem cadastro (padrão), um já cadastrado, ou um novo cadastrado aqui mesmo. */
export function SeletorCliente({ clientes: iniciais, valor, onChange }: Props) {
  const [clientes, setClientes] = useState(iniciais);
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const [novo, setNovo] = useState(false);
  const vazio = { nome: "", telefone: "", cpf_cnpj: "", cep: "", endereco: "", observacao: "" };
  const [dados, setDados] = useState(vazio);
  const mudar = (campo: keyof typeof vazio, valor: string) => setDados((d) => ({ ...d, [campo]: valor }));
  const [erro, setErro] = useState<string | null>(null);
  const [criando, iniciar] = useTransition();

  const termo = busca.trim().toLowerCase();
  const digitos = termo.replace(/\D/g, "");
  // Sem nada digitado, mostra todos (em ordem alfabética); digitando, filtra.
  const achados = aberto || termo
    ? clientes
        .filter((c) => !termo || c.nome.toLowerCase().includes(termo) || (digitos.length >= 3 && (c.telefone ?? "").includes(digitos)))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    : [];

  // Fecha a lista ao tocar fora dela.
  useEffect(() => {
    if (!aberto) return;
    const fora = (ev: PointerEvent) => {
      if (caixa.current && !caixa.current.contains(ev.target as Node)) setAberto(false);
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);

  function cadastrar() {
    iniciar(async () => {
      const r = await criarClienteRapido(dados);
      if ("erro" in r) return setErro(r.erro);
      setClientes((l) => [...l, r]);
      onChange({ id: r.id, nome: r.nome });
      setNovo(false);
      setDados(vazio);
      setErro(null);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="cliente_id" value={valor?.id ?? ""} />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-fundo px-4 py-3">
        <span className="font-semibold">Cliente: {valor ? valor.nome : "Sem cadastro"}</span>
        {valor && (
          <button type="button" onClick={() => onChange(null)} className="min-h-10 font-medium text-verde underline">
            Vender sem cadastro
          </button>
        )}
      </div>

      {novo ? (
        <div className="flex flex-col gap-3 rounded-md border border-borda p-4">
          <input aria-label="Nome completo do cliente" placeholder="Nome completo" value={dados.nome} onChange={(e) => mudar("nome", e.target.value)} className={campo} />
          <input
            aria-label="Telefone do cliente"
            placeholder="Telefone"
            type="tel"
            inputMode="tel"
            value={dados.telefone}
            onChange={(e) => mudar("telefone", mascaraTelefone(e.target.value))}
            className={campo}
          />
          <p className="text-[14px] text-texto-suave">Para a nota fiscal (pode completar depois):</p>
          <input aria-label="CPF ou CNPJ do cliente" placeholder="CPF ou CNPJ" inputMode="numeric" value={dados.cpf_cnpj} onChange={(e) => mudar("cpf_cnpj", mascaraCpfCnpj(e.target.value))} className={campo} />
          <input aria-label="CEP do cliente" placeholder="CEP" inputMode="numeric" value={dados.cep} onChange={(e) => mudar("cep", mascaraCep(e.target.value))} className={campo} />
          <input aria-label="Endereço do cliente" placeholder="Endereço: rua, número, bairro, cidade" value={dados.endereco} onChange={(e) => mudar("endereco", e.target.value)} className={campo} />
          <textarea aria-label="Descrição do cliente" placeholder="Descrição (opcional)" rows={2} value={dados.observacao} onChange={(e) => mudar("observacao", e.target.value)} className="rounded-md border-[1.5px] border-borda bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde" />
          {erro && <p role="alert" className="text-[14px] font-medium text-alerta">{erro}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={criando} onClick={cadastrar} className="min-h-12 flex-1 rounded-md bg-verde px-4 font-semibold text-superficie disabled:opacity-60">
              {criando ? "Cadastrando…" : "Cadastrar cliente"}
            </button>
            <button type="button" onClick={() => setNovo(false)} className={botaoSec}>Cancelar</button>
          </div>
        </div>
      ) : (
        <div ref={caixa} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="search"
              aria-label="Buscar cliente"
              placeholder="Buscar cliente"
              value={busca}
              onChange={(e) => { setBusca(e.target.value); setAberto(true); }}
              onFocus={() => setAberto(true)}
              onClick={() => setAberto(true)}
              className={`${campo} min-w-0 flex-1`}
            />
            <button type="button" onClick={() => { setNovo(true); mudar("nome", busca); }} className={botaoSec}>
              Novo cliente
            </button>
          </div>
          {achados.length > 0 && (
            <ul className="max-h-72 divide-y divide-borda overflow-y-auto rounded-md border border-borda">
              {achados.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => { onChange({ id: c.id, nome: c.nome }); setBusca(""); setAberto(false); }}
                    className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left hover:bg-fundo"
                  >
                    <span className="font-medium">{c.nome}</span>
                    <span className="shrink-0 whitespace-nowrap text-[14px] text-texto-suave">{c.telefone ? formatarTelefone(c.telefone) : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(termo || aberto) && achados.length === 0 && <p className="text-[14px] text-texto-suave">{termo ? "Nenhum cliente encontrado." : "Nenhum cliente cadastrado ainda."} Use “Novo cliente”.</p>}
        </div>
      )}
    </div>
  );
}
