"use client";

import { useActionState, useState } from "react";
import { type EstadoEmpresa, salvarEmpresa } from "@/app/admin/configuracoes/actions";
import type { EmpresaConfig } from "@/lib/types";
import { formatarTelefone, mensagemWhatsApp } from "@/lib/whatsapp";
import { Field } from "./Field";

export function EmpresaForm({ empresa, produtoExemplo }: { empresa: EmpresaConfig; produtoExemplo: string }) {
  const [estado, acao, salvando] = useActionState<EstadoEmpresa, FormData>(salvarEmpresa, {});
  const [mensagem, setMensagem] = useState(empresa.mensagem_base);
  const e = estado.erros ?? {};

  return (
    <form action={acao} className="flex flex-col gap-5" noValidate>
      <fieldset className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <legend className="float-left mb-1 font-display text-[24px] leading-none font-semibold text-verde">WhatsApp do site</legend>
        <Field
          label="WhatsApp de vendas"
          name="whatsapp"
          type="tel"
          mascara="telefone"
          defaultValue={formatarTelefone(empresa.whatsapp)}
          error={e.whatsapp}
          dica="Os botões “Pedir no WhatsApp” do site abrem conversa com este número."
        />
        <Field label="Nome do contato principal (opcional)" name="whatsapp_nome" defaultValue={empresa.whatsapp_nome} placeholder="Ex.: Vendas" />
        <div className="grid gap-4 border-t border-borda pt-4 sm:grid-cols-2">
          <Field
            label="Segundo WhatsApp (opcional)"
            name="whatsapp_2"
            type="tel"
            mascara="telefone"
            defaultValue={empresa.whatsapp_2 ? formatarTelefone(empresa.whatsapp_2) : ""}
            error={e.whatsapp_2}
            dica="Aparece na página de contato e no rodapé."
          />
          <Field label="Nome do segundo contato (opcional)" name="whatsapp_2_nome" defaultValue={empresa.whatsapp_2_nome} placeholder="Ex.: Fábrica" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mensagem_base" className="text-[14px] font-medium text-texto-suave">Mensagem que o cliente envia</label>
          <textarea
            id="mensagem_base"
            name="mensagem_base"
            rows={2}
            value={mensagem}
            onChange={(ev) => setMensagem(ev.target.value)}
            aria-invalid={e.mensagem_base ? true : undefined}
            className={`rounded-md border-[1.5px] bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde ${e.mensagem_base ? "border-alerta" : "border-borda"}`}
          />
          {e.mensagem_base && <p className="text-[14px] font-medium text-alerta">{e.mensagem_base}</p>}
        </div>
        <div className="flex flex-col gap-1 rounded-md bg-verde-claro p-4">
          <span className="text-[14px] text-texto-suave">Assim chega para vocês, quando o cliente clica num produto:</span>
          <span data-testid="previa-mensagem" className="self-start rounded-md bg-[#DCF8C6] px-3 py-2 text-texto shadow-sm">
            {mensagemWhatsApp(mensagem || "…", produtoExemplo)}
          </span>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <legend className="float-left mb-1 font-display text-[24px] leading-none font-semibold text-verde">Dados da empresa</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail" name="email" type="email" inputMode="email" defaultValue={empresa.email} error={e.email} />
          <Field label="Instagram" name="instagram" defaultValue={empresa.instagram} placeholder="@arteblocos" />
          <Field label="Facebook" name="facebook" defaultValue={empresa.facebook} placeholder="facebook.com/suapagina" dica="Cole o link da página para virar link no site." />
          <Field label="CNPJ" name="cnpj" mascara="cnpj" defaultValue={empresa.cnpj} />
        </div>
        <Field label="Endereço" name="endereco" defaultValue={empresa.endereco} dica="Aparece no rodapé e no mapa do site." />
      </fieldset>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-lg bg-fundo/95 py-2 backdrop-blur lg:bottom-0">
        {estado.ok && !salvando && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Dados salvos</p>}
        {estado.aviso && <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">{estado.aviso}</p>}
        <button type="submit" disabled={salvando} className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </form>
  );
}
