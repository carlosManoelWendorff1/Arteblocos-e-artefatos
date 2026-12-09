"use client";

import { TelaErro } from "@/components/comum/TelaErro";

/** Falha fora das áreas com tela própria (ex.: o layout do site não carregou). */
export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col">
      <TelaErro retry={retry} inicio="/" />
    </main>
  );
}
