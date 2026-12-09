# Backups

## O que é copiado e onde fica

Todo dia às **3h da manhã** o GitHub faz uma cópia de segurança de **produção**:

- o banco inteiro: produtos, vendas, clientes, estoque, formas de pagamento…
- as fotos dos produtos e os PDFs das notas.

A cópia fica no GitHub, em **Actions → Backup diário**: abra a execução do dia e veja o arquivo `backup-AAAA-MM-DD.tar.gz.gpg` em *Artifacts*. Cada cópia fica guardada por **30 dias**.

O arquivo é **criptografado com uma senha**, porque o repositório é público. Sem a senha ninguém consegue abrir. **Guarde a senha num lugar seguro, fora do computador** (papel na gaveta, gerenciador de senhas). Sem ela, os backups não servem para nada.

Também dá para fazer um backup na hora: **Actions → Backup diário → Run workflow**.

> Além disso, dentro do sistema, em **Mais → Exportar planilha**, dá para baixar uma planilha com tudo, que abre no Excel ou no Google Planilhas. Ela não substitui o backup (não tem fotos e não serve para restaurar), mas é útil para conferir números ou levar ao contador.

## Configurar (uma vez só)

No GitHub: **Settings → Environments → producao → Environment secrets**. Precisam existir:

| Segredo | O que colocar |
| --- | --- |
| `PROD_SUPABASE_DB_URL` | já existe (é a mesma do deploy) |
| `PROD_SUPABASE_URL` | a URL do projeto de produção no Supabase (`https://….supabase.co`) |
| `PROD_SUPABASE_SECRET_KEY` | a chave secreta (secret key) de produção, em Supabase → Project Settings → API Keys |
| `BACKUP_SENHA` | uma senha **longa e aleatória** (gere com um gerenciador de senhas, 30+ caracteres), só para os backups. O repositório é público: a senha é a única proteção dos arquivos de backup. Guarde uma cópia fora do GitHub, senão o backup não abre. |

Depois rode **Actions → Backup diário → Run workflow** e confira se ficou verde.

## Como saber se parou

- **Falhou:** o próprio workflow abre uma issue "Backup diário falhou" no repositório (o GitHub manda
  e-mail para quem acompanha o repositório). Se já houver uma aberta, ele comenta nela. Feche a issue
  quando o backup voltar a passar.
- **Cópia vazia:** o workflow confere se `schema.sql` e `dados.sql` têm conteúdo antes de criptografar.
- **Agendamento desligado:** o GitHub desliga agendamentos de repositórios públicos sem commits há
  60 dias (e manda um e-mail antes). O último passo do backup religa o agendamento pela API a cada
  execução, o que reinicia essa contagem. Mesmo assim, uma vez por mês, abra *Actions → Backup diário*
  e veja se a última execução é de hoje ou ontem.
- **Keepalive:** se a variável `CRON_SECRET` faltar na Vercel, o `/api/keepalive` registra
  "CRON_SECRET não configurado" no log da Vercel todo dia (e o Supabase grátis pode pausar).

## Como restaurar

Use só se algo der muito errado (dados apagados por engano, projeto perdido). **A restauração troca os dados atuais pelos do backup.**

1. Baixe o backup do dia desejado (Actions → Backup diário → execução → Artifacts). Vem um `.zip`; descompacte e você terá o `backup-AAAA-MM-DD.tar.gz.gpg`.
   - Ou, com o GitHub CLI: `gh run download <número-da-execução> -D backups`.
2. Abra o arquivo com a senha (precisa do `gpg`, que vem com o Git para Windows, e do `tar`). Funciona igual no PowerShell e no Git Bash. Não use `gpg -d … | tar` no PowerShell: o `|` dele estraga arquivos binários.
   ```bash
   mkdir backup-restaurar
   gpg -o backup.tar.gz -d backup-AAAA-MM-DD.tar.gz.gpg
   tar xzf backup.tar.gz -C backup-restaurar
   ```
   A pasta `backup-restaurar` terá `schema.sql`, `dados.sql` e `storage/`.
3. **Teste primeiro.** O jeito mais seguro é no Supabase local (Docker Desktop aberto,
   `npx supabase start`; com `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SECRET_KEY` do
   `npx supabase status -o env` no terminal para os arquivos):
   ```bash
   node scripts/restaurar-backup.mjs backup-restaurar --local
   ```
   Ou no projeto de desenvolvimento:
   ```bash
   node scripts/restaurar-backup.mjs backup-restaurar
   ```
   No fim, o script mostra quantos produtos, vendas e clientes ficaram. Confira se batem com o esperado.
   Estrutura, dados e essa conferência rodam numa transação só: se der erro, o script diz
   "nada foi alterado no banco", e é verdade.
4. Para restaurar em **produção**:
   ```bash
   node scripts/restaurar-backup.mjs backup-restaurar --prod
   ```
   O script pede para digitar `RESTAURAR` antes de mexer em qualquer coisa.

### Se o projeto do Supabase foi perdido

1. Crie um projeto novo no Supabase e ponha os dados dele no `.env.production.local`.
2. Crie as tabelas: `node scripts/db-push.mjs --prod`.
3. Restaure o backup como no passo 4 acima.
4. Crie de novo as contas da família em Supabase → Authentication (as senhas não vão no backup).
5. Atualize as chaves na Vercel e nos segredos do GitHub.

## Observações

- A restauração substitui **as tabelas do app** inteiras e envia de novo todas as fotos e PDFs. Se uma etapa do banco falhar, nada muda no banco.
- Os usuários (logins) não estão no backup, de propósito: a senha de cada um continua só no Supabase.
