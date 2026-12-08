# Quem pode usar o sistema

Só quem está **na equipe** vê e mexe nos dados (vendas, clientes, custos, notas, produtos).
O banco confere isso em todas as tabelas, e o `/admin` e a planilha também.

## Cadastro desligado

No Supabase (dev e produção): *Authentication → Sign In / Providers* → desligar
**"Allow new users to sign up"**. Assim ninguém cria conta sozinho. Mesmo que alguém crie,
a conta nasce **fora da equipe** e não vê nada.

## Dar acesso a uma pessoa nova

1. Supabase de produção → *Authentication → Users* → **Add user** → *Create new user*
   (e-mail e senha; marque "Auto Confirm User").
2. *Table Editor* → tabela `perfis` → na linha da pessoa, marque `equipe` = `true` e salve.

Para tirar o acesso, desmarque `equipe` (ou apague o usuário em *Authentication → Users*).
A pessoa perde o acesso na hora, mesmo que esteja com o sistema aberto.

## De vez em quando

Confira em *Authentication → Users* se só tem gente conhecida. Conta estranha: apague.
