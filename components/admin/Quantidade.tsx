"use client";

import { mascaraInteiro } from "@/lib/mascaras";

type Props = {
  name: string;
  valor: number;
  onChange: (v: number) => void;
  min?: number;
  /** Nome do produto, para os botões dizerem "Mais uma peça de …". */
  rotulo?: string;
};

export function Quantidade({ name, valor, onChange, min = 1, rotulo }: Props) {
  const de = rotulo ? ` de ${rotulo}` : "";
  const botao =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-md border-[1.5px] border-borda bg-superficie text-[26px] leading-none font-semibold text-verde disabled:opacity-40";
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={`Uma peça a menos${de}`} className={botao} disabled={valor <= min} onClick={() => onChange(Math.max(min, valor - 1))}>
        −
      </button>
      <input
        name={name}
        type="text"
        inputMode="numeric"
        value={Number.isNaN(valor) ? "" : valor}
        aria-label={`Quantidade${de}`}
        onChange={(e) => {
          const d = mascaraInteiro(e.target.value).slice(0, 6);
          onChange(d === "" ? Number.NaN : Number(d));
        }}
        onBlur={() => (Number.isNaN(valor) || valor < min) && onChange(min)}
        className="h-12 w-20 rounded-md border-[1.5px] border-borda bg-superficie text-center text-[20px] font-semibold outline-none focus:border-verde"
      />
      <button type="button" aria-label={`Mais uma peça${de}`} className={botao} onClick={() => onChange((Number.isNaN(valor) ? min - 1 : valor) + 1)}>
        +
      </button>
    </div>
  );
}
