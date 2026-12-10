import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeAdicionar } from "@/components/admin/Icones";
import { ListaPropostas } from "@/components/admin/ListaPropostas";
import { listarPropostas } from "@/lib/data/admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function Propostas() {
  await exigirUsuario("/admin/propostas");
  const propostas = await listarPropostas();
  return (
    <>
      <CabecalhoPagina
        titulo="Propostas"
        acao={
          <Link href="/admin/propostas/nova" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-terracota px-4 font-semibold text-superficie">
            <IconeAdicionar className="h-5 w-5" /> <span>Nova</span>
          </Link>
        }
      />
      <ConteudoAdmin>
        {propostas.length === 0 ? (
          <p className="rounded-lg border border-borda bg-superficie p-6 text-texto-suave">
            Nenhuma proposta ainda. Toque em <strong>Nova</strong> para montar a primeira.
          </p>
        ) : (
          <ListaPropostas propostas={propostas} />
        )}
      </ConteudoAdmin>
    </>
  );
}
