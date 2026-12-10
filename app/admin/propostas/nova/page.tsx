import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { PropostaForm } from "@/components/admin/PropostaForm";
import { opcoesVenda, padroesProposta } from "@/lib/data/admin";
import { hojeSP } from "@/lib/datas";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function NovaProposta() {
  await exigirUsuario("/admin/propostas/nova");
  const [opcoes, padroes] = await Promise.all([opcoesVenda(), padroesProposta()]);
  return (
    <>
      <CabecalhoPagina titulo="Nova proposta" subtitulo="Monte o pedido e envie o PDF ao cliente." />
      <ConteudoAdmin>
        <PropostaForm produtos={opcoes.produtos} clientes={opcoes.clientes} hoje={hojeSP()} padroes={padroes} proposta={null} />
      </ConteudoAdmin>
    </>
  );
}
