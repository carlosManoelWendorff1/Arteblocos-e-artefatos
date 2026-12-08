-- Vendas, produções e ajustes com internet instável e duas pessoas mexendo ao mesmo tempo.
--
-- 1. chave_envio: cada formulário manda um código único. Se a resposta se perde e a pessoa
--    toca de novo, o segundo envio devolve o registro que já existe em vez de gravar outro.
-- 2. salvar_venda confere atualizado_em: se outra pessoa mudou a venda depois que o formulário
--    abriu (ex.: marcou "Pago" na lista), recusa com o código AV002 em vez de desfazer.
-- 3. Códigos de erro próprios: AV001 = venda cancelada, AV002 = alterada por outra pessoa.
-- 4. Custo da época: só vendas dos últimos 31 dias recebem o custo de hoje. Venda antiga
--    (lançada depois, ou anterior aos custos) fica sem custo em vez de um custo errado.
-- 5. O custo guardado passa a ter 4 casas (peça de R$ 0,334 não vira R$ 0,33).

alter table public.vendas add column chave_envio uuid unique;
alter table public.producoes add column chave_envio uuid unique;
alter table public.movimentos_estoque add column chave_envio uuid unique;

alter table public.venda_itens alter column custo_unitario_snapshot type numeric(12, 4);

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
  v_atualizado timestamptz;
  v_chave uuid := nullif(p_venda->>'chave_envio', '')::uuid;
  v_snapshots jsonb := '{}'::jsonb;
  v_custo_atual boolean;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'A venda precisa de ao menos um produto' using errcode = '22023';
  end if;

  v_data := coalesce(nullif(p_venda->>'data', '')::date, (now() at time zone 'America/Sao_Paulo')::date);
  v_custo_atual := v_data >= (now() at time zone 'America/Sao_Paulo')::date - 31;

  if v_id is null then
    -- Segundo envio do mesmo formulário: devolve a venda já gravada.
    if v_chave is not null then
      select id into v_id from vendas where chave_envio = v_chave;
      if found then
        return v_id;
      end if;
    end if;

    insert into vendas (data, cliente_id, frete_cobrado, frete_valor, total, forma_pagamento_id, parcelas,
                        valor_pago, conta_id, pago, nota_emitida, entregue, observacao, chave_envio)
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
      nullif(p_venda->>'observacao', ''),
      v_chave
    )
    returning id into v_id;
  else
    select cancelada, atualizado_em into v_cancelada, v_atualizado from vendas where id = v_id for update;
    if not found then
      raise exception 'Venda não encontrada' using errcode = 'P0002';
    end if;
    if v_cancelada then
      raise exception 'Venda cancelada não pode ser editada' using errcode = 'AV001';
    end if;
    if nullif(p_venda->>'atualizado_em', '') is not null
       and v_atualizado <> (p_venda->>'atualizado_em')::timestamptz then
      raise exception 'Outra pessoa alterou esta venda' using errcode = 'AV002';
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
           case when v_custo_atual then
             (select round(c.custo_por_peca, 4) from custo_produtos c where c.produto_id = (i->>'produto_id')::uuid)
           end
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

-- registrar_producao ganha p_chave (opcional): segundo envio devolve a produção já gravada.
drop function public.registrar_producao(date, int, text, jsonb);
create function public.registrar_producao(p_data date, p_betonadas int, p_observacao text, p_itens jsonb, p_chave uuid default null)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_data date := coalesce(p_data, (now() at time zone 'America/Sao_Paulo')::date);
begin
  if p_chave is not null then
    select id into v_id from producoes where chave_envio = p_chave;
    if found then
      return v_id;
    end if;
  end if;

  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe ao menos um produto' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_itens) i where coalesce((i->>'quantidade')::int, 0) <= 0) then
    raise exception 'Quantidade precisa ser maior que zero' using errcode = '22023';
  end if;

  insert into producoes (data, betonadas, observacao, chave_envio)
  values (v_data, p_betonadas, nullif(p_observacao, ''), p_chave)
  returning id into v_id;

  insert into movimentos_estoque (produto_id, tipo, quantidade, producao_id, data)
  select (i->>'produto_id')::uuid, 'producao', (i->>'quantidade')::int, v_id, v_data
  from jsonb_array_elements(p_itens) i;

  return v_id;
end;
$$;
revoke all on function public.registrar_producao(date, int, text, jsonb, uuid) from public, anon;
grant execute on function public.registrar_producao(date, int, text, jsonb, uuid) to authenticated, service_role;
