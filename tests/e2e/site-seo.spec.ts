import { expect, type Page, test } from "@playwright/test";
import { esperarNaoEncontrada } from "./ajuda";

const jsonLd = async (page: Page) => (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");

test.describe("SEO do site", () => {
  test("robots.txt bloqueia o admin e aponta o sitemap", async ({ request }) => {
    const r = await request.get("/robots.txt");
    expect(r.status()).toBe(200);
    const texto = await r.text();
    expect(texto).toContain("Disallow: /admin");
    expect(texto).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
  });

  test("sitemap lista páginas, categorias e produtos visíveis", async ({ request }) => {
    const r = await request.get("/sitemap.xml");
    expect(r.status()).toBe(200);
    const xml = await r.text();
    for (const caminho of ["/catalogo</loc>", "/sobre</loc>", "/contato</loc>", "/catalogo/pisantes</loc>", "/produtos/pisante-40x40</loc>"]) {
      expect(xml).toContain(caminho);
    }
    expect(xml).not.toContain("produto-oculto-seed");
    expect(xml).not.toContain("/admin");
  });

  test("início tem endereço oficial e os dados da empresa", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/opengraph-image/);
    const ld = await jsonLd(page);
    expect(ld).toContain('"HomeAndConstructionBusiness"');
    expect(ld).toContain('"addressLocality":"Jaraguá do Sul"');
  });

  test("produto tem caminho de navegação e título com o que se busca", async ({ page }) => {
    await page.goto("/produtos/pisante-40x40");
    await expect(page).toHaveTitle(/Pisante 40×40 de cimento/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/produtos\/pisante-40x40$/);
    const trilha = page.getByRole("navigation", { name: "Você está em" });
    await expect(trilha.getByRole("link", { name: "Pisantes" })).toHaveAttribute("href", "/catalogo/pisantes");
    expect(await jsonLd(page)).toContain('"BreadcrumbList"');
    // Sem foto, usa a imagem padrão do site — nunca fica sem imagem no WhatsApp.
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/opengraph-image/);
  });

  test("categoria tem página própria e o endereço antigo redireciona", async ({ page }) => {
    await page.goto("/catalogo?categoria=capas-de-muro");
    await expect(page).toHaveURL(/\/catalogo\/capas-de-muro$/);
    await expect(page.getByRole("heading", { level: 1, name: "Capas de muro" })).toBeVisible();
    await expect(page).toHaveTitle(/Capas de muro de cimento/);
    await expect(page.getByTestId("card-produto").filter({ visible: true })).toHaveCount(3);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/catalogo\/capas-de-muro$/);
  });

  test("categoria inexistente dá 404", async ({ page }) => {
    const r = await page.goto("/catalogo/nao-existe");
    await esperarNaoEncontrada(page, r);
  });

  test("página inexistente mostra 404 do site, com menu", async ({ page }) => {
    const r = await page.goto("/pagina-que-nao-existe");
    expect(r?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: /início/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver catálogo" })).toBeVisible();
  });

  test("favicon e imagem de compartilhamento existem", async ({ request }) => {
    expect((await request.get("/favicon.ico")).status()).toBe(200);
    const og = await request.get("/opengraph-image");
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"]).toContain("image/png");
  });

  test("app do site abre o site; app do admin abre o admin", async ({ request }) => {
    const site = await (await request.get("/manifest.webmanifest")).json();
    expect(site.start_url).toBe("/");
    const admin = await (await request.get("/manifest-admin.webmanifest")).json();
    expect(admin.start_url).toBe("/admin");
  });
});
