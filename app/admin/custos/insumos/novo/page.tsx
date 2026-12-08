import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { InsumoForm } from "@/components/admin/InsumoForm";
import { listarUnidades } from "@/lib/data/admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function NovoInsumo() {
  await exigirUsuario("/admin/custos/insumos/novo");
  const unidades = await listarUnidades();
  return (
    <>
      <CabecalhoPagina titulo="Novo insumo" subtitulo="Cimento, areia, brita, ferro…" />
      <ConteudoAdmin>
        <InsumoForm insumo={null} unidades={unidades} />
      </ConteudoAdmin>
    </>
  );
}
