/**
 * Contas de custo (§7.3). Espelham as views custo_tracos e custo_produtos do banco:
 * servem só para o resumo ao vivo nos formulários. Devolvem null quando falta dado.
 */

/** Preço de compra ÷ quantas unidades de uso cabem em 1 unidade de compra. */
export function custoPorUnidadeUso(precoCompra: number, fator: number): number | null {
  return fator > 0 ? precoCompra / fator : null;
}

/** Sem insumo e sem outros custos o custo é desconhecido (null), não R$ 0,00. */
export function custoBetonada(itens: { quantidade: number; custoUso: number }[], outros: number): number | null {
  if (itens.length === 0 && !(outros > 0)) return null;
  return itens.reduce((soma, i) => soma + i.quantidade * i.custoUso, outros);
}

/** Massa que vira peça: rendimento menos a perda. */
export function massaAproveitada(rendimentoKg: number, perdaPercentual: number): number | null {
  if (!(rendimentoKg > 0) || perdaPercentual < 0 || perdaPercentual >= 100) return null;
  return rendimentoKg * (1 - perdaPercentual / 100);
}

export function custoPorKg(custoBetonada: number | null, massaAproveitadaKg: number | null): number | null {
  return custoBetonada !== null && massaAproveitadaKg && massaAproveitadaKg > 0 ? custoBetonada / massaAproveitadaKg : null;
}

export function custoPorPeca(p: {
  custoPorKg: number | null;
  kgPorPeca: number | null;
  custoManual: number | null;
  temTraco: boolean;
  itensPorPeca: number;
}): number | null {
  if (p.temTraco) {
    if (p.custoPorKg === null || p.kgPorPeca === null) return null;
    return p.kgPorPeca * p.custoPorKg + p.itensPorPeca;
  }
  return p.custoManual === null ? null : p.custoManual + p.itensPorPeca;
}

/** Margem sobre o preço de venda. O percentual é arredondado para baixo (nunca exagera o lucro). */
export function margem(preco: number | null, custo: number | null): { reais: number; percentual: number } | null {
  if (preco === null || custo === null || !(preco > 0)) return null;
  const reais = preco - custo;
  // A folga evita que 28,999999… (erro de ponto flutuante) vire 28.
  return { reais, percentual: Math.floor((reais / preco) * 100 + 1e-9) };
}

/** "Uma betonada enche 30 peças de 20 kg" → 600 kg. */
export function rendimentoPorPecas(pecas: number, kgPorPeca: number): number {
  return pecas * kgPorPeca;
}

/** Divide a massa das betonadas igualmente entre os produtos escolhidos (peças inteiras, para baixo). */
export function sugestaoBetonada(massaPorBetonadaKg: number, betonadas: number, kgPorPeca: number[]): number[] {
  if (kgPorPeca.length === 0) return [];
  const porProduto = (massaPorBetonadaKg * betonadas) / kgPorPeca.length;
  return kgPorPeca.map((kg) => (kg > 0 ? Math.floor(porProduto / kg + 1e-9) : 0));
}
