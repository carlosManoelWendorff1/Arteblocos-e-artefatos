import { formatarCpfCnpj } from "@/lib/documento";
import { formatarReais } from "@/lib/format";
import { mascaraCep } from "@/lib/mascaras";
import type { Cliente } from "@/lib/types";
import { formatarTelefone } from "@/lib/whatsapp";

type Dados = {
  cliente: Pick<Cliente, "nome" | "telefone" | "cpf_cnpj" | "endereco"> & { cep?: string | null } | null;
  itens: { nome: string; quantidade: number; valor_unitario: number }[];
  freteCobrado: boolean;
  freteValor: number;
  total: number;
  observacao: string | null;
};

/** Texto pronto para colar no emissor de nota fiscal. */
export function textoParaNota({ cliente, itens, freteCobrado, freteValor, total, observacao }: Dados): string {
  const linhas = ["CLIENTE"];
  if (!cliente) {
    linhas.push("Cliente avulso (sem cadastro)");
  } else {
    linhas.push(`Nome: ${cliente.nome}`);
    if (cliente.cpf_cnpj) linhas.push(`CPF/CNPJ: ${formatarCpfCnpj(cliente.cpf_cnpj)}`);
    if (cliente.telefone) linhas.push(`Telefone: ${formatarTelefone(cliente.telefone)}`);
    if (cliente.endereco) linhas.push(`Endereço: ${cliente.endereco}`);
    if (cliente.cep) linhas.push(`CEP: ${mascaraCep(cliente.cep)}`);
  }

  linhas.push("", "ITENS");
  for (const i of itens) {
    linhas.push(
      `${i.quantidade} × ${i.nome} — ${formatarReais(i.valor_unitario)} cada — ${formatarReais(i.quantidade * i.valor_unitario)}`,
    );
  }

  linhas.push("");
  if (freteCobrado && freteValor > 0) linhas.push(`Frete: ${formatarReais(freteValor)}`);
  linhas.push(`TOTAL: ${formatarReais(total)}`);
  if (observacao?.trim()) linhas.push("", `Observação: ${observacao.trim()}`);
  return linhas.join("\n");
}
