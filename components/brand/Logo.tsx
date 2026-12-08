import { Monograma } from "./Monograma";

type Props = { variant?: "verde" | "branco"; className?: string };

export function Logo({ variant = "verde", className = "" }: Props) {
  const cor = variant === "verde" ? "text-verde" : "text-superficie";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Monograma className="h-8 w-auto text-terracota shrink-0" />
      <span className={`flex flex-col leading-none ${cor}`}>
        <span className="font-display font-semibold text-[26px] leading-[0.9]">arteblocos e artefatos</span>
        <span className="font-body font-light italic text-[11px] tracking-[0.18em]">produção artesanal</span>
      </span>
    </span>
  );
}
