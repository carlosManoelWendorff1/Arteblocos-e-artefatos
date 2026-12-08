import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { ListaMargens, type OrdemMargem } from "@/components/admin/ListaMargens";
import { listarMargens } from "@/lib/data/admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

const ORDENS: { valor: OrdemMargem; rotulo: string }[] = [
  { valor: "margem", rotulo: "Menor margem" },
  { valor: "lucro", rotulo: "Maior lucro" },
  { valor: "nome", rotulo: "Nome" },
];

const chip = (ativo: boolean) =>
  `flex min-h-11 shrink-0 items-center rounded-full px-4 font-semibold ${ativo ? "bg-verde text-superficie" : "border-[1.5px] border-borda bg-superficie text-texto"}`;

export default async function Margens({ searchParams }: PageProps<"/admin/custos/margens">) {
  await exigirUsuario("/admin/custos/margens");
  const { ordem: pedida } = await searchParams;
  const ordem = ORDENS.find((o) => o.valor === pedida)?.valor ?? "margem";
  const produtos = await listarMargens();

  return (
    <>
      <CabecalhoPagina titulo="Margens" subtitulo="Quanto sobra em cada peça vendida pelo preço sugerido" />
      <ConteudoAdmin>
        <nav aria-label="Ordenar por" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {ORDENS.map((o) => (
            <Link
              key={o.valor}
              href={o.valor === "margem" ? "/admin/custos/margens" : `/admin/custos/margens?ordem=${o.valor}`}
              className={chip(ordem === o.valor)}
              aria-current={ordem === o.valor ? "page" : undefined}
            >
              {o.rotulo}
            </Link>
          ))}
        </nav>
        <ListaMargens produtos={produtos} ordem={ordem} />
      </ConteudoAdmin>
    </>
  );
}
