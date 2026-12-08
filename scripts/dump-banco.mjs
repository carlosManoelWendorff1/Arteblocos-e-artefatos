// Copia o banco de SUPABASE_DB_URL para <pasta>/schema.sql (estrutura) e <pasta>/dados.sql (dados do app).
// Uso: node scripts/dump-banco.mjs <pasta>   (no GitHub Actions as variáveis já vêm do ambiente)
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { urlBanco } from "./url-banco.mjs";

const pasta = process.argv[2];
if (!pasta) throw new Error("Uso: node scripts/dump-banco.mjs <pasta>");
mkdirSync(pasta, { recursive: true });
const url = urlBanco(process.env.SUPABASE_DB_URL);

function dump(extra, arquivo) {
  const args = ["supabase", "db", "dump", `--remote=${url}`, "-f", path.join(pasta, arquivo), ...extra];
  const r = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

dump([], "schema.sql");
// Só o schema public (vendas, clientes, produtos…), com INSERTs: dá para restaurar com um cliente Postgres simples.
dump(["--data-only", "--schema", "public"], "dados.sql");
console.log(`Banco copiado para ${pasta}`);
