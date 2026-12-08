const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

type Medidas = { comprimento_cm?: number | null; largura_cm?: number | null; altura_cm?: number | null };

export function formatarMedidas(p: Medidas): string | null {
  const valores = [p.comprimento_cm, p.largura_cm, p.altura_cm].filter((v): v is number => v != null);
  if (valores.length === 0) return null;
  return `${valores.map((v) => numero.format(v)).join(" × ")} cm`;
}

export function formatarPeso(kg?: number | null): string | null {
  return kg == null ? null : `${numero.format(kg)} kg`;
}

export function resumoCard(p: Medidas & { peso_kg?: number | null }): string {
  return [formatarMedidas(p), formatarPeso(p.peso_kg)].filter(Boolean).join(" · ");
}

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 1250.5 → 'R$ 1.250,50' (com espaço comum, para copiar e colar sem surpresas). */
export function formatarReais(v: number): string {
  return reais.format(v).replace(/\s/g, " ");
}

const reaisPreciso = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** Custo por kg tem centavos fracionados: 0.11308 → 'R$ 0,113'. */
export function formatarReaisPreciso(v: number): string {
  return reaisPreciso.format(v).replace(/\s/g, " ");
}

/** 55.5556 → '55,556' (como a pessoa digitaria, sem separador de milhar). */
export function formatarDecimal(v: number, casas = 3): string {
  return String(Math.round(v * 10 ** casas) / 10 ** casas).replace(".", ",");
}
