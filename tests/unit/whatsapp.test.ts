import { describe, expect, it } from "vitest";
import { linkWhatsApp, normalizarTelefoneBR } from "@/lib/whatsapp";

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
