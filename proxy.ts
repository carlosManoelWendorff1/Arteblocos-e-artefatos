import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  // Endereço antigo do filtro (/catalogo?categoria=x) → página própria da categoria, sem perder links já enviados.
  if (request.nextUrl.pathname === "/catalogo") {
    const categoria = request.nextUrl.searchParams.get("categoria");
    if (!categoria) return NextResponse.next();
    const destino = request.nextUrl.clone();
    destino.pathname = `/catalogo/${encodeURIComponent(categoria)}`;
    destino.search = "";
    return NextResponse.redirect(destino, 308);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista, headers) => {
          for (const { name, value } of lista) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of lista) response.cookies.set(name, value, options);
          for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
        },
      },
    },
  );

  // Renova a sessão e confere a assinatura do token.
  const { data } = await supabase.auth.getClaims();

  // Downloads (planilha, PDF da nota) respondem 401 em vez de mandar para a tela de entrar.
  if (!data?.claims && (request.nextUrl.pathname === "/admin/exportar" || request.nextUrl.pathname.endsWith("/nota"))) {
    return new NextResponse("Entre no sistema para baixar este arquivo.", { status: 401 });
  }
  if (!data?.claims && request.nextUrl.pathname.startsWith("/admin")) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.search = `?volta=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(destino);
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/catalogo"],
};
