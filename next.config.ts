import type { NextConfig } from "next";

// Nos testes (CI e "supabase start"), as fotos vêm do Supabase local em http://127.0.0.1:54321.
// Só nesse caso o Next pode otimizar imagens de IP local; em produção o endereço é *.supabase.co.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const supabaseLocal = supabase !== null && ["127.0.0.1", "localhost"].includes(supabase.hostname);

// CSP sem nonce: o site usa páginas estáticas (cacheComponents), e nonce obrigaria tudo a ser
// dinâmico. Por isso os scripts inline do Next seguem liberados; o resto fica travado.
// O navegador só conversa com o próprio site e com o Supabase (envio de fotos e PDFs).
const origemSupabase = supabase ? supabase.origin : "https://*.supabase.co";
const emDesenvolvimento = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${emDesenvolvimento ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${origemSupabase}`,
  "font-src 'self'",
  `connect-src 'self' ${origemSupabase}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const cabecalhosDeSeguranca = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // O PDF da proposta lê o logo do disco: garante que o arquivo vá junto para a função.
  outputFileTracingIncludes: { "/admin/propostas/*/pdf": ["./public/brand/logo-verde.png"] },
  async headers() {
    return [{ source: "/:path*", headers: cabecalhosDeSeguranca }];
  },
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(supabaseLocal
        ? [{ protocol: "http" as const, hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/**" }]
        : []),
    ],
    dangerouslyAllowLocalIP: supabaseLocal,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
