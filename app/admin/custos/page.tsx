import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { listarInsumos, listarTracos } from "@/lib/data/admin";
import type { InsumoComUso, TracoComCusto } from "@/lib/data/custos";
import { formatarReais, formatarReaisPreciso } from "@/lib/format";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

const linha = "flex min-h-14 flex-col justify-center gap-0.5 px-5 py-2 hover:bg-fundo sm:flex-row sm:items-center sm:justify-between sm:gap-4";
const botaoNovo = "inline-flex min-h-12 items-center justify-center self-start rounded-md border-[1.5px] border-dashed border-verde px-5 font-semibold text-verde";

function ItemTraco({ t }: { t: TracoComCusto }) {
  return (
    <li>
      <Link href={`/admin/custos/tracos/${t.id}`} className={linha}>
        <span className="font-semibold">{t.nome}</span>
        <span className="text-texto-suave">{formatarReaisPreciso(t.custo_por_kg)} por kg</span>
      </Link>
    </li>
  );
}

function ItemInsumo({ i }: { i: InsumoComUso }) {
  return (
    <li>
      <Link href={`/admin/custos/insumos/${i.id}`} className={linha}>
        <span className="font-semibold">{i.nome}</span>
        <span className="text-texto-suave">
          {formatarReais(i.preco_compra)} / {i.unidade_compra} · {formatarReais(i.custo_uso)} por {i.unidade_uso.nome.toLowerCase()}
        </span>
      </Link>
    </li>
  );
}

function Bloco({ titulo, dica, children }: { titulo: string; dica: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-[24px] leading-none font-semibold text-verde">{titulo}</h2>
        <p className="text-[15px] text-texto-suave">{dica}</p>
      </div>
      {children}
    </section>
  );
}

export default async function Custos() {
  await exigirUsuario("/admin/custos");
  const [tracos, insumos] = await Promise.all([listarTracos(), listarInsumos()]);
  const tracosAtivos = tracos.filter((t) => t.ativo);
  const insumosAtivos = insumos.filter((i) => i.ativo);
  const tracosInativos = tracos.filter((t) => !t.ativo);
  const insumosInativos = insumos.filter((i) => !i.ativo);

  return (
    <>
      <CabecalhoPagina titulo="Insumos e traços" subtitulo="Quanto custa fazer cada peça" />
      <ConteudoAdmin>
        {insumos.length === 0 && (
          <p className="rounded-lg bg-terracota-claro px-5 py-4">
            Comece pelos insumos (cimento, areia, brita…) e depois monte o traço.
          </p>
        )}

        <Link
          href="/admin/custos/margens"
          className="flex min-h-14 items-center justify-between gap-3 rounded-lg bg-verde px-5 py-3 font-semibold text-superficie"
        >
          Ver margens de todos os produtos <span aria-hidden>›</span>
        </Link>

        <Bloco titulo="Traços (receitas da massa)" dica="O que vai em uma betonada e quanto ela rende.">
          {tracosAtivos.length > 0 && (
            <ul className="divide-y divide-borda overflow-hidden rounded-md border border-borda">
              {tracosAtivos.map((t) => <ItemTraco key={t.id} t={t} />)}
            </ul>
          )}
          <Link href="/admin/custos/tracos/novo" className={botaoNovo}>+ Novo traço</Link>
        </Bloco>

        <Bloco titulo="Insumos" dica="O que vocês compram, e por quanto.">
          {insumosAtivos.length > 0 && (
            <ul className="divide-y divide-borda overflow-hidden rounded-md border border-borda">
              {insumosAtivos.map((i) => <ItemInsumo key={i.id} i={i} />)}
            </ul>
          )}
          <Link href="/admin/custos/insumos/novo" className={botaoNovo}>+ Novo insumo</Link>
        </Bloco>

        {(tracosInativos.length > 0 || insumosInativos.length > 0) && (
          <details className="rounded-lg border border-borda bg-superficie p-5">
            <summary className="min-h-10 cursor-pointer font-medium text-texto-suave">Desativados</summary>
            <ul className="mt-3 divide-y divide-borda overflow-hidden rounded-md border border-borda">
              {tracosInativos.map((t) => <ItemTraco key={t.id} t={t} />)}
              {insumosInativos.map((i) => <ItemInsumo key={i.id} i={i} />)}
            </ul>
          </details>
        )}
      </ConteudoAdmin>
    </>
  );
}
