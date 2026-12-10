import { formatarDecimal } from "./format";
import { numeroBR } from "./validation/comum";

/** Máscaras de digitação: recebem o que a pessoa digitou e devolvem só o que é permitido, já formatado. */

export type Mascara = "inteiro" | "decimal" | "dinheiro" | "telefone" | "cpf-cnpj" | "cnpj" | "cep";

const digitos = (v: string) => v.replace(/\D/g, "");

export function mascaraInteiro(v: string): string {
  return digitos(v);
}

/**
 * Dígitos, pontos e uma vírgula, com no máximo `casas` casas depois da vírgula.
 * O ponto fica como a pessoa digitou (pode ser milhar: "1.200"); quem decide é `numeroBR`,
 * e `normalizarDecimal` mostra o valor entendido quando a pessoa sai do campo.
 */
export function mascaraDecimal(v: string, casas = 2): string {
  const limpo = v.replace(/[^\d,.]/g, "");
  const i = limpo.indexOf(",");
  if (i === -1) return limpo;
  const inteiro = limpo.slice(0, i) || "0";
  const decimal = limpo.slice(i + 1).replace(/[,.]/g, "").slice(0, casas);
  return `${inteiro},${decimal}`;
}

/** Ao sair do campo: reescreve como o número foi entendido ("1.200" → "1200", "24.5" → "24,5"). */
export function normalizarDecimal(v: string, casas = 2): string {
  const t = v.trim().replace(/,$/, "");
  // Sem ponto não há ambiguidade: deixa como a pessoa digitou ("12,50" continua "12,50").
  if (!t.includes(".")) return t;
  const n = numeroBR(t);
  return typeof n === "number" ? formatarDecimal(n, casas) : v;
}

export function mascaraTelefone(v: string): string {
  let todos = digitos(v);
  if (todos.length > 11 && todos.startsWith("55")) todos = todos.slice(2);
  const d = todos.slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (d.length < 10) return `(${ddd}) ${resto}`;
  const corte = d.length === 11 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

function formatarCpf(d: string): string {
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

export function mascaraCnpj(v: string): string {
  const d = digitos(v).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

export function mascaraCpfCnpj(v: string): string {
  const d = digitos(v).slice(0, 14);
  return d.length <= 11 ? formatarCpf(d) : mascaraCnpj(d);
}

/** "89253000" → "89253-000" enquanto digita. */
export function mascaraCep(v: string): string {
  const d = digitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function aplicarMascara(mascara: Mascara, v: string): string {
  switch (mascara) {
    case "inteiro":
      return mascaraInteiro(v);
    case "decimal":
      return mascaraDecimal(v, 3);
    case "dinheiro":
      return mascaraDecimal(v, 2);
    case "telefone":
      return mascaraTelefone(v);
    case "cpf-cnpj":
      return mascaraCpfCnpj(v);
    case "cnpj":
      return mascaraCnpj(v);
    case "cep":
      return mascaraCep(v);
  }
}
