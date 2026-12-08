import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { ProducaoForm } from "@/components/admin/ProducaoForm";
import { listarEstoque, listarInfoTraco } from "@/lib/data/admin";
import { hojeSP } from "@/lib/datas";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function Producao() {
  await exigirUsuario("/admin/estoque/producao");
  const [produtos, infoTraco] = await Promise.all([listarEstoque(), listarInfoTraco()]);
  return (
    <>
      <CabecalhoPagina titulo="Fiz uma betonada" subtitulo="Toque nos produtos que ficaram prontos." />
      <ConteudoAdmin>
        <ProducaoForm produtos={produtos.map((p) => ({ id: p.produto_id, nome: p.nome, fotoPrincipal: p.fotoPrincipal }))} hoje={hojeSP()} infoTraco={infoTraco} />
      </ConteudoAdmin>
    </>
  );
}
