import { describe, expect, it } from "vitest";
import { mesAnterior, montarRelatorio, type VendaRelatorio } from "@/lib/relatorio/mensal";

const item = (nome: string, quantidade: number, valor_unitario: number, custo: number | null) => ({
  produto_id: nome,
  nome,
  quantidade,
  valor_unitario,
  custo_unitario_snapshot: custo,
});

const vendas: VendaRelatorio[] = [
  {
    total: 150, frete_cobrado: true, frete_valor: 30, valor_pago: 150, pago: true, nota_emitida: true, entregue: true,
    forma: "Pix", conta: "Viacred",
    itens: [item("Pisante", 4, 30, 10)],
  },
  {
    total: 200, frete_cobrado: false, frete_valor: 0, valor_pago: 50, pago: false, nota_emitida: false, entregue: false,
    forma: null, conta: "Caixa",
    itens: [item("Banco", 1, 120, null), item("Pisante", 2, 40, 10)],
  },
];

describe("montarRelatorio", () => {
  const r = montarRelatorio({
    vendas,
    producao: [{ nome: "Pisante", quantidade: 10 }, { nome: "Banco", quantidade: 2 }, { nome: "Pisante", quantidade: 5 }],
    propostas: { enviadas: 3, aceitas: 1 },
    estoqueFim: [{ nome: "Banco", quantidade: 4 }],
  });

  it("totais, frete separado, custo pelo registrado e lucro bruto", () => {
    expect(r.numVendas).toBe(2);
    expect(r.totalVendido).toBe(350);
    expect(r.frete).toBe(30);
    expect(r.custo).toBe(60); // (4 + 2) × 10; o banco ficou sem custo
    expect(r.lucroBruto).toBe(260); // 350 − 30 de frete − 60
    expect(r.pecasSemCusto).toBe(1);
  });

  it("por forma de pagamento (total) e por conta (recebido)", () => {
    expect(r.porForma).toEqual([{ nome: "Sem forma informada", valor: 200 }, { nome: "Pix", valor: 150 }]);
    expect(r.porConta).toEqual([{ nome: "Viacred", valor: 150 }, { nome: "Caixa", valor: 50 }]);
  });

  it("mais vendidos, produção somada e pendências das vendas do mês", () => {
    expect(r.maisVendidos).toEqual([{ nome: "Pisante", quantidade: 6, valor: 200 }, { nome: "Banco", quantidade: 1, valor: 120 }]);
    expect(r.producao).toEqual([{ nome: "Pisante", quantidade: 15 }, { nome: "Banco", quantidade: 2 }]);
    expect(r.pendencias).toEqual({ aReceber: { vendas: 1, valor: 150 }, semNota: 1, naoEntregues: 1 });
    expect(r.propostas).toEqual({ enviadas: 3, aceitas: 1 });
  });

  it("mês sem nada dá zeros", () => {
    const vazio = montarRelatorio({ vendas: [], producao: [], propostas: { enviadas: 0, aceitas: 0 }, estoqueFim: [] });
    expect(vazio).toMatchObject({ numVendas: 0, totalVendido: 0, lucroBruto: 0, maisVendidos: [], porForma: [] });
  });
});

describe("mesAnterior", () => {
  it("volta um mês, virando o ano", () => {
    expect(mesAnterior("2026-12-09")).toBe("2026-11");
    expect(mesAnterior("2027-01-15")).toBe("2026-12");
  });
});
