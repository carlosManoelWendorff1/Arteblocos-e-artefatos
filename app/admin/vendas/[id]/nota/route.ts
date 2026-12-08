import { NextResponse } from "next/server";
import { linkNotaPdf } from "../../actions";

/** Abre o PDF da nota com um link assinado novo a cada clique. */
export async function GET(_req: Request, { params }: RouteContext<"/admin/vendas/[id]/nota">) {
  const { id } = await params;
  const url = await linkNotaPdf(id);
  if (!url) return new NextResponse("Nota não encontrada", { status: 404 });
  return NextResponse.redirect(url);
}
