import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { hojeSP } from "@/lib/datas";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const fixture = (nome: string) => path.join(__dirname, "fixtures", nome);
const db = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

const ids = { semNota: "", comNota: "", paraPdf: "", cancelarDepois: "", apagarDepois: "" };

async function criarVenda(observacao: string, notaEmitida: boolean): Promise<string> {
  const c = db();
  const { data: p } = await c.from("produtos").select("id").eq("slug", "pisante-40x40").single();
  const { data, error } = await c.rpc("salvar_venda", {
    p_id: null,
    p_venda: { data: hojeSP(), total: 60, observacao, nota_emitida: notaEmitida },
    p_itens: [{ produto_id: p!.id, quantidade: 2, valor_unitario: 30 }],
  });
  if (error) throw error;
  return data as string;
}

async function estoquePisante(page: Page): Promise<number> {
  await page.goto("/admin/estoque");
  const t = await page.getByTestId("qtd-pisante-40x40").filter({ visible: true }).innerText();
  return Number(t.replace("−", "-").replace(/[^\d-]/g, ""));
}

test.describe("admin — lista de vendas", () => {
  test.describe.configure({ mode: "serial" });
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test.beforeAll(async () => {
    ids.semNota = await criarVenda("Teste E2E lista sem nota", false);
    ids.comNota = await criarVenda("Teste E2E lista com nota", true);
    ids.paraPdf = await criarVenda("Teste E2E lista pdf", false);
    ids.cancelarDepois = await criarVenda("Teste E2E lista cancelada por outro", false);
    ids.apagarDepois = await criarVenda("Teste E2E lista apagada por outro", false);
  });

  test.afterAll(async () => {
    const c = db();
    for (const id of Object.values(ids)) {
      const { data } = await c.storage.from("notas").list(id);
      if (data?.length) await c.storage.from("notas").remove(data.map((f) => `${id}/${f.name}`));
    }
    await semErro(c.from("vendas").delete().like("observacao", "Teste E2E%"));
  });

  test("filtros", async ({ page }) => {
    await entrar(page, "/admin/vendas");
    await page.goto("/admin/vendas?filtro=sem-nota");
    await expect(page.getByTestId(`venda-${ids.semNota}`).filter({ visible: true })).toBeVisible();
    await expect(page.getByTestId(`venda-${ids.comNota}`).filter({ visible: true })).toHaveCount(0);
  });

  test("marcar pago numa venda que outra pessoa cancelou avisa e não finge que salvou", async ({ page }) => {
    await entrar(page, "/admin/vendas");
    const linha = page.getByTestId(`venda-${ids.cancelarDepois}`).filter({ visible: true });
    await expect(linha).toBeVisible();
    // Outra pessoa cancela enquanto a lista está aberta.
    const { error } = await db().rpc("cancelar_venda", { p_id: ids.cancelarDepois });
    if (error) throw error;
    const chave = linha.getByRole("switch", { name: /Pago/ });
    await chave.click();
    await expect(linha.getByRole("alert")).toHaveText(/cancelada/);
    await expect(chave).toHaveAttribute("aria-checked", "false");
    const { data } = await db().from("vendas").select("pago").eq("id", ids.cancelarDepois).single();
    expect(data?.pago).toBe(false);
  });

  test("marcar entregue na lista", async ({ page }) => {
    await entrar(page, "/admin/vendas");
    const linha = page.getByTestId(`venda-${ids.semNota}`).filter({ visible: true });
    const chave = linha.getByRole("switch", { name: /Entregue/ });
    await expect(chave).toHaveAttribute("aria-checked", "false");
    await chave.click();
    await expect(chave).toHaveAttribute("aria-busy", "false");
    await expect(chave).toHaveAttribute("aria-checked", "true");
    await page.reload();
    await expect(page.getByTestId(`venda-${ids.semNota}`).filter({ visible: true }).getByRole("switch", { name: /Entregue/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  test("cancelar pede confirmação e devolve estoque", async ({ page }) => {
    await entrar(page);
    const antes = await estoquePisante(page);
    await page.goto(`/admin/vendas/${ids.semNota}`);
    await page.getByRole("button", { name: "Cancelar venda" }).click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo.getByText("Cancelar esta venda? O estoque volta.")).toBeVisible();
    await dialogo.getByRole("button", { name: "Sim, cancelar" }).click();
    await expect(page.getByText(/Venda cancelada em/).filter({ visible: true })).toBeVisible();
    expect(await estoquePisante(page)).toBe(antes + 2);
  });

  test("copiar dados para nota", async ({ page }) => {
    await entrar(page, `/admin/vendas/${ids.comNota}`);
    await page.getByRole("button", { name: "Copiar dados para nota" }).click();
    await expect(page.getByText("Dados copiados").filter({ visible: true })).toBeVisible();
    const texto = await page.evaluate(() => navigator.clipboard.readText());
    expect(texto).toContain("CLIENTE");
    expect(texto).toContain("TOTAL: R$");
  });

  test("anexar PDF não mexe na marcação de nota (o formulário é quem manda)", async ({ page }) => {
    await entrar(page, `/admin/vendas/${ids.paraPdf}`);
    await page.getByLabel("Anexar PDF da nota").setInputFiles(fixture("nota.pdf"));
    await expect(page.getByRole("link", { name: "Ver nota (PDF)" }).filter({ visible: true })).toBeVisible();
    const { data } = await db().from("vendas").select("nota_emitida").eq("id", ids.paraPdf).single();
    expect(data!.nota_emitida).toBe(false);
    await expect(page.getByRole("switch", { name: "Nota emitida" })).not.toBeChecked();
  });

  test("PDF de uma venda que sumiu não fica esquecido no armazenamento", async ({ page }) => {
    await entrar(page, `/admin/vendas/${ids.apagarDepois}`);
    await expect(page.getByLabel("Anexar PDF da nota")).toBeAttached();
    const { error } = await db().from("vendas").delete().eq("id", ids.apagarDepois);
    if (error) throw error;
    await page.getByLabel("Anexar PDF da nota").setInputFiles(fixture("nota.pdf"));
    await expect(page.getByText(/não existe mais/).filter({ visible: true })).toBeVisible();
    const { data } = await db().storage.from("notas").list(ids.apagarDepois);
    expect(data ?? []).toEqual([]);
  });

  test("anexar PDF da nota", async ({ page }) => {
    await entrar(page, `/admin/vendas/${ids.comNota}`);
    await page.getByLabel("Anexar PDF da nota").setInputFiles(fixture("nota.pdf"));
    await expect(page.getByRole("link", { name: "Ver nota (PDF)" }).filter({ visible: true })).toBeVisible();
    const { data } = await db().storage.from("notas").list(ids.comNota);
    expect((data ?? []).some((f) => f.name.endsWith(".pdf"))).toBe(true);
    const href = await page.getByRole("link", { name: "Ver nota (PDF)" }).filter({ visible: true }).getAttribute("href");
    const resposta = await page.request.get(href!);
    expect(resposta.ok()).toBe(true);
    expect(resposta.headers()["content-type"]).toContain("application/pdf");

    await page.getByLabel("Anexar PDF da nota").setInputFiles(fixture("pisante.png"));
    await expect(page.getByText("Envie o PDF da nota").filter({ visible: true })).toBeVisible();
  });
});
