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
  itens: [{ venda_id: "v1", data: "2026-12-08", produto: "Pisante 40×40", quantidade: 2, valor_unitario: 30 }],
  clientes: [{ nome: "Maria Souza", telefone: "47999990000", cpf_cnpj: "12345678909", endereco: "Rua A, 10", observacao: null }],
  produtos: [],
  estoque: [],
  movimentos: [],
};

describe("montarPlanilha", () => {
  it("tem as 6 abas, cabeçalhos em português e reais como número", async () => {
    const buffer = await montarPlanilha(dados);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Vendas", "Itens vendidos", "Clientes", "Produtos", "Estoque", "Movimentações"]);

    const vendas = wb.getWorksheet("Vendas")!;
    expect(vendas.getCell("A1").value).toBe("Data");
    const data = vendas.getCell("A2").value;
    expect(data).toBeInstanceOf(Date);

    const colunaTotal = (vendas.getRow(1).values as unknown[]).indexOf("Total");
    const total = vendas.getRow(2).getCell(colunaTotal);
    expect(total.value).toBe(110);
    expect(total.numFmt).toBe('"R$" #,##0.00');
  });
});
