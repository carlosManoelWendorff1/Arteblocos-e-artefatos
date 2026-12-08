import Link from "next/link";
import type { VendaLista } from "@/lib/data/consultas-admin";
import { formatarData } from "@/lib/datas";
import { formatarReais } from "@/lib/format";
import { aReceber } from "@/lib/vendas/calculo";
import { InterruptorVenda } from "./InterruptorVenda";

function Chaves({ v }: { v: VendaLista }) {
  if (v.cancelada) return <span className="rounded-full bg-alerta/10 px-2.5 py-0.5 text-[13px] font-semibold text-alerta">Cancelada</span>;
  const descricao = `venda de ${formatarData(v.data)}${v.cliente_nome ? ` para ${v.cliente_nome}` : ""}`;
  return (
    <div className="grid grid-cols-3 gap-1">
      <InterruptorVenda id={v.id} campo="nota_emitida" rotulo="Nota" valor={v.nota_emitida} descricao={descricao} />
      <InterruptorVenda id={v.id} campo="entregue" rotulo="Entregue" valor={v.entregue} descricao={descricao} />
      <InterruptorVenda id={v.id} campo="pago" rotulo="Pago" valor={v.pago} descricao={descricao} />
    </div>
  );
}

function Falta({ v }: { v: VendaLista }) {
  const falta = v.cancelada ? 0 : aReceber({ total: v.total, valorPago: v.valor_pago, pago: v.pago });
  return falta > 0 ? <span className="text-[14px] font-medium text-terracota-escuro">Falta {formatarReais(falta)}</span> : null;
}

export function ListaVendas({ vendas }: { vendas: VendaLista[] }) {
  return (
    <>
      {/* Celular: cards */}
      <ul className="flex flex-col gap-3 lg:hidden">
        {vendas.map((v) => (
          <li key={v.id} data-testid={`venda-${v.id}`} className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-4">
            <Link href={`/admin/vendas/${v.id}`} className="flex items-start justify-between gap-3">
              <span className="flex flex-col">
                <span className="font-semibold">{v.cliente_nome ?? "Avulso"}</span>
                <span className="text-[14px] text-texto-suave">{formatarData(v.data)}</span>
              </span>
              <span className="flex flex-col items-end">
                <span className={`font-display text-[26px] leading-none font-semibold ${v.cancelada ? "text-texto-suave line-through" : "text-verde"}`}>
                  {formatarReais(v.total)}
                </span>
                <Falta v={v} />
              </span>
            </Link>
            <Chaves v={v} />
          </li>
        ))}
      </ul>

      {/* Computador: tabela */}
      <table className="hidden w-full overflow-hidden rounded-lg border border-borda bg-superficie text-left lg:table">
        <thead className="bg-fundo text-[14px] text-texto-suave">
          <tr>
            <th className="px-5 py-3 font-medium">Data</th>
            <th className="px-5 py-3 font-medium">Cliente</th>
            <th className="px-5 py-3 text-right font-medium">Total</th>
            <th className="w-72 px-5 py-3 font-medium"><span className="sr-only">Nota, entregue e pago</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">
          {vendas.map((v) => (
            <tr key={v.id} data-testid={`venda-${v.id}`}>
              <td className="px-5 py-2">
                <Link href={`/admin/vendas/${v.id}`} className="font-medium text-verde underline">{formatarData(v.data)}</Link>
              </td>
              <td className="px-5 py-2">{v.cliente_nome ?? "Avulso"}</td>
              <td className="px-5 py-2 text-right">
                <span className={`font-semibold ${v.cancelada ? "text-texto-suave line-through" : ""}`}>{formatarReais(v.total)}</span>
                <div><Falta v={v} /></div>
              </td>
              <td className="px-5 py-2"><Chaves v={v} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
