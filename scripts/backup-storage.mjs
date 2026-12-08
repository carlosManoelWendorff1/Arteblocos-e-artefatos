// Baixa (ou, com --restaurar, envia de volta) todos os arquivos dos buckets do Supabase.
// Uso: node scripts/backup-storage.mjs <pasta> [--restaurar]
// Precisa de NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente.
import { createClient } from "@supabase/supabase-js";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

export const BUCKETS = ["fotos-produtos", "notas"];
const TIPOS = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".pdf": "application/pdf" };

const pasta = process.argv[2];
if (!pasta) throw new Error("Uso: node scripts/backup-storage.mjs <pasta> [--restaurar]");
const restaurar = process.argv.includes("--restaurar");
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: chave } = process.env;
if (!url || !chave) throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY");
const db = createClient(url, chave, { auth: { persistSession: false } });

/** Lista todos os arquivos de um bucket, entrando nas pastas. */
async function listar(bucket, prefixo = "") {
  const arquivos = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(prefixo, { limit: 1000, offset });
    if (error) throw new Error(`Não foi possível listar ${bucket}/${prefixo}: ${error.message}`);
    for (const item of data) {
      const caminho = prefixo ? `${prefixo}/${item.name}` : item.name;
      if (item.id === null) arquivos.push(...(await listar(bucket, caminho))); // pasta
      else arquivos.push(caminho);
    }
    if (data.length < 1000) return arquivos;
  }
}

function arquivosLocais(dir, base = dir) {
  if (!statSync(dir, { throwIfNoEntry: false })) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? arquivosLocais(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join("/")],
  );
}

let total = 0;
for (const bucket of BUCKETS) {
  const dirBucket = path.join(pasta, bucket);
  if (restaurar) {
    for (const caminho of arquivosLocais(dirBucket)) {
      const tipo = TIPOS[path.extname(caminho).toLowerCase()] ?? "application/octet-stream";
      const { error } = await db.storage.from(bucket).upload(caminho, readFileSync(path.join(dirBucket, caminho)), { contentType: tipo, upsert: true });
      if (error) throw new Error(`Falhou ao enviar ${bucket}/${caminho}: ${error.message}`);
      total++;
    }
  } else {
    for (const caminho of await listar(bucket)) {
      const { data, error } = await db.storage.from(bucket).download(caminho);
      if (error) throw new Error(`Falhou ao baixar ${bucket}/${caminho}: ${error.message}`);
      const destino = path.join(dirBucket, ...caminho.split("/"));
      mkdirSync(path.dirname(destino), { recursive: true });
      writeFileSync(destino, Buffer.from(await data.arrayBuffer()));
      total++;
    }
  }
}
console.log(`${restaurar ? "Enviados" : "Baixados"}: ${total} arquivos`);
