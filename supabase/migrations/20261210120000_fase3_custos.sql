-- Fase 3: insumos, unidades, traços e custo por peça (sempre calculado, nunca copiado).
-- A única cópia de custo é o snapshot em venda_itens, para o lucro de vendas antigas não mudar.

create table public.unidades_uso (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(trim(nome)) > 0),
  volume_litros numeric check (volume_litros > 0),
  ativo boolean not null default true,
  ordem int not null default 0
);

insert into public.unidades_uso (nome, volume_litros, ordem) values
  ('Balde', 18, 1),
  ('Carrinho', 60, 2),
  ('Saco', null, 3),
  ('kg', null, 4),
  ('Metro', null, 5),
  ('Unidade', null, 6);

create table public.insumos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(trim(nome)) > 0),
  unidade_compra text not null check (unidade_compra in ('m³', 'saco', 'kg', 'litro', 'metro', 'unidade')),
  preco_compra numeric(12, 2) not null check (preco_compra >= 0),
  unidade_uso_id uuid not null references public.unidades_uso,
  fator_conversao numeric(12, 4) not null check (fator_conversao > 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create trigger insumos_atualizado before update on public.insumos
  for each row execute function public.set_atualizado_em();

-- Ao mudar o preço, guarda o preço antigo e até quando valeu.
create table public.insumo_precos_historico (
  id uuid primary key default gen_random_uuid(),
  insumo_id uuid not null references public.insumos on delete cascade,
  preco numeric(12, 2) not null,
  valido_ate timestamptz not null default now()
);
create index insumo_precos_historico_insumo_idx on public.insumo_precos_historico (insumo_id, valido_ate desc);

create or replace function public.guardar_preco_anterior()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.preco_compra is distinct from old.preco_compra then
    insert into insumo_precos_historico (insumo_id, preco) values (old.id, old.preco_compra);
  end if;
  return new;
end;
$$;
create trigger insumos_preco_anterior after update of preco_compra on public.insumos
  for each row execute function public.guardar_preco_anterior();

create table public.tracos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(trim(nome)) > 0),
  rendimento_kg numeric not null check (rendimento_kg > 0),
  perda_percentual numeric not null default 0 check (perda_percentual >= 0 and perda_percentual < 100),
  outros_custos numeric(12, 2) not null default 0 check (outros_custos >= 0),
  outros_descricao text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create trigger tracos_atualizado before update on public.tracos
  for each row execute function public.set_atualizado_em();

create table public.traco_itens (
  traco_id uuid not null references public.tracos on delete cascade,
  insumo_id uuid not null references public.insumos,
  quantidade numeric not null check (quantidade > 0),
  primary key (traco_id, insumo_id)
);

alter table public.produtos
  add column traco_id uuid references public.tracos,
  add column kg_massa_por_peca numeric check (kg_massa_por_peca > 0),
  add column custo_manual numeric(12, 2) check (custo_manual >= 0);
create index produtos_traco_idx on public.produtos (traco_id);

create table public.produto_itens_por_peca (
  produto_id uuid not null references public.produtos on delete cascade,
  insumo_id uuid not null references public.insumos,
  quantidade numeric not null check (quantidade > 0),
  primary key (produto_id, insumo_id)
);

-- ---------- custos calculados ----------
create view public.custo_tracos with (security_invoker = true) as
  select t.id as traco_id,
         b.custo_betonada,
         m.massa_aproveitada_kg,
         b.custo_betonada / m.massa_aproveitada_kg as custo_por_kg
  from public.tracos t
  cross join lateral (
    select t.outros_custos + coalesce(sum(ti.quantidade * i.preco_compra / i.fator_conversao), 0) as custo_betonada
    from public.traco_itens ti
    join public.insumos i on i.id = ti.insumo_id
    where ti.traco_id = t.id
  ) b
  cross join lateral (
    select t.rendimento_kg * (1 - t.perda_percentual / 100) as massa_aproveitada_kg
  ) m;

create view public.custo_produtos with (security_invoker = true) as
  select p.id as produto_id,
         case
           when p.traco_id is not null then coalesce(p.kg_massa_por_peca, p.peso_kg) * ct.custo_por_kg + ipp.custo_itens
           else p.custo_manual + ipp.custo_itens
         end as custo_por_peca
  from public.produtos p
  left join public.custo_tracos ct on ct.traco_id = p.traco_id
  cross join lateral (
    select coalesce(sum(pi.quantidade * i.preco_compra / i.fator_conversao), 0) as custo_itens
    from public.produto_itens_por_peca pi
    join public.insumos i on i.id = pi.insumo_id
    where pi.produto_id = p.id
  ) ipp;

