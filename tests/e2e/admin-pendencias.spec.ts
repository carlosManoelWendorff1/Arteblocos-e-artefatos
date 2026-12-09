import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const FORMA = "Teste E2E Cheque";

test.describe("admin — pendências e cadastros", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const c = db();
    const { data: p } = await c.from("produtos").select("id").eq("slug", "pisante-40x40").single();
    await c.rpc("salvar_venda", {
      p_id: null,
      p_venda: { data: "2025-01-15", total: 60, observacao: "Teste E2E pendência" },
      p_itens: [{ produto_id: p!.id, quantidade: 2, valor_unitario: 30 }],
    });
  });

  test.afterAll(async () => {
    const c = db();
    await semErro(c.from("vendas").delete().like("observacao", "Teste E2E%"));
    await semErro(c.from("formas_pagamento").delete().like("nome", "Teste E2E%"));
  });

  test("pendência leva à lista filtrada", async ({ page }) => {
    await entrar(page);
    await page.getByRole("link", { name: /vendas? sem nota emitida/ }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/admin\/vendas\?filtro=sem-nota$/);
    // A pendência conta todas as datas, então a lista também: a venda antiga aparece.
    await expect(page.getByText("Todas as datas").filter({ visible: true })).toBeVisible();
    await expect(page.getByText("15/01/2025").filter({ visible: true }).first()).toBeVisible();
  });

  test("nova forma de pagamento", async ({ page }) => {
    await entrar(page, "/admin/configuracoes");
    await page.getByRole("textbox", { name: "Nova forma de pagamento" }).fill(FORMA);
    await page.getByRole("button", { name: "Adicionar forma" }).click();
    await expect(page.getByText(FORMA).filter({ visible: true })).toBeVisible();

    await page.goto("/admin/vendas/nova");
    await expect(page.getByRole("radio", { name: FORMA })).toBeVisible();

    await page.goto("/admin/configuracoes");
    await page.getByRole("button", { name: `Desativar ${FORMA}` }).click();
    await expect(page.getByRole("button", { name: `Ativar ${FORMA}` })).toBeVisible();
    await expect(page.getByText(`${FORMA} (desativada)`).filter({ visible: true })).toBeVisible();

    await page.goto("/admin/vendas/nova");
    await expect(page.getByRole("radio", { name: "Pix" })).toBeVisible();
    await expect(page.getByRole("radio", { name: FORMA })).toHaveCount(0);
  });
});
