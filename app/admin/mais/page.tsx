import Link from "next/link";
import { sair } from "@/app/entrar/actions";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeClientes, IconeConfig, IconeCustos, IconePlanilha, IconePropostas, IconeRelatorio, IconeSair, IconeSite } from "@/components/admin/Icones";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

const item = "flex min-h-16 w-full items-center gap-4 px-5 text-left text-[18px] hover:bg-fundo";

export default async function Mais() {
  const usuario = await exigirUsuario("/admin/mais");
  return (
    <>
      <CabecalhoPagina titulo="Mais" subtitulo={usuario.email} />
      <ConteudoAdmin>
        <div className="divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
          <Link href="/admin/propostas" className={item}>
            <IconePropostas className="h-6 w-6 text-verde" /> Propostas
          </Link>
          <Link href="/admin/relatorio" className={item}>
            <IconeRelatorio className="h-6 w-6 text-verde" /> Relatório do mês
          </Link>
          <Link href="/admin/clientes" className={item}>
            <IconeClientes className="h-6 w-6 text-verde" /> Clientes
          </Link>
          <Link href="/admin/custos" className={item}>
            <IconeCustos className="h-6 w-6 text-verde" /> Insumos e traços
          </Link>
          <Link href="/admin/configuracoes" className={item}>
            <IconeConfig className="h-6 w-6 text-verde" /> Configurações da empresa
          </Link>
          <a href="/admin/exportar" download className={item}>
            <IconePlanilha className="h-6 w-6 text-verde" /> Exportar planilha
          </a>
          <a href="/" target="_blank" rel="noopener" className={item}>
            <IconeSite className="h-6 w-6 text-verde" /> Ver o site
          </a>
          <form action={sair}>
            <button type="submit" className={`${item} text-alerta`}>
              <IconeSair className="h-6 w-6" /> Sair
            </button>
          </form>
        </div>
      </ConteudoAdmin>
    </>
  );
}
