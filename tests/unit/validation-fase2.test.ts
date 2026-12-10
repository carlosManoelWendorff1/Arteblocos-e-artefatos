import { describe, expect, it } from "vitest";
import { parseClienteForm } from "@/lib/validation/cliente";
import { parseAjusteForm, parseProducaoForm } from "@/lib/validation/movimento";
import { parseVendaForm } from "@/lib/validation/venda";

function form(campos: Record<string, string | string[]>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) for (const x of [v].flat()) fd.append(k, x);
  return fd;
}

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";

describe("parseVendaForm", () => {
  const base = { data: "2026-12-08", total: "95,00", item_produto: [P1, P2], item_qtd: ["2", "1"], item_valor: ["30", "40,00"] };

  it("sem itens", () => {
    const r = parseVendaForm(form({ data: "2026-12-08", total: "10" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.itens).toBe("Adicione pelo menos um produto");
  });

  it("quantidade zero", () => {
    const r = parseVendaForm(form({ ...base, item_qtd: ["0", "1"] }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros["itens.0.quantidade"]).toBe("Quantidade mínima é 1");
  });

  it("aceita total menor que a soma (desconto) e lê os itens em ordem", () => {
    const r = parseVendaForm(form(base));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.total).toBe(95);
      expect(r.data.itens).toEqual([
        { produto_id: P1, quantidade: 2, valor_unitario: 30 },
        { produto_id: P2, quantidade: 1, valor_unitario: 40 },
      ]);
      expect(r.data.cliente_id).toBeNull();
      expect(r.data.parcelas).toBe(1);
    }
  });

  it("frete desmarcado força frete_valor = 0", () => {
    const r = parseVendaForm(form({ ...base, frete_valor: "50" }));
    expect(r.ok && r.data.frete_cobrado === false && r.data.frete_valor === 0).toBe(true);
    const r2 = parseVendaForm(form({ ...base, frete_cobrado: "on", frete_valor: "50" }));
    expect(r2.ok && r2.data.frete_valor === 50).toBe(true);
  });

  it("venda paga tem valor pago igual ao total, mesmo se o campo veio desatualizado", () => {
    const r = parseVendaForm(form({ ...base, pago: "on", valor_pago: "60" }));
    expect(r.ok && r.data.valor_pago).toBe(95);
  });

  it("lê marcações e campos opcionais", () => {
    const r = parseVendaForm(
      form({ ...base, pago: "on", entregue: "on", nota_emitida: "on", parcelas: "3", valor_pago: "95", cliente_id: P1, observacao: " oi " }),
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data).toMatchObject({ pago: true, entregue: true, nota_emitida: true, parcelas: 3, valor_pago: 95, cliente_id: P1, observacao: "oi" });
    }
  });

  it("valor por peça vazio é recusado (não vira R$ 0,00 sem querer)", () => {
    const r = parseVendaForm(form({ ...base, item_valor: ["", "40"] }));
    expect(!r.ok && r.erros["itens.0.valor_unitario"]).toBe("Informe o valor por peça");
  });

  it("valor por peça 0 digitado de propósito é aceito (brinde)", () => {
    const r = parseVendaForm(form({ ...base, item_valor: ["0", "40"] }));
    expect(r.ok).toBe(true);
  });

  it("total inválido", () => {
    const r = parseVendaForm(form({ ...base, total: "abc" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.total).toBeDefined();
  });
});

describe("parseClienteForm", () => {
  it("sem nome", () => {
    const r = parseClienteForm(form({}));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.nome).toBe("Informe o nome do cliente");
  });

  it("telefone inválido", () => {
    const r = parseClienteForm(form({ nome: "Ana", telefone: "123" }));
    expect(!r.ok && r.erros.telefone).toBe("Telefone inválido — use DDD + número");
  });

  it("CEP: guarda só os 8 números e recusa CEP incompleto", () => {
    const r = parseClienteForm(form({ nome: "Ana Souza", cep: "89.253-000" }));
    expect(r.ok && r.data.cep).toBe("89253000");
    const ruim = parseClienteForm(form({ nome: "Ana", cep: "8925" }));
    expect(!ruim.ok && ruim.erros.cep).toBe("CEP tem 8 números");
  });

  it("CPF/CNPJ com dígitos errados", () => {
    const r = parseClienteForm(form({ nome: "Ana", cpf_cnpj: "123.456" }));
    expect(!r.ok && r.erros.cpf_cnpj).toBe("CPF tem 11 números e CNPJ tem 14");
  });

  it("só nome basta; guarda telefone sem 55 e documento só com dígitos", () => {
    expect(parseClienteForm(form({ nome: "Ana" }))).toEqual({
      ok: true,
      data: { nome: "Ana", telefone: null, cpf_cnpj: null, cep: null, endereco: null, observacao: null },
    });
    const r = parseClienteForm(form({ nome: "Ana", telefone: "+55 (47) 99999-0000", cpf_cnpj: "123.456.789-09" }));
    expect(r.ok && r.data.telefone).toBe("47999990000");
    expect(r.ok && r.data.cpf_cnpj).toBe("12345678909");
  });
});

describe("parseAjusteForm", () => {
  it("sem motivo", () => {
    const r = parseAjusteForm(form({ produto_id: P1, direcao: "entrada", quantidade: "2" }));
    expect(!r.ok && r.erros.motivo).toBe("Escolha ou escreva o motivo");
  });

  it("motivo Outro sem texto", () => {
    const r = parseAjusteForm(form({ produto_id: P1, direcao: "entrada", quantidade: "2", motivo: "Outro", motivo_outro: " " }));
    expect(!r.ok && r.erros.motivo).toBe("Escolha ou escreva o motivo");
  });

  it("quantidade zero", () => {
    const r = parseAjusteForm(form({ produto_id: P1, direcao: "entrada", quantidade: "0", motivo: "Contagem" }));
    expect(!r.ok && r.erros.quantidade).toBe("Informe quantas peças");
  });

  it("saída fica negativa; Outro usa o texto", () => {
    const r = parseAjusteForm(form({ produto_id: P1, direcao: "saida", quantidade: "2", motivo: "Quebra" }));
    expect(r).toEqual({ ok: true, data: { produto_id: P1, quantidade: -2, motivo: "Quebra", chave_envio: null } });
    const r2 = parseAjusteForm(form({ produto_id: P1, direcao: "entrada", quantidade: "3", motivo: "Outro", motivo_outro: "Achei no pátio" }));
    expect(r2).toEqual({ ok: true, data: { produto_id: P1, quantidade: 3, motivo: "Achei no pátio", chave_envio: null } });
  });
});

describe("parseAjusteForm — direção", () => {
  it("sem direção escolhida", () => {
    const r = parseAjusteForm(form({ produto_id: P1, quantidade: "2", motivo: "Quebra" }));
    expect(!r.ok && r.erros.direcao).toBe("Escolha se entrou ou saiu");
  });
});

describe("parseProducaoForm", () => {
  it("sem produtos", () => {
    const r = parseProducaoForm(form({ data: "2026-12-08" }));
    expect(!r.ok && r.erros.itens).toBe("Escolha pelo menos um produto");
  });

  it("quantidade zero", () => {
    const r = parseProducaoForm(form({ data: "2026-12-08", item_produto: [P1], item_qtd: ["0"] }));
    expect(!r.ok && r.erros["itens.0.quantidade"]).toBe("Quantidade mínima é 1");
  });

  it("betonadas inválidas", () => {
    const r = parseProducaoForm(form({ data: "2026-12-08", item_produto: [P1], item_qtd: ["2"], betonadas: "0" }));
    expect(!r.ok && r.erros.betonadas).toBe("Informe um número maior que zero");
  });

  it("lê produtos, betonadas e observação", () => {
    const r = parseProducaoForm(
      form({ data: "2026-12-08", item_produto: [P1, P2], item_qtd: ["12", "3"], betonadas: "2", observacao: " manhã " }),
    );
    expect(r).toEqual({
      ok: true,
      data: {
        data: "2026-12-08",
        betonadas: 2,
        observacao: "manhã",
        chave_envio: null,
        itens: [
          { produto_id: P1, quantidade: 12 },
          { produto_id: P2, quantidade: 3 },
        ],
      },
    });
  });
});

describe("chave de envio e versão (não gravar em dobro, não sobrescrever)", () => {
  const CHAVE = "33333333-3333-4333-8333-333333333333";
  const venda = { data: "2026-12-08", total: "10", item_produto: [P1], item_qtd: ["1"], item_valor: ["10"] };

  it("venda leva a chave e a versão aberta", () => {
    const r = parseVendaForm(form({ ...venda, chave_envio: CHAVE, atualizado_em: "2026-12-08T10:00:00.123456+00:00" }));
    expect(r.ok && r.data.chave_envio).toBe(CHAVE);
    expect(r.ok && r.data.atualizado_em).toBe("2026-12-08T10:00:00.123456+00:00");
  });
  it("chave que não é UUID é ignorada", () => {
    const r = parseVendaForm(form({ ...venda, chave_envio: "x'; drop" }));
    expect(r.ok && r.data.chave_envio).toBeNull();
  });
  it("produção leva a chave", () => {
    const r = parseProducaoForm(form({ item_produto: [P1], item_qtd: ["3"], chave_envio: CHAVE }));
    expect(r.ok && r.data.chave_envio).toBe(CHAVE);
  });
  it("ajuste leva a chave", () => {
    const r = parseAjusteForm(form({ produto_id: P1, direcao: "entrada", quantidade: "2", motivo: "Contagem", chave_envio: CHAVE }));
    expect(r.ok && r.data.chave_envio).toBe(CHAVE);
  });
});

describe("data que não existe no calendário", () => {
  it("31 de fevereiro é recusado na venda e na produção", async () => {
    const { parseVendaForm } = await import("@/lib/validation/venda");
    const { parseProducaoForm } = await import("@/lib/validation/movimento");
    const fd = new FormData();
    fd.set("data", "2026-02-31");
    const venda = parseVendaForm(fd);
    const producao = parseProducaoForm(fd);
    expect(venda.ok ? null : venda.erros.data).toBe("Data inválida");
    expect(producao.ok ? null : producao.erros.data).toBe("Data inválida");
  });
});
