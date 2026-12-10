import ExcelJS from "exceljs";
import { margem } from "@/lib/custos/calculo";
import { type FreteTipo, ROTULO_FRETE, ROTULO_STATUS, type StatusProposta } from "@/lib/propostas/calculo";

export type LinhaVendaPlanilha = {
  id: string;
  data: string;
  cliente: string | null;
  total_produtos: number;
  frete_valor: number;
  total: number;
  forma: string | null;
  parcelas: number;
  valor_pago: number;
  conta: string | null;
  pago: boolean;
  nota_emitida: boolean;
  entregue: boolean;
  cancelada: boolean;
  observacao: string | null;
};

export type DadosPlanilha = {
  vendas: LinhaVendaPlanilha[];
  itens: { venda_id: string; data: string; produto: string; quantidade: number; valor_unitario: number; custo_unitario: number | null }[];
  clientes: { nome: string; telefone: string | null; cpf_cnpj: string | null; cep?: string | null; endereco: string | null; observacao: string | null }[];
  produtos: {
    nome: string;
    categoria: string | null;
    preco_sugerido: number | null;
    estoque_minimo: number;
    visivel_site: boolean;
    traco: string | null;
    custo_por_peca: number | null;
  }[];
  estoque: { nome: string; quantidade: number; estoque_minimo: number }[];
  movimentos: { data: string; produto: string; tipo: string; quantidade: number; motivo: string | null }[];
  insumos: {
    nome: string;
    unidade_compra: string;
    preco_compra: number;
    unidade_uso: string;
    fator_conversao: number;
    custo_uso: number;
    ativo: boolean;
  }[];
  tracos: { nome: string; rendimento_kg: number; perda_percentual: number; outros_custos: number; custo_por_kg: number }[];
  propostas: {
    numero: string;
    data: string;
    validade: string;
    cliente: string | null;
    status: StatusProposta;
    frete_tipo: FreteTipo;
    frete_valor: number;
    total: number;
    virou_venda: boolean;
  }[];
};

const REAIS = '"R$" #,##0.00';
const DATA = "dd/mm/yyyy";

type Coluna<T> = { titulo: string; valor: (l: T) => unknown; tipo?: "reais" | "data"; largura?: number };

/** '2026-12-08' → Date em UTC meia-noite (o Excel mostra o dia certo, sem fuso). */
const comoData = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
const simNao = (v: boolean) => (v ? "Sim" : "Não");

