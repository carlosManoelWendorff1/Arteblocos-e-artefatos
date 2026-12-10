"use client";

import { useActionState, useState } from "react";
import { type EstadoEmpresa, salvarEmpresa } from "@/app/admin/configuracoes/actions";
import type { PadroesProposta } from "@/lib/data/propostas";
import type { EmpresaConfig } from "@/lib/types";
import { formatarTelefone, mensagemWhatsApp } from "@/lib/whatsapp";
import { urlFoto } from "@/lib/fotos";
import { ACCEPT } from "@/lib/images";
import { Field } from "./Field";

export function EmpresaForm({ empresa, produtoExemplo, proposta }: { empresa: EmpresaConfig; produtoExemplo: string; proposta: PadroesProposta }) {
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

      <fieldset className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <legend className="float-left mb-1 font-display text-[24px] leading-none font-semibold text-verde">Propostas</legend>
        <div className="sm:max-w-xs">
          <Field label="Validade padrão (dias)" name="proposta_validade_dias" inputMode="numeric" defaultValue={String(proposta.validadeDias)} error={e.proposta_validade_dias} />
        </div>
        <TextoProposta nome="proposta_entrega_padrao" rotulo="Entrega" valor={proposta.entrega} linhas={2} />
        <TextoProposta nome="proposta_pagamento_padrao" rotulo="Pagamento" valor={proposta.pagamento} linhas={2} />
        <TextoProposta nome="proposta_texto_padrao" rotulo="Como trabalhamos" valor={proposta.textoPadrao} linhas={8} />
        <TextoProposta nome="proposta_observacao_padrao" rotulo="Observações" valor={proposta.observacao} linhas={2} />
        <TextoProposta nome="proposta_nota_texto" rotulo="Pedido dos dados para a nota fiscal" valor={proposta.notaTexto} linhas={2} dica="Aparece acima dos campos Nome completo, CPF ou CNPJ, CEP e Endereço." />
        <TextoProposta nome="proposta_acordo_texto" rotulo="Frase do De acordo" valor={proposta.acordoTexto} linhas={2} />
        <p className="text-[14px] text-texto-suave">Os quatro primeiros entram em toda proposta nova e podem ser mudados em cada uma.</p>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <legend className="float-left mb-1 font-display text-[24px] leading-none font-semibold text-verde">Quem fez o site</legend>
        <p className="-mt-1 text-[15px] text-texto-suave">Aparece no fim do rodapé, com link. Deixe o nome vazio para não mostrar.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome de quem fez o site" name="credito_nome" defaultValue={empresa.credito_nome} placeholder="Ex.: Analog Software" />
          <Field
            label="Link do portfólio"
            name="credito_link"
            defaultValue={empresa.credito_link}
            error={e.credito_link}
            placeholder="analogsoftware.com.br"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="credito_logo" className="text-[14px] font-medium text-texto-suave">Logo de quem fez o site</label>
          {empresa.credito_logo && (
            // eslint-disable-next-line @next/next/no-img-element -- prévia pequena no admin
            <img src={urlFoto(empresa.credito_logo)} alt="" className="h-12 w-auto self-start rounded bg-verde-escuro p-2" />
          )}
          <input id="credito_logo" name="credito_logo" type="file" accept={ACCEPT} aria-invalid={e.credito_logo ? true : undefined} className="text-[15px]" />
          {e.credito_logo && <p className="text-[14px] font-medium text-alerta">{e.credito_logo}</p>}
          <p className="text-[13px] text-texto-suave">PNG com fundo transparente fica melhor (o rodapé é verde-escuro). Até 800 KB.</p>
          {empresa.credito_logo && (
            <label className="flex items-center gap-2 text-[15px]">
              <input type="checkbox" name="credito_logo_remover" /> Tirar o logo
            </label>
          )}
        </div>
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

function TextoProposta({ nome, rotulo, valor, linhas, dica }: { nome: string; rotulo: string; valor: string; linhas: number; dica?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={nome} className="text-[14px] font-medium text-texto-suave">{rotulo}</label>
      <textarea
        id={nome}
        name={nome}
        rows={linhas}
        defaultValue={valor}
        className="rounded-md border-[1.5px] border-borda bg-superficie px-4 py-3 text-[17px] outline-none focus:border-verde"
      />
      {dica && <p className="text-[14px] text-texto-suave">{dica}</p>}
    </div>
  );
}
