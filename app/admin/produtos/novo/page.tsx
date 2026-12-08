import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { ProductForm } from "@/components/admin/ProductForm";
import { listarInsumos, listarTracos } from "@/lib/data/admin";
import { listarCategoriasAdmin } from "@/lib/data/produtos-admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function NovoProduto() {
  await exigirUsuario("/admin/produtos/novo");
  const [categorias, tracos, insumos] = await Promise.all([listarCategoriasAdmin(), listarTracos(), listarInsumos()]);
  return (
    <>
      <CabecalhoPagina titulo="Novo produto" subtitulo="Depois de salvar, você pode pôr as fotos." />
      <ConteudoAdmin>
        <ProductForm produto={null} categorias={categorias} tracos={tracos} insumos={insumos} />
      </ConteudoAdmin>
    </>
  );
}