-- ---------- gravações com vários itens ----------
create or replace function public.salvar_traco(p_id uuid, p_traco jsonb, p_itens jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into tracos (nome, rendimento_kg, perda_percentual, outros_custos, outros_descricao)
    values (
      trim(p_traco->>'nome'),
      (p_traco->>'rendimento_kg')::numeric,
      coalesce((p_traco->>'perda_percentual')::numeric, 0),
      coalesce((p_traco->>'outros_custos')::numeric, 0),
      nullif(trim(coalesce(p_traco->>'outros_descricao', '')), '')
    )
    returning id into v_id;
  else
    update tracos set
      nome = trim(p_traco->>'nome'),
      rendimento_kg = (p_traco->>'rendimento_kg')::numeric,
      perda_percentual = coalesce((p_traco->>'perda_percentual')::numeric, 0),
      outros_custos = coalesce((p_traco->>'outros_custos')::numeric, 0),
      outros_descricao = nullif(trim(coalesce(p_traco->>'outros_descricao', '')), '')
    where id = v_id;
    if not found then
      raise exception 'Traço não encontrado' using errcode = 'P0002';
    end if;
    delete from traco_itens where traco_id = v_id;
  end if;

  insert into traco_itens (traco_id, insumo_id, quantidade)
  select v_id, (i->>'insumo_id')::uuid, (i->>'quantidade')::numeric
  from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) i;

  return v_id;
end;
$$;

create or replace function public.definir_itens_por_peca(p_produto uuid, p_itens jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from produto_itens_por_peca where produto_id = p_produto;
  insert into produto_itens_por_peca (produto_id, insumo_id, quantidade)
  select p_produto, (i->>'insumo_id')::uuid, (i->>'quantidade')::numeric
  from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) i;
end;
$$;

-- ---------- venda grava o custo da época ----------
-- Igual à fase 2, mas item novo (ou que estava sem custo) recebe o custo atual da peça.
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
         coalesce(
           (v_snapshots->>(i->>'produto_id'))::numeric,
           (select round(c.custo_por_peca, 2) from custo_produtos c where c.produto_id = (i->>'produto_id')::uuid)
         )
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

-- ---------- acesso: só a equipe. Visitante não vê custo nenhum. ----------
alter table public.unidades_uso enable row level security;
alter table public.insumos enable row level security;
alter table public.insumo_precos_historico enable row level security;
alter table public.tracos enable row level security;
alter table public.traco_itens enable row level security;
alter table public.produto_itens_por_peca enable row level security;

revoke all on public.unidades_uso, public.insumos, public.insumo_precos_historico, public.tracos,
  public.traco_itens, public.produto_itens_por_peca, public.custo_tracos, public.custo_produtos
  from anon, authenticated;

grant select, insert, update, delete on public.unidades_uso, public.insumos, public.insumo_precos_historico,
  public.tracos, public.traco_itens, public.produto_itens_por_peca to authenticated, service_role;
grant select on public.custo_tracos, public.custo_produtos to authenticated, service_role;

create policy "unidades: equipe faz tudo" on public.unidades_uso for all to authenticated using (true) with check (true);
create policy "insumos: equipe faz tudo" on public.insumos for all to authenticated using (true) with check (true);
create policy "precos: equipe faz tudo" on public.insumo_precos_historico for all to authenticated using (true) with check (true);
create policy "tracos: equipe faz tudo" on public.tracos for all to authenticated using (true) with check (true);
create policy "traco_itens: equipe faz tudo" on public.traco_itens for all to authenticated using (true) with check (true);
create policy "itens_por_peca: equipe faz tudo" on public.produto_itens_por_peca for all to authenticated using (true) with check (true);

revoke all on function public.salvar_traco(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.definir_itens_por_peca(uuid, jsonb) from public, anon;
revoke all on function public.guardar_preco_anterior() from public, anon;
grant execute on function public.salvar_traco(uuid, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.definir_itens_por_peca(uuid, jsonb) to authenticated, service_role;
