import { describe, expect, it } from "vitest";
import { parseCustoProduto, parseInsumoForm, parseTracoForm } from "@/lib/validation/custos";

function form(campos: Record<string, string | string[]>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  return fd;
}

const insumoOk = { nome: "Areia", unidade_compra: "m³", preco_compra: "100,00", unidade_uso_id: "u1", fator_conversao: "55,556" };

describe("parseInsumoForm", () => {
  it("aceita insumo completo", () => {
    const r = parseInsumoForm(form(insumoOk));
    expect(r).toEqual({
      ok: true,
      data: { nome: "Areia", unidade_compra: "m³", preco_compra: 100, unidade_uso_id: "u1", fator_conversao: 55.556 },
    });
  });

  it("pede nome", () => {
    const r = parseInsumoForm(form({ ...insumoOk, nome: " " }));
    expect(r.ok === false && r.erros.nome).toBe("Informe o nome do insumo");
  });

  it("fator zero é recusado", () => {
    const r = parseInsumoForm(form({ ...insumoOk, fator_conversao: "0" }));
    expect(r.ok === false && r.erros.fator_conversao).toBe("O fator precisa ser maior que zero");
  });

  it("unidade de compra fora da lista é recusada", () => {
    const r = parseInsumoForm(form({ ...insumoOk, unidade_compra: "tonelada" }));
    expect(r.ok === false && r.erros.unidade_compra).toBe("Escolha a unidade de compra");
  });

  it("pede preço e unidade de uso", () => {
    const r = parseInsumoForm(form({ ...insumoOk, preco_compra: "", unidade_uso_id: "" }));
    expect(r.ok === false && r.erros.preco_compra).toBe("Informe o preço de compra");
    expect(r.ok === false && r.erros.unidade_uso_id).toBe("Escolha a unidade de uso");
  });
});

const tracoOk = {
  nome: "Massa padrão",
  rendimento_kg: "600",
  perda_percentual: "5",
  outros_custos: "15,00",
  outros_descricao: "energia",
  item_insumo: ["a", "b"],
  item_qtd: ["1", "3,5"],
};

describe("parseTracoForm", () => {
  it("aceita traço completo", () => {
    expect(parseTracoForm(form(tracoOk))).toEqual({
      ok: true,
      data: {
        traco: { nome: "Massa padrão", rendimento_kg: 600, perda_percentual: 5, outros_custos: 15, outros_descricao: "energia" },
        itens: [
          { insumo_id: "a", quantidade: 1 },
          { insumo_id: "b", quantidade: 3.5 },
        ],
      },
    });
  });

  it("traço sem insumo e sem outros custos é recusado (o custo seria R$ 0,00 e a margem 100%)", () => {
    const r = parseTracoForm(form({ ...tracoOk, item_insumo: [], item_qtd: [], outros_custos: "" }));
    expect(r.ok === false && r.erros.itens).toBe("Adicione pelo menos um insumo ou um valor em outros custos");
  });

  it("perda de 100% é recusada", () => {
    const r = parseTracoForm(form({ ...tracoOk, perda_percentual: "100" }));
    expect(r.ok === false && r.erros.perda_percentual).toBe("A perda precisa ser menor que 100%");
  });

  it("recusa rendimento pequeno demais (provável ponto de milhar lido como vírgula)", () => {
    const r = parseTracoForm(form({ ...tracoOk, rendimento_kg: "1,2" }));
    expect(r.ok === false && r.erros.rendimento_kg).toBe("Rendimento muito baixo. Confira se digitou em kg, por exemplo 1200");
  });
  it("lê rendimento com ponto de milhar", () => {
    const r = parseTracoForm(form({ ...tracoOk, rendimento_kg: "1.200" }));
    expect(r.ok && r.data.traco.rendimento_kg).toBe(1200);
  });
  it("pede rendimento", () => {
    const r = parseTracoForm(form({ ...tracoOk, rendimento_kg: "" }));
    expect(r.ok === false && r.erros.rendimento_kg).toBe("Informe quanto rende uma betonada (kg)");
  });

  it("aceita traço só com outros custos", () => {
    const r = parseTracoForm(form({ ...tracoOk, item_insumo: [], item_qtd: [] }));
    expect(r.ok && r.data.itens).toEqual([]);
  });

  it("perda e outros vazios viram zero", () => {
    const r = parseTracoForm(form({ ...tracoOk, perda_percentual: "", outros_custos: "" }));
    expect(r.ok && r.data.traco.perda_percentual).toBe(0);
    expect(r.ok && r.data.traco.outros_custos).toBe(0);
  });

  it("insumo repetido é recusado", () => {
    const r = parseTracoForm(form({ ...tracoOk, item_insumo: ["a", "a"], item_qtd: ["1", "2"] }));
    expect(r.ok === false && r.erros["itens.1.insumo"]).toBe("Esse insumo já está na lista");
  });

  it("linha sem insumo ou sem quantidade", () => {
    const r = parseTracoForm(form({ ...tracoOk, item_insumo: ["", "b"], item_qtd: ["1", "0"] }));
    expect(r.ok === false && r.erros["itens.0.insumo"]).toBe("Escolha o insumo");
    expect(r.ok === false && r.erros["itens.1.quantidade"]).toBe("Informe a quantidade");
  });
});

describe("parseCustoProduto", () => {
  it("sem traço e sem custo manual é aceito", () => {
    expect(parseCustoProduto(form({ traco_id: "", kg_massa_por_peca: "", custo_manual: "" }))).toEqual({
      ok: true,
      data: { traco_id: null, kg_massa_por_peca: null, custo_manual: null, itens: [] },
    });
  });

  it("com traço ignora o custo manual", () => {
    const r = parseCustoProduto(form({ traco_id: "t1", kg_massa_por_peca: "20", custo_manual: "7,50" }));
    expect(r.ok && r.data).toEqual({ traco_id: "t1", kg_massa_por_peca: 20, custo_manual: null, itens: [] });
  });

  it("itens por peça", () => {
    const r = parseCustoProduto(form({ traco_id: "", custo_manual: "7,50", peca_insumo: ["ferro"], peca_qtd: ["2"] }));
    expect(r.ok && r.data).toEqual({ traco_id: null, kg_massa_por_peca: null, custo_manual: 7.5, itens: [{ insumo_id: "ferro", quantidade: 2 }] });
  });

  it("massa zero é recusada", () => {
    const r = parseCustoProduto(form({ traco_id: "t1", kg_massa_por_peca: "0" }));
    expect(r.ok === false && r.erros.kg_massa_por_peca).toBe("A massa precisa ser maior que zero");
  });
});
