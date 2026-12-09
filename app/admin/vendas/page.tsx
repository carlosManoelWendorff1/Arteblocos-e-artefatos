import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeAdicionar } from "@/components/admin/Icones";
import { ListaVendas } from "@/components/admin/ListaVendas";
import { listarVendas } from "@/lib/data/admin";
import type { FiltroVendas } from "@/lib/data/consultas-admin";
import { hojeSP } from "@/lib/datas";
import { formatarReais } from "@/lib/format";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

const FILTROS: { valor: FiltroVendas | null; rotulo: string }[] = [
  { valor: null, rotulo: "Todas" },
  { valor: "sem-nota", rotulo: "Sem nota" },
  { valor: "nao-entregue", rotulo: "Não entregues" },
  { valor: "a-receber", rotulo: "A receber" },
];

const nomeMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

function somarMes(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function Vendas({ searchParams }: PageProps<"/admin/vendas">) {
  await exigirUsuario("/admin/vendas");
  const sp = await searchParams;
  const mesEscolhido = typeof sp.mes === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.mes) ? sp.mes : null;
  const filtro = FILTROS.some((f) => f.valor === sp.filtro) ? (sp.filtro as FiltroVendas) : undefined;
  // Vindo das pendências (filtro sem mês), mostra todas as datas, como a contagem do início.
  const todasDatas = Boolean(filtro) && !mesEscolhido;
  const mes = mesEscolhido ?? hojeSP().slice(0, 7);
  const canceladas = sp.canceladas === "1";
  const vendas = await listarVendas({ mes: todasDatas ? undefined : mes, filtro, canceladas });
  const nome = nomeMes.format(new Date(`${mes}-01T00:00:00Z`));
  const tituloMes = nome.charAt(0).toUpperCase() + nome.slice(1);
  const totalMes = vendas.filter((v) => !v.cancelada).reduce((s, v) => s + v.total, 0);

  const link = (mudanca: Record<string, string | null>) => {
    const q = new URLSearchParams();
    const atual = { mes: todasDatas ? null : mes, filtro: filtro ?? null, canceladas: canceladas ? "1" : null, ...mudanca };
    for (const [k, v] of Object.entries(atual)) if (v) q.set(k, v);
    return `/admin/vendas?${q.toString()}`;
  };
  const chip = (ativo: boolean) =>
    `flex min-h-11 shrink-0 items-center rounded-full px-4 font-semibold ${ativo ? "bg-verde text-superficie" : "border-[1.5px] border-borda bg-superficie text-texto"}`;

  return (
    <>
      <CabecalhoPagina
        titulo="Vendas"
        acao={
          <Link href="/admin/vendas/nova" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-terracota px-4 font-semibold text-superficie">
            <IconeAdicionar className="h-5 w-5" /> <span>Nova</span>
          </Link>
        }
      />
      <ConteudoAdmin>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-borda bg-superficie p-2">
          <Link href={link({ mes: somarMes(mes, -1) })} aria-label="Mês anterior" className="flex h-12 w-12 items-center justify-center rounded-md text-[26px] text-verde hover:bg-fundo">‹</Link>
          <div className="flex flex-col items-center">
            <span className="font-semibold">{todasDatas ? "Todas as datas" : tituloMes}</span>
            <span className="text-[14px] text-texto-suave">{todasDatas ? "Total" : "Total do mês"}: <strong className="text-verde">{formatarReais(totalMes)}</strong></span>
          </div>
          <Link href={link({ mes: somarMes(mes, 1) })} aria-label="Próximo mês" className="flex h-12 w-12 items-center justify-center rounded-md text-[26px] text-verde hover:bg-fundo">›</Link>
        </div>

        <nav aria-label="Filtros de vendas" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTROS.map((f) => (
            <Link key={f.rotulo} href={link({ filtro: f.valor })} className={chip((filtro ?? null) === f.valor)} aria-current={(filtro ?? null) === f.valor ? "page" : undefined}>
              {f.rotulo}
            </Link>
          ))}
          <Link href={link({ canceladas: canceladas ? null : "1" })} className={chip(canceladas)} aria-pressed={canceladas}>
            Mostrar canceladas
          </Link>
        </nav>

        {vendas.length === 0 ? (
          <p className="rounded-lg border border-borda bg-superficie p-6 text-texto-suave">Nenhuma venda {todasDatas ? "pendente" : "neste mês"}{filtro ? " com este filtro" : ""}.</p>
        ) : (
          <ListaVendas vendas={vendas} />
        )}
      </ConteudoAdmin>
    </>
  );
}
