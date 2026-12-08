import { UNIDADES_COMPRA } from "@/lib/custos/unidades";
import type { TracoItem, UnidadeCompra } from "@/lib/types";
import { numeroBR, type Resultado, texto, textoOuNull } from "./comum";

/** Número BR obrigatório: null se vazio, "invalido" se não for número. */
function numero(fd: FormData, campo: string): number | null | "invalido" {
  return numeroBR(texto(fd, campo));
}

/** Linhas repetidas insumo + quantidade (traço ou itens por peça). */
function itens(fd: FormData, campoInsumo: string, campoQtd: string, erros: Record<string, string>): TracoItem[] {
  const insumos = fd.getAll(campoInsumo).map((v) => String(v).trim());
  const qtds = fd.getAll(campoQtd).map((v) => String(v).trim());
  const vistos = new Set<string>();
  return insumos.map((insumo_id, i) => {
    if (!insumo_id) erros[`itens.${i}.insumo`] = "Escolha o insumo";
    else if (vistos.has(insumo_id)) erros[`itens.${i}.insumo`] = "Esse insumo já está na lista";
    vistos.add(insumo_id);
    const q = numeroBR(qtds[i] ?? "");
    if (typeof q !== "number" || q <= 0) erros[`itens.${i}.quantidade`] = "Informe a quantidade";
    return { insumo_id, quantidade: typeof q === "number" ? q : 0 };
  });
}

export type InsumoInput = {
  nome: string;
  unidade_compra: UnidadeCompra;
  preco_compra: number;
  unidade_uso_id: string;
  fator_conversao: number;
};

export function parseInsumoForm(fd: FormData): Resultado<InsumoInput> {
  const erros: Record<string, string> = {};
  const nome = texto(fd, "nome");
  if (!nome) erros.nome = "Informe o nome do insumo";

  const unidade_compra = texto(fd, "unidade_compra") as UnidadeCompra;
  if (!UNIDADES_COMPRA.some((u) => u.valor === unidade_compra)) erros.unidade_compra = "Escolha a unidade de compra";

  const preco = numero(fd, "preco_compra");
  if (typeof preco !== "number" || preco < 0) erros.preco_compra = "Informe o preço de compra";

  const unidade_uso_id = texto(fd, "unidade_uso_id");
  if (!unidade_uso_id) erros.unidade_uso_id = "Escolha a unidade de uso";

  const fator = numero(fd, "fator_conversao");
  if (typeof fator !== "number" || fator <= 0) erros.fator_conversao = "O fator precisa ser maior que zero";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    data: { nome, unidade_compra, preco_compra: preco as number, unidade_uso_id, fator_conversao: fator as number },
  };
}

export type TracoInput = {
  traco: { nome: string; rendimento_kg: number; perda_percentual: number; outros_custos: number; outros_descricao: string | null };
  itens: TracoItem[];
};

export function parseTracoForm(fd: FormData): Resultado<TracoInput> {
  const erros: Record<string, string> = {};
  const nome = texto(fd, "nome");
  if (!nome) erros.nome = "Informe o nome do traço";

  const rendimento = numero(fd, "rendimento_kg");
  if (typeof rendimento !== "number" || rendimento <= 0) erros.rendimento_kg = "Informe quanto rende uma betonada (kg)";
  // Uma betonada rende centenas de kg; menos de 10 kg quase sempre é "1.200" lido como 1,2.
  else if (rendimento < 10) erros.rendimento_kg = "Rendimento muito baixo. Confira se digitou em kg, por exemplo 1200";

  const perda = numero(fd, "perda_percentual");
  if (perda === "invalido" || (perda !== null && (perda < 0 || perda >= 100))) erros.perda_percentual = "A perda precisa ser menor que 100%";

  const outros = numero(fd, "outros_custos");
  if (outros === "invalido" || (outros !== null && outros < 0)) erros.outros_custos = "Informe um valor válido";

  const lista = itens(fd, "item_insumo", "item_qtd", erros);
  if (lista.length === 0 && !((outros as number | null) ?? 0)) erros.itens = "Adicione pelo menos um insumo ou um valor em outros custos";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    data: {
      traco: {
        nome,
        rendimento_kg: rendimento as number,
        perda_percentual: (perda as number | null) ?? 0,
        outros_custos: (outros as number | null) ?? 0,
        outros_descricao: textoOuNull(fd, "outros_descricao"),
      },
      itens: lista,
    },
  };
}

export type CustoProdutoInput = {
  traco_id: string | null;
  kg_massa_por_peca: number | null;
  custo_manual: number | null;
  itens: TracoItem[];
};

/** Bloco "Custo e venda" do produto. Com traço, o custo manual não vale. */
export function parseCustoProduto(fd: FormData): Resultado<CustoProdutoInput> {
  const erros: Record<string, string> = {};
  const traco_id = texto(fd, "traco_id") || null;

  const massa = numero(fd, "kg_massa_por_peca");
  if (massa === "invalido" || (massa !== null && massa <= 0)) erros.kg_massa_por_peca = "A massa precisa ser maior que zero";

  const manual = numero(fd, "custo_manual");
  if (manual === "invalido" || (manual !== null && manual < 0)) erros.custo_manual = "Informe um custo válido";

  const lista = itens(fd, "peca_insumo", "peca_qtd", erros);

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    data: {
      traco_id,
      kg_massa_por_peca: traco_id ? (massa as number | null) : null,
      custo_manual: traco_id ? null : (manual as number | null),
      itens: lista,
    },
  };
}
