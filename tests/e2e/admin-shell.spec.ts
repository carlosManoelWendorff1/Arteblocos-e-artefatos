import ExcelJS from "exceljs";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test.describe("casca do admin", () => {
  test("no celular, menu inferior com Início, Vendas, Estoque, Produtos e Mais", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await entrar(page);
    const menu = page.getByRole("navigation", { name: "Menu inferior" });
    await expect(menu).toBeVisible();
    for (const item of ["Início", "Vendas", "Estoque", "Produtos", "Mais"]) {
      await expect(menu.getByRole("link", { name: item })).toBeVisible();
    }
    await expect(page.getByRole("navigation", { name: "Menu lateral" })).toBeHidden();
  });

  test("no computador, menu lateral e sem menu inferior", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await entrar(page);
    await expect(page.getByRole("navigation", { name: "Menu lateral" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Menu inferior" })).toBeHidden();
  });

  test("início tem as ações grandes", async ({ page }) => {
    await entrar(page);
    await expect(page.getByRole("link", { name: /Cadastrar produto/ })).toHaveAttribute("href", "/admin/produtos/novo");
    const site = page.getByRole("link", { name: /Ver catálogo no site/ });
    await expect(site).toHaveAttribute("href", "/");
    await expect(site).toHaveAttribute("target", "_blank");
  });

  test("Mais leva a Configurações e Sair", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await entrar(page);
    await page.getByRole("navigation", { name: "Menu inferior" }).getByRole("link", { name: "Mais" }).click();
    await expect(page.getByRole("link", { name: /Configurações/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();
  });
});

test.describe("exportar planilha", () => {
  test("sem sessão dá 401", async ({ request }) => {
    const r = await request.get("/admin/exportar", { maxRedirects: 0 });
    expect(r.status()).toBe(401);
  });

  test("Exportar planilha baixa um arquivo .xlsx", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await entrar(page, "/admin/mais");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: /Exportar planilha/ }).filter({ visible: true }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^arteblocos-\d{4}-\d{2}-\d{2}\.xlsx$/);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(await download.path());
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Vendas", "Itens vendidos", "Clientes", "Produtos", "Estoque", "Movimentações", "Insumos", "Traços", "Propostas"]);
    expect(wb.getWorksheet("Produtos")!.rowCount).toBeGreaterThan(1);
  });

  test("menu lateral tem Exportar planilha", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await entrar(page);
    await expect(page.getByRole("link", { name: /Exportar planilha/ }).filter({ visible: true })).toHaveAttribute("href", "/admin/exportar");
  });
});
