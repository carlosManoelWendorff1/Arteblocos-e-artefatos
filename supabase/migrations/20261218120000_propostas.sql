-- Fase 4: propostas de venda (PDF) e o que o relatório mensal precisa.
--
-- Número AAAA-NNN em sequência por ano (trava por ano: duas pessoas salvando juntas não repetem).
-- Proposta não mexe no estoque; ao virar venda, o salvar_venda faz o resto.
-- Códigos próprios: AV002 = alterada por outra pessoa, AV003 = já virou venda (não muda mais).

alter table public.config_empresa
  add column proposta_validade_dias int not null default 15 check (proposta_validade_dias between 1 and 365),
  add column proposta_texto_padrao text;

update public.config_empresa set proposta_texto_padrao = $texto$Nossas peças são feitas à mão, uma a uma, em cimento, areia e pedrisco, na nossa fábrica em Jaraguá do Sul. Cada peça passa pela cura antes de sair, para chegar firme e resistente.

Como funciona: depois que você aprovar esta proposta, combinamos a data de entrega ou de retirada. Peças que não temos prontas entram na próxima produção, e avisamos o prazo antes.

Cuidados: as peças são pesadas — descarregue com cuidado e assente sobre base firme e nivelada. Pequenas variações de cor e textura são naturais do material artesanal.

Ficamos à disposição para tirar dúvidas pelo WhatsApp.$texto$
where proposta_texto_padrao is null;

create table public.propostas (
  id uuid primary key default gen_random_uuid(),
  ano int not null,
  sequencia int not null,
  numero text generated always as (ano::text || '-' || lpad(sequencia::text, 3, '0')) stored,
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  validade date not null,
  cliente_id uuid references public.clientes on delete set null,
  frete_tipo text not null default 'nao_cobrado' check (frete_tipo in ('cobrado', 'nao_cobrado', 'retirada')),
  frete_valor numeric(12, 2) not null default 0 check (frete_valor >= 0),
  total_produtos numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0 check (total >= 0),
  entrega_texto text,
  pagamento_texto text,
  texto_explicativo text,
  observacao text,
  status text not null default 'rascunho' check (status in ('rascunho', 'enviada', 'aceita', 'recusada')),
  enviada_em timestamptz,
  aceita_em timestamptz,
  venda_id uuid references public.vendas on delete set null,
  chave_envio uuid unique,
  criado_por uuid references auth.users on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (ano, sequencia),
  check (validade >= data)
);
create index propostas_data_idx on public.propostas (data desc);
create index propostas_cliente_idx on public.propostas (cliente_id);
create trigger propostas_atualizado before update on public.propostas
  for each row execute function public.set_atualizado_em();

create table public.proposta_itens (
  id uuid primary key default gen_random_uuid(),
  proposta_id uuid not null references public.propostas on delete cascade,
  produto_id uuid not null references public.produtos on delete restrict,
  quantidade int not null check (quantidade > 0),
  valor_unitario numeric(12, 2) not null check (valor_unitario >= 0),
  ordem int not null default 0
);
create index proposta_itens_proposta_idx on public.proposta_itens (proposta_id);
create index proposta_itens_produto_idx on public.proposta_itens (produto_id);

alter table public.vendas add column proposta_id uuid unique references public.propostas on delete set null;

-- Guarda quando foi enviada/aceita (o relatório conta por mês) e trava a que já virou venda.
create or replace function public.propostas_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Venda apagada solta a proposta (venda_id vira null); fora isso, a que virou venda não muda.
  if old.venda_id is not null and new.venda_id is not null
     and (new.status is distinct from old.status or new.venda_id is distinct from old.venda_id) then
    raise exception 'Esta proposta já virou venda' using errcode = 'AV003';
  end if;
  if new.status in ('enviada', 'aceita', 'recusada') and new.enviada_em is null then
    new.enviada_em := now();
  end if;
  if new.status = 'aceita' and new.aceita_em is null then
    new.aceita_em := now();
  elsif new.status <> 'aceita' then
    new.aceita_em := null;
  end if;
  return new;
end;
$$;
create trigger propostas_status before update of status, venda_id on public.propostas
  for each row execute function public.propostas_status();

alter table public.propostas enable row level security;
alter table public.proposta_itens enable row level security;
revoke all on public.propostas, public.proposta_itens from anon;
grant select, insert, update, delete on public.propostas, public.proposta_itens to authenticated, service_role;
create policy "propostas: equipe faz tudo" on public.propostas for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "proposta_itens: equipe faz tudo" on public.proposta_itens for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());

