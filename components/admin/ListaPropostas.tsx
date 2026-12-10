import Link from "next/link";
import type { PropostaLista } from "@/lib/data/propostas";
import { formatarData } from "@/lib/datas";
import { formatarReais } from "@/lib/format";
import { SeloStatus } from "./SeloStatus";

export function ListaPropostas({ propostas }: { propostas: PropostaLista[] }) {
  return (
    <ul className="divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
      {propostas.map((p) => (
        <li key={p.id}>
          <Link href={`/admin/propostas/${p.id}`} className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 hover:bg-fundo">
            <span className="flex flex-col">
              <span className="font-semibold">
                Nº {p.numero} · {p.cliente_nome ?? "Sem cliente"}
              </span>
              <span className="text-[15px] text-texto-suave">{formatarData(p.data)}</span>
            </span>
            <span className="flex items-center gap-3">
              <span className="font-semibold">{formatarReais(p.total)}</span>
              <SeloStatus status={p.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
