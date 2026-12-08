import type { MovimentoEstoque } from "@/lib/types";

/** "+12" ou "−2" (sinal de menos de verdade, para ler bem). */
export function quantidadeComSinal(q: number): string {
  return q > 0 ? `+${q}` : `−${Math.abs(q)}`;
}

/** "Produção", "Venda", "Ajuste — Quebra", "Venda cancelada". */
export function rotuloMovimento(m: Pick<MovimentoEstoque, "tipo" | "motivo">): string {
  switch (m.tipo) {
    case "producao":
      return "Produção";
    case "venda":
      return "Venda";
    case "cancelamento":
      return "Venda cancelada";
    case "ajuste":
      return m.motivo ? `Ajuste — ${m.motivo}` : "Ajuste";
  }
}
