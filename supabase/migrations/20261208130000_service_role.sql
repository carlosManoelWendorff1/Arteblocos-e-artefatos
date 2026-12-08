-- A chave secreta (service_role) é usada só no servidor: testes, backups e manutenção.
-- Projetos novos do Supabase não dão permissão automática em tabelas novas, então concedemos aqui.
grant select, insert, update, delete on public.perfis, public.config_empresa, public.categorias,
  public.produtos, public.produto_fotos to service_role;
grant select on public.produtos_publicos to service_role;
