import { formatarMedidas, formatarPeso } from "@/lib/format";
import type { ProdutoPublico } from "@/lib/types";

export function SpecsTable({ produto }: { produto: ProdutoPublico }) {
  const linhas = [
    ["Medidas", formatarMedidas(produto)],
    ["Tamanho", produto.tamanho],
    ["Peso", formatarPeso(produto.peso_kg)],
  ].filter((l): l is [string, string] => Boolean(l[1]));
  if (linhas.length === 0) return null;
  return (
    <dl className="divide-y divide-borda rounded-lg border border-borda bg-superficie">
      {linhas.map(([rotulo, valor]) => (
        <div key={rotulo} className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-texto-suave">{rotulo}</dt>
          <dd className="text-right font-medium">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
