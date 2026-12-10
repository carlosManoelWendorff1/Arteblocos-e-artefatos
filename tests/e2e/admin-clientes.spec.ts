import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const NOME = `Teste E2E Cliente ${Date.now()}`;

test.describe("admin — clientes", () => {
  test.describe.configure({ mode: "serial" });

  test.afterAll(async () => {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    await semErro(db.from("clientes").delete().like("nome", "Teste E2E%"));
  });

  test("cadastrar cliente", async ({ page }) => {
    await entrar(page, "/admin/clientes/novo");
    await page.getByRole("textbox", { name: "Nome completo" }).fill(NOME);
    await page.getByRole("textbox", { name: "Telefone" }).fill("(47) 98888-1111");
    await page.getByRole("textbox", { name: "CPF/CNPJ" }).fill("12345678909");
    await page.getByRole("textbox", { name: "CEP" }).fill("89253000");
    await page.getByRole("textbox", { name: "Endereço" }).fill("Rua das Pedras, 5, Jaraguá do Sul/SC");
    await page.getByRole("button", { name: "Salvar cliente" }).click();
    await expect(page.getByText("Cliente salvo").filter({ visible: true })).toBeVisible();
    await expect(page.getByText("123.456.789-09").filter({ visible: true })).toBeVisible();
    await expect(page.getByText("89253-000").filter({ visible: true }).first()).toBeVisible();

    await page.goto("/admin/clientes?busca=Teste%20E2E");
    await expect(page.getByRole("link", { name: new RegExp(NOME) }).filter({ visible: true })).toBeVisible();
  });

  test("salvar um cliente que outra pessoa apagou avisa em vez de dizer salvo", async ({ page }) => {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    const { data, error } = await db.from("clientes").insert({ nome: `Teste E2E Apagado ${Date.now()}` }).select("id").single();
    if (error) throw error;
    await entrar(page, `/admin/clientes/${data.id}`);
    const nome = page.getByRole("textbox", { name: "Nome completo" });
    await expect(nome).toHaveValue(/Teste E2E Apagado/);
    await semErro(db.from("clientes").delete().eq("id", data.id));
    await nome.fill("Teste E2E Apagado renomeado");
    await page.getByRole("button", { name: "Salvar cliente" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "não existe mais" })).toBeVisible();
    await expect(page.getByText("Cliente salvo").filter({ visible: true })).toHaveCount(0);
  });

  test("botão WhatsApp do cliente", async ({ page }) => {
    await entrar(page, "/admin/clientes");
    await page.goto("/admin/clientes?busca=Teste%20E2E");
    await page.getByRole("link", { name: new RegExp(NOME) }).filter({ visible: true }).click();
    await expect(page.getByRole("link", { name: "Conversar no WhatsApp" }).filter({ visible: true })).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/5547988881111/,
    );
  });

  test("CPF inválido", async ({ page }) => {
    await entrar(page, "/admin/clientes/novo");
    await page.getByRole("textbox", { name: "Nome completo" }).fill(`${NOME} inválido`);
    await page.getByRole("textbox", { name: "CPF/CNPJ" }).fill("123");
    await page.getByRole("button", { name: "Salvar cliente" }).click();
    await expect(page.getByText("CPF tem 11 números e CNPJ tem 14").filter({ visible: true })).toBeVisible();
  });

  test("menu novo", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await entrar(page);
    const menu = page.getByRole("navigation", { name: "Menu inferior" });
    await expect(menu.getByRole("link")).toHaveCount(5);
    for (const item of ["Início", "Vendas", "Estoque", "Produtos", "Mais"]) {
      await expect(menu.getByRole("link", { name: item })).toBeVisible();
    }
  });
});
