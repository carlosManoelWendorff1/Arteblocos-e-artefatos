-- Fase 2: clientes, vendas e estoque por movimentos.

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),
  telefone text,
  cpf_cnpj text,
  endereco text,
  observacao text,
  criado_por uuid references auth.users on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create trigger clientes_atualizado before update on public.clientes
  for each row execute function public.set_atualizado_em();

create table public.formas_pagamento (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  ativo boolean not null default true,
  ordem int not null default 0
);

create table public.contas_recebimento (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  ativo boolean not null default true,
  ordem int not null default 0
);

insert into public.formas_pagamento (nome, ordem) values
  ('Pix', 1), ('Dinheiro', 2), ('Cartão de crédito', 3), ('Cartão de débito', 4), ('Boleto', 5);
insert into public.contas_recebimento (nome, ordem) values
  ('Viacred', 1), ('Caixa', 2), ('Dinheiro em mãos', 3);

create table public.producoes (
  id uuid primary key default gen_random_uuid(),
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  betonadas int check (betonadas is null or betonadas > 0),
  observacao text,
  criado_por uuid references auth.users on delete set null default auth.uid(),
  criado_em timestamptz not null default now()
);

create table public.vendas (
  id uuid primary key default gen_random_uuid(),
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  cliente_id uuid references public.clientes on delete set null,
  total_produtos numeric(12, 2) not null default 0,
  frete_cobrado boolean not null default false,
  frete_valor numeric(12, 2) not null default 0 check (frete_valor >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  forma_pagamento_id uuid references public.formas_pagamento on delete set null,
  parcelas int not null default 1 check (parcelas >= 1),
  valor_pago numeric(12, 2) not null default 0 check (valor_pago >= 0),
  conta_id uuid references public.contas_recebimento on delete set null,
  pago boolean not null default false,
  nota_emitida boolean not null default false,
  nota_pdf_caminho text,
  entregue boolean not null default false,
  observacao text,
  cancelada boolean not null default false,
  cancelada_em timestamptz,
  criado_por uuid references auth.users on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index vendas_data_idx on public.vendas (data desc);
create index vendas_cliente_idx on public.vendas (cliente_id);
create trigger vendas_atualizado before update on public.vendas
  for each row execute function public.set_atualizado_em();

create table public.venda_itens (
  id uuid primary key default gen_random_uuid(),
  venda_id uuid not null references public.vendas on delete cascade,
  produto_id uuid not null references public.produtos on delete restrict,
  quantidade int not null check (quantidade > 0),
  valor_unitario numeric(12, 2) not null check (valor_unitario >= 0),
  custo_unitario_snapshot numeric(12, 2)
);
create index venda_itens_venda_idx on public.venda_itens (venda_id);
create index venda_itens_produto_idx on public.venda_itens (produto_id);

create table public.movimentos_estoque (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos on delete restrict,
  tipo text not null check (tipo in ('producao', 'venda', 'ajuste', 'cancelamento')),
  quantidade int not null check (quantidade <> 0),
  producao_id uuid references public.producoes on delete cascade,
  venda_id uuid references public.vendas on delete cascade,
  motivo text,
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  criado_por uuid references auth.users on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  check (tipo <> 'ajuste' or length(trim(coalesce(motivo, ''))) > 0)
);
create index movimentos_produto_idx on public.movimentos_estoque (produto_id);
create index movimentos_venda_idx on public.movimentos_estoque (venda_id);
create index movimentos_producao_idx on public.movimentos_estoque (producao_id);

-- Estoque = soma dos movimentos; produto sem movimento aparece com zero.
create view public.estoque_atual with (security_invoker = true) as
  select p.id as produto_id, p.nome, p.slug, p.estoque_minimo, p.visivel_site,
         coalesce(sum(m.quantidade), 0)::int as quantidade
  from public.produtos p
  left join public.movimentos_estoque m on m.produto_id = p.id
  group by p.id;

-- Cria (p_id null) ou edita uma venda, refazendo itens e movimentos de estoque.
create or replace function public.salvar_venda(p_id uuid, p_venda jsonb, p_itens jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid := p_id;
  v_data date;
  v_cancelada boolean;
  v_snapshots jsonb := '{}'::jsonb;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'A venda precisa de ao menos um produto' using errcode = '22023';
  end if;

  v_data := coalesce(nullif(p_venda->>'data', '')::date, (now() at time zone 'America/Sao_Paulo')::date);

  if v_id is null then
    insert into vendas (data, cliente_id, frete_cobrado, frete_valor, total, forma_pagamento_id, parcelas,
                        valor_pago, conta_id, pago, nota_emitida, entregue, observacao)
    values (
      v_data,
      nullif(p_venda->>'cliente_id', '')::uuid,
      coalesce((p_venda->>'frete_cobrado')::boolean, false),
      coalesce((p_venda->>'frete_valor')::numeric, 0),
      coalesce((p_venda->>'total')::numeric, 0),
      nullif(p_venda->>'forma_pagamento_id', '')::uuid,
      coalesce((p_venda->>'parcelas')::int, 1),
      coalesce((p_venda->>'valor_pago')::numeric, 0),
      nullif(p_venda->>'conta_id', '')::uuid,
      coalesce((p_venda->>'pago')::boolean, false),
      coalesce((p_venda->>'nota_emitida')::boolean, false),
      coalesce((p_venda->>'entregue')::boolean, false),
      nullif(p_venda->>'observacao', '')
    )
    returning id into v_id;
  else
    select cancelada into v_cancelada from vendas where id = v_id for update;
    if not found then
      raise exception 'Venda não encontrada' using errcode = 'P0002';
    end if;
    if v_cancelada then
      raise exception 'Venda cancelada não pode ser editada' using errcode = '22023';
    end if;

    update vendas set
      data = v_data,
      cliente_id = nullif(p_venda->>'cliente_id', '')::uuid,
      frete_cobrado = coalesce((p_venda->>'frete_cobrado')::boolean, false),
      frete_valor = coalesce((p_venda->>'frete_valor')::numeric, 0),
      total = coalesce((p_venda->>'total')::numeric, 0),
      forma_pagamento_id = nullif(p_venda->>'forma_pagamento_id', '')::uuid,
      parcelas = coalesce((p_venda->>'parcelas')::int, 1),
      valor_pago = coalesce((p_venda->>'valor_pago')::numeric, 0),
      conta_id = nullif(p_venda->>'conta_id', '')::uuid,
      pago = coalesce((p_venda->>'pago')::boolean, false),
      nota_emitida = coalesce((p_venda->>'nota_emitida')::boolean, false),
      entregue = coalesce((p_venda->>'entregue')::boolean, false),
      observacao = nullif(p_venda->>'observacao', '')
    where id = v_id;

    -- Guarda o custo registrado de cada produto que já estava na venda.
    select coalesce(jsonb_object_agg(produto_id::text, custo_unitario_snapshot), '{}'::jsonb)
      into v_snapshots
      from (select distinct on (produto_id) produto_id, custo_unitario_snapshot
            from venda_itens where venda_id = v_id) s;

    delete from venda_itens where venda_id = v_id;
    delete from movimentos_estoque where venda_id = v_id and tipo = 'venda';
  end if;

  insert into venda_itens (venda_id, produto_id, quantidade, valor_unitario, custo_unitario_snapshot)
  select v_id, (i->>'produto_id')::uuid, (i->>'quantidade')::int, (i->>'valor_unitario')::numeric,
         (v_snapshots->>(i->>'produto_id'))::numeric
  from jsonb_array_elements(p_itens) i;

  insert into movimentos_estoque (produto_id, tipo, quantidade, venda_id, data)
  select (i->>'produto_id')::uuid, 'venda', -((i->>'quantidade')::int), v_id, v_data
  from jsonb_array_elements(p_itens) i;

  update vendas set total_produtos = (
    select coalesce(sum(quantidade * valor_unitario), 0) from venda_itens where venda_id = v_id
  ) where id = v_id;

  return v_id;
end;
$$;

-- Cancela a venda e devolve as peças ao estoque; chamar de novo não faz nada.
create or replace function public.cancelar_venda(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_cancelada boolean;
begin
  select cancelada into v_cancelada from vendas where id = p_id for update;
  if not found then
    raise exception 'Venda não encontrada' using errcode = 'P0002';
  end if;
  if v_cancelada then
    return;
  end if;

  update vendas set cancelada = true, cancelada_em = now() where id = p_id;

  insert into movimentos_estoque (produto_id, tipo, quantidade, venda_id, data)
  select produto_id, 'cancelamento', quantidade, p_id, (now() at time zone 'America/Sao_Paulo')::date
  from venda_itens where venda_id = p_id;
end;
$$;

-- Registra uma produção (betonada) e soma as peças ao estoque.
create or replace function public.registrar_producao(p_data date, p_betonadas int, p_observacao text, p_itens jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_data date := coalesce(p_data, (now() at time zone 'America/Sao_Paulo')::date);
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe ao menos um produto' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_itens) i where coalesce((i->>'quantidade')::int, 0) <= 0) then
    raise exception 'Quantidade precisa ser maior que zero' using errcode = '22023';
  end if;

  insert into producoes (data, betonadas, observacao)
  values (v_data, p_betonadas, nullif(p_observacao, ''))
  returning id into v_id;

  insert into movimentos_estoque (produto_id, tipo, quantidade, producao_id, data)
  select (i->>'produto_id')::uuid, 'producao', (i->>'quantidade')::int, v_id, v_data
  from jsonb_array_elements(p_itens) i;

  return v_id;
end;
$$;

-- Acesso: só a equipe (authenticated). Visitante não vê nada disso.
alter table public.clientes enable row level security;
alter table public.formas_pagamento enable row level security;
alter table public.contas_recebimento enable row level security;
alter table public.producoes enable row level security;
alter table public.vendas enable row level security;
alter table public.venda_itens enable row level security;
alter table public.movimentos_estoque enable row level security;

revoke all on public.clientes, public.formas_pagamento, public.contas_recebimento, public.producoes,
  public.vendas, public.venda_itens, public.movimentos_estoque, public.estoque_atual from anon, authenticated;

grant select, insert, update, delete on public.clientes, public.formas_pagamento, public.contas_recebimento,
  public.producoes, public.vendas, public.venda_itens, public.movimentos_estoque to authenticated;
grant select on public.estoque_atual to authenticated;

grant select, insert, update, delete on public.clientes, public.formas_pagamento, public.contas_recebimento,
  public.producoes, public.vendas, public.venda_itens, public.movimentos_estoque to service_role;
grant select on public.estoque_atual to service_role;

create policy "clientes: equipe faz tudo" on public.clientes for all to authenticated using (true) with check (true);
create policy "formas: equipe faz tudo" on public.formas_pagamento for all to authenticated using (true) with check (true);
create policy "contas: equipe faz tudo" on public.contas_recebimento for all to authenticated using (true) with check (true);
create policy "producoes: equipe faz tudo" on public.producoes for all to authenticated using (true) with check (true);
create policy "vendas: equipe faz tudo" on public.vendas for all to authenticated using (true) with check (true);
create policy "itens: equipe faz tudo" on public.venda_itens for all to authenticated using (true) with check (true);
create policy "movimentos: equipe faz tudo" on public.movimentos_estoque for all to authenticated using (true) with check (true);

revoke all on function public.salvar_venda(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.cancelar_venda(uuid) from public, anon;
revoke all on function public.registrar_producao(date, int, text, jsonb) from public, anon;
grant execute on function public.salvar_venda(uuid, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.cancelar_venda(uuid) to authenticated, service_role;
grant execute on function public.registrar_producao(date, int, text, jsonb) to authenticated, service_role;

-- PDFs das notas fiscais: privados, só a equipe.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notas', 'notas', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

create policy "notas: equipe lê" on storage.objects for select to authenticated
  using (bucket_id = 'notas');
create policy "notas: equipe envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'notas');
create policy "notas: equipe altera" on storage.objects for update to authenticated
  using (bucket_id = 'notas');
create policy "notas: equipe apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'notas');
