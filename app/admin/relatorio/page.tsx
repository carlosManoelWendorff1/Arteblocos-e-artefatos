import Link from "next/link";
import { CabecalhoPagina, ConteudoAdmin } from "@/components/admin/AdminShell";
import { BotaoImprimir } from "@/components/admin/BotaoImprimir";
import { dadosRelatorio } from "@/lib/data/admin";
import { hojeSP } from "@/lib/datas";
import { formatarReais } from "@/lib/format";
import { mesAnterior, montarRelatorio } from "@/lib/relatorio/mensal";
import { exigirUsuario } from "@/lib/supabase/admin-guard";

export const instant = false;

const nomeMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

function somarMes(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function Cartao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex break-inside-avoid flex-col gap-3 rounded-lg border border-borda bg-superficie p-5">
      <h2 className="font-display text-[24px] leading-none font-semibold text-verde">{titulo}</h2>
      {children}
    </section>
  );
}

function Numero({ rotulo, valor, destaque = false, dica }: { rotulo: string; valor: string; destaque?: boolean; dica?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[14px] text-texto-suave">{rotulo}</span>
      <span className={`font-display leading-none font-semibold ${destaque ? "text-[36px] text-verde" : "text-[28px] text-texto"}`}>{valor}</span>
      {dica && <span className="text-[13px] text-terracota-escuro">{dica}</span>}
    </div>
  );
}

function Tabela({ linhas, colunas, vazio }: { linhas: (string | number)[][]; colunas: string[]; vazio: string }) {
  if (linhas.length === 0) return <p className="text-texto-suave">{vazio}</p>;
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-borda text-[14px] text-texto-suave">
          {colunas.map((c, i) => (
            <th key={c} scope="col" className={`py-2 font-medium ${i > 0 ? "text-right" : ""}`}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={String(l[0])} className="border-b border-borda last:border-0">
            {l.map((v, i) => (
              <td key={i} className={`py-2 ${i > 0 ? "text-right font-semibold" : ""}`}>{v}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function Relatorio({ searchParams }: PageProps<"/admin/relatorio">) {
  await exigirUsuario("/admin/relatorio");
  const sp = await searchParams;
  const mes = typeof sp.mes === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.mes) ? sp.mes : mesAnterior(hojeSP());
  const r = montarRelatorio(await dadosRelatorio(mes));
  const nome = nomeMes.format(new Date(`${mes}-01T00:00:00Z`));
  const n = (v: number, um: string, varios: string) => `${v} ${v === 1 ? um : varios}`;

  return (
    <>
      <CabecalhoPagina titulo={`Relatório de ${nome}`} subtitulo="arteblocos e artefatos" acao={<BotaoImprimir />} />
      <ConteudoAdmin>
        <nav aria-label="Escolher o mês" className="flex items-center justify-between gap-2 rounded-lg border border-borda bg-superficie p-2 print:hidden">
          <Link href={`/admin/relatorio?mes=${somarMes(mes, -1)}`} aria-label="Mês anterior" className="flex h-12 w-12 items-center justify-center rounded-md text-[26px] text-verde hover:bg-fundo">‹</Link>
          <span className="font-semibold first-letter:uppercase">{nome}</span>
          <Link href={`/admin/relatorio?mes=${somarMes(mes, 1)}`} aria-label="Próximo mês" className="flex h-12 w-12 items-center justify-center rounded-md text-[26px] text-verde hover:bg-fundo">›</Link>
        </nav>

        <Cartao titulo="Resumo do mês">
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            <Numero rotulo="Total vendido" valor={formatarReais(r.totalVendido)} destaque />
            <Numero rotulo="Vendas" valor={String(r.numVendas)} />
            <Numero rotulo="Frete cobrado" valor={formatarReais(r.frete)} />
            <Numero rotulo="Custo de produção" valor={formatarReais(r.custo)} />
            <Numero
              rotulo="Lucro bruto"
              valor={formatarReais(r.lucroBruto)}
              destaque
              dica={r.pecasSemCusto > 0 ? `${n(r.pecasSemCusto, "peça vendida", "peças vendidas")} sem custo registrado (o lucro delas aparece cheio)` : undefined}
            />
            <Numero rotulo="Propostas" valor={`${r.propostas.enviadas} enviadas · ${r.propostas.aceitas} aceitas`} />
          </div>
          <p className="text-[14px] text-texto-suave">Lucro bruto = total vendido − frete − custo de produção das peças vendidas.</p>
        </Cartao>

        <div className="grid gap-6 lg:grid-cols-2 print:grid-cols-2">
          <Cartao titulo="Por forma de pagamento">
            <Tabela colunas={["Forma", "Vendido"]} linhas={r.porForma.map((f) => [f.nome, formatarReais(f.valor)])} vazio="Nenhuma venda no mês." />
          </Cartao>
          <Cartao titulo="Recebido por conta">
            <Tabela colunas={["Conta", "Recebido"]} linhas={r.porConta.map((c) => [c.nome, formatarReais(c.valor)])} vazio="Nada recebido nas vendas do mês." />
          </Cartao>
        </div>

        <Cartao titulo="Produtos mais vendidos">
          <Tabela colunas={["Produto", "Peças", "Valor"]} linhas={r.maisVendidos.map((p) => [p.nome, p.quantidade, formatarReais(p.valor)])} vazio="Nenhuma venda no mês." />
        </Cartao>

        <div className="grid gap-6 lg:grid-cols-2 print:grid-cols-2">
          <Cartao titulo="Produção do mês">
            <Tabela colunas={["Produto", "Peças"]} linhas={r.producao.map((p) => [p.nome, p.quantidade])} vazio="Nenhuma produção registrada no mês." />
          </Cartao>
          <Cartao titulo="Pendências das vendas do mês">
            <ul className="flex flex-col gap-2">
              <li>A receber: <strong>{formatarReais(r.pendencias.aReceber.valor)}</strong> ({n(r.pendencias.aReceber.vendas, "venda", "vendas")})</li>
              <li>Sem nota: <strong>{n(r.pendencias.semNota, "venda", "vendas")}</strong></li>
              <li>Não entregues: <strong>{n(r.pendencias.naoEntregues, "venda", "vendas")}</strong></li>
            </ul>
          </Cartao>
        </div>

        <Cartao titulo="Estoque no fim do mês">
          <Tabela colunas={["Produto", "Peças"]} linhas={r.estoqueFim.map((e) => [e.nome, e.quantidade])} vazio="Nenhum produto cadastrado." />
        </Cartao>
      </ConteudoAdmin>
    </>
  );
}
