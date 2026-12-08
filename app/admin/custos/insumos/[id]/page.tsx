import { notFound } from "next/navigation";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { AlternarInsumo, InsumoForm } from "@/components/admin/InsumoForm";
import { listarUnidades, obterInsumo } from "@/lib/data/admin";
import { formatarData, hojeSP } from "@/lib/datas";
import { formatarReais } from "@/lib/format";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

export default async function InsumoPagina({ params, searchParams }: PageProps<"/admin/custos/insumos/[id]">) {
  const { id } = await params;
  await exigirUsuario(`/admin/custos/insumos/${id}`);
  const [{ salvo }, insumo, unidades] = await Promise.all([searchParams, obterInsumo(id), listarUnidades()]);
  if (!insumo) notFound();

  return (
    <>
      <CabecalhoPagina titulo={insumo.nome} subtitulo={insumo.ativo ? "Insumo" : "Insumo desativado"} />
      <ConteudoAdmin>
        <InsumoForm key={insumo.id} insumo={insumo} unidades={unidades} salvo={salvo === "1"} />

        {insumo.historico.length > 0 && (
          <section aria-labelledby="precos-anteriores" className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
            <h2 id="precos-anteriores" className="font-display text-[24px] leading-none font-semibold text-verde">Preços anteriores</h2>
            <ul className="divide-y divide-borda">
              {insumo.historico.map((h) => (
                <li key={h.valido_ate} className="flex min-h-12 items-center justify-between gap-4">
                  <span>{formatarReais(h.preco)} / {insumo.unidade_compra}</span>
                  <span className="text-texto-suave">até {formatarData(hojeSP(new Date(h.valido_ate)))}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <AlternarInsumo id={insumo.id} ativo={insumo.ativo} />
      </ConteudoAdmin>
    </>
  );
}
