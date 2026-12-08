import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { Bloco, FormCategoria, FormHistoria, Perguntas } from "@/components/admin/TextosSite";
import { buscarCategorias, buscarEmpresa, buscarPerguntas } from "@/lib/data/consultas-catalogo";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";

export const instant = false;

export default async function TextosDoSite() {
  await exigirUsuario("/admin/site");
  // Lê direto do banco (sem cache) para mostrar sempre o texto atual.
  const db = await createServerSupabase();
  const [empresa, categorias, perguntas] = await Promise.all([buscarEmpresa(db), buscarCategorias(db), buscarPerguntas(db)]);
  return (
    <>
      <CabecalhoPagina titulo="Textos do site" subtitulo="O que aparece no Sobre, no Contato e nas categorias" />
      <ConteudoAdmin>
        <Bloco titulo="Sobre nós" dica="A história da família, na página Sobre do site.">
          <FormHistoria sobre={empresa.sobre} />
        </Bloco>
        <Bloco titulo="Perguntas frequentes" dica="Aparecem na página Contato. Ajudam o cliente e o Google a entender o que vocês fazem.">
          <Perguntas perguntas={perguntas} />
        </Bloco>
        <Bloco titulo="Texto das categorias" dica="Um parágrafo no topo da página de cada categoria do catálogo.">
          {categorias.map((c) => <FormCategoria key={c.id} categoria={c} />)}
        </Bloco>
      </ConteudoAdmin>
    </>
  );
}
