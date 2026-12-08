"use client";

import { useEffect, useRef } from "react";

/**
 * Campo escondido com um código único deste envio do formulário. O banco grava uma vez só
 * por código, então tocar duas vezes em "Salvar" ou reenviar quando a internet volta não
 * duplica nada. O código nasce no navegador depois de abrir (sem ele o envio funciona como antes).
 * Mude `rodada` para começar um envio novo (ex.: depois de um ajuste dar certo).
 */
export function ChaveEnvio({ rodada }: { rodada?: unknown }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current && typeof crypto !== "undefined" && "randomUUID" in crypto) ref.current.value = crypto.randomUUID();
  }, [rodada]);
  // Sem value/defaultValue: num campo escondido os dois são o mesmo atributo, e o React
  // voltaria ele para "" a cada nova renderização, apagando o código.
  return <input ref={ref} type="hidden" name="chave_envio" />;
}
