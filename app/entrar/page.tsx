import type { Metadata } from "next";
import { Logo } from "@/components/brand/Logo";
import { AVISO_SEM_ACESSO, destinoSeguro } from "@/lib/supabase/admin-guard";
import { FormEntrar } from "./FormEntrar";

export const instant = false;
export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default async function PaginaEntrar({ searchParams }: PageProps<"/entrar">) {
  const { volta, aviso } = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Logo className="self-center" />
        <div className="rounded-lg border border-borda bg-superficie p-6 shadow-sm">
          <h1 className="mb-6 font-display text-4xl font-semibold text-verde">Entrar</h1>
          {aviso === "sem-acesso" && (
            <p role="status" className="mb-5 rounded-md bg-alerta/10 px-4 py-3 text-alerta">
              {AVISO_SEM_ACESSO}
            </p>
          )}
          <FormEntrar volta={destinoSeguro(volta)} />
        </div>
      </div>
    </main>
  );
}
