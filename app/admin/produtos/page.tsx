import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeAdicionar } from "@/components/admin/Icones";
import { InterruptorSite } from "@/components/admin/InterruptorSite";
import { FotoOuPlaceholder } from "@/components/site/FotoOuPlaceholder";
import { listarProdutosAdmin } from "@/lib/data/produtos-admin";
import { resumoCard } from "@/lib/format";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function ProdutosAdmin({ searchParams }: PageProps<"/admin/produtos">) {
  await exigirUsuario("/admin/produtos");
  const { busca } = await searchParams;
  const termo = typeof busca === "string" ? busca : "";
  const produtos = await listarProdutosAdmin(termo);

  return (
    <>
      <CabecalhoPagina
        titulo="Produtos"
        acao={
          <Link href="/admin/produtos/novo" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-terracota px-4 font-semibold text-superficie">
            <IconeAdicionar className="h-5 w-5" /> <span>Novo</span>
          </Link>
        }
      />
      <ConteudoAdmin>
        <form role="search" className="flex gap-2">
          <input
            name="busca"
            type="search"
            defaultValue={termo}
            placeholder="Buscar pelo nome"
            aria-label="Buscar produto pelo nome"
            className="h-12 flex-1 rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde"
          />
          <button className="h-12 rounded-md bg-verde px-5 font-semibold text-superficie">Buscar</button>
        </form>

        {produtos.length === 0 ? (
          <p className="rounded-lg border border-borda bg-superficie p-6 text-texto-suave">
            {termo ? `Nenhum produto com “${termo}”.` : "Nenhum produto cadastrado ainda."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3 lg:gap-0 lg:divide-y lg:divide-borda lg:overflow-hidden lg:rounded-lg lg:border lg:border-borda lg:bg-superficie">
            {produtos.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-lg border border-borda bg-superficie p-3 lg:rounded-none lg:border-0 lg:px-5">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md">
                  <FotoOuPlaceholder foto={p.fotoPrincipal} alt="" sizes="64px" />
                </div>
                <Link href={`/admin/produtos/${p.id}`} aria-label={`Editar ${p.nome}`} className="flex min-w-0 flex-1 flex-col lg:flex-row lg:items-center lg:gap-6">
                  <span className="truncate font-semibold lg:w-64">{p.nome}</span>
                  <span className="text-[15px] text-texto-suave lg:w-40">{p.categoria_nome ?? "Sem categoria"}</span>
                  <span className="hidden text-[15px] text-texto-suave lg:block">{resumoCard(p)}</span>
                </Link>
                <InterruptorSite id={p.id} nome={p.nome} visivel={p.visivel_site} />
              </li>
            ))}
          </ul>
        )}
      </ConteudoAdmin>
    </>
  );
}
