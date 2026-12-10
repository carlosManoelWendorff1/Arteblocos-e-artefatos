import { numeroBR } from "@/lib/validation/comum";

/** 30 → "30,00" (como a pessoa digitaria). */
export const dinheiro = (v: number) => v.toFixed(2).replace(".", ",");
/** "1.250,50" → 1250.5; vazio ou inválido → 0. */
export function lerReais(s: string): number {
  const v = numeroBR(s.trim());
  return typeof v === "number" && v >= 0 ? v : 0;
}

export const campo = "h-12 w-full rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde";
export const rotulo = "text-[14px] font-medium text-texto-suave";

export function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <h2 className="font-display text-[24px] leading-none font-semibold text-verde">{titulo}</h2>
      {children}
    </section>
  );
}

export const Erro = ({ texto }: { texto?: string }) => (texto ? <p className="text-[14px] font-medium text-alerta">{texto}</p> : null);

