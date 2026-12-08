import Link from "next/link";
import { margem } from "@/lib/custos/calculo";
import type { MargemProduto } from "@/lib/data/custos";
import { formatarReais } from "@/lib/format";

export type OrdemMargem = "margem" | "nome" | "lucro";

const MARGEM_BAIXA = 30;
const colunas = "lg:grid lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))] lg:items-center lg:gap-4";

/** Separa quem tem custo e preço (com margem) de quem ainda falta informação, já ordenado. */
export function separarMargens(produtos: MargemProduto[], ordem: OrdemMargem) {
  const comMargem = produtos.flatMap((p) => {
    const m = margem(p.preco_sugerido, p.custo_por_peca);
    return m ? [{ ...p, margem: m }] : [];
  });
  const falta = produtos.filter((p) => !margem(p.preco_sugerido, p.custo_por_peca));
  const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "pt-BR");
  comMargem.sort((a, b) =>
    ordem === "nome" ? porNome(a, b) : ordem === "lucro" ? b.margem.reais - a.margem.reais || porNome(a, b) : a.margem.percentual - b.margem.percentual || porNome(a, b),
  );
  return { comMargem, falta };
}

function motivo(p: MargemProduto): string {
  const semCusto = p.custo_por_peca === null;
  const semPreco = !p.preco_sugerido;
  return semCusto && semPreco ? "Sem custo e sem preço" : semCusto ? "Sem custo" : "Sem preço";
}

export function ListaMargens({ produtos, ordem }: { produtos: MargemProduto[]; ordem: OrdemMargem }) {
  const { comMargem, falta } = separarMargens(produtos, ordem);
  return (
    <>
      <div className="overflow-hidden rounded-lg border border-borda bg-superficie">
        <div aria-hidden className={`hidden border-b border-borda px-5 py-3 text-[14px] font-medium text-texto-suave ${colunas}`}>
          <span>Produto</span>
          <span className="text-right">Custo</span>
          <span className="text-right">Preço</span>
          <span className="text-right">Margem</span>
          <span className="text-right">Margem %</span>
        </div>
        {comMargem.length === 0 ? (
          <p className="p-5 text-texto-suave">Nenhum produto com custo e preço ainda.</p>
        ) : (
          <ul aria-label="Margens" className="divide-y divide-borda">
            {comMargem.map((p) => {
              const baixa = p.margem.percentual < MARGEM_BAIXA;
              const tom = p.margem.reais < 0 ? "text-alerta" : baixa ? "text-terracota-escuro" : "text-sucesso";
              return (
                <li key={p.id}>
                  <Link href={`/admin/produtos/${p.id}`} className={`flex flex-col gap-2 px-5 py-4 hover:bg-fundo ${colunas}`}>
                    <span className="flex flex-col">
                      <span className="font-semibold">{p.nome}</span>
                      <span className="text-[14px] text-texto-suave">{p.traco_nome ?? "Sem traço"}</span>
                    </span>
                    <span className="grid grid-cols-3 gap-2 text-[15px] lg:contents">
                      <span className="flex flex-col lg:text-right">
                        <span className="text-[13px] text-texto-suave lg:hidden">Custo</span>
                        {formatarReais(p.custo_por_peca!)}
                      </span>
                      <span className="flex flex-col lg:text-right">
                        <span className="text-[13px] text-texto-suave lg:hidden">Preço</span>
                        {formatarReais(p.preco_sugerido!)}
                      </span>
                      <span className={`flex flex-col font-semibold lg:text-right ${tom}`}>
                        <span className="text-[13px] font-normal text-texto-suave lg:hidden">Margem</span>
                        {formatarReais(p.margem.reais)}
                      </span>
                    </span>
                    <span className={`font-semibold lg:text-right ${tom}`}>
                      {p.margem.percentual}%{baixa && <span className="ml-2 text-[14px] font-medium">margem baixa</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {falta.length > 0 && (
        <section aria-labelledby="falta-informacao" className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
          <div className="flex flex-col gap-1">
            <h2 id="falta-informacao" className="font-display text-[22px] leading-none font-semibold text-verde">Falta informação</h2>
            <p className="text-[15px] text-texto-suave">Toque no produto para pôr o custo ou o preço.</p>
          </div>
          <ul className="-mx-5 divide-y divide-borda">
            {falta.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/produtos/${p.id}`} className="flex min-h-14 items-center justify-between gap-3 px-5 py-2 hover:bg-fundo">
                  <span className="font-semibold">{p.nome}</span>
                  <span className="text-[14px] text-terracota-escuro">{motivo(p)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
