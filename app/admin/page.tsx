import { BigAction } from "@/components/admin/BigAction";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeAdicionar, IconeEstoque, IconeProdutos, IconePropostas, IconeSite, IconeVendas } from "@/components/admin/Icones";
import { Pendencias } from "@/components/admin/Pendencias";
import { pendencias } from "@/lib/data/admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { saudacao } from "@/lib/saudacao";

export const instant = false;

export default async function AdminInicio() {
  const usuario = await exigirUsuario("/admin");
  const dados = await pendencias();
  return (
    <>
      <CabecalhoPagina titulo={`${saudacao()}, ${usuario.nome}!`} subtitulo="arteblocos e artefatos" />
      <ConteudoAdmin>
        <div className="grid gap-4 md:grid-cols-2">
          <BigAction href="/admin/estoque/producao" titulo="Fiz uma betonada" subtitulo="Somar peças prontas ao estoque" icone={<IconeEstoque className="h-8 w-8" />} />
          <BigAction href="/admin/vendas/nova" cor="verde" titulo="Registrar venda" subtitulo="Produtos, valor e pagamento" icone={<IconeVendas className="h-8 w-8" />} />
        </div>

        <BigAction href="/admin/propostas/nova" cor="verde" titulo="Nova proposta" subtitulo="PDF com produtos, frete e entrega" icone={<IconePropostas className="h-8 w-8" />} />

        <Pendencias dados={dados} />

        <section aria-label="Produtos e site" className="grid gap-4 md:grid-cols-3">
          <BigAction href="/admin/produtos/novo" cor="verde" titulo="Cadastrar produto" subtitulo="Nome, medidas e fotos" icone={<IconeAdicionar className="h-8 w-8" />} />
          <BigAction href="/admin/produtos" cor="verde" titulo="Ver produtos" subtitulo="Editar, esconder ou duplicar" icone={<IconeProdutos className="h-8 w-8" />} />
          <BigAction href="/" novaAba cor="verde" titulo="Ver catálogo no site" subtitulo="Como os clientes veem" icone={<IconeSite className="h-8 w-8" />} />
        </section>
      </ConteudoAdmin>
    </>
  );
}
