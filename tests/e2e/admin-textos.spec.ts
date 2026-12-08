import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const SUFIXO = Date.now();
let sobreOriginal: string | null = null;
let descricaoOriginal: string | null = null;

test.describe("admin — textos do site", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    sobreOriginal = (await db().from("config_empresa").select("sobre").eq("id", 1).single()).data!.sobre;
    descricaoOriginal = (await db().from("categorias").select("descricao").eq("slug", "vasos").single()).data!.descricao;
  });

  test.afterAll(async () => {
    await semErro(db().from("config_empresa").update({ sobre: sobreOriginal }).eq("id", 1));
    await semErro(db().from("categorias").update({ descricao: descricaoOriginal }).eq("slug", "vasos"));
    await semErro(db().from("perguntas_frequentes").delete().like("pergunta", "Teste E2E%"));
  });

  test("história aparece no Sobre", async ({ page }) => {
    await entrar(page, "/admin/configuracoes");
    await page.getByRole("link", { name: "Textos do site" }).filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Nossa história" }).filter({ visible: true }).fill(`Teste E2E história ${SUFIXO}\n\nSegundo parágrafo.`);
    await page.getByRole("button", { name: "Salvar história" }).filter({ visible: true }).click();
    await expect(page.getByText("História salva").filter({ visible: true })).toBeVisible();
    await page.goto("/sobre");
    await expect(page.getByText(`Teste E2E história ${SUFIXO}`)).toBeVisible();
    await expect(page.getByText("Segundo parágrafo.")).toBeVisible();
  });

  test("pergunta frequente aparece no Contato", async ({ page }) => {
    await entrar(page, "/admin/site");
    await page.getByRole("textbox", { name: "Nova pergunta", exact: true }).filter({ visible: true }).fill(`Teste E2E vocês entregam ${SUFIXO}?`);
    await page.getByRole("textbox", { name: "Resposta da nova pergunta" }).filter({ visible: true }).fill("Entregamos em Jaraguá do Sul e região.");
    await page.getByRole("button", { name: "Adicionar pergunta" }).filter({ visible: true }).click();
    await expect(page.getByText("Pergunta adicionada").filter({ visible: true })).toBeVisible();
    await page.goto("/contato");
    const faq = page.getByRole("region", { name: "Perguntas frequentes" });
    await expect(faq).toContainText(`Teste E2E vocês entregam ${SUFIXO}?`);
    await expect(faq).toContainText("Entregamos em Jaraguá do Sul e região.");
  });

  test("texto da categoria aparece na página dela", async ({ page }) => {
    await entrar(page, "/admin/site");
    await page.getByRole("textbox", { name: "Texto da categoria Vasos" }).filter({ visible: true }).fill(`Teste E2E vasos ${SUFIXO}`);
    await page.getByRole("button", { name: "Salvar texto de Vasos" }).filter({ visible: true }).click();
    await expect(page.getByText("Texto de Vasos salvo").filter({ visible: true })).toBeVisible();
    await page.goto("/catalogo/vasos");
    await expect(page.getByText(`Teste E2E vasos ${SUFIXO}`)).toBeVisible();
  });

  test("admin usa o app próprio, que abre no admin", async ({ page }) => {
    await entrar(page, "/admin");
    // Os metadados chegam por streaming depois da página: espera em vez de ler uma vez só.
    const manifestos = page.locator('link[rel="manifest"]');
    await expect(manifestos).toHaveCount(1);
    await expect(manifestos).toHaveAttribute("href", "/manifest-admin.webmanifest");
  });
});
