import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

test.describe("páginas Sobre e Contato", () => {
  test("no computador, Sobre e Contato abrem páginas diferentes", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Principal" });
    await menu.getByRole("link", { name: "Sobre" }).click();
    await expect(page).toHaveURL(/\/sobre$/);
    await expect(page.getByRole("heading", { level: 1, name: "Sobre nós" })).toBeVisible();
    await menu.getByRole("link", { name: "Contato" }).click();
    await expect(page).toHaveURL(/\/contato$/);
    await expect(page.getByRole("heading", { level: 1, name: "Fale com a gente" })).toBeVisible();
  });

  test("no celular, o botão Menu mostra os três links", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.getByRole("navigation", { name: "Principal" });
    for (const nome of ["Catálogo", "Sobre", "Contato"]) {
      await expect(menu.getByRole("link", { name: nome })).toBeVisible();
    }
    await menu.getByRole("link", { name: "Contato" }).click();
    await expect(page).toHaveURL(/\/contato$/);
  });

  test.describe("com dois WhatsApps", () => {
    // Garantia: se o teste falhar no meio, o banco volta ao normal (o cache se acerta no próximo salvamento).
    test.afterAll(async () => {
      await semErro(admin().from("config_empresa").update({ whatsapp_nome: null, whatsapp_2: null, whatsapp_2_nome: null }).eq("id", 1));
    });

    test("salvar o segundo número no admin mostra os dois no Contato", async ({ page }) => {
      await entrar(page, "/admin/configuracoes");
      await page.getByRole("textbox", { name: "Nome do contato principal (opcional)" }).fill("Vendas");
      await page.getByRole("textbox", { name: "Segundo WhatsApp (opcional)" }).fill("(47) 98888-1111");
      await page.getByRole("textbox", { name: "Nome do segundo contato (opcional)" }).fill("Fábrica");
      await page.getByRole("button", { name: "Salvar" }).click();
      await expect(page.getByText("Dados salvos").filter({ visible: true })).toBeVisible();

      await page.goto("/contato");
      await expect(page.getByRole("link", { name: /Vendas/ }).filter({ visible: true }).first()).toHaveAttribute("href", /^https:\/\/wa\.me\/5547999266767\?/);
      await expect(page.getByRole("link", { name: /Fábrica/ }).filter({ visible: true }).first()).toHaveAttribute("href", /^https:\/\/wa\.me\/5547988881111\?/);
      // Os botões de pedido continuam no número principal.
      await expect(page.getByRole("link", { name: "Falar no WhatsApp" })).toHaveAttribute("href", /5547999266767/);

      await page.goto("/admin/configuracoes");
      await page.getByRole("textbox", { name: "Nome do contato principal (opcional)" }).fill("");
      await page.getByRole("textbox", { name: "Segundo WhatsApp (opcional)" }).fill("");
      await page.getByRole("button", { name: "Salvar" }).click();
      await expect(page.getByText("Dados salvos").filter({ visible: true })).toBeVisible();
    });
  });
});
