import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const SUFIXO = Date.now();
const ALFA = `Teste E2E Margem Alfa ${SUFIXO}`;
const BETA = `Teste E2E Margem Beta ${SUFIXO}`;
const GAMA = `Teste E2E Margem Gama ${SUFIXO}`;

async function posicoes(page: Page) {
  const textos = await page.getByRole("list", { name: "Margens" }).filter({ visible: true }).getByRole("listitem").allInnerTexts();
  return (nome: string) => textos.findIndex((t) => t.includes(nome));
}

test.describe("admin — margens", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const produto = (nome: string, custo_manual: number | null) => ({
      nome,
      slug: `teste-e2e-${nome.split(" ")[3].toLowerCase()}-${SUFIXO}`,
      preco_sugerido: 10,
      custo_manual,
      visivel_site: false,
    });
    const { error } = await db().from("produtos").insert([produto(ALFA, 5), produto(BETA, 9), produto(GAMA, null)]);
    if (error) throw error;
  });

  test.afterAll(async () => {
    await semErro(db().from("produtos").delete().like("nome", "Teste E2E Margem%"));
  });

  test("ordena pela menor margem", async ({ page }) => {
    await entrar(page, "/admin/custos");
    await page.getByRole("link", { name: "Ver margens de todos os produtos" }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/admin\/custos\/margens/);
    let pos = await posicoes(page);
    expect(pos(BETA)).toBeGreaterThanOrEqual(0);
    expect(pos(BETA)).toBeLessThan(pos(ALFA));

    await page.getByRole("navigation", { name: "Ordenar por" }).filter({ visible: true }).getByRole("link", { name: "Nome" }).click();
    await expect(page).toHaveURL(/ordem=nome/);
    pos = await posicoes(page);
    expect(pos(ALFA)).toBeLessThan(pos(BETA));
  });

  test("produto sem custo vai para falta informação", async ({ page }) => {
    await entrar(page, "/admin/custos/margens");
    const falta = page.getByRole("region", { name: "Falta informação" }).filter({ visible: true });
    await expect(falta.getByRole("listitem").filter({ hasText: GAMA })).toContainText("Sem custo");
    await expect(page.getByRole("list", { name: "Margens" }).filter({ visible: true })).not.toContainText(GAMA);
  });
});
