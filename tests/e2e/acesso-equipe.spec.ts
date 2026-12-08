import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { semErro } from "../sem-erro";

// Conta criada fora da equipe (ex.: alguém que se cadastrou sozinho) não entra no admin.
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false },
});
const email = `fora-da-equipe-${randomUUID()}@example.com`;
const senha = `S-${randomUUID()}`;
let id = "";

test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error) throw error;
  id = data.user.id;
});

test.afterAll(async () => {
  if (id) await admin.auth.admin.deleteUser(id);
});

async function preencherLogin(page: import("@playwright/test").Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test.describe("conta fora da equipe", () => {
  test.describe.configure({ mode: "serial" });

  test("não consegue entrar", async ({ page }) => {
    await preencherLogin(page);
    await expect(page.getByRole("alert").filter({ hasText: /não tem acesso/ })).toBeVisible();
    await expect(page).toHaveURL(/\/entrar/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("quem sai da equipe perde o admin e a planilha", async ({ page }) => {
    await semErro(admin.from("perfis").update({ equipe: true }).eq("id", id));
    await preencherLogin(page);
    await expect(page).toHaveURL(/\/admin$/);

    await semErro(admin.from("perfis").update({ equipe: false }).eq("id", id));
    await page.goto("/admin/vendas");
    await expect(page).toHaveURL(/\/entrar/);
    await expect(page.getByText(/não tem acesso/)).toBeVisible();

    const planilha = await page.request.get("/admin/exportar");
    expect(planilha.status()).toBe(403);
  });
});
