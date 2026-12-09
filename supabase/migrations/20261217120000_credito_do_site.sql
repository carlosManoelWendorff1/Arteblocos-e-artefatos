-- Crédito de quem fez o site, no rodapé (nome, link do portfólio e logo), editável no admin.
-- Só acrescenta colunas: o código anterior continua funcionando.
alter table public.config_empresa
  add column credito_nome text,
  add column credito_link text check (credito_link is null or credito_link ~ '^https://'),
  add column credito_logo text;
