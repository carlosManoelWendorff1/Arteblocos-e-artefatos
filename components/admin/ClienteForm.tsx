"use client";

import { useActionState, useId } from "react";
import { type EstadoCliente, salvarCliente } from "@/app/admin/clientes/actions";
import { formatarCpfCnpj } from "@/lib/documento";
import type { Cliente } from "@/lib/types";
import { formatarTelefone } from "@/lib/whatsapp";
import { mascaraCep } from "@/lib/mascaras";
import { Field } from "./Field";

type Props = { cliente: Cliente | null; salvo?: boolean };

export function ClienteForm({ cliente, salvo = false }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoCliente, FormData>(
    salvarCliente.bind(null, cliente?.id ?? null),
    salvo ? { ok: true } : {},
  );
  const idObs = useId();
  const e = estado.erros ?? {};

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      <fieldset className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <legend className="float-left mb-1 font-display text-[24px] leading-none font-semibold text-verde">Dados do cliente</legend>
        <Field label="Nome completo" name="nome" defaultValue={cliente?.nome} error={e.nome} required />
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Telefone"
            name="telefone"
            type="tel"
            mascara="telefone"
            placeholder="(47) 99999-0000"
            defaultValue={cliente?.telefone ? formatarTelefone(cliente.telefone) : ""}
            error={e.telefone}
          />
          <Field
            label="CPF/CNPJ"
            name="cpf_cnpj"
            mascara="cpf-cnpj"
            defaultValue={cliente?.cpf_cnpj ? formatarCpfCnpj(cliente.cpf_cnpj) : ""}
            error={e.cpf_cnpj}
            dica="Para a nota fiscal."
          />
        </div>
        <div className="grid gap-4 md:grid-cols-[12rem_1fr]">
          <Field label="CEP" name="cep" mascara="cep" placeholder="00000-000" defaultValue={cliente?.cep ? mascaraCep(cliente.cep) : ""} error={e.cep} />
          <Field label="Endereço" name="endereco" defaultValue={cliente?.endereco} placeholder="Rua, número, bairro, cidade" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={idObs} className="text-[14px] font-medium text-texto-suave">Descrição</label>
          <textarea
            id={idObs}
            name="observacao"
            rows={3}
            defaultValue={cliente?.observacao ?? ""}
            className="rounded-md border-[1.5px] border-borda bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde"
          />
        </div>
      </fieldset>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:bottom-0">
        {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Cliente salvo</p>}
        {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
        {Object.keys(e).length > 0 && <p role="alert" className="px-1 text-alerta">Confira os campos marcados.</p>}
        <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Salvando…" : "Salvar cliente"}
        </button>
      </div>
    </form>
  );
}
