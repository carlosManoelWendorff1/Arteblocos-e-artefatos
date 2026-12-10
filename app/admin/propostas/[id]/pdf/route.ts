import { NextResponse } from "next/server";
import { buscarEmpresa } from "@/lib/data/consultas-catalogo";
import { buscarPadroesProposta, buscarProposta } from "@/lib/data/propostas";
import { logErro } from "@/lib/log";
import { gerarPdfProposta } from "@/lib/propostas/pdf";
import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";

/** Gera o PDF da proposta na hora, sempre com os dados atuais. */
export async function GET(_req: Request, { params }: RouteContext<"/admin/propostas/[id]/pdf">) {
  const { id } = await params;
  await exigirUsuario(`/admin/propostas/${id}`);
  const db = await createServerSupabase();
  try {
    const [proposta, empresa, textos] = await Promise.all([buscarProposta(db, id), buscarEmpresa(db), buscarPadroesProposta(db)]);
    if (!proposta) return new NextResponse("Proposta não encontrada.", { status: 404 });
    const pdf = await gerarPdfProposta(proposta, empresa, textos);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="proposta-${proposta.numero}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    logErro("propostas.pdf", e);
    return new NextResponse("Não foi possível gerar o PDF agora. Tente de novo em instantes.", { status: 503 });
  }
}
