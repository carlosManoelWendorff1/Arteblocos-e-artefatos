import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { formatarData, hojeSP } from "@/lib/datas";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const AREIA = `Teste E2E Areia ${Date.now()}`;

test.describe("admin — unidades e insumos", () => {
  test.describe.configure({ mode: "serial" });

  test.afterAll(async () => {
    const { data } = await db().from("insumos").select("id").like("nome", "Teste E2E%");
    const ids = (data ?? []).map((i) => i.id);
    if (ids.length) {
      await semErro(db().from("insumo_precos_historico").delete().in("insumo_id", ids));
      await semErro(db().from("insumos").delete().in("id", ids));
    }
    await semErro(db().from("unidades_uso").delete().like("nome", "Teste E2E%"));
  });

  test("unidade com litros", async ({ page }) => {
    await entrar(page, "/admin/configuracoes");
    await page.getByRole("textbox", { name: "Nova unidade" }).filter({ visible: true }).fill("Teste E2E Lata");
    await page.getByRole("textbox", { name: "Litros (opcional)" }).filter({ visible: true }).pressSequentially("20");
    await page.getByRole("button", { name: "Adicionar unidade" }).filter({ visible: true }).click();
    await expect(page.getByText("Teste E2E Lata · 20 L").filter({ visible: true })).toBeVisible();
  });

  test("cadastrar insumo com fator automático", async ({ page }) => {
    await entrar(page, "/admin/custos");
    await page.getByRole("link", { name: "+ Novo insumo" }).filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Nome do insumo" }).filter({ visible: true }).fill(AREIA);
    await page.getByRole("combobox", { name: "Unidade de compra" }).filter({ visible: true }).selectOption("m³");
    await page.getByRole("textbox", { name: "Preço de compra" }).filter({ visible: true }).pressSequentially("100");
    await page.getByRole("combobox", { name: "Unidade de uso" }).filter({ visible: true }).selectOption({ label: "Balde" });
    const fator = page.getByRole("textbox", { name: "Quantos baldes cabem em 1 m³" }).filter({ visible: true });
    await expect(fator).toHaveValue("55,556");
    await fator.fill("55");
    await expect(page.getByText("R$ 1,82 por balde").filter({ visible: true })).toBeVisible();
    await page.getByRole("button", { name: "Salvar insumo" }).filter({ visible: true }).click();
    await expect(page.getByText("Insumo salvo").filter({ visible: true })).toBeVisible();
    await expect(page.getByText("R$ 1,82 por balde").filter({ visible: true })).toBeVisible();

    await page.goto("/admin/custos");
    await expect(page.getByRole("link", { name: new RegExp(AREIA) }).filter({ visible: true })).toContainText("R$ 100,00 / m³");
  });

  test("mudar preço mostra histórico", async ({ page }) => {
    await entrar(page, "/admin/custos");
    await page.getByRole("link", { name: new RegExp(AREIA) }).filter({ visible: true }).click();
    const preco = page.getByRole("textbox", { name: "Preço de compra" }).filter({ visible: true });
    await preco.fill("120");
    await page.getByRole("button", { name: "Salvar insumo" }).filter({ visible: true }).click();
    await expect(page.getByText("Insumo salvo").filter({ visible: true })).toBeVisible();
    const historico = page.getByRole("region", { name: "Preços anteriores" }).filter({ visible: true });
    await expect(historico).toContainText("R$ 100,00");
    await expect(historico).toContainText(formatarData(hojeSP()));
  });

  test("desativar insumo", async ({ page }) => {
    await entrar(page, "/admin/custos");
    await page.getByRole("link", { name: new RegExp(AREIA) }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Desativar insumo" }).filter({ visible: true }).click();
    await expect(page.getByRole("button", { name: "Ativar insumo" }).filter({ visible: true })).toBeVisible();
    await page.goto("/admin/custos");
    const desativados = page.locator("details", { hasText: "Desativados" }).filter({ visible: true });
    await desativados.locator("summary").click();
    await expect(desativados.getByRole("link", { name: new RegExp(AREIA) })).toBeVisible();
  });
});
