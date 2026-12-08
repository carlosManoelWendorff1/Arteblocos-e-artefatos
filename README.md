# arteblocos e artefatos

Site com catálogo e sistema de gestão (produtos, vendas, estoque) da arteblocos e artefatos — Jaraguá do Sul/SC.

- **Site:** https://arteblocos-e-artefatos.vercel.app
- **Stack:** Next.js 16 · Supabase (Postgres, Auth, Storage) · Tailwind · Vercel
- **Especificação:** `docs/superpowers/specs/` · **Planos:** `docs/superpowers/plans/`

## Desenvolvimento

1. Copie `.env.example` para `.env.local` e preencha com o projeto Supabase de **desenvolvimento**.
2. `npm install` e `npm run dev`.

Testes: `npm test` (unitários) · `npm run test:rls` (regras de acesso no banco dev) · `npm run test:e2e` (navegador).

Banco: migrações em `supabase/migrations`, aplicadas com `node scripts/db-push.mjs` (dev) ou `--prod`.

## Publicação

Automática pelo GitHub Actions a cada push na `main`, se tudo passar. Veja `docs/deploy.md`.
