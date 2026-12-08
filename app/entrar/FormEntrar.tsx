"use client";

import { useActionState } from "react";
import { entrar, type EstadoEntrar } from "./actions";

export function FormEntrar({ volta }: { volta: string }) {
  const [estado, acao, enviando] = useActionState<EstadoEntrar, FormData>(entrar, {});
  return (
    <form action={acao} className="flex flex-col gap-5">
      <input type="hidden" name="volta" value={volta} />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-texto-suave">E-mail</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          className="h-14 rounded-md border-[1.5px] border-borda bg-superficie px-4 text-lg outline-none focus:border-verde"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-texto-suave">Senha</span>
        <input
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          className="h-14 rounded-md border-[1.5px] border-borda bg-superficie px-4 text-lg outline-none focus:border-verde"
        />
      </label>
      {estado.erro && (
        <p role="alert" className="rounded-md bg-alerta/10 px-4 py-3 text-alerta">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando}
        className="h-14 rounded-md bg-terracota text-[17px] font-semibold text-superficie disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
