import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { ClienteForm } from "@/components/admin/ClienteForm";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function NovoCliente() {
  await exigirUsuario("/admin/clientes/novo");
  return (
    <>
      <CabecalhoPagina titulo="Novo cliente" subtitulo="Só o nome é obrigatório." />
      <ConteudoAdmin>
        <ClienteForm cliente={null} />
      </ConteudoAdmin>
    </>
  );
}
