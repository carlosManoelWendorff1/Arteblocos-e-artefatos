-- Fase 1: catálogo, produtos, fotos, dados da empresa e perfis.

-- ---------- utilidades ----------
create or replace function public.set_atualizado_em()
returns trigger language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end $$;

-- ---------- perfis ----------
create table public.perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text not null,
  is_admin boolean not null default false,
  criado_em timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.perfis where id = auth.uid()), false)
$$;

create or replace function public.criar_perfil_novo_usuario()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- ---------- empresa ----------
create table public.config_empresa (
  id int primary key default 1 check (id = 1),
  nome text not null default 'arteblocos e artefatos',
  whatsapp text not null,
  mensagem_base text not null default 'Olá! Vi no site e tenho interesse',
  email text,
  instagram text,
  facebook text,
  endereco text,
  cnpj text,
  atualizado_em timestamptz not null default now()
);
create trigger config_empresa_atualizado before update on public.config_empresa
  for each row execute function public.set_atualizado_em();

-- ---------- catálogo ----------
create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  slug text not null unique,
  ordem int not null default 0
);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,
  categoria_id uuid references public.categorias on delete set null,
  descricao text not null default '',
  comprimento_cm numeric,
  largura_cm numeric,
  altura_cm numeric,
  tamanho text,
  peso_kg numeric,
  preco_sugerido numeric(10, 2),
  estoque_minimo int not null default 0,
  visivel_site boolean not null default true,
  destaque boolean not null default false,
  criado_por uuid references auth.users on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index produtos_categoria_idx on public.produtos (categoria_id);
create trigger produtos_atualizado before update on public.produtos
  for each row execute function public.set_atualizado_em();

create table public.produto_fotos (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos on delete cascade,
  caminho text not null,
  tipo text not null check (tipo in ('estudio', 'ambiente', 'medidas')),
  ordem int not null default 0,
  largura int,
  altura int,
  criado_por uuid references auth.users on delete set null default auth.uid(),
  criado_em timestamptz not null default now()
);
create index produto_fotos_produto_idx on public.produto_fotos (produto_id);

-- Visão pública: sem preço, estoque mínimo nem autoria.
create view public.produtos_publicos with (security_invoker = true) as
  select id, nome, slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm,
         tamanho, peso_kg, destaque, criado_em, atualizado_em
  from public.produtos
  where visivel_site;

-- ---------- permissões ----------
alter table public.perfis enable row level security;
alter table public.config_empresa enable row level security;
alter table public.categorias enable row level security;
alter table public.produtos enable row level security;
alter table public.produto_fotos enable row level security;

revoke all on public.perfis, public.config_empresa, public.categorias, public.produtos, public.produto_fotos
  from anon, authenticated;
revoke all on public.produtos_publicos from anon, authenticated;

grant select, insert, update, delete on public.config_empresa, public.categorias, public.produtos, public.produto_fotos
  to authenticated;
grant select, update on public.perfis to authenticated;
grant select on public.produtos_publicos to anon, authenticated;

-- Visitantes: só leitura do que é público (preço fica de fora por permissão de coluna).
grant select on public.config_empresa, public.categorias, public.produto_fotos to anon;
grant select (id, nome, slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm,
              tamanho, peso_kg, destaque, visivel_site, criado_em, atualizado_em)
  on public.produtos to anon;

create policy "empresa: todos leem" on public.config_empresa for select to anon, authenticated using (true);
create policy "empresa: equipe altera" on public.config_empresa for update to authenticated using (true) with check (true);

create policy "categorias: todos leem" on public.categorias for select to anon, authenticated using (true);
create policy "categorias: equipe grava" on public.categorias for all to authenticated using (true) with check (true);

create policy "produtos: visitante vê os visíveis" on public.produtos for select to anon using (visivel_site);
create policy "produtos: equipe faz tudo" on public.produtos for all to authenticated using (true) with check (true);

create policy "fotos: visitante vê de produto visível" on public.produto_fotos for select to anon
  using (exists (select 1 from public.produtos p where p.id = produto_id and p.visivel_site));
create policy "fotos: equipe faz tudo" on public.produto_fotos for all to authenticated using (true) with check (true);

create policy "perfis: cada um vê o seu, admin vê todos" on public.perfis for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "perfis: admin altera" on public.perfis for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-produtos', 'fotos-produtos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "fotos-produtos: equipe envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-produtos');
create policy "fotos-produtos: equipe altera" on storage.objects for update to authenticated
  using (bucket_id = 'fotos-produtos');
create policy "fotos-produtos: equipe apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-produtos');
