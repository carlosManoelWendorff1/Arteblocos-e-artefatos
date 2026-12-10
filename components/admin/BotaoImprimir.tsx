"use client";

export function BotaoImprimir() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-12 items-center rounded-md bg-terracota px-4 font-semibold text-superficie print:hidden">
      Imprimir ou salvar PDF
    </button>
  );
}
