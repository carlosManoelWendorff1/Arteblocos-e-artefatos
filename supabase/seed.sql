-- Dados de exemplo (placeholders) para desenvolvimento.
insert into public.config_empresa (id, whatsapp, email, instagram, facebook, endereco)
values (1, '47999266767', 'arteblocoseartefatos@gmail.com', '@arteblocos_vestire', 'Arteblocos Artefatos',
        'Rua José Titz, 130, Três Rios do Sul, Jaraguá do Sul/SC, 89254-190')
on conflict (id) do nothing;

insert into public.categorias (nome, slug, ordem) values
  ('Pisantes', 'pisantes', 1),
  ('Bancos', 'bancos', 2),
  ('Capas de muro', 'capas-de-muro', 3),
  ('Vasos', 'vasos', 4),
  ('Blocos', 'blocos', 5)
on conflict (slug) do nothing;

insert into public.produtos (nome, slug, categoria_id, descricao, comprimento_cm, largura_cm, altura_cm, peso_kg, preco_sugerido, destaque, visivel_site)
select v.nome, v.slug, c.id, v.descricao, v.comp, v.larg, v.alt, v.peso, v.preco, v.destaque, v.visivel
from (values
  ('Pisante 40×40', 'pisante-40x40', 'pisantes', 'Pisante de concreto com acabamento rústico, ideal para caminhos em gramados e jardins. Antiderrapante e resistente ao tempo.', 40, 40, 5, 18, 11.00, true, true),
  ('Pisante 50×50', 'pisante-50x50', 'pisantes', 'Pisante maior, para passagens largas e áreas de circulação.', 50, 50, 5, 28, 16.00, false, true),
  ('Banco de jardim', 'banco-de-jardim', 'bancos', 'Banco de concreto para jardins, varandas e áreas externas.', 120, 40, 45, 90, 380.00, true, true),
  ('Capa de muro 17', 'capa-de-muro-17', 'capas-de-muro', 'Capa de muro com pingadeira, protege da chuva e dá acabamento.', 50, 17, 5, 8, 20.00, true, true),
  ('Capa de muro 21', 'capa-de-muro-21', 'capas-de-muro', 'Capa de muro com pingadeira, protege da chuva e dá acabamento.', 50, 21, 5, 10, 24.00, false, true),
  ('Capa de muro 23', 'capa-de-muro-23', 'capas-de-muro', 'Capa de muro com pingadeira, protege da chuva e dá acabamento.', 50, 23, 5, 11, 26.00, false, true),
  ('Vaso cachepô', 'vaso-cachepo', 'vasos', 'Vaso de concreto para plantas, com furo de drenagem.', 40, 40, 40, 25, 90.00, true, true),
  ('Bloco decorativo', 'bloco-decorativo', 'blocos', 'Bloco vazado decorativo para muros e divisórias.', 39, 19, 9, 12, 9.00, false, true),
  ('Produto oculto (teste)', 'produto-oculto-seed', 'blocos', 'Não deve aparecer no site.', null, null, null, null, 1.00, false, false)
) as v(nome, slug, cat, descricao, comp, larg, alt, peso, preco, destaque, visivel)
join public.categorias c on c.slug = v.cat
on conflict (slug) do nothing;
