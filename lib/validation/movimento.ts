import { type Resultado, texto } from "./comum";

export type AjusteInput = { produto_id: string; quantidade: number; motivo: string };

/** Ajuste manual de estoque. Campos: produto_id, direcao (entrada|saida), quantidade, motivo, motivo_outro. */
export function parseAjusteForm(fd: FormData): Resultado<AjusteInput> {
  const erros: Record<string, string> = {};
  const produto_id = texto(fd, "produto_id");
  if (!produto_id) erros.produto_id = "Escolha o produto";

  const qtd = Number(texto(fd, "quantidade"));
  if (!Number.isInteger(qtd) || qtd <= 0) erros.quantidade = "Informe quantas peças";

  const escolhido = texto(fd, "motivo");
  const motivo = escolhido === "Outro" ? texto(fd, "motivo_outro") : escolhido;
  if (!motivo) erros.motivo = "Escolha ou escreva o motivo";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  const sinal = texto(fd, "direcao") === "saida" ? -1 : 1;
  return { ok: true, data: { produto_id, quantidade: sinal * qtd, motivo } };
}
