import { z } from "zod";
import { normalizarTelefoneBR } from "@/lib/whatsapp";
import { type Resultado, texto, textoOuNull } from "./comum";

export type EmpresaInput = {
  whatsapp: string;
  whatsapp_nome: string | null;
  whatsapp_2: string | null;
  whatsapp_2_nome: string | null;
  mensagem_base: string;
  email: string | null;
  instagram: string | null;
  facebook: string | null;
  endereco: string | null;
  cnpj: string | null;
  credito_nome: string | null;
  credito_link: string | null;
  /** Só vem quando o formulário tem os campos da proposta. */
  proposta_validade_dias?: number;
  proposta_texto_padrao?: string | null;
  proposta_entrega_padrao?: string | null;
  proposta_pagamento_padrao?: string | null;
  proposta_observacao_padrao?: string | null;
  proposta_nota_texto?: string | null;
  proposta_acordo_texto?: string | null;
};

/** Textos da proposta editáveis nas Configurações. */
const TEXTOS_PROPOSTA = [
  "proposta_texto_padrao",
  "proposta_entrega_padrao",
  "proposta_pagamento_padrao",
  "proposta_observacao_padrao",
  "proposta_nota_texto",
  "proposta_acordo_texto",
] as const;

/** "analogsoftware.com.br" → "https://analogsoftware.com.br"; null se não for um endereço. */
export function linkDoPortfolio(bruto: string): string | null {
  const comProtocolo = /^https?:\/\//i.test(bruto) ? bruto.replace(/^http:/i, "https:") : `https://${bruto}`;
  try {
    const url = new URL(comProtocolo);
    return url.hostname.includes(".") && !/\s/.test(bruto) ? comProtocolo.replace(/\/+$/, "") : null;
  } catch {
    return null;
  }
}

const emailValido = z.email();

export function parseEmpresaForm(fd: FormData): Resultado<EmpresaInput> {
  const erros: Record<string, string> = {};
  const telefone = normalizarTelefoneBR(texto(fd, "whatsapp"));
  if (!telefone) erros.whatsapp = "Telefone inválido — use DDD + número";
  const bruto2 = texto(fd, "whatsapp_2");
  const telefone2 = bruto2 ? normalizarTelefoneBR(bruto2) : null;
  if (bruto2 && !telefone2) erros.whatsapp_2 = "Telefone inválido — use DDD + número";
  const mensagem_base = texto(fd, "mensagem_base");
  if (!mensagem_base) erros.mensagem_base = "Escreva a mensagem que o cliente vai enviar";
  const email = textoOuNull(fd, "email");
  if (email && !emailValido.safeParse(email).success) erros.email = "E-mail inválido";
  const linkBruto = texto(fd, "credito_link");
  const credito_link = linkBruto ? linkDoPortfolio(linkBruto) : null;
  if (linkBruto && !credito_link) erros.credito_link = "Link inválido — ex.: analogsoftware.com.br";

  const temProposta = fd.has("proposta_validade_dias");
  const diasBruto = texto(fd, "proposta_validade_dias");
  const dias = diasBruto ? Number(diasBruto) : 15;
  if (temProposta && (!Number.isInteger(dias) || dias < 1 || dias > 365)) erros.proposta_validade_dias = "Use de 1 a 365 dias";

  if (Object.keys(erros).length > 0 || !telefone) return { ok: false, erros };
  return {
    ok: true,
    data: {
      whatsapp: telefone.slice(2),
      whatsapp_nome: textoOuNull(fd, "whatsapp_nome"),
      whatsapp_2: telefone2 ? telefone2.slice(2) : null,
      whatsapp_2_nome: telefone2 ? textoOuNull(fd, "whatsapp_2_nome") : null,
      mensagem_base,
      email,
      instagram: textoOuNull(fd, "instagram"),
      facebook: textoOuNull(fd, "facebook"),
      endereco: textoOuNull(fd, "endereco"),
      cnpj: textoOuNull(fd, "cnpj"),
      credito_nome: textoOuNull(fd, "credito_nome"),
      credito_link,
      ...(temProposta ? { proposta_validade_dias: dias, ...Object.fromEntries(TEXTOS_PROPOSTA.map((c) => [c, textoOuNull(fd, c)])) } : {}),
    },
  };
}
