import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const CLIENTE = `Teste E2E Lista ${Date.now()}`;
const CONTA = `Teste E2E Conta ${Date.now()}`;

test.describe("admin — ajustes da venda", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const { error } = await db().from("clientes").insert({ nome: CLIENTE });
    if (error) throw error;
  });

  test.afterAll(async () => {
    await semErro(db().from("clientes").delete().like("nome", "Teste E2E Lista%"));
    await semErro(db().from("contas_recebimento").delete().like("nome", "Teste E2E Conta%"));
  });

  test("com \"Já está pago\" ligado, o valor pago acompanha o total", async ({ page }) => {
    await entrar(page, "/admin/vendas/nova");
    await page.getByRole("button", { name: "Pisante 40×40" }).filter({ visible: true }).click();
    await page.getByRole("switch", { name: "Já está pago" }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Mais uma peça de Pisante 40×40" }).filter({ visible: true }).click();
    const total = await page.getByRole("textbox", { name: "Total final" }).filter({ visible: true }).inputValue();
    await expect(page.getByRole("textbox", { name: "Valor pago" }).filter({ visible: true })).toHaveValue(total);
  });

  test("mexer nos produtos depois de digitar o total avisa para conferir", async ({ page }) => {
    await entrar(page, "/admin/vendas/nova");
    await page.getByRole("button", { name: "Pisante 40×40" }).filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Total final" }).filter({ visible: true }).fill("1,00");
    await expect(page.getByText(/mudaram depois que você digitou o total/).filter({ visible: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Mais uma peça de Pisante 40×40" }).filter({ visible: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: /mudaram depois que você digitou o total/ })).toBeVisible();
    await page.getByRole("button", { name: "Usar o total calculado" }).filter({ visible: true }).click();
    await expect(page.getByText(/mudaram depois que você digitou o total/).filter({ visible: true })).toHaveCount(0);
  });

  test("tocar na busca de cliente já mostra a lista", async ({ page }) => {
    await entrar(page, "/admin/vendas/nova");
    await page.getByRole("searchbox", { name: "Buscar cliente" }).filter({ visible: true }).click();
    const opcao = page.getByRole("button", { name: new RegExp(CLIENTE) }).filter({ visible: true });
    await expect(opcao).toBeVisible();
    await opcao.click();
    await expect(page.getByText(`Cliente: ${CLIENTE}`).filter({ visible: true })).toBeVisible();
  });

  test("cadastrar nova conta pela venda", async ({ page }) => {
    await entrar(page, "/admin/vendas/nova");
    await page.getByRole("button", { name: "+ Nova conta" }).filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Nome da nova conta" }).filter({ visible: true }).fill(CONTA);
    await page.getByRole("button", { name: "Criar conta" }).filter({ visible: true }).click();
    const select = page.getByRole("combobox", { name: "Conta que recebeu" }).filter({ visible: true });
    await expect(select.locator("option:checked")).toHaveText(CONTA);

    await page.goto("/admin/configuracoes");
    await expect(page.getByText(CONTA).filter({ visible: true }).first()).toBeVisible();
  });
});
