// Restaura um backup (pasta já descompactada) no banco e nos arquivos do Supabase.
// Uso: node scripts/restaurar-backup.mjs <pasta-do-backup> [--prod]
//   sem --prod: usa .env.local (projeto de desenvolvimento)
//   com --prod: usa .env.production.local e pede para digitar RESTAURAR
// ATENÇÃO: apaga os dados atuais das tabelas do app antes de pôr os do backup.
import { config } from "dotenv";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import pg from "pg";
import { urlBanco } from "./url-banco.mjs";

const pasta = process.argv[2];
const prod = process.argv.includes("--prod");
if (!pasta || !existsSync(path.join(pasta, "dados.sql"))) {
  throw new Error("Uso: node scripts/restaurar-backup.mjs <pasta-do-backup> [--prod]  (a pasta precisa ter dados.sql)");
}
config({ path: prod ? ".env.production.local" : ".env.local", quiet: true });

const alvo = prod ? "PRODUÇÃO" : "desenvolvimento";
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

const cliente = new pg.Client({ connectionString: urlBanco(process.env.SUPABASE_DB_URL), ssl: { rejectUnauthorized: false } });
await cliente.connect();
try {
  // 1. Estrutura: só quando o projeto está vazio. Num projeto que já tem as tabelas, as migrações já cuidaram disso.
  const { rows } = await cliente.query("select to_regclass('public.vendas') is not null as existe");
  if (!rows[0].existe) {
    console.log("Projeto vazio: criando as tabelas a partir de schema.sql…");
    await cliente.query(readFileSync(path.join(pasta, "schema.sql"), "utf8"));
  }

  // 2. Dados: tudo numa transação. Se algo falhar, nada muda.
  console.log("Restaurando os dados…");
  await cliente.query("begin");
  // Desliga as checagens de chave estrangeira durante a carga (a ordem das tabelas no arquivo não importa).
  await cliente.query("set local session_replication_role = replica");
  const { rows: tabelas } = await cliente.query(
    "select format('%I.%I', schemaname, tablename) as nome from pg_tables where schemaname = 'public'",
  );
  if (tabelas.length) await cliente.query(`truncate ${tabelas.map((t) => t.nome).join(", ")} cascade`);
  await cliente.query(readFileSync(path.join(pasta, "dados.sql"), "utf8"));
  await cliente.query("commit");

  const contar = async (t) => (await cliente.query(`select count(*)::int as n from public.${t}`)).rows[0].n;
  console.log(`Produtos: ${await contar("produtos")} · Vendas: ${await contar("vendas")} · Clientes: ${await contar("clientes")}`);
} catch (erro) {
  await cliente.query("rollback").catch(() => {});
  console.error("A restauração falhou e nada foi alterado no banco:", erro.message);
  process.exit(1);
} finally {
  await cliente.end();
}

// 3. Arquivos (fotos e PDFs das notas).
console.log("Enviando os arquivos de volta…");
const r = spawnSync(process.execPath, ["scripts/backup-storage.mjs", path.join(pasta, "storage"), "--restaurar"], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log("Pronto! Backup restaurado.");
