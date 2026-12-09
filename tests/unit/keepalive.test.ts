import { beforeEach, describe, expect, it, vi } from "vitest";

const resposta = vi.hoisted(() => ({ atual: { data: [{ id: 1 }], error: null as { message: string } | null } }));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({ select: () => ({ limit: async () => resposta.atual }) }),
  }),
}));

import { GET } from "@/app/api/keepalive/route";

const pedido = (auth?: string) =>
  new Request("http://localhost/api/keepalive", { headers: auth ? { authorization: auth } : {} });

describe("GET /api/keepalive", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "segredo-de-teste");
    resposta.atual = { data: [{ id: 1 }], error: null };
  });

  it("sem segredo → 401", async () => {
    expect((await GET(pedido())).status).toBe(401);
  });

  it("segredo errado → 401", async () => {
    expect((await GET(pedido("Bearer outro"))).status).toBe(401);
  });

  it("segredo certo → 200 e ok", async () => {
    const r = await GET(pedido("Bearer segredo-de-teste"));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
  });

  it("erro no banco → 500", async () => {
    resposta.atual = { data: [], error: { message: "fora do ar" } };
    const r = await GET(pedido("Bearer segredo-de-teste"));
    expect(r.status).toBe(500);
    expect(await r.json()).toEqual({ ok: false });
  });

  it("sem CRON_SECRET configurado, nunca libera e avisa no log", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await GET(pedido("Bearer "))).status).toBe(401);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("CRON_SECRET"));
    log.mockRestore();
  });

  it("segredo errado não enche o log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await GET(pedido("Bearer outro"));
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
