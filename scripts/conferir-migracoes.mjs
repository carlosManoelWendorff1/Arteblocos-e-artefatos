// Confere, num pull request, as migrações que vão rodar em produção depois do merge:
// - lista as novas (aparece no resumo do job no GitHub);
// - recusa editar/apagar/renomear uma migração que já está na main (ela pode já ter rodado em produção);
// - recusa migração nova com data anterior à última da main (rodaria fora de ordem).
// Uso: node scripts/conferir-migracoes.mjs [ref-da-base]   (padrão: origin/main)
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

const PASTA = "supabase/migrations";
const NOME = /^\d{14}_[\w-]+\.sql$/;

/**
 * @param {string[]} base nomes das migrações que já estão na main
 * @param {{ status: string; arquivo: string }[]} mudancas status do `git diff --name-status` (A, M, D, R...)
 */
export function conferirMigracoes(base, mudancas) {
  const ultima = [...base].sort().at(-1);
  const novas = [];
  const erros = [];
  for (const { status, arquivo } of mudancas) {
    if (base.includes(arquivo) || status[0] !== "A") {
      erros.push(`${arquivo} já está na main (e talvez em produção). Não edite: crie uma migração nova.`);
    } else if (!NOME.test(arquivo)) {
      erros.push(`${arquivo}: o nome precisa começar com a data, ex.: 20261213120000_o_que_faz.sql`);
    } else if (ultima && arquivo < ultima) {
      erros.push(`${arquivo} é mais antiga que a última migração da main (${ultima}). Renomeie com a data de hoje.`);
    } else {
      novas.push(arquivo);
    }
  }
  return { novas: novas.sort(), erros };
}

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function principal() {
  const ref = process.argv[2] ?? "origin/main";
  const base = git("ls-tree", "--name-only", `${ref}:${PASTA}`).split("\n").filter(Boolean);
  const mudancas = git("diff", "--name-status", `${ref}...HEAD`, "--", PASTA)
    .split("\n")
    .filter(Boolean)
    .map((linha) => {
      const [status, antes] = linha.split("\t");
      // Renomear conta como mexer na antiga.
      return { status, arquivo: basename(antes) };
    });
  const { novas, erros } = conferirMigracoes(base, mudancas);

  const resumo = novas.length
    ? `### Migrações que vão rodar em produção depois do merge\n\n${novas.map((n) => `- \`${n}\``).join("\n")}\n`
    : "### Nenhuma migração nova neste PR\n";
  console.log(resumo);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo);
  for (const e of erros) console.log(`::error::${e}`);
  process.exit(erros.length ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
