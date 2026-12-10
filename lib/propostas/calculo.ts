import { formatarData } from "@/lib/datas";
import { formatarReais } from "@/lib/format";

export const FRETE_TIPOS = ["cobrado", "nao_cobrado", "retirada"] as const;
export type FreteTipo = (typeof FRETE_TIPOS)[number];
export const ROTULO_FRETE: Record<FreteTipo, string> = {
  cobrado: "Frete cobrado",
  nao_cobrado: "Frete por nossa conta",
  retirada: "Retirada na fábrica",
};

export const STATUS_PROPOSTA = ["rascunho", "enviada", "aceita", "recusada"] as const;
export type StatusProposta = (typeof STATUS_PROPOSTA)[number];
export const ROTULO_STATUS: Record<StatusProposta, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  aceita: "Aceita",
  recusada: "Recusada",
};

/** '2026-12-20' + 15 → '2027-01-04' (datas do banco, sem fuso). */
export function somarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const centavos = (v: number) => Math.round(v * 100) / 100;

/** O mesmo cálculo do salvar_proposta: frete só entra quando é cobrado. */
export function totaisProposta({ itens, freteTipo, freteValor }: { itens: { quantidade: number; valor_unitario: number }[]; freteTipo: FreteTipo; freteValor: number }) {
  const produtos = centavos(itens.reduce((s, i) => s + i.quantidade * i.valor_unitario, 0));
  const frete = freteTipo === "cobrado" ? centavos(freteValor) : 0;
  return { produtos, frete, total: centavos(produtos + frete) };
}

/** Texto que acompanha o PDF no WhatsApp do cliente. */
export function mensagemProposta({ cliente, numero, total, validade, faltaNota = false }: { cliente: string | null; numero: string; total: number; validade: string; faltaNota?: boolean }): string {
  const nome = cliente?.trim().split(/\s+/)[0];
  const texto = `Olá${nome ? `, ${nome}` : ""}! Segue a proposta nº ${numero} da arteblocos e artefatos, no valor de ${formatarReais(total)}, válida até ${formatarData(validade)}. Qualquer dúvida, é só chamar.`;
  return faltaNota ? `${texto} Para a nota fiscal, precisamos do seu nome completo, CPF ou CNPJ, CEP e endereço. Pode mandar por aqui mesmo.` : texto;
}

/** O cadastro ainda não tem o que a nota fiscal pede (o nome já é obrigatório no cadastro). */
export function faltaDadosNota(cliente: { cpf_cnpj: string | null; cep: string | null; endereco: string | null } | null): boolean {
  return !cliente || !cliente.cpf_cnpj || !cliente.cep || !cliente.endereco?.trim();
}
