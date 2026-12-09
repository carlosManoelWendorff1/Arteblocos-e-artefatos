import { expect, type Page, type Response } from "@playwright/test";

/** Entra com o usuário de teste (E2E_EMAIL / E2E_SENHA do .env.local). */
export async function entrar(page: Page, destino = "/admin") {
  await page.goto(`/entrar?volta=${encodeURIComponent(destino)}`);
  await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL!);
  await page.getByLabel("Senha").fill(process.env.E2E_SENHA!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(new RegExp(`${destino.replace(/[/?]/g, "\$&")}$`));
}

/**
 * Página "não encontrada": 404 de verdade, ou 200 com noindex quando a casca estática do
 * cacheComponents já tinha saído (comportamento documentado do Next 16 no build).
 */
export async function esperarNaoEncontrada(page: Page, resposta: Response | null) {
  const status = resposta?.status();
  if (status === 404) return;
  expect(status).toBe(200);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
}
