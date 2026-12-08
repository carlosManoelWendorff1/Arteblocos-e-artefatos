import { expect, type Page } from "@playwright/test";

/** Entra com o usuário de teste (E2E_EMAIL / E2E_SENHA do .env.local). */
export async function entrar(page: Page, destino = "/admin") {
  await page.goto(`/entrar?volta=${encodeURIComponent(destino)}`);
  await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL!);
  await page.getByLabel("Senha").fill(process.env.E2E_SENHA!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(new RegExp(`${destino.replace(/[/?]/g, "\$&")}$`));
}
