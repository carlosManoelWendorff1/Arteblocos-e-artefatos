import type { NextConfig } from "next";

// Nos testes (CI e "supabase start"), as fotos vêm do Supabase local em http://127.0.0.1:54321.
// Só nesse caso o Next pode otimizar imagens de IP local; em produção o endereço é *.supabase.co.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const supabaseLocal = supabase !== null && ["127.0.0.1", "localhost"].includes(supabase.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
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