function aba<T>(wb: ExcelJS.Workbook, nome: string, colunas: Coluna<T>[], linhas: T[]) {
  const ws = wb.addWorksheet(nome, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = colunas.map((c) => ({
    header: c.titulo,
    width: c.largura ?? Math.max(12, c.titulo.length + 4),
    style: c.tipo === "reais" ? { numFmt: REAIS } : c.tipo === "data" ? { numFmt: DATA } : {},
  }));
  ws.getRow(1).font = { bold: true };
  for (const l of linhas) {
    ws.addRow(colunas.map((c) => {
      const v = c.valor(l);
      return c.tipo === "data" && typeof v === "string" ? comoData(v) : v;
    }));
  }
}

/** Planilha com tudo, para a família abrir no Excel ou no Google Planilhas. */
export async function montarPlanilha(d: DadosPlanilha): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "arteblocos e artefatos";

  aba(wb, "Vendas", [
    { titulo: "Data", valor: (v) => v.data, tipo: "data" },
    { titulo: "Cliente", valor: (v) => v.cliente ?? "Avulso", largura: 28 },
    { titulo: "Produtos", valor: (v) => v.total_produtos, tipo: "reais" },
    { titulo: "Frete", valor: (v) => v.frete_valor, tipo: "reais" },
    { titulo: "Total", valor: (v) => v.total, tipo: "reais" },
    { titulo: "Forma de pagamento", valor: (v) => v.forma ?? "" },
    { titulo: "Parcelas", valor: (v) => v.parcelas },
    { titulo: "Valor pago", valor: (v) => v.valor_pago, tipo: "reais" },
    { titulo: "Conta", valor: (v) => v.conta ?? "" },
    { titulo: "Pago", valor: (v) => simNao(v.pago) },
    { titulo: "Nota emitida", valor: (v) => simNao(v.nota_emitida) },
    { titulo: "Entregue", valor: (v) => simNao(v.entregue) },
    { titulo: "Cancelada", valor: (v) => simNao(v.cancelada) },
    { titulo: "Observação", valor: (v) => v.observacao ?? "", largura: 40 },
    { titulo: "Código da venda", valor: (v) => v.id, largura: 38 },
  ], d.vendas);

  // Só itens de vendas valendo: quem somar a coluna não pode contar venda cancelada como receita.
  // A venda cancelada continua na aba Vendas, marcada.
  const canceladas = new Set(d.vendas.filter((v) => v.cancelada).map((v) => v.id));
  aba(wb, "Itens vendidos", [
    { titulo: "Data", valor: (i) => i.data, tipo: "data" },
    { titulo: "Produto", valor: (i) => i.produto, largura: 30 },
    { titulo: "Quantidade", valor: (i) => i.quantidade },
    { titulo: "Valor por peça", valor: (i) => i.valor_unitario, tipo: "reais" },
    { titulo: "Subtotal", valor: (i) => Math.round(i.quantidade * i.valor_unitario * 100) / 100, tipo: "reais" },
    { titulo: "Custo na época", valor: (i) => i.custo_unitario, tipo: "reais" },
    { titulo: "Código da venda", valor: (i) => i.venda_id, largura: 38 },
  ], d.itens.filter((i) => !canceladas.has(i.venda_id)));

  aba(wb, "Clientes", [
    { titulo: "Nome", valor: (c) => c.nome, largura: 30 },
    { titulo: "Telefone", valor: (c) => c.telefone ?? "" },
    { titulo: "CPF/CNPJ", valor: (c) => c.cpf_cnpj ?? "", largura: 18 },
    { titulo: "CEP", valor: (c) => c.cep ?? "" },
    { titulo: "Endereço", valor: (c) => c.endereco ?? "", largura: 40 },
    { titulo: "Descrição", valor: (c) => c.observacao ?? "", largura: 40 },
  ], d.clientes);

  aba(wb, "Produtos", [
    { titulo: "Nome", valor: (p) => p.nome, largura: 30 },
    { titulo: "Categoria", valor: (p) => p.categoria ?? "" },
    { titulo: "Preço sugerido", valor: (p) => p.preco_sugerido, tipo: "reais" },
    { titulo: "Estoque mínimo", valor: (p) => p.estoque_minimo },
    { titulo: "No site", valor: (p) => simNao(p.visivel_site) },
    { titulo: "Traço", valor: (p) => p.traco ?? "", largura: 22 },
    { titulo: "Custo por peça", valor: (p) => p.custo_por_peca, tipo: "reais" },
    { titulo: "Margem %", valor: (p) => margem(p.preco_sugerido, p.custo_por_peca)?.percentual ?? null },
  ], d.produtos);

  aba(wb, "Estoque", [
    { titulo: "Produto", valor: (e) => e.nome, largura: 30 },
    { titulo: "Quantidade", valor: (e) => e.quantidade },
    { titulo: "Estoque mínimo", valor: (e) => e.estoque_minimo },
  ], d.estoque);

  aba(wb, "Movimentações", [
    { titulo: "Data", valor: (m) => m.data, tipo: "data" },
    { titulo: "Produto", valor: (m) => m.produto, largura: 30 },
    { titulo: "Tipo", valor: (m) => m.tipo },
    { titulo: "Quantidade", valor: (m) => m.quantidade },
    { titulo: "Motivo", valor: (m) => m.motivo ?? "", largura: 30 },
  ], d.movimentos);

  aba(wb, "Insumos", [
    { titulo: "Nome", valor: (i) => i.nome, largura: 28 },
    { titulo: "Compra", valor: (i) => i.unidade_compra },
    { titulo: "Preço de compra", valor: (i) => i.preco_compra, tipo: "reais" },
    { titulo: "Unidade de uso", valor: (i) => i.unidade_uso },
    { titulo: "Fator", valor: (i) => i.fator_conversao },
    { titulo: "Custo por unidade de uso", valor: (i) => i.custo_uso, tipo: "reais" },
    { titulo: "Ativo", valor: (i) => simNao(i.ativo) },
  ], d.insumos);

  aba(wb, "Traços", [
    { titulo: "Nome", valor: (t) => t.nome, largura: 28 },
    { titulo: "Rendimento (kg)", valor: (t) => t.rendimento_kg },
    { titulo: "Perda %", valor: (t) => t.perda_percentual },
    { titulo: "Outros custos", valor: (t) => t.outros_custos, tipo: "reais" },
    { titulo: "Custo por kg", valor: (t) => t.custo_por_kg, tipo: "reais" },
  ], d.tracos);

  aba(wb, "Propostas", [
    { titulo: "Número", valor: (p) => p.numero },
    { titulo: "Data", valor: (p) => p.data, tipo: "data" },
    { titulo: "Válida até", valor: (p) => p.validade, tipo: "data" },
    { titulo: "Cliente", valor: (p) => p.cliente ?? "Sem cliente", largura: 28 },
    { titulo: "Situação", valor: (p) => ROTULO_STATUS[p.status] },
    { titulo: "Frete", valor: (p) => ROTULO_FRETE[p.frete_tipo], largura: 22 },
    { titulo: "Valor do frete", valor: (p) => p.frete_valor, tipo: "reais" },
    { titulo: "Total", valor: (p) => p.total, tipo: "reais" },
    { titulo: "Virou venda", valor: (p) => simNao(p.virou_venda) },
  ], d.propostas);

  return Buffer.from(await wb.xlsx.writeBuffer());
}
