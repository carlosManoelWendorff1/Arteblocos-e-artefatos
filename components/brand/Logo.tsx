import { Monograma } from "./Monograma";

type Props = { variant?: "verde" | "branco"; tamanho?: "normal" | "pequeno"; className?: string };

export function Logo({ variant = "verde", tamanho = "normal", className = "" }: Props) {
  const cor = variant === "verde" ? "text-verde" : "text-superficie";
  const pequeno = tamanho === "pequeno";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Monograma className={`${pequeno ? "h-7" : "h-8"} w-auto shrink-0 text-terracota`} />
      <span className={`flex min-w-0 flex-col leading-none ${cor}`}>
        <span
          className={`font-display font-semibold whitespace-nowrap leading-[0.9] ${
            pequeno ? "text-[21px]" : "text-[22px] sm:text-[26px]"
          }`}
        >
          arteblocos e artefatos
        </span>
        <span className={`font-body font-light whitespace-nowrap italic tracking-[0.18em] ${pequeno ? "text-[9px]" : "text-[10px] sm:text-[11px]"}`}>
          produção artesanal
        </span>
      </span>
    </span>
  );
}
