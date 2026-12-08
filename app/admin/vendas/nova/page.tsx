import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { VendaForm } from "@/components/admin/VendaForm";
import { opcoesVenda } from "@/lib/data/admin";
import { hojeSP } from "@/lib/datas";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function NovaVenda() {
  await exigirUsuario("/admin/vendas/nova");
  const opcoes = await opcoesVenda();
  return (
    <>
      <CabecalhoPagina titulo="Registrar venda" subtitulo="Toque nos produtos que o cliente levou." />
      <ConteudoAdmin>
        <VendaForm {...opcoes} hoje={hojeSP()} venda={null} />
      </ConteudoAdmin>
    </>
  );
}
