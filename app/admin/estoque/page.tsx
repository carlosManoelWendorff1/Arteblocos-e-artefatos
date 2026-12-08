import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeAdicionar } from "@/components/admin/Icones";
import { FotoOuPlaceholder } from "@/components/site/FotoOuPlaceholder";
import { listarEstoque } from "@/lib/data/admin";
import { estoqueBaixo } from "@/lib/data/consultas-admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

const aba = (ativa: boolean) =>
  `flex min-h-12 items-center rounded-full px-5 font-semibold ${ativa ? "bg-verde text-superficie" : "border-[1.5px] border-borda bg-superficie text-texto"}`;

export default async function Estoque({ searchParams }: PageProps<"/admin/estoque">) {
  await exigirUsuario("/admin/estoque");
  const { filtro, producao } = await searchParams;
  const soBaixo = filtro === "baixo";
  const produtos = await listarEstoque({ soBaixo });

  return (
    <>
      <CabecalhoPagina
        titulo="Estoque"
        acao={
          <Link href="/admin/estoque/producao" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-terracota px-4 font-semibold text-superficie">
            <IconeAdicionar className="h-5 w-5" /> <span>Betonada</span>
          </Link>
        }
      />
      <ConteudoAdmin>
        {producao === "ok" && <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">Produção registrada</p>}
        <nav aria-label="Filtro do estoque" className="flex gap-2">
          <Link href="/admin/estoque" className={aba(!soBaixo)} aria-current={!soBaixo ? "page" : undefined}>Todos</Link>
          <Link href="/admin/estoque?filtro=baixo" className={aba(soBaixo)} aria-current={soBaixo ? "page" : undefined}>Estoque baixo</Link>
        </nav>

        {produtos.length === 0 ? (
          <p className="rounded-lg border border-borda bg-superficie p-6 text-texto-suave">
            {soBaixo ? "Nenhum produto com estoque baixo. 👍" : "Nenhum produto cadastrado ainda."}
          </p>
        ) : (
          <ul className="divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
            {produtos.map((p) => {
              const negativo = p.quantidade < 0;
              const baixo = estoqueBaixo(p);
              return (
                <li key={p.produto_id} data-testid={`linha-${p.slug}`}>
                  <Link href={`/admin/estoque/${p.produto_id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-fundo">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md">
                      <FotoOuPlaceholder foto={p.fotoPrincipal} alt="" sizes="56px" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate font-semibold">{p.nome}</span>
                      {negativo ? (
                        <span className="self-start rounded-full bg-alerta/10 px-2.5 py-0.5 text-[13px] font-semibold text-alerta">Negativo</span>
                      ) : baixo ? (
                        <span className="self-start rounded-full bg-terracota/15 px-2.5 py-0.5 text-[13px] font-semibold text-terracota-escuro">Estoque baixo</span>
                      ) : null}
                    </span>
                    <span className="flex flex-col items-end">
                      <span data-testid={`qtd-${p.slug}`} className={`font-display text-[32px] leading-none font-semibold ${negativo ? "text-alerta" : "text-verde"}`}>
                        {negativo ? `−${Math.abs(p.quantidade)}` : p.quantidade}
                      </span>
                      <span className="text-[13px] text-texto-suave">peças</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </ConteudoAdmin>
    </>
  );
}
