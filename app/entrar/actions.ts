"use server";

import { redirect } from "next/navigation";
import { AVISO_SEM_ACESSO, destinoSeguro } from "@/lib/supabase/admin-guard";
import { situacaoEquipe } from "@/lib/supabase/equipe";
import { createServerSupabase } from "@/lib/supabase/server";

export type EstadoEntrar = { erro?: string };

export async function entrar(_prev: EstadoEntrar, fd: FormData): Promise<EstadoEntrar> {
  const email = String(fd.get("email") ?? "").trim();
  const senha = String(fd.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha e-mail e senha" };

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: "E-mail ou senha incorretos" };

  const situacao = await situacaoEquipe(supabase);
  if (situacao === "erro") return { erro: "Não foi possível entrar agora. Confira a internet e tente de novo." };
  if (situacao === "fora") {
    await supabase.auth.signOut();
    return { erro: AVISO_SEM_ACESSO };
  }
  redirect(destinoSeguro(fd.get("volta")));
}

export async function sair() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/entrar");
}
