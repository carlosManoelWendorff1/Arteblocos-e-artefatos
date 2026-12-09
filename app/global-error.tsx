"use client";

import "./globals.css";
import { TelaErro } from "@/components/comum/TelaErro";

/** Último recurso: o layout raiz falhou. Precisa ter o próprio <html> e <body>. */
export default function ErroGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-full flex flex-col bg-fundo text-texto">
        <title>Algo deu errado — arteblocos e artefatos</title>
        <main className="flex flex-1 flex-col">
          <TelaErro retry={retry} inicio="/" />
        </main>
      </body>
    </html>
  );
}
