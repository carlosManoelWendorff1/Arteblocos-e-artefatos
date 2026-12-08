import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test("erro no admin mostra tela em português com 'Tentar de novo'", async ({ page }) => {
  await entrar(page);
  await page.goto("/admin/vendas?mes=2026-13");
  await expect(page.getByRole("heading", { name: "Algo deu errado" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/admin");
});
