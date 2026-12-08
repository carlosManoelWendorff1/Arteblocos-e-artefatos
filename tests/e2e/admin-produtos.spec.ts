import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const NOME = "Capa de muro 25";

/** Remove os produtos criados por este teste (usa a chave secreta, só no ambiente de desenvolvimento). */
async function limpar() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await db.from("produtos").delete().ilike("nome", `${NOME}%`);
  if (error) throw error;
}

async function criar(page: Page) {
  await page.goto("/admin/produtos/novo");
  await page.getByLabel("Nome do produto").fill(NOME);
  await page.getByLabel("Categoria").selectOption({ label: "Capas de muro" });
  await page.getByLabel("Comprimento").fill("25");
  await page.getByLabel("Largura").fill("50");
  await page.getByLabel("Altura").fill("5");
  await page.getByLabel("Peso").fill("12");
  await page.getByLabel("Preço sugerido").fill("30,00");
  await page.getByLabel("Mostrar no site").check();
  await page.getByRole("button", { name: "Salvar produto" }).click();
  await expect(page.getByText("Produto salvo")).toBeVisible();
}

test.describe("admin — produtos", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(limpar);
  test.afterAll(limpar);
  test.beforeEach(async ({ page }) => entrar(page));

  test("criar produto aparece no site", async ({ page }) => {
    await criar(page);
    await page.goto("/catalogo?categoria=capas-de-muro");
    const card = page.getByTestId("card-produto").filter({ hasText: NOME });
    await expect(card).toBeVisible();
    await expect(card).toContainText("25 × 50 × 5 cm · 12 kg");
    await expect(page.getByText(/R\$/)).toHaveCount(0);
  });

  test("nome repetido gera slug único", async ({ page }) => {
    await criar(page);
    await expect(page.getByRole("link", { name: "Ver no site" })).toHaveAttribute("href", "/produtos/capa-de-muro-25-2");
  });

  test("ocultar tira do site", async ({ page }) => {
    await page.goto(`/admin/produtos?busca=${encodeURIComponent(NOME)}`);
    const interruptores = page.getByRole("switch", { name: `Mostrar ${NOME} no site` });
    await expect(interruptores).toHaveCount(2);
    for (const s of await interruptores.all()) {
      await s.click();
      await expect(s).toHaveAttribute("aria-checked", "false");
      await expect(s).toHaveAttribute("aria-busy", "false"); // esperar gravar de verdade
    }
    await page.goto("/catalogo?categoria=capas-de-muro");
    await expect(page.getByTestId("card-produto").filter({ hasText: NOME })).toHaveCount(0);
  });

  test("mostrar no site avisa se o produto não existe mais", async ({ page }) => {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    const { data: cat } = await db.from("categorias").select("id").eq("slug", "capas-de-muro").single();
    const nome = `${NOME} apagado`;
    const { error } = await db.from("produtos").insert({ nome, slug: `capa-apagada-${Date.now()}`, categoria_id: cat!.id });
    if (error) throw error;
    await page.goto(`/admin/produtos?busca=${encodeURIComponent(nome)}`);
    const chave = page.getByRole("switch", { name: `Mostrar ${nome} no site` }).filter({ visible: true });
    await expect(chave).toBeVisible();
    const antes = await chave.getAttribute("aria-checked");
    await semErro(db.from("produtos").delete().eq("nome", nome));
    await chave.click();
    await expect(page.getByRole("alert").filter({ hasText: "não existe mais" })).toBeVisible();
    // Não salvou: a chave volta ao que era.
    await expect(chave).toHaveAttribute("aria-checked", antes!);
  });

  test("duplicar", async ({ page }) => {
    await page.goto(`/admin/produtos?busca=${encodeURIComponent(NOME)}`);
    await page.getByRole("link", { name: `Editar ${NOME}` }).first().click();
    await page.getByRole("button", { name: "Duplicar" }).click();
    await expect(page.getByRole("textbox", { name: "Nome do produto" })).toHaveValue(`${NOME} (cópia)`);
    await expect(page.getByRole("textbox", { name: "Comprimento" })).toHaveValue("25");
    await expect(page.getByRole("textbox", { name: "Peso" })).toHaveValue("12");
    await expect(page.getByText("Nenhuma foto ainda").filter({ visible: true })).toBeVisible();
  });

  test("erro de validação em português", async ({ page }) => {
    await page.goto("/admin/produtos/novo");
    await page.getByRole("button", { name: "Salvar produto" }).click();
    await expect(page.getByText("Informe o nome do produto")).toBeVisible();
  });
});
