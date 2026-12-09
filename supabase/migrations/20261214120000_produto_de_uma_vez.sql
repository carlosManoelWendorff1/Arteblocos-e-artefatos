-- Produto gravado de uma vez só, cópia completa e traço sem insumo sem custo inventado.
-- 1. salvar_produto: dados do produto + itens por peça na mesma transação. Antes eram duas
--    gravações: na criação, a falha dos itens era ignorada e a tela dizia "salvo".
-- 2. duplicar_produto: a cópia leva traço, massa por peça, custo manual e itens por peça
--    (antes as vendas da cópia ficavam sem custo para sempre).
-- 3. custo_tracos: traço sem insumo e sem outros custos tem custo desconhecido (null), não
--    R$ 0,00 com margem de 100% congelada nas vendas. Só com outros custos continua valendo.
-- Só acrescenta: o código anterior continua funcionando com este banco.

create or replace view public.custo_tracos with (security_invoker = true) as
  select t.id as traco_id,
         b.custo_betonada,
         m.massa_aproveitada_kg,
         b.custo_betonada / m.massa_aproveitada_kg as custo_por_kg
  from public.tracos t
  cross join lateral (
    select case
             when count(ti.insumo_id) = 0 and t.outros_custos = 0 then null
             else t.outros_custos + coalesce(sum(ti.quantidade * i.preco_compra / i.fator_conversao), 0)
           end as custo_betonada
    from public.traco_itens ti
    join public.insumos i on i.id = ti.insumo_id
    where ti.traco_id = t.id
  ) b
  cross join lateral (
    select t.rendimento_kg * (1 - t.perda_percentual / 100) as massa_aproveitada_kg
  ) m;

create or replace function public.salvar_produto(p_id uuid, p_produto jsonb, p_itens jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid := p_id;
  v produtos;
begin
  v := jsonb_populate_record(null::produtos, p_produto);

  if v_id is null then
    insert into produtos (
      nome, slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm, tamanho, peso_kg,
      preco_sugerido, estoque_minimo, visivel_site, destaque, traco_id, kg_massa_por_peca, custo_manual
    )
    values (
      v.nome, v.slug, v.categoria_id, coalesce(v.descricao, ''), v.comprimento_cm, v.largura_cm, v.altura_cm,
      v.tamanho, v.peso_kg, v.preco_sugerido, coalesce(v.estoque_minimo, 0), coalesce(v.visivel_site, true),
      coalesce(v.destaque, false), v.traco_id, v.kg_massa_por_peca, v.custo_manual
    )
    returning id into v_id;
  else
    -- O slug não muda ao editar: links já enviados pelo WhatsApp continuam funcionando.
    update produtos set
      nome = v.nome,
      categoria_id = v.categoria_id,
      descricao = coalesce(v.descricao, ''),
      comprimento_cm = v.comprimento_cm,
      largura_cm = v.largura_cm,
      altura_cm = v.altura_cm,
      tamanho = v.tamanho,
      peso_kg = v.peso_kg,
      preco_sugerido = v.preco_sugerido,
      estoque_minimo = coalesce(v.estoque_minimo, 0),
      visivel_site = coalesce(v.visivel_site, true),
      destaque = coalesce(v.destaque, false),
      traco_id = v.traco_id,
      kg_massa_por_peca = v.kg_massa_por_peca,
      custo_manual = v.custo_manual
    where id = v_id;
    if not found then
      raise exception 'Produto não encontrado' using errcode = 'P0002';
    end if;
    delete from produto_itens_por_peca where produto_id = v_id;
  end if;

  insert into produto_itens_por_peca (produto_id, insumo_id, quantidade)
  select v_id, (i->>'insumo_id')::uuid, (i->>'quantidade')::numeric
  from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) i;

  return v_id;
end;
$$;

create or replace function public.duplicar_produto(p_id uuid, p_nome text, p_slug text)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
begin
  -- A cópia começa escondida do site, para não aparecer "(cópia)" no catálogo antes de ser ajustada.
  insert into produtos (
    nome, slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm, tamanho, peso_kg,
    preco_sugerido, estoque_minimo, traco_id, kg_massa_por_peca, custo_manual, visivel_site, destaque
  )
  select p_nome, p_slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm, tamanho, peso_kg,
         preco_sugerido, estoque_minimo, traco_id, kg_massa_por_peca, custo_manual, false, false
  from produtos
  where id = p_id
  returning id into v_id;
  if v_id is null then
    raise exception 'Produto não encontrado' using errcode = 'P0002';
  end if;

  insert into produto_itens_por_peca (produto_id, insumo_id, quantidade)
  select v_id, insumo_id, quantidade from produto_itens_por_peca where produto_id = p_id;

  return v_id;
end;
$$;

revoke all on function public.salvar_produto(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.duplicar_produto(uuid, text, text) from public, anon;
grant execute on function public.salvar_produto(uuid, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.duplicar_produto(uuid, text, text) to authenticated, service_role;
