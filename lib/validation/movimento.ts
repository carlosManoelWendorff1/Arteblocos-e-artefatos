import { hojeSP } from "@/lib/datas";
import { chaveEnvio, type Resultado, texto, textoOuNull } from "./comum";

export type AjusteInput = { produto_id: string; quantidade: number; motivo: string; chave_envio: string | null };

/** Ajuste manual de estoque. Campos: produto_id, direcao (entrada|saida), quantidade, motivo, motivo_outro. */
export function parseAjusteForm(fd: FormData): Resultado<AjusteInput> {
  const erros: Record<string, string> = {};
  const produto_id = texto(fd, "produto_id");
  if (!produto_id) erros.produto_id = "Escolha o produto";

  const direcao = texto(fd, "direcao");
  if (direcao !== "entrada" && direcao !== "saida") erros.direcao = "Escolha se entrou ou saiu";

  const qtd = Number(texto(fd, "quantidade"));
  if (!Number.isInteger(qtd) || qtd <= 0) erros.quantidade = "Informe quantas peças";

  const escolhido = texto(fd, "motivo");
  const motivo = escolhido === "Outro" ? texto(fd, "motivo_outro") : escolhido;
  if (!motivo) erros.motivo = "Escolha ou escreva o motivo";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return { ok: true, data: { produto_id, quantidade: (direcao === "saida" ? -1 : 1) * qtd, motivo, chave_envio: chaveEnvio(fd) } };
}

export type ProducaoInput = {
  data: string;
  betonadas: number | null;
  observacao: string | null;
  chave_envio: string | null;
  itens: { produto_id: string; quantidade: number }[];
};

/** "Fiz uma betonada". Itens em item_produto / item_qtd, na mesma ordem. */
export function parseProducaoForm(fd: FormData): Resultado<ProducaoInput> {
  const erros: Record<string, string> = {};
  const produtos = fd.getAll("item_produto").map((v) => String(v).trim());
  const qtds = fd.getAll("item_qtd").map((v) => String(v).trim());
  const itens = produtos.map((produto_id, i) => {
    const quantidade = Number(qtds[i] ?? "");
    if (!Number.isInteger(quantidade) || quantidade < 1) erros[`itens.${i}.quantidade`] = "Quantidade mínima é 1";
    return { produto_id, quantidade };
  });
  if (itens.length === 0) erros.itens = "Escolha pelo menos um produto";

  const data = texto(fd, "data") || hojeSP();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) erros.data = "Data inválida";

  const betBruto = texto(fd, "betonadas");
  const betonadas = betBruto ? Number(betBruto) : null;
  if (betonadas !== null && (!Number.isInteger(betonadas) || betonadas < 1)) erros.betonadas = "Informe um número maior que zero";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return { ok: true, data: { data, betonadas, observacao: textoOuNull(fd, "observacao"), chave_envio: chaveEnvio(fd), itens } };
}
