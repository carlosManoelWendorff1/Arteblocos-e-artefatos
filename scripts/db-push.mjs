// Aplica as migrações (e opcionalmente o seed) no banco de SUPABASE_DB_URL.
// Codifica a senha da URL, que pode conter caracteres como "@".
import { config } from "dotenv";
import { spawnSync } from "node:child_process";
import { urlBanco } from "./url-banco.mjs";

config({ path: process.argv.includes("--prod") ? ".env.production.local" : ".env.local", quiet: true });
const url = urlBanco(process.env.SUPABASE_DB_URL);

// --include-all: branches publicadas fora de ordem (ex.: textos do site antes da fase 3) não travam o push.
const args = ["supabase", "db", "push", `--remote=${url}`, "--yes", "--include-all"];
if (process.argv.includes("--seed")) args.push("--include-seed");
if (process.argv.includes("--dry-run")) args.push("--dry-run");
const r = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
process.exit(r.status ?? 1);
