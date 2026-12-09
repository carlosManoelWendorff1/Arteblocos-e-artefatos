import { describe, expect, it } from "vitest";
import { caminhoDoDono } from "@/lib/validation/comum";

const ID = "3f2b8c1e-9a7d-4e21-b0c4-5d6e7f8a9b0c";

describe("caminhoDoDono", () => {
  it("aceita arquivo dentro da pasta do dono com extensão permitida", () => {
    expect(caminhoDoDono(ID, `${ID}/nota-1.pdf`, ["pdf"])).toBe(true);
    expect(caminhoDoDono(ID, `${ID}/a_b.webp`, ["webp", "jpg", "png"])).toBe(true);
  });

  it("recusa outra pasta, subpasta, extensão errada", () => {
    expect(caminhoDoDono(ID, `outro/${ID}.pdf`, ["pdf"])).toBe(false);
    expect(caminhoDoDono(ID, `${ID}/../x.pdf`, ["pdf"])).toBe(false);
    expect(caminhoDoDono(ID, `${ID}/x.exe`, ["pdf"])).toBe(false);
  });

  it("id que não é UUID nunca vira padrão (ex.: '.*' aceitaria qualquer pasta)", () => {
    expect(caminhoDoDono(".*", "qualquer/x.pdf", ["pdf"])).toBe(false);
  });
});
