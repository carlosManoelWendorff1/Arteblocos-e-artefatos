import Link from "next/link";
import { notFound } from "next/navigation";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { ClienteForm } from "@/components/admin/ClienteForm";
import { IconeWhatsApp } from "@/components/site/IconeWhatsApp";
import { ListaPropostas } from "@/components/admin/ListaPropostas";
import { listarPropostas, obterCliente } from "@/lib/data/admin";
import { formatarData } from "@/lib/datas";
import { formatarCpfCnpj } from "@/lib/documento";
import { formatarReais } from "@/lib/format";
import { mascaraCep } from "@/lib/mascaras";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { formatarTelefone, normalizarTelefoneBR } from "@/lib/whatsapp";

export const instant = false;

function Linha({ rotulo, valor }: { rotulo: string; valor: string | null }) {
  if (!valor) return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <dt className="text-[14px] text-texto-suave sm:w-28">{rotulo}</dt>
      <dd className="font-medium">{valor}</dd>
    </div>
  );
}

export default async function ClientePagina({ params, searchParams }: PageProps<"/admin/clientes/[id]">) {
  const { id } = await params;
  await exigirUsuario(`/admin/clientes/${id}`);
  const [{ salvo }, cliente, propostas] = await Promise.all([searchParams, obterCliente(id), listarPropostas({ clienteId: id })]);
  if (!cliente) notFound();
  const wa = cliente.telefone ? normalizarTelefoneBR(cliente.telefone) : null;

  return (
    <>
      <CabecalhoPagina titulo={cliente.nome} subtitulo="Cliente" />
      <ConteudoAdmin>
        <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
          <dl className="flex flex-col gap-3">
            <Linha rotulo="Telefone" valor={cliente.telefone ? formatarTelefone(cliente.telefone) : null} />
            <Linha rotulo="CPF/CNPJ" valor={cliente.cpf_cnpj ? formatarCpfCnpj(cliente.cpf_cnpj) : null} />
            <Linha rotulo="Endereço" valor={cliente.endereco} />
            <Linha rotulo="CEP" valor={cliente.cep ? mascaraCep(cliente.cep) : null} />
            <Linha rotulo="Descrição" valor={cliente.observacao} />
          </dl>
          {wa && (
            <a
              href={`https://wa.me/${wa}`}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-md bg-whatsapp px-5 font-semibold text-verde-escuro"
            >
              <IconeWhatsApp className="h-5 w-5" /> Conversar no WhatsApp
            </a>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[24px] font-semibold text-verde">Compras</h2>
          {cliente.vendas.length === 0 ? (
            <p className="rounded-lg border border-borda bg-superficie p-5 text-texto-suave">Nenhuma venda para este cliente ainda.</p>
          ) : (
            <ul className="divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
              {cliente.vendas.map((v) => (
                <li key={v.id}>
                  <Link href={`/admin/vendas/${v.id}`} className="flex min-h-14 items-center justify-between gap-4 px-5 hover:bg-fundo">
                    <span>{formatarData(v.data)}</span>
                    <span className="flex items-center gap-3">
                      {v.cancelada && <span className="rounded-full bg-alerta/10 px-2.5 py-0.5 text-[13px] font-semibold text-alerta">Cancelada</span>}
                      <span className={`font-semibold ${v.cancelada ? "text-texto-suave line-through" : ""}`}>{formatarReais(v.total)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {propostas.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-[24px] font-semibold text-verde">Propostas</h2>
            <ListaPropostas propostas={propostas} />
          </section>
        )}

        <ClienteForm key={cliente.id} cliente={cliente} salvo={salvo === "1"} />
      </ConteudoAdmin>
    </>
  );
}
