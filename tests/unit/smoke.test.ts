import { describe, expect, it } from "vitest";

describe("configuração de testes", () => {
  it("roda o Vitest com alias @/", async () => {
    const mod = await import("@/tests/fixtures/smoke");
    expect(mod.ok).toBe(true);
  });
});
