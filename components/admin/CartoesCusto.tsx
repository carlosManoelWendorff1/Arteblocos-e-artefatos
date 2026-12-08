import { margem } from "@/lib/custos/calculo";
import { formatarReais } from "@/lib/format";

const DICA = "Escolha um traço ou informe o custo manual";

function Cartao({ titulo, valor, tom = "text-texto" }: { titulo: string; valor: string | null; tom?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-borda bg-fundo p-4">
      <span className="text-[14px] text-texto-suave">{titulo}</span>
      <span className={`font-display text-[26px] leading-none font-semibold ${valor === null ? "text-texto-suave" : tom}`}>{valor ?? "—"}</span>
    </div>
  );
}

/** Custo por peça, margem em reais e margem %. Só no admin — nunca no site. */
export function CartoesCusto({ custo, preco }: { custo: number | null; preco: number | null }) {
  const m = margem(preco, custo);
  const tom = m && m.reais < 0 ? "text-alerta" : "text-sucesso";
  return (
    <section aria-label="Custo e margem" className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <Cartao titulo="Custo por peça" valor={custo === null ? null : formatarReais(custo)} />
        <Cartao titulo="Margem" valor={m ? formatarReais(m.reais) : null} tom={tom} />
        <Cartao titulo="Margem %" valor={m ? `${m.percentual}%` : null} tom={tom} />
      </div>
      {custo === null && <p className="text-[14px] text-texto-suave">{DICA}</p>}
    </section>
  );
}
