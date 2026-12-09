import { createBrowserClient } from "@supabase/ssr";
import type { Banco } from "./banco";

export function createBrowserSupabase() {
  return createBrowserClient<Banco>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
