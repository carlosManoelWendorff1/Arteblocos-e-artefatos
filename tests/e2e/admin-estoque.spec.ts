import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";

const db = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

const ajustesCriados: string[] = [];
let minimoOriginal: number | null = null;

async function quantidadeNaLista(page: Page): Promise<number> {
  await page.goto("/admin/estoque");
  const texto = await page.getByTestId("qtd-pisante-40x40").filter({ visible: true }).innerText();
  return Number(texto.replace(/[^\d-−]/g, "").replace("−", "-"));
}

test.describe("admin — estoque", () => {
  test.describe.configure({ mode: "serial" });

  test.afterAll(async () => {
    const c = db();
    await c.from("producoes").delete().like("observacao", "Teste E2E%");
    await c.from("movimentos_estoque").delete().like("motivo", "Teste E2E%");
    if (ajustesCriados.length) await c.from("movimentos_estoque").delete().in("id", ajustesCriados);
    if (minimoOriginal !== null) await c.from("produtos").update({ estoque_minimo: minimoOriginal }).eq("slug", "pisante-40x40");
  });

  test("fiz uma betonada em poucos toques", async ({ page }) => {
    await entrar(page);
    const antes = await quantidadeNaLista(page);

    await page.goto("/admin");
    await page.getByRole("link", { name: /Fiz uma betonada/ }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Pisante 40×40" }).filter({ visible: true }).click();
    const mais = page.getByRole("button", { name: "Mais uma peça de Pisante 40×40" }).filter({ visible: true });
    for (let i = 0; i < 11; i++) await mais.click();
    await expect(page.getByRole("spinbutton", { name: "Quantidade de Pisante 40×40" }).filter({ visible: true })).toHaveValue("12");
    await page.getByText("Mais detalhes (opcional)").filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Observação" }).filter({ visible: true }).fill("Teste E2E betonada");
    await page.getByRole("button", { name: "Salvar produção" }).click();
    await expect(page.getByText("Produção registrada").filter({ visible: true })).toBeVisible();

    expect(await quantidadeNaLista(page)).toBe(antes + 12);
  });

  test("ajuste com motivo", async ({ page }) => {
    await entrar(page, "/admin/estoque");
    await page.getByRole("link", { name: /Pisante 40×40/ }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Ajustar estoque" }).click();
    await page.getByRole("radio", { name: "Saída" }).check();
    await page.getByRole("button", { name: "Mais uma peça" }).click();
    await page.getByRole("radio", { name: "Quebra" }).check();
    await page.getByRole("button", { name: "Salvar ajuste" }).click();
    await expect(page.getByText("Estoque ajustado").filter({ visible: true })).toBeVisible();
    await expect(page.getByText("Ajuste — Quebra −2").filter({ visible: true }).first()).toBeVisible();
    const { data } = await db()
      .from("movimentos_estoque")
      .select("id, produtos!inner(slug)")
      .eq("tipo", "ajuste")
      .eq("motivo", "Quebra")
      .eq("produtos.slug", "pisante-40x40")
      .order("criado_em", { ascending: false })
      .limit(1)
      .single();
    ajustesCriados.push(data!.id as string);
  });

  test("ajuste sem motivo", async ({ page }) => {
    await entrar(page, "/admin/estoque");
    await page.getByRole("link", { name: /Pisante 40×40/ }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Ajustar estoque" }).click();
    await page.getByRole("button", { name: "Salvar ajuste" }).click();
    await expect(page.getByText("Escolha ou escreva o motivo").filter({ visible: true })).toBeVisible();
  });

  test("estoque baixo destacado", async ({ page }) => {
    const c = db();
    const { data } = await c.from("produtos").select("estoque_minimo").eq("slug", "pisante-40x40").single();
    minimoOriginal = data!.estoque_minimo as number;
    await c.from("produtos").update({ estoque_minimo: 100000 }).eq("slug", "pisante-40x40");

    await entrar(page, "/admin/estoque");
    await page.goto("/admin/estoque?filtro=baixo");
    const linha = page.getByTestId("linha-pisante-40x40").filter({ visible: true });
    await expect(linha).toBeVisible();
    await expect(linha.getByText("Estoque baixo")).toBeVisible();
  });
});
