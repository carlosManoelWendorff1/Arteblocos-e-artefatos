import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { EmpresaForm } from "@/components/admin/EmpresaForm";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { buscarEmpresa } from "@/lib/data/consultas-catalogo";
import { buscarPadroesProposta } from "@/lib/data/propostas";
import type { ContaRecebimento, FormaPagamento, UnidadeUso } from "@/lib/types";
import { Cadastro } from "./cadastros";

export const instant = false;

export default async function Configuracoes() {
  await exigirUsuario("/admin/configuracoes");
  // Lê direto do banco (sem cache) para mostrar sempre o valor atual.
  const db = await createServerSupabase();
  const [empresa, proposta, formas, contas, unidades] = await Promise.all([
    buscarEmpresa(db),
    buscarPadroesProposta(db),
    db.from("formas_pagamento").select("id, nome, ativo, ordem").order("ordem").order("nome"),
    db.from("contas_recebimento").select("id, nome, ativo, ordem").order("ordem").order("nome"),
    db.from("unidades_uso").select("id, nome, volume_litros, ativo, ordem").order("ordem").order("nome"),
  ]);
  if (formas.error || contas.error || unidades.error) throw new Error("Não foi possível ler as formas de pagamento e contas");
  return (
    <>
      <CabecalhoPagina titulo="Configurações" subtitulo="Dados do site, formas de pagamento, contas e unidades" />
      <ConteudoAdmin>
        <Link
          href="/admin/site"
          className="flex min-h-14 flex-col justify-center gap-0.5 rounded-lg border-[1.5px] border-verde bg-superficie px-5 py-3 hover:bg-fundo"
        >
          <span className="font-semibold text-verde">Textos do site</span>
          <span className="text-[15px] text-texto-suave">História, perguntas frequentes e texto das categorias</span>
        </Link>
        <EmpresaForm empresa={empresa} produtoExemplo="Pisante 40×40" proposta={proposta} />
        <div className="grid gap-5 lg:grid-cols-2">
          <Cadastro
            tabela="formas_pagamento"
            titulo="Formas de pagamento"
            rotuloNovo="Nova forma de pagamento"
            botaoNovo="Adicionar forma"
            feminino
            opcoes={(formas.data ?? []) as FormaPagamento[]}
          />
          <Cadastro
            tabela="contas_recebimento"
            titulo="Contas que recebem"
            rotuloNovo="Nova conta"
            botaoNovo="Adicionar conta"
            feminino
            opcoes={(contas.data ?? []) as ContaRecebimento[]}
          />
          <Cadastro
            tabela="unidades_uso"
            titulo="Unidades de medida"
            rotuloNovo="Nova unidade"
            botaoNovo="Adicionar unidade"
            feminino
            comLitros
            opcoes={(unidades.data ?? []) as UnidadeUso[]}
          />
        </div>
      </ConteudoAdmin>
    </>
  );
}
