import { describe, expect, it } from "vitest";
import { parseProdutoForm } from "@/lib/validation/produto";
import { parseEmpresaForm } from "@/lib/validation/empresa";

function fd(campos: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

const produtoValido = { nome: "Capa de muro 21", categoria_id: "", descricao: "" };

describe("parseProdutoForm", () => {
  it("exige o nome", () => {
    const r = parseProdutoForm(fd({ ...produtoValido, nome: "  " }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.nome).toBe("Informe o nome do produto");
  });

  it("aceita preço com vírgula", () => {
    const r = parseProdutoForm(fd({ ...produtoValido, preco_sugerido: "24,50" }));
    expect(r.ok && r.data.preco_sugerido).toBe(24.5);
  });

  it("aceita preço com milhar e vírgula", () => {
    const r = parseProdutoForm(fd({ ...produtoValido, preco_sugerido: "1.250,00" }));
    expect(r.ok && r.data.preco_sugerido).toBe(1250);
  });

  it("converte números", () => {
    const r = parseProdutoForm(fd({ ...produtoValido, peso_kg: "10", estoque_minimo: "20" }));
    expect(r.ok && r.data.peso_kg).toBe(10);
    expect(r.ok && r.data.estoque_minimo).toBe(20);
  });

  it("medida vazia vira null", () => {
    const r = parseProdutoForm(fd({ ...produtoValido, comprimento_cm: "" }));
    expect(r.ok && r.data.comprimento_cm).toBeNull();
  });

  it("estoque mínimo vazio vira 0", () => {
    const r = parseProdutoForm(fd(produtoValido));
    expect(r.ok && r.data.estoque_minimo).toBe(0);
  });

  it("recusa número negativo", () => {
    const r = parseProdutoForm(fd({ ...produtoValido, peso_kg: "-3" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.peso_kg).toBe("O valor não pode ser negativo");
  });

  it("recusa texto em campo numérico", () => {
    const r = parseProdutoForm(fd({ ...produtoValido, peso_kg: "abc" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.peso_kg).toBe("Digite um número");
  });

  it("categoria vazia vira null", () => {
    const r = parseProdutoForm(fd(produtoValido));
    expect(r.ok && r.data.categoria_id).toBeNull();
  });

  it("checkbox ausente é false e 'on' é true", () => {
    const sem = parseProdutoForm(fd(produtoValido));
    expect(sem.ok && sem.data.visivel_site).toBe(false);
    const com = parseProdutoForm(fd({ ...produtoValido, visivel_site: "on", destaque: "on" }));
    expect(com.ok && com.data.visivel_site).toBe(true);
    expect(com.ok && com.data.destaque).toBe(true);
  });
});

describe("parseEmpresaForm", () => {
  const empresa = { whatsapp: "(47) 99926-6767", mensagem_base: "Olá! Vi no site e tenho interesse" };

  it("validade da proposta: dias inteiros de 1 a 365, e o texto padrão", () => {
    const r = parseEmpresaForm(fd({ ...empresa, proposta_validade_dias: "20", proposta_texto_padrao: " Feito à mão " }));
    expect(r.ok && r.data).toMatchObject({ proposta_validade_dias: 20, proposta_texto_padrao: "Feito à mão" });
    const textos = parseEmpresaForm(
      fd({ ...empresa, proposta_validade_dias: "15", proposta_entrega_padrao: "Em 10 dias", proposta_pagamento_padrao: "Pix", proposta_observacao_padrao: "", proposta_nota_texto: "Precisamos dos dados", proposta_acordo_texto: "Aprovo" }),
    );
    expect(textos.ok && textos.data).toMatchObject({
      proposta_entrega_padrao: "Em 10 dias",
      proposta_pagamento_padrao: "Pix",
      proposta_observacao_padrao: null,
      proposta_nota_texto: "Precisamos dos dados",
      proposta_acordo_texto: "Aprovo",
    });
    const ruim = parseEmpresaForm(fd({ ...empresa, proposta_validade_dias: "0" }));
    expect(!ruim.ok && ruim.erros.proposta_validade_dias).toBe("Use de 1 a 365 dias");
  });

  it("recusa telefone inválido", () => {
    const r = parseEmpresaForm(fd({ ...empresa, whatsapp: "123" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.whatsapp).toBe("Telefone inválido — use DDD + número");
  });

  it("guarda o telefone só com DDD + número", () => {
    const r = parseEmpresaForm(fd(empresa));
    expect(r.ok && r.data.whatsapp).toBe("47999266767");
  });

  it("exige a mensagem base", () => {
    const r = parseEmpresaForm(fd({ ...empresa, mensagem_base: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.mensagem_base).toBe("Escreva a mensagem que o cliente vai enviar");
  });

  it("campos opcionais vazios viram null", () => {
    const r = parseEmpresaForm(fd({ ...empresa, email: "" }));
    expect(r.ok && r.data.email).toBeNull();
  });

  it("recusa e-mail inválido", () => {
    const r = parseEmpresaForm(fd({ ...empresa, email: "abc" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.email).toBe("E-mail inválido");
  });
});

describe("parseEmpresaForm — segundo WhatsApp", () => {
  const base = { whatsapp: "47999266767", mensagem_base: "Olá" };

  it("segundo número é opcional", () => {
    const r = parseEmpresaForm(fd(base));
    expect(r.ok && r.data.whatsapp_2).toBeNull();
  });

  it("guarda o segundo número sem o 55 e os nomes", () => {
    const r = parseEmpresaForm(fd({ ...base, whatsapp_nome: "Vendas", whatsapp_2: "+55 (47) 98888-1111", whatsapp_2_nome: "Fábrica" }));
    expect(r.ok && r.data).toMatchObject({ whatsapp_nome: "Vendas", whatsapp_2: "47988881111", whatsapp_2_nome: "Fábrica" });
  });

  it("segundo número inválido", () => {
    const r = parseEmpresaForm(fd({ ...base, whatsapp_2: "123" }));
    expect(!r.ok && r.erros.whatsapp_2).toBe("Telefone inválido — use DDD + número");
  });
});

describe("numeroBR com ponto", () => {
  it("ponto seguido de grupos de 3 dígitos é milhar", async () => {
    const { numeroBR } = await import("@/lib/validation/comum");
    expect(numeroBR("1.200")).toBe(1200);
    expect(numeroBR("12.345.678")).toBe(12345678);
    expect(numeroBR("1.250,50")).toBe(1250.5);
  });
  it("outro ponto é decimal", async () => {
    const { numeroBR } = await import("@/lib/validation/comum");
    expect(numeroBR("24.5")).toBe(24.5);
    expect(numeroBR("0.250")).toBe(0.25);
    expect(numeroBR("1.2345")).toBe(1.2345);
    expect(numeroBR("1.2.3")).toBe("invalido");
  });
});
