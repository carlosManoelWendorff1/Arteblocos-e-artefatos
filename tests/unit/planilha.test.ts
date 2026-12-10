import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { montarPlanilha } from "@/lib/exportar/planilha";

const dados = {
  vendas: [
    {
      id: "v1",
      data: "2026-12-08",
      cliente: "Maria Souza",
      total_produtos: 60,
      frete_valor: 50,
      total: 110,
      forma: "Pix",
      parcelas: 1,
      valor_pago: 110,
      conta: "Viacred",
      pago: true,
      nota_emitida: false,
      entregue: true,
      cancelada: false,
      observacao: null,
    },
  ],
  itens: [{ venda_id: "v1", data: "2026-12-08", produto: "Pisante 40×40", quantidade: 2, valor_unitario: 30, custo_unitario: 2.26 }],
  clientes: [{ nome: "Maria Souza", telefone: "47999990000", cpf_cnpj: "12345678909", endereco: "Rua A, 10", observacao: null }],
  produtos: [
    { nome: "Pisante 40×40", categoria: "Pisantes", preco_sugerido: 11, estoque_minimo: 5, visivel_site: true, traco: "Massa padrão", custo_por_peca: 2.2615 },
  ],
  estoque: [],
  movimentos: [],
  insumos: [
    { nome: "Areia", unidade_compra: "m³", preco_compra: 100, unidade_uso: "Balde", fator_conversao: 55, custo_uso: 100 / 55, ativo: true },
  ],
  tracos: [{ nome: "Massa padrão", rendimento_kg: 600, perda_percentual: 5, outros_custos: 15, custo_por_kg: 0.11308 }],
  propostas: [{ numero: "2026-001", data: "2026-12-08", validade: "2026-12-23", cliente: "Maria Souza", status: "aceita" as const, frete_tipo: "cobrado" as const, frete_valor: 50, total: 110, virou_venda: true }],
};

const coluna = (ws: ExcelJS.Worksheet, titulo: string) => (ws.getRow(1).values as unknown[]).indexOf(titulo);

describe("montarPlanilha", () => {
  it("itens de venda cancelada não entram em Itens vendidos (somar a coluna não conta como receita)", async () => {
    const cancelada = { ...dados.vendas[0], id: "v2", cancelada: true };
    const buffer = await montarPlanilha({
      ...dados,
      vendas: [...dados.vendas, cancelada],
      itens: [...dados.itens, { ...dados.itens[0], venda_id: "v2", quantidade: 9 }],
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    const itens = wb.getWorksheet("Itens vendidos")!;
    expect(itens.actualRowCount).toBe(2);
    expect(itens.getRow(2).getCell(coluna(itens, "Código da venda")).value).toBe("v1");
    // A venda cancelada continua na aba Vendas, marcada como cancelada.
    expect(wb.getWorksheet("Vendas")!.actualRowCount).toBe(3);
  });

  it("abas da fase 3 vêm no fim, com custo e margem nos produtos", async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await montarPlanilha(dados)) as unknown as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual([
      "Vendas", "Itens vendidos", "Clientes", "Produtos", "Estoque", "Movimentações", "Insumos", "Traços", "Propostas",
    ]);
    const propostas = wb.getWorksheet("Propostas")!;
    expect(propostas.getRow(2).getCell(coluna(propostas, "Situação")).value).toBe("Aceita");
    expect(propostas.getRow(2).getCell(coluna(propostas, "Virou venda")).value).toBe("Sim");
    expect(propostas.getRow(2).getCell(coluna(propostas, "Total")).value).toBe(110);

    const produtos = wb.getWorksheet("Produtos")!;
    const custo = produtos.getRow(2).getCell(coluna(produtos, "Custo por peça"));
    expect(custo.value).toBeCloseTo(2.2615, 4);
    expect(custo.numFmt).toBe('"R$" #,##0.00');
    expect(produtos.getRow(2).getCell(coluna(produtos, "Traço")).value).toBe("Massa padrão");
    expect(produtos.getRow(2).getCell(coluna(produtos, "Margem %")).value).toBe(79);

    const itens = wb.getWorksheet("Itens vendidos")!;
    expect(itens.getRow(2).getCell(coluna(itens, "Custo na época")).value).toBe(2.26);

    const insumos = wb.getWorksheet("Insumos")!;
    expect(insumos.getRow(2).getCell(coluna(insumos, "Custo por unidade de uso")).value).toBeCloseTo(1.8182, 4);
    const tracos = wb.getWorksheet("Traços")!;
    expect(tracos.getRow(2).getCell(coluna(tracos, "Custo por kg")).value).toBeCloseTo(0.11308, 5);
  });

  it("mantém as 6 abas da fase 2 na ordem, cabeçalhos em português e reais como número", async () => {
    const buffer = await montarPlanilha(dados);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name).slice(0, 6)).toEqual(["Vendas", "Itens vendidos", "Clientes", "Produtos", "Estoque", "Movimentações"]);

    const vendas = wb.getWorksheet("Vendas")!;
    expect(vendas.getCell("A1").value).toBe("Data");
    const data = vendas.getCell("A2").value;
    expect(data).toBeInstanceOf(Date);

    const colunaTotal = (vendas.getRow(1).values as unknown[]).indexOf("Total");
    const total = vendas.getRow(2).getCell(colunaTotal);
    expect(total.value).toBe(110);
    expect(total.numFmt).toBe('"R$" #,##0.00');
  });

  it("abas Estoque e Movimentações trazem os números com sinal, datas como data e o tipo como a tela mostra", async () => {
    const buffer = await montarPlanilha({
      ...dados,
      estoque: [
        { nome: "Pisante 40×40", quantidade: 12, estoque_minimo: 5 },
        { nome: "Banco de jardim", quantidade: -3, estoque_minimo: 0 },
      ],
      movimentos: [
        { data: "2026-12-01", produto: "Pisante 40×40", tipo: "Produção", quantidade: 20, motivo: null },
        { data: "2026-12-02", produto: "Pisante 40×40", tipo: "Venda", quantidade: -8, motivo: null },
        { data: "2026-12-03", produto: "Banco de jardim", tipo: "Ajuste — Quebrou na entrega", quantidade: -3, motivo: "Quebrou na entrega" },
        { data: "2026-12-04", produto: "Pisante 40×40", tipo: "Venda cancelada", quantidade: 2, motivo: null },
      ],
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    const estoque = wb.getWorksheet("Estoque")!;
    expect(estoque.getRow(3).getCell(coluna(estoque, "Produto")).value).toBe("Banco de jardim");
    expect(estoque.getRow(3).getCell(coluna(estoque, "Quantidade")).value).toBe(-3);

    const mov = wb.getWorksheet("Movimentações")!;
    expect(mov.actualRowCount).toBe(5);
    expect(mov.getRow(2).getCell(coluna(mov, "Data")).value).toBeInstanceOf(Date);
    const tipos = [2, 3, 4, 5].map((r) => mov.getRow(r).getCell(coluna(mov, "Tipo")).value);
    expect(tipos).toEqual(["Produção", "Venda", "Ajuste — Quebrou na entrega", "Venda cancelada"]);
    expect(mov.getRow(3).getCell(coluna(mov, "Quantidade")).value).toBe(-8);
    expect(mov.getRow(4).getCell(coluna(mov, "Motivo")).value).toBe("Quebrou na entrega");
    expect(mov.getRow(2).getCell(coluna(mov, "Motivo")).value).toBe("");
  });
});
