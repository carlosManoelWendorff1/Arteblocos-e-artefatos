"use client";

import Link from "next/link";

type Props = {
  /** Função do Next que tenta carregar a parte da tela de novo. */
  retry: () => void;
  /** Para onde o link "Voltar ao início" leva. */
  inicio: string;
  /** Texto extra (ex.: o WhatsApp no site público). */
  children?: React.ReactNode;
};

/** Tela mostrada quando algo falha no servidor: explica em português e oferece tentar de novo. */
export function TelaErro({ retry, inicio, children }: Props) {
  return (
    <section role="alert" className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-5 py-16 text-center">
      <h1 className="font-display text-[40px] leading-none font-semibold text-verde">Algo deu errado</h1>
      <p className="text-texto-suave">
        Não foi possível carregar esta tela agora. Confira a internet e tente de novo. O que já estava salvo continua salvo.
      </p>
      {children}
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex min-h-[52px] items-center rounded-md bg-terracota px-6 text-[17px] font-semibold text-superficie"
        >
          Tentar de novo
        </button>
        <Link href={inicio} className="inline-flex min-h-[52px] items-center rounded-md border-[1.5px] border-borda px-6 text-[17px] font-semibold text-verde">
          Voltar ao início
        </Link>
      </div>
    </section>
  );
}
