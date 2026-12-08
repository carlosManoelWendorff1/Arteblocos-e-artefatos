import "server-only";
import { redirect } from "next/navigation";
import { situacaoEquipe } from "./equipe";
import { createServerSupabase } from "./server";

export const AVISO_SEM_ACESSO = "Esta conta não tem acesso ao sistema. Peça para alguém da equipe liberar o seu acesso.";

export type UsuarioAtual = { id: string; email: string; nome: string };

/**
 * Garante que há alguém logado e que essa pessoa é da equipe; senão manda para /entrar.
 * Chame em toda página e Server Action do admin. (O banco também barra quem não é da equipe.)
 */
export async function exigirUsuario(volta = "/admin"): Promise<UsuarioAtual> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(`/entrar?volta=${encodeURIComponent(volta)}`);

  const situacao = await situacaoEquipe(supabase);
  // Falha do banco não é falta de acesso: mostra a tela de erro ("Tentar de novo") em vez de mandar embora.
  if (situacao === "erro") throw new Error("Não foi possível conferir o seu acesso agora. Tente de novo.");
  if (situacao === "fora") redirect("/entrar?aviso=sem-acesso");

  const { data: perfil } = await supabase.from("perfis").select("nome").eq("id", claims.sub).maybeSingle();
  const email = String(claims.email ?? "");
  return { id: claims.sub, email, nome: perfil?.nome || email.split("@")[0] };
}

/** Só aceita voltar para páginas do admin (evita redirecionar para sites externos). */
export function destinoSeguro(volta: unknown): string {
  return typeof volta === "string" && /^\/admin(\/[\w\-/]*)?$/.test(volta) ? volta : "/admin";
}
