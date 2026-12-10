import { hojeSP } from "@/lib/datas";
import { FRETE_TIPOS, type FreteTipo } from "@/lib/propostas/calculo";
import { chaveEnvio, dataValida, numeroBR, type Resultado, texto, textoOuNull } from "./comum";

export type PropostaItemInput = { produto_id: string; quantidade: number; valor_unitario: number };

export type PropostaInput = {
  data: string;
  /** Vazio: o banco usa a validade padrão das Configurações. */
  validade: string | null;
  cliente_id: string | null;
  frete_tipo: FreteTipo;
  frete_valor: number;
  entrega_texto: string | null;
  pagamento_texto: string | null;
  texto_explicativo: string | null;
  observacao: string | null;
  chave_envio: string | null;
  atualizado_em: string | null;
  itens: PropostaItemInput[];
};

const lista = (fd: FormData, campo: string) => fd.getAll(campo).map((v) => (typeof v === "string" ? v.trim() : ""));

function valor(bruto: string, erros: Record<string, string>, campo: string): number {
  const v = numeroBR(bruto);
  if (v === "invalido" || (typeof v === "number" && v < 0)) {
    erros[campo] = "Valor inválido";
    return 0;
  }
  return v ?? 0;
}

export function parsePropostaForm(fd: FormData): Resultado<PropostaInput> {
  const erros: Record<string, string> = {};

  const produtos = lista(fd, "item_produto");
  const qtds = lista(fd, "item_qtd");
  const valores = lista(fd, "item_valor");
  const itens: PropostaItemInput[] = [];
  produtos.forEach((produto_id, i) => {
    if (!produto_id) {
      erros[`itens.${i}.produto_id`] = "Escolha o produto";
      return;
    }
    const quantidade = Number(qtds[i] ?? "");
    if (!Number.isInteger(quantidade) || quantidade < 1) erros[`itens.${i}.quantidade`] = "Quantidade mínima é 1";
    const bruto = valores[i] ?? "";
    if (!bruto) erros[`itens.${i}.valor_unitario`] = "Informe o valor por peça";
    itens.push({ produto_id, quantidade, valor_unitario: valor(bruto, erros, `itens.${i}.valor_unitario`) });
  });
  if (produtos.length === 0) erros.itens = "Adicione pelo menos um produto";

  const data = texto(fd, "data") || hojeSP();
  if (!dataValida(data)) erros.data = "Data inválida";
  const validade = textoOuNull(fd, "validade");
  if (validade && !dataValida(validade)) erros.validade = "Data inválida";
  else if (validade && validade < data) erros.validade = "A validade precisa ser depois da data";

  const freteBruto = texto(fd, "frete_tipo") || "nao_cobrado";
  const frete_tipo = (FRETE_TIPOS as readonly string[]).includes(freteBruto) ? (freteBruto as FreteTipo) : null;
  if (!frete_tipo) erros.frete_tipo = "Escolha como fica o frete";
  const frete_valor = frete_tipo === "cobrado" ? valor(texto(fd, "frete_valor"), erros, "frete_valor") : 0;

  if (Object.keys(erros).length > 0 || !frete_tipo) return { ok: false, erros };
  return {
    ok: true,
    data: {
      data,
      validade,
      cliente_id: textoOuNull(fd, "cliente_id"),
      frete_tipo,
      frete_valor,
      entrega_texto: textoOuNull(fd, "entrega_texto"),
      pagamento_texto: textoOuNull(fd, "pagamento_texto"),
      texto_explicativo: textoOuNull(fd, "texto_explicativo"),
      observacao: textoOuNull(fd, "observacao"),
      chave_envio: chaveEnvio(fd),
      atualizado_em: textoOuNull(fd, "atualizado_em"),
      itens,
    },
  };
}
