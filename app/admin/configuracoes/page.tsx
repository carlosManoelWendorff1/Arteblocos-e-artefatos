import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { EmpresaForm } from "@/components/admin/EmpresaForm";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { buscarEmpresa } from "@/lib/data/consultas-catalogo";

export const instant = false;

export default async function Configuracoes() {
  await exigirUsuario("/admin/configuracoes");
  // Lê direto do banco (sem cache) para mostrar sempre o valor atual.
  const db = await createServerSupabase();
  const empresa = await buscarEmpresa(db);
  return (
    <>
      <CabecalhoPagina titulo="Configurações" subtitulo="Dados que aparecem no site" />
      <ConteudoAdmin>
        <EmpresaForm empresa={empresa} produtoExemplo="Pisante 40×40" />
      </ConteudoAdmin>
    </>
  );
}
