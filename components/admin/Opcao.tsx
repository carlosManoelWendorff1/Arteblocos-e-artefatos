"use client";

/** Botão de escolha única (rádio com cara de botão). O input cobre o botão inteiro, então o toque cai nele. */
export function Opcao({ name, value, rotulo, checked, onChange }: { name: string; value: string; rotulo: string; checked: boolean; onChange: () => void }) {
  return (
    <label
      className={`relative flex min-h-12 cursor-pointer items-center justify-center rounded-md border-[1.5px] px-4 text-center font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-verde ${
        checked ? "border-verde bg-verde text-superficie" : "border-borda bg-superficie text-texto"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      {rotulo}
    </label>
  );
}

/** Interruptor liga/desliga (checkbox com papel de switch). */
export function Interruptor({ name, rotulo, dica, checked, onChange }: { name: string; rotulo: string; dica?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="relative flex min-h-12 cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col">
        <span className="font-medium">{rotulo}</span>
        {dica && <span className="text-[14px] text-texto-suave">{dica}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={rotulo}
        className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      <span aria-hidden className={`relative h-8 w-14 shrink-0 rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-verde ${checked ? "bg-sucesso" : "bg-borda"}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-superficie shadow transition-all ${checked ? "left-7" : "left-1"}`} />
      </span>
    </label>
  );
}
