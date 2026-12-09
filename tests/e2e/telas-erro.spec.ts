import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test("mês inválido no endereço das vendas não derruba a tela: mostra o mês atual", async ({ page }) => {
  await entrar(page);
  await page.goto("/admin/vendas?mes=2026-13");
  await expect(page.getByRole("heading", { name: "Algo deu errado" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Próximo mês" })).toBeVisible();
});
