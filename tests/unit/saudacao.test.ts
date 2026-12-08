import { describe, expect, it } from "vitest";
import { saudacao } from "@/lib/saudacao";

// Horários em UTC; Brasília é UTC−3.
describe("saudacao (horário de Brasília)", () => {
  it("bom dia às 8h", () => expect(saudacao(new Date("2026-12-08T11:00:00Z"))).toBe("Bom dia"));
  it("boa tarde às 14h", () => expect(saudacao(new Date("2026-12-08T17:00:00Z"))).toBe("Boa tarde"));
  it("boa noite às 20h", () => expect(saudacao(new Date("2026-12-08T23:00:00Z"))).toBe("Boa noite"));
  it("boa noite às 2h da manhã", () => expect(saudacao(new Date("2026-12-08T05:00:00Z"))).toBe("Boa noite"));
  it("bom dia às 5h", () => expect(saudacao(new Date("2026-12-08T08:00:00Z"))).toBe("Bom dia"));
  it("boa tarde ao meio-dia", () => expect(saudacao(new Date("2026-12-08T15:00:00Z"))).toBe("Boa tarde"));
});
