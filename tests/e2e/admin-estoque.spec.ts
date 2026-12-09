import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";
import { semErro } from "../sem-erro";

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
    await semErro(c.from("producoes").delete().like("observacao", "Teste E2E%"));
    await semErro(c.from("movimentos_estoque").delete().like("motivo", "Teste E2E%"));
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
    await expect(page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" }).filter({ visible: true })).toHaveValue("12");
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

  test("dois ajustes seguidos na mesma tela contam os dois", async ({ page }) => {
    await entrar(page, "/admin/estoque");
    await page.getByRole("link", { name: /Pisante 40×40/ }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Ajustar estoque" }).click();
    await page.getByRole("radio", { name: "Saída" }).check();
    await page.getByRole("radio", { name: "Outro" }).check();
    await page.getByRole("textbox", { name: /motivo/i }).fill("Teste E2E ajuste seguido");
    const salvar = page.getByRole("button", { name: "Salvar ajuste" });
    await salvar.click();
    await expect(page.getByText("Estoque ajustado").filter({ visible: true })).toBeVisible();
    await expect(salvar).toBeEnabled();
    // Depois de salvar, as escolhas voltam em branco (a tela não mostra o que não vai ser enviado).
    for (const nome of ["Saída", "Outro"]) {
      const radio = page.getByRole("radio", { name: nome });
      await expect(radio).not.toBeChecked();
      await expect(page.locator("label", { has: radio })).not.toHaveClass(/bg-verde/);
    }
    await page.getByRole("radio", { name: "Saída" }).check();
    await page.getByRole("radio", { name: "Outro" }).check();
    await page.getByRole("textbox", { name: /motivo/i }).fill("Teste E2E ajuste seguido");
    await salvar.click();
    await expect(page.getByText("Escolha se entrou ou saiu").filter({ visible: true })).toHaveCount(0);
    await expect
      .poll(async () => {
        const { count } = await db()
          .from("movimentos_estoque")
          .select("id", { count: "exact", head: true })
          .eq("motivo", "Teste E2E ajuste seguido");
        return count;
      })
      .toBe(2);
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
    await semErro(c.from("produtos").update({ estoque_minimo: 100000 }).eq("slug", "pisante-40x40"));

    await entrar(page, "/admin/estoque");
    await page.goto("/admin/estoque?filtro=baixo");
    const linha = page.getByTestId("linha-pisante-40x40").filter({ visible: true });
    await expect(linha).toBeVisible();
    await expect(linha.getByText("Estoque baixo")).toBeVisible();
  });
});

test.describe("admin — sugestão da betonada", () => {
  test.describe.configure({ mode: "serial" });
  const SUFIXO = Date.now();
  const TRACO = `Teste E2E Massa ${SUFIXO}`;
  const COLUNAS = "id, slug, traco_id, kg_massa_por_peca";
  let originais: Record<string, unknown>[] = [];

  test.beforeAll(async () => {
    const c = db();
    const { data: un } = await c.from("unidades_uso").select("id, nome").in("nome", ["Saco", "Balde"]);
    const id = (nome: string) => un!.find((u) => u.nome === nome)!.id;
    const { data: ins, error } = await c
      .from("insumos")
      .insert([
        { nome: `Teste E2E Cimento ${SUFIXO}`, unidade_compra: "saco", preco_compra: 38, unidade_uso_id: id("Saco"), fator_conversao: 1 },
        { nome: `Teste E2E Areia ${SUFIXO}`, unidade_compra: "m³", preco_compra: 100, unidade_uso_id: id("Balde"), fator_conversao: 55 },
      ])
      .select("id");
    if (error) throw error;
    const { data: traco, error: e2 } = await c
      .from("tracos")
      .insert({ nome: TRACO, rendimento_kg: 600, perda_percentual: 5, outros_custos: 15 })
      .select("id")
      .single();
    if (e2) throw e2;
    await c.from("traco_itens").insert(ins!.map((i) => ({ traco_id: traco.id, insumo_id: i.id, quantidade: 1 })));
    const { data: ps } = await c.from("produtos").select(COLUNAS).in("slug", ["pisante-40x40", "pisante-50x50"]);
    originais = ps!;
    await semErro(c.from("produtos").update({ traco_id: traco.id, kg_massa_por_peca: 20 }).eq("slug", "pisante-40x40"));
    await semErro(c.from("produtos").update({ traco_id: traco.id, kg_massa_por_peca: 25 }).eq("slug", "pisante-50x50"));
  });

  test.afterAll(async () => {
    const c = db();
    // Volta cada produto ao que era (o slug vai junto com o mesmo valor, sem efeito).
    for (const { id, ...resto } of originais) await semErro(c.from("produtos").update(resto).eq("id", id as string));
    const { data: tracos } = await c.from("tracos").select("id").like("nome", "Teste E2E%");
    const ids = (tracos ?? []).map((t) => t.id);
    if (ids.length) {
      await semErro(c.from("produtos").update({ traco_id: null }).in("traco_id", ids));
      await semErro(c.from("tracos").delete().in("id", ids));
    }
    await semErro(c.from("insumos").delete().like("nome", "Teste E2E%"));
  });

  test("sugere peças pela massa do traço", async ({ page }) => {
    await entrar(page, "/admin/estoque/producao");
    await page.getByRole("button", { name: "Pisante 40×40" }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Pisante 50×50" }).filter({ visible: true }).click();
    await expect(page.getByText(`Uma betonada da ${TRACO} rende cerca de 570 kg — sugerimos 14 Pisante 40×40 e 11 Pisante 50×50.`).filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" }).filter({ visible: true })).toHaveValue("1");
    await page.getByRole("button", { name: "Usar sugestão" }).filter({ visible: true }).click();
    await expect(page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" }).filter({ visible: true })).toHaveValue("14");
    await expect(page.getByRole("textbox", { name: "Quantidade de Pisante 50×50" }).filter({ visible: true })).toHaveValue("11");
    await expect(page.getByRole("button", { name: "Salvar produção" }).filter({ visible: true })).toContainText("+25 peças no estoque");

    await page.getByText("Mais detalhes (opcional)").filter({ visible: true }).click();
    await page.getByRole("textbox", { name: "Betonadas" }).filter({ visible: true }).fill("2");
    await expect(page.getByText(/2 betonadas da .* rendem cerca de 1\.140 kg — sugerimos 28 Pisante 40×40 e 22 Pisante 50×50\./).filter({ visible: true })).toBeVisible();
  });

  test("sem sugestão com traços diferentes", async ({ page }) => {
    await entrar(page, "/admin/estoque/producao");
    await page.getByRole("button", { name: "Pisante 40×40" }).filter({ visible: true }).click();
    await expect(page.getByRole("button", { name: "Usar sugestão" }).filter({ visible: true })).toBeVisible();
    await page.getByRole("button", { name: "Banco de jardim" }).filter({ visible: true }).click();
    await expect(page.getByRole("button", { name: "Usar sugestão" })).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Quantidade de Pisante 40×40" }).filter({ visible: true })).toHaveValue("1");
    await expect(page.getByRole("textbox", { name: "Quantidade de Banco de jardim" }).filter({ visible: true })).toHaveValue("1");
  });
});
