import Link from "next/link";
import { notFound } from "next/navigation";
import { AjusteForm } from "@/components/admin/AjusteForm";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { obterEstoqueProduto } from "@/lib/data/admin";
import { estoqueBaixo } from "@/lib/data/consultas-admin";
import { formatarData } from "@/lib/datas";
import { quantidadeComSinal, rotuloMovimento } from "@/lib/estoque";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function EstoqueProduto({ params }: PageProps<"/admin/estoque/[produtoId]">) {
  const { produtoId } = await params;
  await exigirUsuario(`/admin/estoque/${produtoId}`);
  const dados = await obterEstoqueProduto(produtoId);
  if (!dados) notFound();
  const { estoque, movimentos } = dados;
  const negativo = estoque.quantidade < 0;

  return (
    <>
      <CabecalhoPagina titulo={estoque.nome} subtitulo="Estoque" />
      <ConteudoAdmin>
        <section className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-borda bg-superficie p-5">
          <div className="flex flex-col">
            <span className="text-[14px] text-texto-suave">Em estoque agora</span>
            <span className={`font-display text-[56px] leading-none font-semibold ${negativo ? "text-alerta" : "text-verde"}`}>
              {negativo ? `−${Math.abs(estoque.quantidade)}` : estoque.quantidade} <span className="text-[22px]">peças</span>
            </span>
            <span className="mt-1 text-[14px] text-texto-suave">
              Mínimo desejado: {estoque.estoque_minimo}
              {estoqueBaixo(estoque) && !negativo && <strong className="ml-2 text-terracota-escuro">Estoque baixo</strong>}
            </span>
          </div>
          <Link href={`/admin/produtos/${estoque.produto_id}`} className="font-medium text-verde underline">Ver cadastro do produto</Link>
        </section>

        <AjusteForm produtoId={estoque.produto_id} />

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[24px] font-semibold text-verde">Histórico</h2>
          {movimentos.length === 0 ? (
            <p className="rounded-lg border border-borda bg-superficie p-5 text-texto-suave">Nenhuma entrada ou saída registrada ainda.</p>
          ) : (
            <ul className="divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
              {movimentos.map((m) => {
                const texto = `${rotuloMovimento(m)} ${quantidadeComSinal(m.quantidade)}`;
                const conteudo = (
                  <>
                    <span className="flex flex-col">
                      <span className="font-medium">{texto}</span>
                      <span className="text-[14px] text-texto-suave">{formatarData(m.data)}</span>
                    </span>
                  </>
                );
                return (
                  <li key={m.id} className="min-h-14">
                    {m.venda_id ? (
                      <Link href={`/admin/vendas/${m.venda_id}`} className="flex min-h-14 items-center px-5 py-2 hover:bg-fundo">{conteudo}</Link>
                    ) : (
                      <div className="flex min-h-14 items-center px-5 py-2">{conteudo}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </ConteudoAdmin>
    </>
  );
}
