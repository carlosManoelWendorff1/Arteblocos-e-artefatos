import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import path from "node:path";
import { entrar } from "./ajuda";

const ORIGINAL = {
  whatsapp: "47999266767",
  mensagem_base: "Olá! Vi no site e tenho interesse",
  whatsapp_nome: null,
  whatsapp_2: null,
  whatsapp_2_nome: null,
  credito_nome: null,
  credito_link: null,
  credito_logo: null,
};

async function restaurar() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const { data: antes } = await db.from("config_empresa").select("credito_logo").eq("id", 1).single();
  const { error } = await db.from("config_empresa").update(ORIGINAL).eq("id", 1);
  if (error) throw error;
  if (antes?.credito_logo) await db.storage.from("fotos-produtos").remove([antes.credito_logo]);
}

test.describe("admin — configurações", () => {
  test.describe.configure({ mode: "serial" });
  test.afterAll(restaurar);
  test.beforeEach(async ({ page }) => entrar(page, "/admin/configuracoes"));

  test("trocar o WhatsApp muda o botão do site", async ({ page }) => {
    await page.getByRole("textbox", { name: "WhatsApp de vendas" }).fill("(47) 99650-1836");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Dados salvos").filter({ visible: true })).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Falar no WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/5547996501836\?/);
  });

  test("trocar a mensagem muda o texto do produto", async ({ page }) => {
    const mensagem = page.getByRole("textbox", { name: "Mensagem que o cliente envia" });
    await mensagem.fill("Bom dia! Quero um orçamento");
    await expect(page.getByTestId("previa-mensagem")).toHaveText("Bom dia! Quero um orçamento no *Pisante 40×40*.");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Dados salvos").filter({ visible: true })).toBeVisible();
    await page.goto("/produtos/pisante-40x40");
    const href = await page.getByRole("link", { name: "Pedir o Pisante 40×40 no WhatsApp" }).getAttribute("href");
    expect(href).toContain(encodeURIComponent("Bom dia! Quero um orçamento no *Pisante 40×40*."));
  });

  test("segundo WhatsApp inválido mostra aviso", async ({ page }) => {
    await page.getByRole("textbox", { name: "Segundo WhatsApp (opcional)" }).fill("123");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Telefone inválido — use DDD + número").filter({ visible: true })).toBeVisible();
  });

  test("telefone inválido mostra aviso", async ({ page }) => {
    await page.getByRole("textbox", { name: "WhatsApp de vendas" }).fill("123");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Telefone inválido — use DDD + número").filter({ visible: true })).toBeVisible();
  });

  test("crédito de quem fez o site aparece no rodapé com logo e link", async ({ page }) => {
    await page.getByRole("textbox", { name: "Nome de quem fez o site" }).fill("Analog Software");
    await page.getByRole("textbox", { name: "Link do portfólio" }).fill("analogsoftware.com.br");
    await page.getByLabel("Logo de quem fez o site").setInputFiles(path.join(__dirname, "fixtures", "pisante.png"));
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Dados salvos").filter({ visible: true })).toBeVisible();
    await page.goto("/");
    const credito = page.getByRole("contentinfo").getByRole("link", { name: /Analog Software/ });
    await expect(credito).toHaveAttribute("href", "https://analogsoftware.com.br");
    await expect(credito.locator("img")).toBeVisible();
  });

  test("link do portfólio inválido mostra aviso", async ({ page }) => {
    await page.getByRole("textbox", { name: "Nome de quem fez o site" }).fill("Analog Software");
    await page.getByRole("textbox", { name: "Link do portfólio" }).fill("isso não é link");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Link inválido — ex.: analogsoftware.com.br").filter({ visible: true })).toBeVisible();
  });
});
