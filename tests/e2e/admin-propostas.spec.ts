import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const MARCA = "Teste E2E proposta";
let precoOriginal: number | null = null;

test.describe("admin — propostas e relatório", () => {
  test.describe.configure({ mode: "serial" });
  let urlProposta = "";

  test.beforeAll(async () => {
    const { data } = await db().from("produtos").select("preco_sugerido").eq("slug", "pisante-40x40").single();
    precoOriginal = data!.preco_sugerido as number;
    await semErro(db().from("produtos").update({ preco_sugerido: 30 }).eq("slug", "pisante-40x40"));
  });

  test.afterAll(async () => {
    const c = db();
    await semErro(c.from("vendas").delete().like("observacao", `%${MARCA}%`));
    await semErro(c.from("propostas").delete().eq("observacao", MARCA));
    if (precoOriginal !== null) await c.from("produtos").update({ preco_sugerido: precoOriginal }).eq("slug", "pisante-40x40");
  });

  test("monta a proposta com frete e baixa o PDF", async ({ page }) => {
    await entrar(page);
    await page.getByRole("link", { name: /Nova proposta/ }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Pisante 40×40" }).filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" }).fill("2");
    await page.getByRole("radio", { name: "Frete cobrado" }).check();
    await page.getByRole("textbox", { name: "Valor do frete" }).fill("40");
    await page.getByRole("textbox", { name: "Observações" }).fill(MARCA);
    await expect(page.getByRole("textbox", { name: "Texto explicativo" })).not.toBeEmpty();
    await page.getByRole("button", { name: /Salvar proposta · R\$ 100,00/ }).click();

    await expect(page.getByText("Proposta salva").filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Proposta \d{4}-\d{3}$/ })).toBeVisible();
    urlProposta = new URL(page.url()).pathname;

    const pdf = await page.request.get(`${urlProposta}/pdf`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  });

  test("marca como enviada e transforma em venda", async ({ page }) => {
    await entrar(page, urlProposta);
    await page.getByRole("button", { name: "Enviada", exact: true }).click();
    await expect(page.getByText("Marcada como enviada")).toBeVisible();

    await page.getByRole("button", { name: "Transformar em venda" }).click();
    await page.getByRole("button", { name: "Sim, criar a venda" }).click();
    await expect(page).toHaveURL(/\/admin\/vendas\/[0-9a-f-]+\?da_proposta=1/);
    await expect(page.getByText("Venda criada a partir da proposta")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Total final" })).toHaveValue("100,00");

    await page.goto(urlProposta);
    await expect(page.getByText("Esta proposta virou venda.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver a venda" })).toBeVisible();
  });

  test("relatório do mês mostra a venda e a proposta aceita", async ({ page }) => {
    const mes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date());
    await entrar(page, "/admin/relatorio");
    await page.goto(`/admin/relatorio?mes=${mes}`);
    await expect(page.getByRole("heading", { name: /^Relatório de / })).toBeVisible();
    await expect(page.getByText(/\d+ enviadas · [1-9]\d* aceitas/)).toBeVisible();
    await expect(page.getByRole("cell", { name: "Pisante 40×40" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Imprimir ou salvar PDF" })).toBeVisible();
  });
});
