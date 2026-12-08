import { describe, expect, it } from "vitest";
import { restaurarBanco } from "../../scripts/restaurar-banco.mjs";

/** Cliente Postgres de mentira: guarda os comandos e falha no que for pedido. */
function cliente({ vazio = false, falharEm }: { vazio?: boolean; falharEm?: RegExp } = {}) {
  const comandos: string[] = [];
  return {
    comandos,
    async query(sql: string) {
      comandos.push(sql.trim().split("\n")[0].slice(0, 40));
      if (falharEm?.test(sql)) throw new Error("falhou aqui");
      if (sql.includes("to_regclass")) return { rows: [{ existe: !vazio }] };
      if (sql.includes("pg_tables")) return { rows: [{ nome: "public.vendas" }] };
      if (sql.includes("count(*)")) return { rows: [{ n: 3 }] };
      return { rows: [] };
    },
  };
}
const arquivos = { schema: "create table public.vendas ();", dados: "insert into public.vendas default values;" };

describe("restaurarBanco", () => {
  it("estrutura, dados e contagem na mesma transação; commit por último", async () => {
    const c = cliente({ vazio: true });
    const r = await restaurarBanco(c, arquivos);
    expect(r).toEqual({ produtos: 3, vendas: 3, clientes: 3 });
    expect(c.comandos[0]).toBe("begin");
    expect(c.comandos.indexOf("create table public.vendas ();")).toBeGreaterThan(0);
    expect(c.comandos.at(-1)).toBe("commit");
  });

  it("projeto com as tabelas não roda o schema.sql", async () => {
    const c = cliente();
    await restaurarBanco(c, arquivos);
    expect(c.comandos).not.toContain("create table public.vendas ();");
  });

  it("falha na estrutura desfaz tudo (rollback) e avisa que nada mudou", async () => {
    const c = cliente({ vazio: true, falharEm: /create table/ });
    await expect(restaurarBanco(c, arquivos)).rejects.toThrow("nada foi alterado");
    expect(c.comandos.at(-1)).toBe("rollback");
    expect(c.comandos).not.toContain("commit");
  });

  it("falha na contagem também é antes do commit", async () => {
    const c = cliente({ falharEm: /count\(\*\)/ });
    await expect(restaurarBanco(c, arquivos)).rejects.toThrow("nada foi alterado");
    expect(c.comandos).not.toContain("commit");
  });

  it("falha no commit não diz que nada mudou", async () => {
    const c = cliente({ falharEm: /^commit/ });
    await expect(restaurarBanco(c, arquivos)).rejects.toThrow(/confira o banco/);
  });
});
