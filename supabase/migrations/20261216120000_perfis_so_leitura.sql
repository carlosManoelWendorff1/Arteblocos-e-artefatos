-- O app nunca altera perfis. O update liberado para "authenticated" só deixava um admin
-- mudar a coluna equipe de qualquer um pela API. Perfis passam a ser alterados só pelo
-- painel do Supabase (service_role). Só tira permissão: o código anterior não a usa.
revoke update on public.perfis from authenticated;
drop policy if exists "perfis: admin altera" on public.perfis;
