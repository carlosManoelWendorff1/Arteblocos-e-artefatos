import { describe, expect, it } from "vitest";
import { formatarData, hojeSP } from "@/lib/datas";
import { formatarReais } from "@/lib/format";

describe("datas e valores", () => {
  it("hojeSP usa o fuso de São Paulo", () => {
    expect(hojeSP(new Date("2026-12-09T02:30:00Z"))).toBe("2026-12-08");
    expect(hojeSP(new Date("2026-12-09T03:30:00Z"))).toBe("2026-12-09");
  });

  it("formatarData mostra dd/mm/aaaa", () => {
    expect(formatarData("2026-12-08")).toBe("08/12/2026");
  });

  it("formatarReais usa o padrão brasileiro com espaço comum", () => {
    expect(formatarReais(1250.5)).toBe("R$ 1.250,50");
    expect(formatarReais(0)).toBe("R$ 0,00");
  });
});
