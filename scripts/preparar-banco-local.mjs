// Prepara o Supabase LOCAL (supabase start) para os testes: cria o usuário de teste da equipe.
// Só roda contra 127.0.0.1/localhost: nunca toca no banco de desenvolvimento nem no de produção.
// Variáveis: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, E2E_EMAIL, E2E_SENHA.
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: chave, E2E_EMAIL: email, E2E_SENHA: senha } = process.env;
for (const [nome, v] of Object.entries({ NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: chave, E2E_EMAIL: email, E2E_SENHA: senha })) {
  if (!v) throw new Error(`Falta a variável ${nome}`);
}
const host = new URL(url).hostname;
if (host !== "127.0.0.1" && host !== "localhost") {
  throw new Error(`Recusado: ${host} não é o Supabase local. Este script só prepara o banco de "supabase start".`);
}

const db = createClient(url, chave, { auth: { persistSession: false } });
const { data: criado, error } = await db.auth.admin.createUser({ email, password: senha, email_confirm: true });
let id = criado?.user?.id;
if (error) {
  if (!/already|registered|exists/i.test(error.message)) throw error;
  const { data } = await db.auth.admin.listUsers();
  id = data.users.find((u) => u.email === email)?.id;
}
if (!id) throw new Error("Não encontrei o usuário de teste depois de criar");

// O gatilho ao_criar_usuario cria o perfil; a equipe é marcada à mão (como em docs/usuarios.md).
const { error: e2 } = await db.from("perfis").upsert({ id, nome: "Teste E2E", equipe: true });
if (e2) throw e2;
console.log("Banco local pronto: usuário de teste na equipe.");
