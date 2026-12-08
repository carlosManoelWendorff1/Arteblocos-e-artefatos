import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";

/**
 * Chamado todo dia pela Vercel Cron (vercel.json). Faz uma leitura mínima no banco
 * para o projeto grátis do Supabase não ser pausado por inatividade.
 */
export async function GET(request: Request) {
  if (!autorizado(request.headers.get("authorization"))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await db.from("config_empresa").select("id").limit(1);
  if (error) {
    console.error("keepalive: falha ao ler o banco", error.message);
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true });
}

function autorizado(header: string | null): boolean {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) {
    // Sem o segredo, a Vercel Cron recebe 401 todo dia e o Supabase grátis acaba pausado.
    console.error("keepalive: CRON_SECRET não configurado na Vercel; o banco não está sendo mantido acordado");
    return false;
  }
  if (!header) return false;
  const esperado = Buffer.from(`Bearer ${segredo}`);
  const recebido = Buffer.from(header);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}
