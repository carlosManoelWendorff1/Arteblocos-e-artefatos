import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "./server";

export const AVISO_SEM_ACESSO = "Esta conta não tem acesso ao sistema. Peça para alguém da equipe liberar o seu acesso.";

export type UsuarioAtual = { id: string; email: string; nome: string; isAdmin: boolean };

/**
 * Garante que há alguém logado e que essa pessoa é da equipe; senão manda para /entrar.
 * Chame em toda página e Server Action do admin. (O banco também barra quem não é da equipe.)
 */
export async function exigirUsuario(volta = "/admin"): Promise<UsuarioAtual> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(`/entrar?volta=${encodeURIComponent(volta)}`);

  const { data: perfil } = await supabase.from("perfis").select("nome, is_admin, equipe").eq("id", claims.sub).maybeSingle();
  if (!perfil?.equipe) redirect("/entrar?aviso=sem-acesso");

  return {
    id: claims.sub,
    email: String(claims.email ?? ""),
    nome: perfil.nome || String(claims.email ?? "").split("@")[0],
    isAdmin: perfil.is_admin,
  };
}

/** Só aceita voltar para páginas do admin (evita redirecionar para sites externos). */
export function destinoSeguro(volta: unknown): string {
  return typeof volta === "string" && /^\/admin(\/[\w\-/]*)?$/.test(volta) ? volta : "/admin";
}
