import { describe, expect, it } from "vitest";
import { faltaDadosNota, mensagemProposta, somarDias, totaisProposta } from "@/lib/propostas/calculo";
import { parsePropostaForm } from "@/lib/validation/proposta";

function form(campos: Record<string, string | string[]>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) for (const x of [v].flat()) fd.append(k, x);
  return fd;
}

const P1 = "11111111-1111-4111-8111-111111111111";
const base = { data: "2026-12-09", validade: "2026-12-24", frete_tipo: "cobrado", frete_valor: "50,00", item_produto: [P1], item_qtd: ["2"], item_valor: ["30"] };

describe("parsePropostaForm", () => {
  it("lê itens, frete cobrado e textos", () => {
    const r = parsePropostaForm(form({ ...base, entrega_texto: "Em 10 dias", texto_explicativo: "Feito à mão" }));
    expect(r.ok).toBe(true);
    if (r.ok)
      expect(r.data).toMatchObject({
        data: "2026-12-09",
        validade: "2026-12-24",
        frete_tipo: "cobrado",
        frete_valor: 50,
        entrega_texto: "Em 10 dias",
        texto_explicativo: "Feito à mão",
        itens: [{ produto_id: P1, quantidade: 2, valor_unitario: 30 }],
      });
  });

  it("frete não cobrado ou retirada zera o valor", () => {
    const r = parsePropostaForm(form({ ...base, frete_tipo: "retirada" }));
    expect(r.ok && r.data.frete_valor).toBe(0);
  });

  it("sem produtos, tipo de frete estranho e validade antes da data", () => {
    const r = parsePropostaForm(form({ data: "2026-12-09", validade: "2026-12-01", frete_tipo: "navio" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.erros.itens).toBe("Adicione pelo menos um produto");
      expect(r.erros.frete_tipo).toBe("Escolha como fica o frete");
      expect(r.erros.validade).toBe("A validade precisa ser depois da data");
    }
  });

  it("produto sem valor por peça", () => {
    const r = parsePropostaForm(form({ ...base, item_valor: [""] }));
    expect(!r.ok && r.erros["itens.0.valor_unitario"]).toBe("Informe o valor por peça");
  });
});

describe("cálculos da proposta", () => {
  it("somarDias atravessa mês e ano", () => {
    expect(somarDias("2026-12-20", 15)).toBe("2027-01-04");
  });

  it("totais com e sem frete cobrado", () => {
    const itens = [{ quantidade: 2, valor_unitario: 30 }, { quantidade: 1, valor_unitario: 12.5 }];
    expect(totaisProposta({ itens, freteTipo: "cobrado", freteValor: 50 })).toEqual({ produtos: 72.5, frete: 50, total: 122.5 });
    expect(totaisProposta({ itens, freteTipo: "retirada", freteValor: 50 })).toEqual({ produtos: 72.5, frete: 0, total: 72.5 });
  });

  it("mensagem do WhatsApp com nome, número e validade", () => {
    expect(mensagemProposta({ cliente: "Ana Souza", numero: "2026-014", total: 122.5, validade: "2026-12-24" })).toBe(
      "Olá, Ana! Segue a proposta nº 2026-014 da arteblocos e artefatos, no valor de R$ 122,50, válida até 24/12/2026. Qualquer dúvida, é só chamar.",
    );
    expect(mensagemProposta({ cliente: null, numero: "2026-015", total: 10, validade: "2026-12-24" })).toMatch(/^Olá! Segue a proposta nº 2026-015/);
  });

  it("pede os dados da nota quando o cadastro do cliente está incompleto", () => {
    const base = { cliente: "Ana", numero: "2026-016", total: 10, validade: "2026-12-24" };
    expect(mensagemProposta({ ...base, faltaNota: true })).toMatch(
      /Para a nota fiscal, precisamos do seu nome completo, CPF ou CNPJ, CEP e endereço\. Pode mandar por aqui mesmo\.$/,
    );
    expect(mensagemProposta({ ...base, faltaNota: false })).not.toMatch(/nota fiscal/);
  });

  it("faltaDadosNota: sem cliente ou sem CPF, CEP ou endereço", () => {
    expect(faltaDadosNota(null)).toBe(true);
    expect(faltaDadosNota({ cpf_cnpj: "123", cep: "89253000", endereco: "Rua A" })).toBe(false);
    expect(faltaDadosNota({ cpf_cnpj: "123", cep: null, endereco: "Rua A" })).toBe(true);
  });
});
