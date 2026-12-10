import { normalizarTelefoneBR } from "@/lib/whatsapp";
import { type Resultado, texto, textoOuNull } from "./comum";

export type ClienteInput = {
  nome: string;
  telefone: string | null;
  cpf_cnpj: string | null;
  cep: string | null;
  endereco: string | null;
  observacao: string | null;
};

export function parseClienteForm(fd: FormData): Resultado<ClienteInput> {
  const erros: Record<string, string> = {};
  const nome = texto(fd, "nome");
  if (!nome) erros.nome = "Informe o nome do cliente";

  const telBruto = texto(fd, "telefone");
  const tel = telBruto ? normalizarTelefoneBR(telBruto) : null;
  if (telBruto && !tel) erros.telefone = "Telefone inválido — use DDD + número";

  const doc = texto(fd, "cpf_cnpj").replace(/\D/g, "");
  if (texto(fd, "cpf_cnpj") && doc.length !== 11 && doc.length !== 14) erros.cpf_cnpj = "CPF tem 11 números e CNPJ tem 14";

  const cep = texto(fd, "cep").replace(/\D/g, "");
  if (texto(fd, "cep") && cep.length !== 8) erros.cep = "CEP tem 8 números";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    data: {
      nome,
      telefone: tel ? tel.slice(2) : null,
      cpf_cnpj: doc || null,
      cep: cep || null,
      endereco: textoOuNull(fd, "endereco"),
      observacao: textoOuNull(fd, "observacao"),
    },
  };
}
