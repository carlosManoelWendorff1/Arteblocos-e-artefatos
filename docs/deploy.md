# Publicação automática (GitHub Actions → Vercel)

A cada `git push` na `main`, o GitHub roda `.github/workflows/ci.yml`:

1. **Verificar:** lint, checagem de tipos, testes unitários e `next build`.
2. **Testes de banco e navegador:** testes de RLS e Playwright contra o Supabase de **desenvolvimento**.
3. **Publicar** (só na `main`, só se 1 e 2 passarem):
   - faz o build com as variáveis de produção da Vercel (se falhar, nada muda em produção);
   - aplica as migrações novas no Supabase de **produção**;
   - publica o build.

Em pull requests rodam os passos 1 e 2 e mais a conferência das migrações
(`scripts/conferir-migracoes.mjs`): o resumo do job lista as migrações que vão rodar em produção
depois do merge, e o job falha se alguém editou uma migração que já está na `main` ou criou uma
com data anterior à última.

## Regras para migrações

- **Nunca edite uma migração que já está na `main`.** Ela pode já ter rodado em produção; a
  mudança nunca chegaria lá. Crie uma migração nova.
- **Cada migração precisa funcionar com o código anterior.** Entre aplicar o banco e publicar o
  código novo passam alguns segundos (e, se a publicação falhar, mais tempo) em que o site antigo
  roda com o banco novo. Na prática: só *acrescente* (coluna nova com valor padrão, tabela nova,
  função nova com parâmetro opcional). Para remover ou renomear algo, faça em dois PRs: o
  primeiro para de usar, o segundo remove.
- O `next build` lê o banco de produção **antes** da migração rodar. Se uma página gerada no build
  precisar de uma coluna nova, publique a migração num PR antes do código que usa. A integração Git da própria Vercel fica desligada (`vercel.json` → `git.deploymentEnabled: false`), para não publicar sem passar nos testes.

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

## Domínio próprio e Google

O endereço do site (links canônicos, sitemap, imagem de compartilhamento) vem de `lib/seo.ts`.
Hoje é `https://arteblocos-e-artefatos.vercel.app`. Quando o domínio for comprado:

1. Ligue o domínio no projeto da Vercel.
2. Em Vercel → Settings → Environment Variables (Production), crie `NEXT_PUBLIC_SITE_URL` com o
   endereço novo, por exemplo `https://www.arteblocos.com.br` (sem barra no fim).
3. No [Google Search Console](https://search.google.com/search-console), adicione o site pelo método
   "Tag HTML", copie só o código do `content` e crie `GOOGLE_SITE_VERIFICATION` na Vercel (Production).
4. Publique de novo (merge na `main` ou "Re-run" do último `publicar`), confirme no Search Console e
   envie o sitemap: `https://SEU-DOMINIO/sitemap.xml`.

## Publicar à mão (emergência)

```
node scripts/db-push.mjs --prod
npx vercel deploy --prod --yes
```
