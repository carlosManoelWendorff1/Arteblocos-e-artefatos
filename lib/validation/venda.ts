import { hojeSP } from "@/lib/datas";
import { chaveEnvio, marcado, numeroBR, type Resultado, texto, textoOuNull } from "./comum";

export type VendaItemInput = { produto_id: string; quantidade: number; valor_unitario: number };

export type VendaInput = {
  data: string;
  cliente_id: string | null;
  frete_cobrado: boolean;
  frete_valor: number;
  total: number;
  forma_pagamento_id: string | null;
  parcelas: number;
  valor_pago: number;
  conta_id: string | null;
  pago: boolean;
  nota_emitida: boolean;
  entregue: boolean;
  observacao: string | null;
  /** Código do formulário: reenviar não cria outra venda. */
  chave_envio: string | null;
  /** Versão da venda quando o formulário abriu: se outra pessoa salvou depois, o banco recusa. */
  atualizado_em: string | null;
  itens: VendaItemInput[];
};

const lista = (fd: FormData, campo: string) => fd.getAll(campo).map((v) => (typeof v === "string" ? v.trim() : ""));

function valor(bruto: string, erros: Record<string, string>, campo: string, padrao = 0): number {
  const v = numeroBR(bruto);
  if (v === "invalido" || (typeof v === "number" && v < 0)) {
    erros[campo] = "Valor inválido";
    return padrao;
  }
  return v ?? padrao;
}

export function parseVendaForm(fd: FormData): Resultado<VendaInput> {
  const erros: Record<string, string> = {};

  const produtos = lista(fd, "item_produto");
  const qtds = lista(fd, "item_qtd");
  const valores = lista(fd, "item_valor");
  const itens: VendaItemInput[] = [];
  produtos.forEach((produto_id, i) => {
    if (!produto_id) {
      erros[`itens.${i}.produto_id`] = "Escolha o produto";
      return;
    }
    const quantidade = Number(qtds[i] ?? "");
    if (!Number.isInteger(quantidade) || quantidade < 1) erros[`itens.${i}.quantidade`] = "Quantidade mínima é 1";
    const brutoValor = valores[i] ?? "";
    if (!brutoValor) erros[`itens.${i}.valor_unitario`] = "Informe o valor por peça";
    const valor_unitario = valor(brutoValor, erros, `itens.${i}.valor_unitario`);
    itens.push({ produto_id, quantidade, valor_unitario });
  });
  if (produtos.length === 0) erros.itens = "Adicione pelo menos um produto";

  const data = texto(fd, "data") || hojeSP();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) erros.data = "Data inválida";

  const frete_cobrado = marcado(fd, "frete_cobrado");
  const frete_valor = frete_cobrado ? valor(texto(fd, "frete_valor"), erros, "frete_valor") : 0;
  const total = valor(texto(fd, "total"), erros, "total");
  const pago = marcado(fd, "pago");
  // "Já está pago" quer dizer pago tudo: o valor pago é o total, mesmo que o campo tenha vindo velho.
  const valor_pago = pago ? total : valor(texto(fd, "valor_pago"), erros, "valor_pago");

  const parcelasBruto = texto(fd, "parcelas");
  const parcelas = parcelasBruto ? Number(parcelasBruto) : 1;
  if (!Number.isInteger(parcelas) || parcelas < 1) erros.parcelas = "Parcelas mínimas: 1";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    data: {
      data,
      cliente_id: textoOuNull(fd, "cliente_id"),
      frete_cobrado,
      frete_valor,
      total,
      forma_pagamento_id: textoOuNull(fd, "forma_pagamento_id"),
      parcelas,
      valor_pago,
      conta_id: textoOuNull(fd, "conta_id"),
      pago,
      nota_emitida: marcado(fd, "nota_emitida"),
      entregue: marcado(fd, "entregue"),
      observacao: textoOuNull(fd, "observacao"),
      chave_envio: chaveEnvio(fd),
      atualizado_em: textoOuNull(fd, "atualizado_em"),
      itens,
    },
  };
}
