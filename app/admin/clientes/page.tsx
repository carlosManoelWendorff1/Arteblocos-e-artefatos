import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { IconeAdicionar } from "@/components/admin/Icones";
import { listarClientes } from "@/lib/data/admin";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { formatarTelefone } from "@/lib/whatsapp";

export const instant = false;

export default async function Clientes({ searchParams }: PageProps<"/admin/clientes">) {
  await exigirUsuario("/admin/clientes");
  const { busca } = await searchParams;
  const termo = typeof busca === "string" ? busca : "";
  const clientes = await listarClientes(termo);

  return (
    <>
      <CabecalhoPagina
        titulo="Clientes"
        acao={
          <Link href="/admin/clientes/novo" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-terracota px-4 font-semibold text-superficie">
            <IconeAdicionar className="h-5 w-5" /> <span>Novo</span>
          </Link>
        }
      />
      <ConteudoAdmin>
        <form role="search" className="flex gap-2">
          <input
            name="busca"
            type="search"
            defaultValue={termo}
            placeholder="Nome, telefone ou CPF"
            aria-label="Buscar cliente"
            className="h-12 min-w-0 flex-1 rounded-md border-[1.5px] border-borda bg-superficie px-4 text-[17px] outline-none focus:border-verde"
          />
          <button className="h-12 rounded-md bg-verde px-5 font-semibold text-superficie">Buscar</button>
        </form>

        {clientes.length === 0 ? (
          <p className="rounded-lg border border-borda bg-superficie p-6 text-texto-suave">
            {termo ? `Nenhum cliente com “${termo}”.` : "Nenhum cliente cadastrado ainda."}
          </p>
        ) : (
          <ul className="divide-y divide-borda overflow-hidden rounded-lg border border-borda bg-superficie">
            {clientes.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/clientes/${c.id}`} className="flex min-h-16 flex-col justify-center px-5 py-3 hover:bg-fundo lg:flex-row lg:items-center lg:gap-6">
                  <span className="font-semibold lg:w-80">{c.nome}</span>
                  <span className="text-[15px] text-texto-suave">{c.telefone ? formatarTelefone(c.telefone) : "Sem telefone"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </ConteudoAdmin>
    </>
  );
}
