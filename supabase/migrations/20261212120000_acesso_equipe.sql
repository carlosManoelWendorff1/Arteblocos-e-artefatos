-- Só a equipe mexe nos dados da empresa.
-- Antes, qualquer conta logada podia tudo; como o cadastro do Supabase aceita contas novas,
-- um estranho podia criar conta e ler clientes, vendas, custos e notas.
-- Agora cada perfil tem a marca "equipe". Quem já existe hoje continua com acesso;
-- contas novas nascem sem acesso até alguém marcar equipe = true (ver docs/usuarios.md).

alter table public.perfis add column equipe boolean not null default false;
update public.perfis set equipe = true;

create or replace function public.e_da_equipe()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select equipe from public.perfis where id = auth.uid()), false)
$$;
revoke all on function public.e_da_equipe() from public, anon;
grant execute on function public.e_da_equipe() to authenticated, service_role;

-- ---------- fase 1 ----------
drop policy "empresa: equipe altera" on public.config_empresa;
create policy "empresa: equipe altera" on public.config_empresa for update to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());

drop policy "categorias: equipe grava" on public.categorias;
create policy "categorias: equipe grava" on public.categorias for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());

drop policy "produtos: equipe faz tudo" on public.produtos;
create policy "produtos: equipe faz tudo" on public.produtos for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());

drop policy "fotos: equipe faz tudo" on public.produto_fotos;
create policy "fotos: equipe faz tudo" on public.produto_fotos for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());

drop policy "fotos-produtos: equipe envia" on storage.objects;
drop policy "fotos-produtos: equipe altera" on storage.objects;
drop policy "fotos-produtos: equipe apaga" on storage.objects;
create policy "fotos-produtos: equipe envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-produtos' and public.e_da_equipe());
create policy "fotos-produtos: equipe altera" on storage.objects for update to authenticated
  using (bucket_id = 'fotos-produtos' and public.e_da_equipe());
create policy "fotos-produtos: equipe apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-produtos' and public.e_da_equipe());

-- ---------- fase 2 ----------
drop policy "clientes: equipe faz tudo" on public.clientes;
drop policy "formas: equipe faz tudo" on public.formas_pagamento;
drop policy "contas: equipe faz tudo" on public.contas_recebimento;
drop policy "producoes: equipe faz tudo" on public.producoes;
drop policy "vendas: equipe faz tudo" on public.vendas;
drop policy "itens: equipe faz tudo" on public.venda_itens;
drop policy "movimentos: equipe faz tudo" on public.movimentos_estoque;
create policy "clientes: equipe faz tudo" on public.clientes for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "formas: equipe faz tudo" on public.formas_pagamento for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "contas: equipe faz tudo" on public.contas_recebimento for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "producoes: equipe faz tudo" on public.producoes for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "vendas: equipe faz tudo" on public.vendas for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "itens: equipe faz tudo" on public.venda_itens for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "movimentos: equipe faz tudo" on public.movimentos_estoque for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());

drop policy "notas: equipe lê" on storage.objects;
drop policy "notas: equipe envia" on storage.objects;
drop policy "notas: equipe altera" on storage.objects;
drop policy "notas: equipe apaga" on storage.objects;
create policy "notas: equipe lê" on storage.objects for select to authenticated
  using (bucket_id = 'notas' and public.e_da_equipe());
create policy "notas: equipe envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'notas' and public.e_da_equipe());
create policy "notas: equipe altera" on storage.objects for update to authenticated
  using (bucket_id = 'notas' and public.e_da_equipe());
create policy "notas: equipe apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'notas' and public.e_da_equipe());

-- ---------- fase 3 ----------
drop policy "unidades: equipe faz tudo" on public.unidades_uso;
drop policy "insumos: equipe faz tudo" on public.insumos;
drop policy "precos: equipe faz tudo" on public.insumo_precos_historico;
drop policy "tracos: equipe faz tudo" on public.tracos;
drop policy "traco_itens: equipe faz tudo" on public.traco_itens;
drop policy "itens_por_peca: equipe faz tudo" on public.produto_itens_por_peca;
create policy "unidades: equipe faz tudo" on public.unidades_uso for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "insumos: equipe faz tudo" on public.insumos for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "precos: equipe faz tudo" on public.insumo_precos_historico for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "tracos: equipe faz tudo" on public.tracos for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "traco_itens: equipe faz tudo" on public.traco_itens for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
create policy "itens_por_peca: equipe faz tudo" on public.produto_itens_por_peca for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());

-- ---------- textos do site ----------
drop policy "perguntas: equipe grava" on public.perguntas_frequentes;
create policy "perguntas: equipe grava" on public.perguntas_frequentes for all to authenticated
  using (public.e_da_equipe()) with check (public.e_da_equipe());
