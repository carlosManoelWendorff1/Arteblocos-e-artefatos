import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

let precoOriginal: number | null = null;
let primeiraVenda = "";

async function estoquePisante(page: Page): Promise<number> {
  await page.goto("/admin/estoque");
  const t = await page.getByTestId("qtd-pisante-40x40").filter({ visible: true }).innerText();
  return Number(t.replace("−", "-").replace(/[^\d-]/g, ""));
}

async function novaVendaComPisante(page: Page, quantidade = 3) {
  await page.goto("/admin");
  await page.getByRole("link", { name: /Registrar venda/ }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Pisante 40×40" }).filter({ visible: true }).click();
  await expect(page.getByRole("textbox", { name: "Valor por peça de Pisante 40×40" })).toHaveValue("30,00");
  const qtd = page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" });
  await qtd.fill(String(quantidade));
  await page.getByRole("textbox", { name: "Observação" }).fill("Teste E2E venda");
}

test.describe("admin — vendas", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const c = db();
    const { data } = await c.from("produtos").select("preco_sugerido").eq("slug", "pisante-40x40").single();
    precoOriginal = data!.preco_sugerido as number;
    await semErro(c.from("produtos").update({ preco_sugerido: 30 }).eq("slug", "pisante-40x40"));
  });

  test.afterAll(async () => {
    const c = db();
    await semErro(c.from("vendas").delete().like("observacao", "Teste E2E%"));
    await semErro(c.from("clientes").delete().like("nome", "Teste E2E%"));
    if (precoOriginal !== null) await c.from("produtos").update({ preco_sugerido: precoOriginal }).eq("slug", "pisante-40x40");
  });

  test("venda com cliente avulso", async ({ page }) => {
    await entrar(page);
    const antes = await estoquePisante(page);
    await novaVendaComPisante(page);
    await expect(page.getByTestId("total-sugerido")).toHaveText("R$ 90,00");
    await page.getByRole("radio", { name: "Pix" }).check();
    await page.getByRole("switch", { name: "Já está pago" }).check();
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText("Venda salva").filter({ visible: true })).toBeVisible();
    primeiraVenda = new URL(page.url()).pathname;
    expect(await estoquePisante(page)).toBe(antes - 3);
  });

  test("venda com cliente novo e frete", async ({ page }) => {
    await entrar(page);
    await novaVendaComPisante(page);
    await page.getByRole("button", { name: "Novo cliente" }).click();
    await page.getByRole("textbox", { name: "Nome completo do cliente" }).fill("Teste E2E Venda");
    await page.getByRole("button", { name: "Cadastrar cliente" }).click();
    await expect(page.getByText("Cliente: Teste E2E Venda")).toBeVisible();
    await page.getByRole("switch", { name: "Cobrar frete" }).check();
    await page.getByRole("textbox", { name: "Valor do frete" }).fill("50,00");
    await expect(page.getByTestId("total-sugerido")).toHaveText("R$ 140,00");
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText("Venda salva").filter({ visible: true })).toBeVisible();
  });

  test("desconto no total", async ({ page }) => {
    await entrar(page);
    await novaVendaComPisante(page);
    await page.getByRole("textbox", { name: "Total final" }).fill("80,00");
    await expect(page.getByText("Desconto de R$ 10,00")).toBeVisible();
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText("Venda salva").filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Total final" })).toHaveValue("80,00");
  });

  test("editar venda refaz o estoque", async ({ page }) => {
    await entrar(page);
    const antes = await estoquePisante(page);
    await page.goto(primeiraVenda);
    await page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" }).fill("1");
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText("Venda salva").filter({ visible: true })).toBeVisible();
    expect(await estoquePisante(page)).toBe(antes + 2);
  });

  test("salvar duas vezes seguidas na mesma tela não acusa conflito", async ({ page }) => {
    await entrar(page, primeiraVenda);
    const qtd = page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" });
    await qtd.fill("2");
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText("Venda salva").filter({ visible: true })).toBeVisible();
    await qtd.fill("1");
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText("Venda salva").filter({ visible: true })).toBeVisible();
    await expect(page.getByText(/Outra pessoa alterou/).filter({ visible: true })).toHaveCount(0);
  });

  test("se outra pessoa mudou a venda enquanto eu editava, avisa e não desfaz a mudança dela", async ({ page }) => {
    await entrar(page, primeiraVenda);
    const id = primeiraVenda.split("/").pop()!.split("?")[0];
    const qtd = page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" });
    await expect(qtd).toHaveValue("1"); // o formulário já abriu com a versão atual
    // Outra pessoa marca "Pago" pela lista enquanto este formulário está aberto.
    const { error } = await db().from("vendas").update({ pago: true }).eq("id", id);
    if (error) throw error;
    await qtd.fill("4");
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText(/Outra pessoa alterou esta venda/).filter({ visible: true })).toBeVisible();
    const { data } = await db().from("vendas").select("pago, venda_itens(quantidade)").eq("id", id).single();
    expect(data?.pago).toBe(true);
    expect(data?.venda_itens[0].quantidade).toBe(1);
  });

  test("venda nova leva um código de envio", async ({ page }) => {
    await entrar(page, "/admin/vendas/nova");
    await expect(page.locator('input[name="chave_envio"]').first()).toHaveValue(/^[0-9a-f-]{36}$/);
  });

  test("venda sem produto", async ({ page }) => {
    await entrar(page, "/admin/vendas/nova");
    await page.getByRole("button", { name: "Salvar venda" }).click();
    await expect(page.getByText("Adicione pelo menos um produto").filter({ visible: true })).toBeVisible();
  });
});
