import { describe, expect, it } from "vitest";
import { dimensoesAlvo, formatoSaida, tipoAceito } from "@/lib/images";

describe("dimensoesAlvo", () => {
  it("reduz fotos grandes para 1600 no lado maior", () => expect(dimensoesAlvo(4000, 3000)).toEqual({ w: 1600, h: 1200 }));
  it("nunca amplia", () => expect(dimensoesAlvo(800, 600)).toEqual({ w: 800, h: 600 }));
  it("fotos em pé", () => expect(dimensoesAlvo(1000, 3000)).toEqual({ w: 533, h: 1600 }));
  it("aceita outro máximo", () => expect(dimensoesAlvo(2000, 1000, 1000)).toEqual({ w: 1000, h: 500 }));
});

describe("formatoSaida", () => {
  it("PNG vira WebP (mantém a transparência)", () => expect(formatoSaida("image/png")).toBe("image/webp"));
  it("WebP continua WebP", () => expect(formatoSaida("image/webp")).toBe("image/webp"));
  it("JPEG continua JPEG", () => expect(formatoSaida("image/jpeg")).toBe("image/jpeg"));
});

describe("tipoAceito", () => {
  it("aceita JPG, PNG e WebP", () => {
    for (const t of ["image/jpeg", "image/png", "image/webp"]) expect(tipoAceito(t)).toBe(true);
  });
  it("recusa PDF e HEIC", () => {
    expect(tipoAceito("application/pdf")).toBe(false);
    expect(tipoAceito("image/heic")).toBe(false);
  });
});
