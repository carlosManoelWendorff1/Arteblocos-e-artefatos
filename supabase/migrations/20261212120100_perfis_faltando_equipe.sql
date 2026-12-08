-- Contas que já existiam e ainda não tinham perfil (criadas antes do gatilho ao_criar_usuario)
-- também são da equipe: sem isto elas perderiam o acesso com a regra "só a equipe".
insert into public.perfis (id, nome, equipe)
select u.id, coalesce(u.raw_user_meta_data ->> 'nome', split_part(u.email, '@', 1)), true
from auth.users u
on conflict (id) do nothing;
