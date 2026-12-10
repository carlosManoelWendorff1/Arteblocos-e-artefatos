-- CEP do cliente (para a nota fiscal) e todos os textos da proposta editáveis nas Configurações.

alter table public.clientes
  add column cep text check (cep is null or cep ~ '^\d{8}$');

alter table public.config_empresa
  add column proposta_entrega_padrao text,
  add column proposta_pagamento_padrao text,
  add column proposta_observacao_padrao text,
  add column proposta_nota_texto text,
  add column proposta_acordo_texto text;

update public.config_empresa set
  proposta_entrega_padrao = coalesce(proposta_entrega_padrao, 'Entrega combinada depois da aprovação. Peças que não temos prontas entram na próxima produção, e avisamos o prazo antes.'),
  proposta_pagamento_padrao = coalesce(proposta_pagamento_padrao, 'Pix, dinheiro ou cartão. Combinamos a forma de pagamento na aprovação.'),
  proposta_nota_texto = coalesce(proposta_nota_texto, 'Para emitirmos a nota fiscal, precisamos destes dados. Preencha aqui ou mande pelo WhatsApp.'),
  proposta_acordo_texto = coalesce(proposta_acordo_texto, 'Aprovo esta proposta nas condições acima.');
