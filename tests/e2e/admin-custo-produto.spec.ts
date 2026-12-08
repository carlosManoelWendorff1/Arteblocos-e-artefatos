import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const SUFIXO = Date.now();
const TRACO = `Teste E2E Massa ${SUFIXO}`;
const COLUNAS = "id, preco_sugerido, traco_id, kg_massa_por_peca, custo_manual";
let original: Record<string, unknown>;
let copia: string | null = null;

test.describe("admin — custo do produto", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const { data: un } = await db().from("unidades_uso").select("id, nome").in("nome", ["Saco", "Balde"]);
    const id = (nome: string) => un!.find((u) => u.nome === nome)!.id;
    const { data: ins, error } = await db()
      .from("insumos")
      .insert([
        { nome: `Teste E2E Cimento ${SUFIXO}`, unidade_compra: "saco", preco_compra: 38, unidade_uso_id: id("Saco"), fator_conversao: 1 },
        { nome: `Teste E2E Areia ${SUFIXO}`, unidade_compra: "m³", preco_compra: 100, unidade_uso_id: id("Balde"), fator_conversao: 55 },
        { nome: `Teste E2E Brita ${SUFIXO}`, unidade_compra: "m³", preco_compra: 110, unidade_uso_id: id("Balde"), fator_conversao: 55 },
      ])
      .select("id");
    if (error) throw error;
    const { data: traco, error: e2 } = await db()
      .from("tracos")
      .insert({ nome: TRACO, rendimento_kg: 600, perda_percentual: 5, outros_custos: 15 })
      .select("id")
      .single();
    if (e2) throw e2;
    const qtds = [1, 3, 3];
    const { error: e3 } = await db().from("traco_itens").insert(ins!.map((i, n) => ({ traco_id: traco.id, insumo_id: i.id, quantidade: qtds[n] })));
    if (e3) throw e3;
    const { data: p } = await db().from("produtos").select(COLUNAS).eq("slug", "pisante-40x40").single();
    original = p!;
    await semErro(db().from("produtos").update({ preco_sugerido: 11 }).eq("id", p!.id));
  });

  test.afterAll(async () => {
    if (copia) await db().from("produtos").delete().eq("id", copia);
    const { id, ...resto } = original;
    await semErro(db().from("produto_itens_por_peca").delete().eq("produto_id", id));
    await semErro(db().from("produtos").update(resto).eq("id", id));
    const { data: tracos } = await db().from("tracos").select("id").like("nome", "Teste E2E%");
    const ids = (tracos ?? []).map((t) => t.id);
    if (ids.length) {
      await semErro(db().from("produtos").update({ traco_id: null }).in("traco_id", ids));
      await semErro(db().from("tracos").delete().in("id", ids));
    }
    await semErro(db().from("insumos").delete().like("nome", "Teste E2E%"));
  });

  test("escolher traço mostra custo e margem", async ({ page }) => {
    await entrar(page, `/admin/produtos/${original.id}`);
    await page.getByRole("combobox", { name: "Traço" }).filter({ visible: true }).selectOption({ label: TRACO });
    const massa = page.getByRole("textbox", { name: "Massa por peça (kg)" }).filter({ visible: true });
    await expect(massa).toHaveAttribute("placeholder", "18");
    await massa.fill("20");
    const cartoes = page.getByRole("region", { name: "Custo e margem" }).filter({ visible: true });
    await expect(cartoes).toContainText("R$ 2,26");
    await expect(cartoes).toContainText("R$ 8,74");
    await expect(cartoes).toContainText("79%");

    await page.getByRole("button", { name: "Salvar produto" }).filter({ visible: true }).click();
    await expect(page.getByText("Produto salvo").filter({ visible: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Traço" }).filter({ visible: true })).toHaveValue(/[0-9a-f-]{36}/);
    await expect(page.getByRole("textbox", { name: "Massa por peça (kg)" }).filter({ visible: true })).toHaveValue("20");
    await expect(page.getByRole("region", { name: "Custo e margem" }).filter({ visible: true })).toContainText("79%");
  });

  test("duplicar leva o traço e o custo para a cópia", async ({ page }) => {
    await entrar(page, `/admin/produtos/${original.id}`);
    await page.getByRole("button", { name: "Duplicar" }).filter({ visible: true }).click();
    await expect(page.getByRole("textbox", { name: "Nome do produto" }).filter({ visible: true })).toHaveValue(/\(cópia\)$/);
    copia = new URL(page.url()).pathname.split("/").pop()!;
    await expect(page.getByRole("textbox", { name: "Massa por peça (kg)" }).filter({ visible: true })).toHaveValue("20");
    await expect(page.getByRole("region", { name: "Custo e margem" }).filter({ visible: true })).toContainText("R$ 2,26");
  });

  test("produto sem traço usa custo manual", async ({ page }) => {
    await entrar(page, `/admin/produtos/${original.id}`);
    await page.getByRole("combobox", { name: "Traço" }).filter({ visible: true }).selectOption({ label: "Sem traço (comprado pronto)" });
    await page.getByRole("textbox", { name: "Custo por peça (R$)" }).filter({ visible: true }).fill("7,50");
    const cartoes = page.getByRole("region", { name: "Custo e margem" }).filter({ visible: true });
    await expect(cartoes).toContainText("R$ 7,50");
    await expect(cartoes).toContainText("R$ 3,50");
    await expect(cartoes).toContainText("31%");
  });

  test("visitante não vê custo", async ({ request }) => {
    const html = await (await request.get("/produtos/pisante-40x40")).text();
    expect(html).not.toContain("2,26");
    expect(html).not.toContain("Teste E2E Massa");
  });
});
