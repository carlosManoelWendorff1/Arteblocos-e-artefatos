import { marcado, numeroBR, type Resultado, texto } from "./comum";

export type ProdutoInput = {
  nome: string;
  categoria_id: string | null;
  descricao: string;
  comprimento_cm: number | null;
  largura_cm: number | null;
  altura_cm: number | null;
  tamanho: string | null;
  peso_kg: number | null;
  preco_sugerido: number | null;
  estoque_minimo: number;
  visivel_site: boolean;
  destaque: boolean;
};

const CAMPOS_NUMERICOS = ["comprimento_cm", "largura_cm", "altura_cm", "peso_kg", "preco_sugerido", "estoque_minimo"] as const;

export function parseProdutoForm(fd: FormData): Resultado<ProdutoInput> {
  const erros: Record<string, string> = {};
  const nome = texto(fd, "nome");
  if (!nome) erros.nome = "Informe o nome do produto";

  const numeros = {} as Record<(typeof CAMPOS_NUMERICOS)[number], number | null>;
  for (const campo of CAMPOS_NUMERICOS) {
    const v = numeroBR(texto(fd, campo));
    if (v === "invalido") erros[campo] = "Digite um número";
    else if (v != null && v < 0) erros[campo] = "O valor não pode ser negativo";
    else numeros[campo] = v;
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    data: {
      nome,
      categoria_id: texto(fd, "categoria_id") || null,
      descricao: texto(fd, "descricao"),
      comprimento_cm: numeros.comprimento_cm,
      largura_cm: numeros.largura_cm,
      altura_cm: numeros.altura_cm,
      tamanho: texto(fd, "tamanho") || null,
      peso_kg: numeros.peso_kg,
      preco_sugerido: numeros.preco_sugerido,
      estoque_minimo: Math.round(numeros.estoque_minimo ?? 0),
      visivel_site: marcado(fd, "visivel_site"),
      destaque: marcado(fd, "destaque"),
    },
  };
}
