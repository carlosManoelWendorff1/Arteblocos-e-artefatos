import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Banco } from "./banco";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Cliente com a sessão do usuário (cookies). Use em Server Components, Server Actions e Route Handlers. */
export async function createServerSupabase() {
  // Dados do admin são sempre por requisição: nunca pré-renderizar (evita o aviso de Date.now() no dev).
  await connection();
  const store = await cookies();
  return createServerClient<Banco>(url(), publishableKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) store.set(name, value, options);
        } catch {
          // Server Components não podem gravar cookies; o proxy renova a sessão.
        }
      },
    },
  });
}

/** Cliente de visitante (sem cookies), seguro para leituras públicas em cache. */
export function createPublicSupabase() {
  return createClient<Banco>(url(), publishableKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}
