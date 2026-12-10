import Link from "next/link";
import { notFound } from "next/navigation";
import { AcoesProposta } from "@/components/admin/AcoesProposta";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { PropostaForm } from "@/components/admin/PropostaForm";
import { SeloStatus } from "@/components/admin/SeloStatus";
import { obterProposta, opcoesVenda, padroesProposta } from "@/lib/data/admin";
import { formatarData, hojeSP } from "@/lib/datas";
import { formatarReais } from "@/lib/format";
import { faltaDadosNota, mensagemProposta } from "@/lib/propostas/calculo";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function PropostaPagina({ params, searchParams }: PageProps<"/admin/propostas/[id]">) {
  const { id } = await params;
  await exigirUsuario(`/admin/propostas/${id}`);
  const [{ salvo }, proposta, opcoes, padroes] = await Promise.all([searchParams, obterProposta(id), opcoesVenda(), padroesProposta()]);
  if (!proposta) notFound();

  return (
    <>
      <CabecalhoPagina titulo={`Proposta ${proposta.numero}`} subtitulo={`${proposta.cliente?.nome ?? "Sem cliente"} · ${formatarData(proposta.data)}`} acao={<SeloStatus status={proposta.status} />} />
      <ConteudoAdmin>
        {proposta.venda_id ? (
          <section className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
            <p className="rounded-md bg-sucesso/10 px-4 py-3 font-semibold text-sucesso">Esta proposta virou venda.</p>
            <ul className="flex flex-col gap-1">
              {proposta.itens.map((i) => (
                <li key={i.produto_id}>
                  {i.quantidade} × {i.nome} — {formatarReais(i.valor_unitario)} cada
                </li>
              ))}
            </ul>
            <p className="font-semibold">Total: {formatarReais(proposta.total)}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/admin/vendas/${proposta.venda_id}`} className="inline-flex min-h-12 items-center rounded-md bg-verde px-4 font-semibold text-superficie">
                Ver a venda
              </Link>
              <a href={`/admin/propostas/${proposta.id}/pdf`} download={`proposta-${proposta.numero}.pdf`} className="inline-flex min-h-12 items-center rounded-md border-[1.5px] border-verde px-4 font-semibold text-verde">
                Baixar PDF
              </a>
            </div>
          </section>
        ) : (
          <>
            <AcoesProposta
              id={proposta.id}
              numero={proposta.numero}
              status={proposta.status}
              telefone={proposta.cliente?.telefone ?? null}
              mensagem={mensagemProposta({ cliente: proposta.cliente?.nome ?? null, numero: proposta.numero, total: proposta.total, validade: proposta.validade, faltaNota: faltaDadosNota(proposta.cliente) })}
            />
            <PropostaForm
              key={proposta.id}
              produtos={opcoes.produtos}
              clientes={opcoes.clientes}
              hoje={hojeSP()}
              padroes={padroes}
              salvo={salvo === "1"}
              proposta={{
                id: proposta.id,
                data: proposta.data,
                validade: proposta.validade,
                cliente: proposta.cliente ? { id: proposta.cliente.id, nome: proposta.cliente.nome } : null,
                itens: proposta.itens,
                frete_tipo: proposta.frete_tipo,
                frete_valor: proposta.frete_valor,
                entrega_texto: proposta.entrega_texto,
                pagamento_texto: proposta.pagamento_texto,
                texto_explicativo: proposta.texto_explicativo,
                observacao: proposta.observacao,
                atualizado_em: proposta.atualizado_em,
              }}
            />
          </>
        )}
      </ConteudoAdmin>
    </>
  );
}
