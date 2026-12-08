import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { TracoForm } from "@/components/admin/TracoForm";
import { listarInsumos, listarProdutosMassa } from "@/lib/data/admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function NovoTraco() {
  await exigirUsuario("/admin/custos/tracos/novo");
  const [insumos, produtos] = await Promise.all([listarInsumos(), listarProdutosMassa()]);
  return (
    <>
      <CabecalhoPagina titulo="Novo traço" subtitulo="A receita de uma betonada" />
      <ConteudoAdmin>
        <TracoForm traco={null} insumos={insumos} produtos={produtos} />
      </ConteudoAdmin>
    </>
  );
}
