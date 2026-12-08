"use client";

import { TelaErro } from "@/components/comum/TelaErro";

/** Falha em qualquer tela do admin: mantém o menu e oferece tentar de novo. */
export default function ErroAdmin({ retry }: { error: unknown; retry: () => void }) {
  return <TelaErro retry={retry} inicio="/admin" />;
}
