import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "./server";

export type UsuarioAtual = { id: string; email: string; nome: string; isAdmin: boolean };

/** Garante que há alguém logado; senão manda para /entrar. Chame em toda página e Server Action do admin. */
export async function exigirUsuario(volta = "/admin"): Promise<UsuarioAtual> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(`/entrar?volta=${encodeURIComponent(volta)}`);

  const { data: perfil } = await supabase.from("perfis").select("nome, is_admin").eq("id", claims.sub).maybeSingle();
  return {
    id: claims.sub,
    email: String(claims.email ?? ""),
    nome: perfil?.nome ?? String(claims.email ?? "").split("@")[0],
    isAdmin: perfil?.is_admin ?? false,
  };
}

/** Só aceita voltar para páginas do admin (evita redirecionar para sites externos). */
export function destinoSeguro(volta: unknown): string {
  return typeof volta === "string" && /^\/admin(\/[\w\-/]*)?$/.test(volta) ? volta : "/admin";
}
