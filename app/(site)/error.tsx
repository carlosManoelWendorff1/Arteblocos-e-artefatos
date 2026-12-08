"use client";

import { TelaErro } from "@/components/comum/TelaErro";

/** Falha numa página do site: mantém cabeçalho e rodapé (com o WhatsApp) e oferece tentar de novo. */
export default function ErroSite({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col">
      <TelaErro retry={retry} inicio="/">
        <p className="text-texto-suave">Se preferir, fale com a gente pelo WhatsApp no rodapé da página.</p>
      </TelaErro>
    </main>
  );
}
