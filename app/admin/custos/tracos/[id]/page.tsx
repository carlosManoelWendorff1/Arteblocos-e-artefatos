import { notFound } from "next/navigation";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { AlternarTraco, TracoForm } from "@/components/admin/TracoForm";
import { listarInsumos, listarProdutosMassa, obterTraco } from "@/lib/data/admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function TracoPagina({ params, searchParams }: PageProps<"/admin/custos/tracos/[id]">) {
  const { id } = await params;
  await exigirUsuario(`/admin/custos/tracos/${id}`);
  const [{ salvo }, traco, insumos, produtos] = await Promise.all([searchParams, obterTraco(id), listarInsumos(), listarProdutosMassa()]);
  if (!traco) notFound();
  return (
    <>
      <CabecalhoPagina titulo={traco.nome} subtitulo={traco.ativo ? "Traço" : "Traço desativado"} />
      <ConteudoAdmin>
        <TracoForm key={traco.id} traco={traco} insumos={insumos} produtos={produtos} salvo={salvo === "1"} />
        <AlternarTraco id={traco.id} ativo={traco.ativo} />
      </ConteudoAdmin>
    </>
  );
}
