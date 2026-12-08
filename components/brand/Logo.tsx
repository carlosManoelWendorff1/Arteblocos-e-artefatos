import { Monograma } from "./Monograma";

type Props = { variant?: "verde" | "branco"; className?: string };

export function Logo({ variant = "verde", className = "" }: Props) {
  const cor = variant === "verde" ? "text-verde" : "text-superficie";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Monograma className="h-8 w-auto text-terracota shrink-0" />
      <span className={`flex flex-col leading-none ${cor}`}>
        <span className="whitespace-nowrap font-display font-semibold text-[22px] leading-[0.9] sm:text-[26px]">arteblocos e artefatos</span>
        <span className="whitespace-nowrap font-body font-light italic text-[10px] tracking-[0.18em] sm:text-[11px]">produção artesanal</span>
      </span>
    </span>
  );
}
