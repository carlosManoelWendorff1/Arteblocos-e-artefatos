import { aReceber } from "@/lib/vendas/calculo";

export type VendaRelatorio = {
  total: number;
  frete_cobrado: boolean;
  frete_valor: number;
  valor_pago: number;
  pago: boolean;
  nota_emitida: boolean;
  entregue: boolean;
  forma: string | null;
  conta: string | null;
  itens: { produto_id: string; nome: string; quantidade: number; valor_unitario: number; custo_unitario_snapshot: number | null }[];
};

type Quantidade = { nome: string; quantidade: number };
type Valor = { nome: string; valor: number };

export type EntradaRelatorio = {
  /** Vendas do mês, sem as canceladas. */
  vendas: VendaRelatorio[];
  /** Movimentos de produção do mês (o mesmo produto pode vir várias vezes). */
  producao: Quantidade[];
  propostas: { enviadas: number; aceitas: number };
  estoqueFim: Quantidade[];
};

export type Relatorio = ReturnType<typeof montarRelatorio>;

const centavos = (v: number) => Math.round(v * 100) / 100;

function somarPor<T>(lista: T[], chave: (x: T) => string, valor: (x: T) => number): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of lista) m.set(chave(x), (m.get(chave(x)) ?? 0) + valor(x));
  return m;
}

const emValores = (m: Map<string, number>): Valor[] =>
  [...m].map(([nome, valor]) => ({ nome, valor: centavos(valor) })).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome, "pt-BR"));

export function montarRelatorio({ vendas, producao, propostas, estoqueFim }: EntradaRelatorio) {
  const itens = vendas.flatMap((v) => v.itens);
  const totalVendido = centavos(vendas.reduce((s, v) => s + v.total, 0));
  const frete = centavos(vendas.reduce((s, v) => s + (v.frete_cobrado ? v.frete_valor : 0), 0));
  const comCusto = itens.filter((i) => i.custo_unitario_snapshot != null);
  const custo = centavos(comCusto.reduce((s, i) => s + i.quantidade * (i.custo_unitario_snapshot ?? 0), 0));

  const porProduto = new Map<string, { nome: string; quantidade: number; valor: number }>();
  for (const i of itens) {
    const atual = porProduto.get(i.produto_id) ?? { nome: i.nome, quantidade: 0, valor: 0 };
    porProduto.set(i.produto_id, { nome: i.nome, quantidade: atual.quantidade + i.quantidade, valor: atual.valor + i.quantidade * i.valor_unitario });
  }

  const falta = (v: VendaRelatorio) => aReceber({ total: v.total, valorPago: v.valor_pago, pago: v.pago });
  const pendentes = vendas.filter((v) => falta(v) > 0.004);
  return {
    numVendas: vendas.length,
    totalVendido,
    frete,
    custo,
    /** Vendido sem o frete, menos o custo registrado das peças. */
    lucroBruto: centavos(totalVendido - frete - custo),
    /** Peças vendidas sem custo registrado: o lucro delas aparece cheio. */
    pecasSemCusto: itens.filter((i) => i.custo_unitario_snapshot == null).reduce((s, i) => s + i.quantidade, 0),
    porForma: emValores(somarPor(vendas, (v) => v.forma ?? "Sem forma informada", (v) => v.total)),
    porConta: emValores(somarPor(vendas, (v) => v.conta ?? "Sem conta informada", (v) => v.valor_pago)),
    maisVendidos: [...porProduto.values()]
      .map((p) => ({ ...p, valor: centavos(p.valor) }))
      .sort((a, b) => b.quantidade - a.quantidade || b.valor - a.valor),
    producao: [...somarPor(producao, (p) => p.nome, (p) => p.quantidade)]
      .map(([nome, quantidade]) => ({ nome, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade),
    pendencias: {
      aReceber: { vendas: pendentes.length, valor: centavos(pendentes.reduce((s, v) => s + falta(v), 0)) },
      semNota: vendas.filter((v) => !v.nota_emitida).length,
      naoEntregues: vendas.filter((v) => !v.entregue).length,
    },
    propostas,
    estoqueFim,
  };
}

/** Dia de hoje ('2026-12-09') → mês anterior ('2026-11'). */
export function mesAnterior(hoje: string): string {
  const [a, m] = hoje.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
}
