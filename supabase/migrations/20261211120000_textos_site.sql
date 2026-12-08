-- Textos do site que a família preenche pelo admin: história (Sobre), texto de cada categoria
-- e perguntas frequentes. Tudo público (aparece no site), só a equipe altera.

alter table public.config_empresa add column sobre text;
alter table public.categorias add column descricao text;

create table public.perguntas_frequentes (
  id uuid primary key default gen_random_uuid(),
  pergunta text not null check (length(trim(pergunta)) > 0),
  resposta text not null check (length(trim(resposta)) > 0),
  ordem int not null default 0,
  criado_em timestamptz not null default now()
);

alter table public.perguntas_frequentes enable row level security;
revoke all on public.perguntas_frequentes from anon, authenticated;
grant select on public.perguntas_frequentes to anon;
grant select, insert, update, delete on public.perguntas_frequentes to authenticated, service_role;

create policy "perguntas: todos leem" on public.perguntas_frequentes for select to anon, authenticated using (true);
create policy "perguntas: equipe grava" on public.perguntas_frequentes for all to authenticated using (true) with check (true);
