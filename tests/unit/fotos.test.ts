import { describe, expect, it } from "vitest";
import { escolherFotoPrincipal, ordenarFotos } from "@/lib/data/consultas-catalogo";
import type { FotoProduto } from "@/lib/types";

const foto = (id: string, tipo: FotoProduto["tipo"], ordem: number): FotoProduto => ({
  id, produto_id: "p", caminho: `p/${id}.webp`, tipo, ordem, largura: null, altura: null,
});

describe("ordem das fotos", () => {
  it("estúdio, ambiente, medidas e, dentro do tipo, pela ordem", () => {
    const fotos = [foto("m", "medidas", 0), foto("a2", "ambiente", 2), foto("e1", "estudio", 1), foto("a1", "ambiente", 0), foto("e0", "estudio", 0)];
    expect(ordenarFotos(fotos).map((f) => f.id)).toEqual(["e0", "e1", "a1", "a2", "m"]);
  });

  it("a principal é a primeira de estúdio", () => {
    expect(escolherFotoPrincipal([foto("a", "ambiente", 0), foto("e", "estudio", 3)])?.id).toBe("e");
  });

  it("sem estúdio, usa a primeira que houver", () => {
    expect(escolherFotoPrincipal([foto("m", "medidas", 0), foto("a", "ambiente", 5)])?.id).toBe("a");
  });

  it("sem fotos, devolve null", () => {
    expect(escolherFotoPrincipal([])).toBeNull();
  });
});
