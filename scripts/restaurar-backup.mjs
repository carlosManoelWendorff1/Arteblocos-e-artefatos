// Restaura um backup (pasta já descompactada) no banco e nos arquivos do Supabase.
// Uso: node scripts/restaurar-backup.mjs <pasta-do-backup> [--prod | --local]
//   sem opção: usa .env.local (projeto de desenvolvimento)
//   --prod: usa .env.production.local e pede para digitar RESTAURAR
//   --local: Supabase local ("npx supabase start"), para treinar a restauração sem risco
// ATENÇÃO: apaga os dados atuais das tabelas do app antes de pôr os do backup.
import { config } from "dotenv";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import pg from "pg";
import { restaurarBanco } from "./restaurar-banco.mjs";
import { urlBanco } from "./url-banco.mjs";

const pasta = process.argv[2];
const prod = process.argv.includes("--prod");
const local = process.argv.includes("--local");
if (!pasta || !existsSync(path.join(pasta, "dados.sql"))) {
  throw new Error("Uso: node scripts/restaurar-backup.mjs <pasta-do-backup> [--prod | --local]  (a pasta precisa ter dados.sql)");
}
if (prod && local) throw new Error("Escolha --prod ou --local, não os dois.");
if (local) {
  process.env.SUPABASE_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
} else {
  config({ path: prod ? ".env.production.local" : ".env.local", quiet: true });
}

const alvo = prod ? "PRODUÇÃO" : local ? "Supabase local" : "desenvolvimento";
console.log(`Vai restaurar o backup de "${pasta}" no projeto de ${alvo}.`);
console.log("Os dados atuais das tabelas do app (vendas, clientes, produtos…) serão substituídos pelos do backup.");
if (prod) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const resposta = await rl.question("Para continuar, digite RESTAURAR: ");
  rl.close();
  if (resposta.trim() !== "RESTAURAR") {
    console.log("Cancelado. Nada foi alterado.");
    process.exit(1);
  }
}

const cliente = new pg.Client({
  connectionString: local ? process.env.SUPABASE_DB_URL : urlBanco(process.env.SUPABASE_DB_URL),
  ssl: local ? false : { rejectUnauthorized: false },
});
await cliente.connect();
try {
  console.log("Restaurando o banco (estrutura se precisar, dados e conferência numa transação só)…");
  const schemaSql = path.join(pasta, "schema.sql");
  const n = await restaurarBanco(cliente, {
    schema: existsSync(schemaSql) ? readFileSync(schemaSql, "utf8") : "",
    dados: readFileSync(path.join(pasta, "dados.sql"), "utf8"),
  });
  console.log(`Produtos: ${n.produtos} · Vendas: ${n.vendas} · Clientes: ${n.clientes}`);
} catch (erro) {
  console.error(erro.message);
  process.exit(1);
} finally {
  await cliente.end();
}

// 3. Arquivos (fotos e PDFs das notas).
console.log("Enviando os arquivos de volta…");
const r = spawnSync(process.execPath, ["scripts/backup-storage.mjs", path.join(pasta, "storage"), "--restaurar"], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log("Pronto! Backup restaurado.");
