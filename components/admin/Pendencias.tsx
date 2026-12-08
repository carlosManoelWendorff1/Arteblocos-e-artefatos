import Link from "next/link";
import type { Pendencias as Dados } from "@/lib/data/consultas-admin";
import { linhasPendencias } from "@/lib/pendencias";

export function Pendencias({ dados }: { dados: Dados }) {
  const linhas = linhasPendencias(dados);
  return (
    <section aria-labelledby="titulo-pendencias" className="flex flex-col gap-3">
      <h2 id="titulo-pendencias" className="font-display text-[26px] font-semibold text-verde">Pendências</h2>
      {linhas.length === 0 ? (
        <p className="rounded-lg border border-sucesso/30 bg-sucesso/10 p-5 text-[18px] font-semibold text-sucesso">Tudo em dia ✓</p>
      ) : (
        <ul className="divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
          {linhas.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex min-h-14 items-center gap-3 px-5 py-3 text-[17px] hover:bg-fundo">
                <span aria-hidden className="text-[20px] text-terracota">⚠</span>
                <span className="flex-1 font-medium">{l.texto}</span>
                <span aria-hidden className="text-[22px] text-texto-suave">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