-- Cria (p_id null) ou edita uma proposta e refaz os itens. O total é calculado aqui.
create or replace function public.salvar_proposta(p_id uuid, p_proposta jsonb, p_itens jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid := p_id;
  v_data date := coalesce(nullif(p_proposta->>'data', '')::date, (now() at time zone 'America/Sao_Paulo')::date);
  v_validade date;
  v_frete_tipo text := coalesce(nullif(p_proposta->>'frete_tipo', ''), 'nao_cobrado');
  v_frete numeric;
  v_chave uuid := nullif(p_proposta->>'chave_envio', '')::uuid;
  v_ano int := extract(year from v_data)::int;
  v_venda uuid;
  v_atualizado timestamptz;
begin
  if not public.e_da_equipe() then
    raise exception 'Sem permissão' using errcode = '42501';
  end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'A proposta precisa de ao menos um produto' using errcode = '22023';
  end if;

  v_validade := coalesce(
    nullif(p_proposta->>'validade', '')::date,
    v_data + (select proposta_validade_dias from config_empresa limit 1)
  );
  v_frete := case when v_frete_tipo = 'cobrado' then coalesce((p_proposta->>'frete_valor')::numeric, 0) else 0 end;

  if v_id is null then
    if v_chave is not null then
      select id into v_id from propostas where chave_envio = v_chave;
      if found then
        return v_id;
      end if;
    end if;

    perform pg_advisory_xact_lock(hashtext('propostas_numero'), v_ano);
    insert into propostas (ano, sequencia, data, validade, cliente_id, frete_tipo, frete_valor, entrega_texto,
                           pagamento_texto, texto_explicativo, observacao, chave_envio)
    values (
      v_ano,
      (select coalesce(max(sequencia), 0) + 1 from propostas where ano = v_ano),
      v_data, v_validade,
      nullif(p_proposta->>'cliente_id', '')::uuid,
      v_frete_tipo, v_frete,
      nullif(p_proposta->>'entrega_texto', ''),
      nullif(p_proposta->>'pagamento_texto', ''),
      nullif(p_proposta->>'texto_explicativo', ''),
      nullif(p_proposta->>'observacao', ''),
      v_chave
    )
    returning id into v_id;
  else
    select venda_id, atualizado_em into v_venda, v_atualizado from propostas where id = v_id for update;
    if not found then
      raise exception 'Proposta não encontrada' using errcode = 'P0002';
    end if;
    if v_venda is not null then
      raise exception 'Esta proposta já virou venda' using errcode = 'AV003';
    end if;
    if nullif(p_proposta->>'atualizado_em', '') is not null
       and v_atualizado <> (p_proposta->>'atualizado_em')::timestamptz then
      raise exception 'Outra pessoa alterou esta proposta' using errcode = 'AV002';
    end if;

    -- O número continua o mesmo, mesmo que a data mude de ano.
    update propostas set
      data = v_data,
      validade = v_validade,
      cliente_id = nullif(p_proposta->>'cliente_id', '')::uuid,
      frete_tipo = v_frete_tipo,
      frete_valor = v_frete,
      entrega_texto = nullif(p_proposta->>'entrega_texto', ''),
      pagamento_texto = nullif(p_proposta->>'pagamento_texto', ''),
      texto_explicativo = nullif(p_proposta->>'texto_explicativo', ''),
      observacao = nullif(p_proposta->>'observacao', '')
    where id = v_id;
    delete from proposta_itens where proposta_id = v_id;
  end if;

  insert into proposta_itens (proposta_id, produto_id, quantidade, valor_unitario, ordem)
  select v_id, (i.v->>'produto_id')::uuid, (i.v->>'quantidade')::int, (i.v->>'valor_unitario')::numeric, i.n::int
  from jsonb_array_elements(p_itens) with ordinality as i(v, n);

  update propostas set
    total_produtos = s.soma,
    total = s.soma + v_frete
  from (select coalesce(sum(quantidade * valor_unitario), 0) as soma from proposta_itens where proposta_id = v_id) s
  where id = v_id;

  return v_id;
end;
$$;

-- Proposta aceita vira venda já preenchida (itens, cliente, frete). Chamar de novo devolve a mesma venda.
create or replace function public.proposta_para_venda(p_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  p propostas%rowtype;
  v_venda uuid;
begin
  select * into p from propostas where id = p_id for update;
  if not found then
    raise exception 'Proposta não encontrada' using errcode = 'P0002';
  end if;
  if p.venda_id is not null then
    return p.venda_id;
  end if;

  v_venda := public.salvar_venda(
    null,
    jsonb_build_object(
      'cliente_id', p.cliente_id,
      'frete_cobrado', p.frete_tipo = 'cobrado',
      'frete_valor', p.frete_valor,
      'total', p.total,
      'observacao', concat_ws(E'\n', 'Da proposta ' || p.numero, p.observacao)
    ),
    (select jsonb_agg(jsonb_build_object('produto_id', produto_id, 'quantidade', quantidade, 'valor_unitario', valor_unitario) order by ordem)
     from proposta_itens where proposta_id = p_id)
  );

  update vendas set proposta_id = p_id where id = v_venda;
  update propostas set status = 'aceita', venda_id = v_venda where id = p_id;
  return v_venda;
end;
$$;

-- Estoque de cada produto no fim de um dia (para o relatório do mês).
create or replace function public.estoque_em(p_data date)
returns table (produto_id uuid, nome text, quantidade int)
language sql
stable
security invoker
set search_path = public
as $$
  select p.id, p.nome, coalesce(sum(m.quantidade), 0)::int
  from produtos p
  left join movimentos_estoque m on m.produto_id = p.id and m.data <= p_data
  group by p.id, p.nome
  order by p.nome;
$$;

revoke all on function public.salvar_proposta(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.proposta_para_venda(uuid) from public, anon;
revoke all on function public.estoque_em(date) from public, anon;
grant execute on function public.salvar_proposta(uuid, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.proposta_para_venda(uuid) to authenticated, service_role;
grant execute on function public.estoque_em(date) to authenticated, service_role;
