import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErroAdmin from "@/app/admin/error";

describe("tela de erro do admin", () => {
  it("fala português, oferece tentar de novo e volta ao início do admin", () => {
    const html = renderToStaticMarkup(<ErroAdmin error={new Error("x")} retry={() => {}} />);
    expect(html).toContain("Algo deu errado");
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('href="/admin"');
  });
});
