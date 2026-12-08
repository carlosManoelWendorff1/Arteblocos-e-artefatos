import { describe, expect, it } from "vitest";
import { contatosWhatsApp, formatarTelefone, linkWhatsApp, normalizarTelefoneBR } from "@/lib/whatsapp";

describe("normalizarTelefoneBR", () => {
  it("aceita telefone com máscara", () => {
    expect(normalizarTelefoneBR("(47) 99926-6767")).toBe("5547999266767");
  });
  it("aceita só dígitos com DDD", () => {
    expect(normalizarTelefoneBR("47999266767")).toBe("5547999266767");
  });
  it("aceita com +55", () => {
    expect(normalizarTelefoneBR("+55 47 99926-6767")).toBe("5547999266767");
  });
  it("aceita fixo com DDD (10 dígitos)", () => {
    expect(normalizarTelefoneBR("(47) 3370-1234")).toBe("554733701234");
  });
  it("recusa número sem DDD", () => {
    expect(normalizarTelefoneBR("9926-6767")).toBeNull();
  });
  it("recusa vazio", () => {
    expect(normalizarTelefoneBR("")).toBeNull();
  });
});

describe("linkWhatsApp", () => {
  const base = "Olá! Vi no site e tenho interesse";
  it("monta a mensagem com o nome do produto", () => {
    expect(linkWhatsApp({ telefone: "(47) 99926-6767", mensagemBase: base, produto: "Banco de jardim" })).toBe(
      "https://wa.me/5547999266767?text=" + encodeURIComponent("Olá! Vi no site e tenho interesse no *Banco de jardim*."),
    );
  });
  it("monta a mensagem geral sem produto", () => {
    expect(linkWhatsApp({ telefone: "47999266767", mensagemBase: base })).toBe(
      "https://wa.me/5547999266767?text=" + encodeURIComponent("Olá! Vi no site e tenho interesse."),
    );
  });
  it("não duplica a pontuação final da mensagem base", () => {
    expect(linkWhatsApp({ telefone: "47999266767", mensagemBase: "Olá!" })).toBe(
      "https://wa.me/5547999266767?text=" + encodeURIComponent("Olá!"),
    );
  });
  it("retorna null com telefone inválido", () => {
    expect(linkWhatsApp({ telefone: "abc", mensagemBase: "x" })).toBeNull();
  });
});

describe("formatarTelefone", () => {
  it("celular com 9 dígitos", () => expect(formatarTelefone("47999266767")).toBe("(47) 99926-6767"));
  it("fixo com 8 dígitos", () => expect(formatarTelefone("4733701234")).toBe("(47) 3370-1234"));
  it("aceita com 55 e máscara", () => expect(formatarTelefone("+55 (47) 99926-6767")).toBe("(47) 99926-6767"));
  it("inválido devolve como veio", () => expect(formatarTelefone("123")).toBe("123"));
});

describe("contatosWhatsApp", () => {
  const empresa = { whatsapp: "47999266767", whatsapp_nome: null, whatsapp_2: null, whatsapp_2_nome: null, mensagem_base: "Olá" };

  it("só o principal", () => {
    expect(contatosWhatsApp(empresa)).toEqual([
      { nome: null, telefone: "(47) 99926-6767", href: "https://wa.me/5547999266767?text=Ol%C3%A1." },
    ]);
  });

  it("os dois, com nomes, na ordem", () => {
    const lista = contatosWhatsApp({ ...empresa, whatsapp_nome: "Vendas", whatsapp_2: "47988881111", whatsapp_2_nome: "Fábrica" });
    expect(lista.map((c) => [c.nome, c.telefone])).toEqual([
      ["Vendas", "(47) 99926-6767"],
      ["Fábrica", "(47) 98888-1111"],
    ]);
  });

  it("ignora segundo número inválido", () => {
    expect(contatosWhatsApp({ ...empresa, whatsapp_2: "123" })).toHaveLength(1);
  });
});
