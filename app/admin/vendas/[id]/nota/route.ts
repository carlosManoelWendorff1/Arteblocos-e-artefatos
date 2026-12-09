import { NextResponse } from "next/server";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import { abrirNota } from "@/lib/vendas/nota";

/** Abre o PDF da nota com um link assinado novo a cada clique. */
export async function GET(_req: Request, { params }: RouteContext<"/admin/vendas/[id]/nota">) {
  const { id } = await params;
  await exigirUsuario(`/admin/vendas/${id}`);
  const nota = await abrirNota(await createServerSupabase(), id);
  if (nota.tipo === "erro") return new NextResponse("Não foi possível abrir a nota agora. Tente de novo em instantes.", { status: 503 });
  if (nota.tipo === "sem-nota") return new NextResponse("Esta venda não tem PDF da nota.", { status: 404 });
  return NextResponse.redirect(nota.url);
}
