# Publicação automática (GitHub Actions → Vercel)

A cada `git push` na `main`, o GitHub roda `.github/workflows/ci.yml`:

1. **Verificar:** lint, checagem de tipos, testes unitários e `next build`.
2. **Testes de banco e navegador:** testes de RLS e Playwright contra o Supabase de **desenvolvimento**.
3. **Publicar** (só na `main`, só se 1 e 2 passarem):
   - aplica as migrações novas no Supabase de **produção**;
   - faz o build com as variáveis de produção da Vercel;
   - publica.

Em pull requests rodam só os passos 1 e 2. A integração Git da própria Vercel fica desligada (`vercel.json` → `git.deploymentEnabled: false`), para não publicar sem passar nos testes.

## Configuração (uma vez)

1. Criar um repositório **privado** no GitHub e enviar o código (`git remote add origin …` e `git push -u origin main`).
2. Criar o ambiente `producao` em *Settings → Environments*. Opcional: marcar "Required reviewers" para aprovar cada publicação.
3. Criar um token da Vercel em https://vercel.com/account/tokens, com escopo no time do projeto.
4. Cadastrar os *secrets* em *Settings → Secrets and variables → Actions*:

| Secret | De onde vem |
|---|---|
| `DEV_SUPABASE_URL` | `.env.local` → `NEXT_PUBLIC_SUPABASE_URL` |
| `DEV_SUPABASE_PUBLISHABLE_KEY` | `.env.local` → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| `DEV_SUPABASE_SECRET_KEY` | `.env.local` → `SUPABASE_SECRET_KEY` |
| `E2E_EMAIL`, `E2E_SENHA` | `.env.local` (usuário de teste do projeto **dev**) |
| `PROD_SUPABASE_DB_URL` | Supabase de produção → *Connect* → **Session pooler** (não o endereço direto: ele só funciona por IPv6, e o GitHub não tem IPv6) |
| `VERCEL_TOKEN` | o token do passo 3 |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | `.vercel/project.json` (`orgId` e `projectId`) |

## Publicar à mão (emergência)

```
node scripts/db-push.mjs --prod
npx vercel deploy --prod --yes
```
