-- Cria perfil para usuários que já existiam antes do gatilho ao_criar_usuario.
insert into public.perfis (id, nome)
select u.id, coalesce(u.raw_user_meta_data ->> 'nome', split_part(u.email, '@', 1))
from auth.users u
on conflict (id) do nothing;
