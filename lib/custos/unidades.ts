import type { UnidadeCompra } from "@/lib/types";

/** Unidades em que os insumos são comprados. Litros servem para converter em baldes, carrinhos… */
export const UNIDADES_COMPRA: readonly { valor: UnidadeCompra; rotulo: string; litros: number | null }[] = [
  { valor: "m³", rotulo: "m³ (metro cúbico)", litros: 1000 },
  { valor: "saco", rotulo: "saco", litros: null },
  { valor: "kg", rotulo: "kg", litros: null },
  { valor: "litro", rotulo: "litro", litros: 1 },
  { valor: "metro", rotulo: "metro", litros: null },
  { valor: "unidade", rotulo: "unidade", litros: null },
];

/** Quantas unidades de uso cabem em 1 unidade de compra, quando dá para saber sozinho. */
export function fatorSugerido(compra: string, uso: { nome: string; volume_litros: number | null }): number | null {
  const litros = UNIDADES_COMPRA.find((u) => u.valor === compra)?.litros ?? null;
  if (litros !== null && uso.volume_litros) return litros / uso.volume_litros;
  if (compra.trim().toLowerCase() === uso.nome.trim().toLowerCase()) return 1;
  return null;
}

/** "Balde" → "baldes"; "kg" fica "kg". Para rótulos como "Quantos baldes cabem em 1 m³". */
export function plural(nome: string): string {
  const n = nome.trim().toLowerCase();
  if (n === "kg" || n === "m³" || n.endsWith("s")) return n;
  return `${n}s`;
}
