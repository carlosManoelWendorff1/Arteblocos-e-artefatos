import { describe, expect, it } from "vitest";
// @ts-expect-error script em JS puro, sem tipos
import { conferirMigracoes } from "../../scripts/conferir-migracoes.mjs";

const BASE = ["20261208120000_fase1.sql", "20261212120000_acesso_equipe.sql"];

describe("conferirMigracoes", () => {
  it("migração nova depois da última da main passa e é listada", () => {
    const r = conferirMigracoes(BASE, [{ status: "A", arquivo: "20261213120000_vendas.sql" }]);
    expect(r).toEqual({ novas: ["20261213120000_vendas.sql"], erros: [] });
  });

  it("migração nova com data anterior à última da main é recusada", () => {
    const r = conferirMigracoes(BASE, [{ status: "A", arquivo: "20261210120000_antiga.sql" }]);
    expect(r.erros).toEqual([
      "20261210120000_antiga.sql é mais antiga que a última migração da main (20261212120000_acesso_equipe.sql). Renomeie com a data de hoje.",
    ]);
  });

  it("mexer numa migração que já está na main é recusado", () => {
    for (const status of ["M", "D", "R"]) {
      const r = conferirMigracoes(BASE, [{ status, arquivo: "20261208120000_fase1.sql" }]);
      expect(r.erros).toEqual([
        "20261208120000_fase1.sql já está na main (e talvez em produção). Não edite: crie uma migração nova.",
      ]);
    }
  });

  it("nome fora do padrão data_nome.sql é recusado", () => {
    const r = conferirMigracoes(BASE, [{ status: "A", arquivo: "nova.sql" }]);
    expect(r.erros).toEqual(["nova.sql: o nome precisa começar com a data, ex.: 20261213120000_o_que_faz.sql"]);
  });

  it("sem migração nova", () => {
    expect(conferirMigracoes(BASE, [])).toEqual({ novas: [], erros: [] });
  });
});
