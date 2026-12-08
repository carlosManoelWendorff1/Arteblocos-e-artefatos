"use client";

import { useState, useTransition } from "react";
import { criarClienteRapido } from "@/app/admin/clientes/actions";
import type { Cliente } from "@/lib/types";
import { formatarTelefone } from "@/lib/whatsapp";

export type ClienteEscolhido = { id: string; nome: string } | null;

type Props = { clientes: Cliente[]; valor: ClienteEscolhido; onChange: (c: ClienteEscolhido) => void };

const campo = "h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";
const botaoSec = "min-h-12 rounded-md border-[1.5px] border-borda bg-superficie px-4 font-semibold";

/** Cliente da venda: sem cadastro (padrão), um já cadastrado, ou um novo cadastrado aqui mesmo. */
export function SeletorCliente({ clientes: iniciais, valor, onChange }: Props) {
  const [clientes, setClientes] = useState(iniciais);
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState(false);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [criando, iniciar] = useTransition();

  const termo = busca.trim().toLowerCase();
  const digitos = termo.replace(/\D/g, "");
  const achados = termo
    ? clientes
        .filter((c) => c.nome.toLowerCase().includes(termo) || (digitos.length >= 3 && (c.telefone ?? "").includes(digitos)))
        .slice(0, 6)
    : [];

  function cadastrar() {
    iniciar(async () => {
      const r = await criarClienteRapido({ nome, telefone });
      if ("erro" in r) return setErro(r.erro);
      setClientes((l) => [...l, r]);
      onChange({ id: r.id, nome: r.nome });
      setNovo(false);
      setNome("");
      setTelefone("");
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
          <input aria-label="Nome do cliente" placeholder="Nome do cliente" value={nome} onChange={(e) => setNome(e.target.value)} className={campo} />
          <input
            aria-label="Telefone do cliente"
            placeholder="Telefone (opcional)"
            type="tel"
            inputMode="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            className={campo}
          />
          {erro && <p role="alert" className="text-[14px] font-medium text-alerta">{erro}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={criando} onClick={cadastrar} className="min-h-12 flex-1 rounded-md bg-verde px-4 font-semibold text-superficie disabled:opacity-60">
              {criando ? "Cadastrando…" : "Cadastrar cliente"}
            </button>
            <button type="button" onClick={() => setNovo(false)} className={botaoSec}>Cancelar</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="search"
              aria-label="Buscar cliente"
              placeholder="Buscar cliente"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={`${campo} min-w-0 flex-1`}
            />
            <button type="button" onClick={() => { setNovo(true); setNome(busca); }} className={botaoSec}>
              Novo cliente
            </button>
          </div>
          {achados.length > 0 && (
            <ul className="divide-y divide-borda overflow-hidden rounded-md border border-borda">
              {achados.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => { onChange({ id: c.id, nome: c.nome }); setBusca(""); }}
                    className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left hover:bg-fundo"
                  >
                    <span className="font-medium">{c.nome}</span>
                    <span className="text-[14px] text-texto-suave">{c.telefone ? formatarTelefone(c.telefone) : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {termo && achados.length === 0 && <p className="text-[14px] text-texto-suave">Nenhum cliente encontrado. Use “Novo cliente”.</p>}
        </div>
      )}
    </div>
  );
}
