import { expect, test } from "@playwright/test";
import { esperarNaoEncontrada } from "./ajuda";

test.describe("site público", () => {
  test("início mostra produtos do seed e nenhum preço", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Pisante 40×40").first()).toBeVisible();
    await expect(page.getByText(/R\$/)).toHaveCount(0);
  });

  test("filtro de categoria", async ({ page }) => {
    await page.goto("/catalogo");
    await page.getByRole("link", { name: "Capas de muro" }).click();
    await expect(page).toHaveURL(/\/catalogo\/capas-de-muro$/);
    await expect(page.getByTestId("card-produto").filter({ visible: true })).toHaveCount(3);
  });

  test("produto sem foto mostra placeholder", async ({ page }) => {
    await page.goto("/produtos/pisante-40x40");
    await expect(page.getByTestId("foto-placeholder").first()).toBeVisible();
    const quebradas = await page.$$eval("img", (imgs) =>
      imgs.filter((i) => i.complete && i.naturalWidth === 0).length,
    );
    expect(quebradas).toBe(0);
  });

  test("botão WhatsApp do produto", async ({ page }) => {
    await page.goto("/produtos/pisante-40x40");
    const link = page.getByRole("link", { name: "Pedir o Pisante 40×40 no WhatsApp" });
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^https:\/\/wa\.me\/5547999266767\?text=/);
    expect(href).toContain("Pisante%2040%C3%9740");
  });

  test("produto oculto dá 404", async ({ page }) => {
    const resposta = await page.goto("/produtos/produto-oculto-seed");
    await esperarNaoEncontrada(page, resposta);
    await expect(page.getByText("Produto não encontrado")).toBeVisible();
  });
});
