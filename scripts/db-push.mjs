// Aplica as migrações (e opcionalmente o seed) no banco de SUPABASE_DB_URL.
// Codifica a senha da URL, que pode conter caracteres como "@".
import { config } from "dotenv";
import { spawnSync } from "node:child_process";

config({ path: process.argv.includes("--prod") ? ".env.production.local" : ".env.local", quiet: true });
const bruta = process.env.SUPABASE_DB_URL;
if (!bruta) throw new Error("SUPABASE_DB_URL não definida");

const m = bruta.match(/^(postgres(?:ql)?:\/\/)([^:]+):(.*)@([^@]+)$/);
if (!m) throw new Error("SUPABASE_DB_URL em formato inesperado");
const [, esquema, usuario, senha, resto] = m;
const url = `${esquema}${usuario}:${encodeURIComponent(decodeURIComponent(senha))}@${resto}`;

const args = ["supabase", "db", "push", `--remote=${url}`, "--yes"];
if (process.argv.includes("--seed")) args.push("--include-seed");
if (process.argv.includes("--dry-run")) args.push("--dry-run");
const r = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
process.exit(r.status ?? 1);
