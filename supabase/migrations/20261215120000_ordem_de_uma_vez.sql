-- Reordenar fotos e perguntas numa transação só (antes eram N updates soltos: uma falha no
-- meio deixava a ordem pela metade). Só acrescenta: o código anterior continua funcionando.

create function public.reordenar_fotos(p_produto uuid, p_ids uuid[])
returns void
language sql
security invoker
set search_path = public
as $$
  update produto_fotos f
     set ordem = n.pos - 1
    from unnest(p_ids) with ordinality as n(id, pos)
   where f.id = n.id and f.produto_id = p_produto;
$$;

create function public.reordenar_perguntas(p_ids uuid[])
returns void
language sql
security invoker
set search_path = public
as $$
  update perguntas_frequentes q
     set ordem = n.pos - 1
    from unnest(p_ids) with ordinality as n(id, pos)
   where q.id = n.id;
$$;

revoke all on function public.reordenar_fotos(uuid, uuid[]) from public, anon;
revoke all on function public.reordenar_perguntas(uuid[]) from public, anon;
grant execute on function public.reordenar_fotos(uuid, uuid[]) to authenticated, service_role;
grant execute on function public.reordenar_perguntas(uuid[]) to authenticated, service_role;
