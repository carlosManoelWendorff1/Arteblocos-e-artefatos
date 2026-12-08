import { expect, test } from "@playwright/test";

test.describe("acesso ao admin", () => {
  test("visitante em /admin vai para /entrar", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/entrar\?volta=%2Fadmin$/);
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  });

  test("login errado mostra mensagem", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("ninguem@exemplo.com");
    await page.getByLabel("Senha").fill("senha-errada");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("E-mail ou senha incorretos")).toBeVisible();
  });

  test("login certo volta para /admin e mostra a saudação", async ({ page }) => {
    await page.goto("/admin");
    await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: /Bom dia|Boa tarde|Boa noite/ })).toBeVisible();
  });

  test("sair encerra a sessão", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    // No celular o "Sair" fica dentro de "Mais".
    await page.getByRole("navigation", { name: "Menu inferior" }).getByRole("link", { name: "Mais" }).click();
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/entrar/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/entrar/);
  });
});
