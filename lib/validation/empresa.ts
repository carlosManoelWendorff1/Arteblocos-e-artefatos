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
};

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
    },
  };
}
