import { notFound } from "next/navigation";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { CancelarVenda, NotaVenda } from "@/components/admin/AcoesVenda";
import { VendaForm } from "@/components/admin/VendaForm";
import { obterVenda, opcoesVenda } from "@/lib/data/admin";
import { type VendaDetalhe } from "@/lib/data/consultas-admin";
import { formatarData, hojeSP } from "@/lib/datas";
import { formatarReais } from "@/lib/format";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { textoParaNota } from "@/lib/vendas/texto-nota";

export const instant = false;

function VendaCancelada({ venda }: { venda: VendaDetalhe }) {
  return (
    <>
      <p
        role="status"
        className="rounded-md bg-alerta/10 px-4 py-3 font-semibold text-alerta"
      >
        Venda cancelada em{" "}
        {formatarData(venda.cancelada_em ?? venda.atualizado_em)}
      </p>
      <section className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
        <p>
          Cliente: <strong>{venda.cliente?.nome ?? "Sem cadastro"}</strong>
        </p>
        <ul className="flex flex-col gap-1">
          {venda.itens.map((i) => (
            <li key={i.id}>
              {i.quantidade} × {i.nome} — {formatarReais(i.valor_unitario)} cada
            </li>
          ))}
        </ul>
        {venda.frete_cobrado && (
          <p>Frete: {formatarReais(venda.frete_valor)}</p>
        )}
        <p className="font-semibold">Total: {formatarReais(venda.total)}</p>
        {venda.observacao && (
          <p className="text-texto-suave">Observação: {venda.observacao}</p>
        )}
      </section>
    </>
  );
}

export default async function VendaPagina({
  params,
  searchParams,
}: PageProps<"/admin/vendas/[id]">) {
  const { id } = await params;
  await exigirUsuario(`/admin/vendas/${id}`);
  const [{ salvo, da_proposta }, venda, opcoes] = await Promise.all([
    searchParams,
    obterVenda(id),
    opcoesVenda(),
  ]);
  if (!venda) notFound();

  return (
    <>
      <CabecalhoPagina
        titulo={`Venda de ${formatarData(venda.data)}`}
        subtitulo={venda.cliente?.nome ?? "Cliente sem cadastro"}
      />
      <ConteudoAdmin>
        {venda.cancelada ? (
          <VendaCancelada venda={venda} />
        ) : (
          <>
            {da_proposta === "1" && (
              <p role="status" className="rounded-md bg-sucesso/10 px-4 py-3 font-medium text-sucesso">
                Venda criada a partir da proposta. Confira o pagamento e salve.
              </p>
            )}
            <NotaVenda
              vendaId={venda.id}
              temPdf={Boolean(venda.nota_pdf_caminho)}
              texto={textoParaNota({
                cliente: venda.cliente,
                itens: venda.itens,
                freteCobrado: venda.frete_cobrado,
                freteValor: venda.frete_valor,
                total: venda.total,
                observacao: venda.observacao,
              })}
            />
            <VendaForm
              key={venda.id}
              {...opcoes}
              hoje={hojeSP()}
              salvo={salvo === "1"}
              venda={{
                id: venda.id,
                data: venda.data,
                cliente: venda.cliente
                  ? { id: venda.cliente.id, nome: venda.cliente.nome }
                  : null,
                itens: venda.itens.map((i) => ({
                  produto_id: i.produto_id,
                  nome: i.nome,
                  quantidade: i.quantidade,
                  valor_unitario: i.valor_unitario,
                })),
                frete_cobrado: venda.frete_cobrado,
                frete_valor: venda.frete_valor,
                total: venda.total,
                forma_pagamento_id: venda.forma_pagamento_id,
                parcelas: venda.parcelas,
                valor_pago: venda.valor_pago,
                conta_id: venda.conta_id,
                pago: venda.pago,
                nota_emitida: venda.nota_emitida,
                entregue: venda.entregue,
                observacao: venda.observacao,
                atualizado_em: venda.atualizado_em,
              }}
            />
            <CancelarVenda vendaId={venda.id} />
          </>
        )}
      </ConteudoAdmin>
    </>
  );
}
