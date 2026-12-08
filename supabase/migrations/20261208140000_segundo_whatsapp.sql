-- Segundo WhatsApp de contato e um nome opcional para cada número (ex.: "Vendas", "Fábrica").
-- Os botões de pedido continuam usando o número principal.
alter table public.config_empresa
  add column whatsapp_nome text,
  add column whatsapp_2 text,
  add column whatsapp_2_nome text;
