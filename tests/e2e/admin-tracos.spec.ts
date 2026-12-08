import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const SUFIXO = Date.now();
const CIMENTO = `Teste E2E Cimento ${SUFIXO}`;
const AREIA = `Teste E2E Areia ${SUFIXO}`;
const BRITA = `Teste E2E Brita ${SUFIXO}`;
const TRACO = `Teste E2E Massa ${SUFIXO}`;

async function linha(page: Page, n: number, insumo: string, qtd: string) {
  await page.getByRole("button", { name: "+ Adicionar insumo" }).filter({ visible: true }).click();
  await page.getByRole("combobox", { name: `Insumo ${n}` }).filter({ visible: true }).selectOption({ label: insumo });
  await page.getByRole("textbox", { name: `Quantidade ${n}` }).filter({ visible: true }).fill(qtd);
}

test.describe("admin — traços", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const { data: un } = await db().from("unidades_uso").select("id, nome").in("nome", ["Saco", "Balde"]);
    const id = (nome: string) => un!.find((u) => u.nome === nome)!.id;
    const { error } = await db().from("insumos").insert([
      { nome: CIMENTO, unidade_compra: "saco", preco_compra: 38, unidade_uso_id: id("Saco"), fator_conversao: 1 },
      { nome: AREIA, unidade_compra: "m³", preco_compra: 100, unidade_uso_id: id("Balde"), fator_conversao: 55 },
      { nome: BRITA, unidade_compra: "m³", preco_compra: 110, unidade_uso_id: id("Balde"), fator_conversao: 55 },
    ]);
    if (error) throw error;
  });

  test.afterAll(async () => {
    const { data: tracos } = await db().from("tracos").select("id").like("nome", "Teste E2E%");
    const tracoIds = (tracos ?? []).map((t) => t.id);
    if (tracoIds.length) {
      await semErro(db().from("produtos").update({ traco_id: null }).in("traco_id", tracoIds));
      await semErro(db().from("tracos").delete().in("id", tracoIds));
    }
    await semErro(db().from("insumos").delete().like("nome", "Teste E2E%"));
  });

  test("rendimento com ponto de milhar é lido como milhar", async ({ page }) => {
    await entrar(page, "/admin/custos/tracos/novo");
    const rende = page.getByRole("textbox", { name: "1 betonada rende (kg de massa)" }).filter({ visible: true });
    await rende.fill("1.200");
    await rende.blur();
    await expect(rende).toHaveValue("1200");
  });

  test("montar traço mostra o custo", async ({ page }) => {
    await entrar(page, "/admin/custos");
    await page.getByRole("link", { name: "+ Novo traço" }).filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Nome do traço" }).filter({ visible: true }).fill(TRACO);
    await linha(page, 1, CIMENTO, "1");
    await linha(page, 2, AREIA, "3");
    await linha(page, 3, BRITA, "3");
    await page.getByRole("textbox", { name: "Descrição dos outros custos" }).filter({ visible: true }).fill("energia, desmoldante");
    await page.getByRole("textbox", { name: "Valor dos outros custos" }).filter({ visible: true }).fill("15");
    await page.getByRole("textbox", { name: "1 betonada rende (kg de massa)" }).filter({ visible: true }).fill("600");
    await page.getByRole("textbox", { name: "Perda por betonada (%)" }).filter({ visible: true }).fill("5");

    const resumo = page.getByRole("region", { name: "Resumo" }).filter({ visible: true });
    await expect(resumo).toContainText("R$ 64,45");
    await expect(resumo).toContainText("570 kg");
    await expect(resumo).toContainText("R$ 0,113 por kg");

    await page.getByRole("button", { name: "Salvar traço" }).filter({ visible: true }).click();
    await expect(page.getByText("Traço salvo").filter({ visible: true })).toBeVisible();
    await page.goto("/admin/custos");
    await expect(page.getByRole("link", { name: new RegExp(TRACO) }).filter({ visible: true })).toContainText("R$ 0,113 por kg");
  });

  test("assistente de rendimento", async ({ page }) => {
    await entrar(page, "/admin/custos/tracos/novo");
    await page.getByRole("combobox", { name: "Produto que a betonada enche" }).filter({ visible: true }).selectOption({ label: "Pisante 40×40" });
    const kg = page.getByRole("textbox", { name: "kg por peça" }).filter({ visible: true });
    await expect(kg).not.toHaveValue("");
    await kg.fill("20");
    await page.getByRole("textbox", { name: "Quantas peças" }).filter({ visible: true }).fill("30");
    await page.getByRole("button", { name: "Usar", exact: true }).filter({ visible: true }).click();
    await expect(page.getByRole("textbox", { name: "1 betonada rende (kg de massa)" }).filter({ visible: true })).toHaveValue("600");
  });

  test("insumo repetido", async ({ page }) => {
    await entrar(page, "/admin/custos/tracos/novo");
    await page.getByRole("textbox", { name: "Nome do traço" }).filter({ visible: true }).fill(`Teste E2E Repetido ${SUFIXO}`);
    await linha(page, 1, CIMENTO, "1");
    await linha(page, 2, CIMENTO, "2");
    await page.getByRole("textbox", { name: "1 betonada rende (kg de massa)" }).filter({ visible: true }).fill("600");
    await page.getByRole("button", { name: "Salvar traço" }).filter({ visible: true }).click();
    await expect(page.getByText("Esse insumo já está na lista").filter({ visible: true })).toBeVisible();
  });

  test("traço sem insumo e sem outros custos avisa em vez de custar R$ 0,00", async ({ page }) => {
    await entrar(page, "/admin/custos/tracos/novo");
    await page.getByRole("textbox", { name: "Nome do traço" }).filter({ visible: true }).fill(`Teste E2E Vazio ${SUFIXO}`);
    const tirar = page.getByRole("button", { name: /^Tirar linha/ }).filter({ visible: true });
    while ((await tirar.count()) > 0) await tirar.first().click();
    await page.getByRole("textbox", { name: "1 betonada rende (kg de massa)" }).filter({ visible: true }).fill("600");
    await page.getByRole("button", { name: "Salvar traço" }).filter({ visible: true }).click();
    await expect(page.getByText("Adicione pelo menos um insumo ou um valor em outros custos").filter({ visible: true })).toBeVisible();
  });
});
