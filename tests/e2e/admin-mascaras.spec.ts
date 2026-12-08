import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test.describe("admin — máscaras dos campos", () => {
  test("medidas e preço do produto não aceitam letras", async ({ page }) => {
    await entrar(page, "/admin/produtos/novo");
    const altura = page.getByRole("textbox", { name: "Altura" }).filter({ visible: true });
    await altura.pressSequentially("as1d2,5x");
    await expect(altura).toHaveValue("12,5");
    const preco = page.getByRole("textbox", { name: /Preço/ }).filter({ visible: true });
    await preco.pressSequentially("abc30,509");
    await expect(preco).toHaveValue("30,50");
    // Ponto é milhar: "1.500" vale mil e quinhentos e aparece assim ao sair do campo.
    await preco.fill("");
    await preco.pressSequentially("1.500");
    await preco.blur();
    await expect(preco).toHaveValue("1500");
    const minimo = page.getByRole("textbox", { name: /Estoque mínimo/ }).filter({ visible: true });
    await minimo.pressSequentially("1a0,5");
    await expect(minimo).toHaveValue("105");
  });

  test("telefone e CPF do cliente ficam formatados", async ({ page }) => {
    await entrar(page, "/admin/clientes/novo");
    const tel = page.getByRole("textbox", { name: "Telefone" }).filter({ visible: true });
    await tel.pressSequentially("ab47999990000");
    await expect(tel).toHaveValue("(47) 99999-0000");
    const doc = page.getByRole("textbox", { name: "CPF/CNPJ" }).filter({ visible: true });
    await doc.pressSequentially("x12345678909");
    await expect(doc).toHaveValue("123.456.789-09");
  });

  test("valores da venda não aceitam letras", async ({ page }) => {
    await entrar(page, "/admin/vendas/nova");
    await page.getByRole("switch", { name: "Cobrar frete" }).filter({ visible: true }).click();
    const frete = page.getByRole("textbox", { name: "Valor do frete" }).filter({ visible: true });
    await frete.pressSequentially("a1b2");
    await expect(frete).toHaveValue("12");
    const pago = page.getByRole("textbox", { name: "Valor pago" }).filter({ visible: true });
    await pago.pressSequentially("x50,1z");
    await expect(pago).toHaveValue("50,1");
    const parcelas = page.getByRole("radio", { name: "Parcelado" }).filter({ visible: true });
    await parcelas.click();
    const nParcelas = page.getByRole("textbox", { name: "Nº de parcelas" }).filter({ visible: true });
    await nParcelas.fill("");
    await nParcelas.pressSequentially("1x2");
    await expect(nParcelas).toHaveValue("12");
  });
});
