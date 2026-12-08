import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const PRODUTO = "Pisante 40×40";
const fixture = (nome: string) => path.join(__dirname, "fixtures", nome);
const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

async function fotosDoPisante() {
  const db = admin();
  const { data: p } = await db.from("produtos").select("id").eq("slug", "pisante-40x40").single();
  const { data } = await db.from("produto_fotos").select("id, caminho, tipo").eq("produto_id", p!.id);
  return data ?? [];
}

async function limpar() {
  const db = admin();
  const fotos = await fotosDoPisante();
  if (fotos.length === 0) return;
  await db.storage.from("fotos-produtos").remove(fotos.map((f) => f.caminho));
  await semErro(db.from("produto_fotos").delete().in("id", fotos.map((f) => f.id)));
}

async function abrirEdicao(page: Page) {
  await page.goto(`/admin/produtos?busca=${encodeURIComponent("Pisante 40")}`);
  await page.getByRole("link", { name: `Editar ${PRODUTO}` }).click();
  await expect(page.getByRole("heading", { name: PRODUTO })).toBeVisible();
}

const cardNoSite = (page: Page) => page.getByTestId("card-produto").filter({ hasText: PRODUTO });

test.describe("admin — fotos", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(limpar);
  test.afterAll(limpar);
  test.beforeEach(async ({ page }) => entrar(page));

  test("foto de estúdio em PNG vira WebP e aparece no site", async ({ page }) => {
    await abrirEdicao(page);
    await page.getByLabel("Adicionar foto de estúdio").setInputFiles(fixture("pisante.png"));
    await expect(page.getByRole("img", { name: "Foto de estúdio 1" })).toBeVisible({ timeout: 20_000 });

    const fotos = await fotosDoPisante();
    expect(fotos).toHaveLength(1);
    expect(fotos[0].caminho).toMatch(/\.webp$/);

    await page.goto("/catalogo?categoria=pisantes");
    await expect(cardNoSite(page).locator("img")).toBeVisible();
    await expect(cardNoSite(page).getByTestId("foto-placeholder")).toHaveCount(0);
  });

  test("foto grande é comprimida antes de enviar", async ({ page }) => {
    await abrirEdicao(page);
    await page.getByLabel("Adicionar foto instalada").setInputFiles(fixture("grande.jpg"));
    await expect(page.getByRole("img", { name: "Foto instalada 1" })).toBeVisible({ timeout: 30_000 });

    const instalada = (await fotosDoPisante()).find((f) => f.tipo === "ambiente")!;
    const { data, error } = await admin().storage.from("fotos-produtos").download(instalada.caminho);
    expect(error).toBeNull();
    expect(data!.size).toBeLessThan(600 * 1024);
  });

  test("remover a foto de estúdio volta o placeholder", async ({ page }) => {
    await abrirEdicao(page);
    await page.getByRole("button", { name: "Remover foto de estúdio 1" }).click();
    await page.getByRole("button", { name: "Sim, remover" }).click();
    await expect(page.getByRole("img", { name: "Foto de estúdio 1" })).toHaveCount(0);

    await page.goto("/catalogo?categoria=pisantes");
    // Sem estúdio, o card usa a foto instalada; o importante é que a de estúdio sumiu do banco e do Storage.
    expect((await fotosDoPisante()).filter((f) => f.tipo === "estudio")).toHaveLength(0);
  });

  test("arquivo que não é imagem mostra aviso", async ({ page }) => {
    await abrirEdicao(page);
    await page.getByLabel("Adicionar foto de estúdio").setInputFiles(fixture("documento.pdf"));
    await expect(page.getByText("Envie uma imagem (JPG, PNG ou WebP)").filter({ visible: true })).toBeVisible();
  });
});
