import { expect, type Page, test } from "@playwright/test";
import { entrar } from "./ajuda";

/** Guarda as violações de CSP que o navegador relatar na página. */
async function vigiarCsp(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
}
const violacoes = (page: Page) => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);

test.describe("cabeçalhos de segurança", () => {
  for (const caminho of ["/", "/entrar", "/admin"]) {
    test(`${caminho} não pode ser embutido em outro site e não deixa o navegador adivinhar tipos`, async ({ request }) => {
      const r = await request.get(caminho, { maxRedirects: 0 });
      const h = r.headers();
      expect(h["x-frame-options"]).toBe("DENY");
      expect(h["x-content-type-options"]).toBe("nosniff");
      expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      const csp = h["content-security-policy"] ?? "";
      for (const regra of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
        expect(csp).toContain(regra);
      }
    });
  }

  test("as páginas do site e do admin carregam sem nada bloqueado pela CSP", async ({ page }) => {
    await vigiarCsp(page);
    for (const caminho of ["/", "/catalogo", "/produtos/pisante-40x40", "/contato"]) {
      await page.goto(caminho);
      await page.waitForLoadState("networkidle");
      expect(await violacoes(page), caminho).toEqual([]);
    }
    await entrar(page);
    for (const caminho of ["/admin", "/admin/produtos", "/admin/vendas/nova", "/admin/site"]) {
      await page.goto(caminho);
      await page.waitForLoadState("networkidle");
      expect(await violacoes(page), caminho).toEqual([]);
    }
  });
});
