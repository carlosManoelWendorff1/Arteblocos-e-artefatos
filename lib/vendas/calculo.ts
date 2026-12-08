type Item = { quantidade: number; valor_unitario: number };

const centavos = (v: number) => Math.round(v * 100) / 100;

export function totalProdutos(itens: Item[]): number {
  return centavos(itens.reduce((soma, i) => soma + i.quantidade * i.valor_unitario, 0));
}

export function totalSugerido({ itens, freteCobrado, freteValor }: { itens: Item[]; freteCobrado: boolean; freteValor: number }): number {
  return centavos(totalProdutos(itens) + (freteCobrado ? freteValor : 0));
}

export function aReceber({ total, valorPago, pago }: { total: number; valorPago: number; pago: boolean }): number {
  return pago ? 0 : centavos(Math.max(total - valorPago, 0));
}

/** Ao desligar "Pago": se o valor pago era o total (veio de marcar "Pago"), volta a zero; pagamento parcial digitado fica. */
export function valorPagoAoDesmarcar({ valorPago, total }: { valorPago: number; total: number }): number {
  return valorPago >= total ? 0 : valorPago;
}
