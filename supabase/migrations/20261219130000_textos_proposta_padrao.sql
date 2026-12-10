-- Os textos iniciais da proposta passam a ser o valor padrão das colunas: um banco novo
-- (o seed cria a linha de config depois das migrações) também começa com eles.

alter table public.config_empresa
  alter column proposta_texto_padrao set default $texto$Nossas peças são feitas à mão, uma a uma, em cimento, areia e pedrisco, na nossa fábrica em Jaraguá do Sul. Cada peça passa pela cura antes de sair, para chegar firme e resistente.

Como funciona: depois que você aprovar esta proposta, combinamos a data de entrega ou de retirada. Peças que não temos prontas entram na próxima produção, e avisamos o prazo antes.

Cuidados: as peças são pesadas — descarregue com cuidado e assente sobre base firme e nivelada. Pequenas variações de cor e textura são naturais do material artesanal.

Ficamos à disposição para tirar dúvidas pelo WhatsApp.$texto$,
  alter column proposta_entrega_padrao set default 'Entrega combinada depois da aprovação. Peças que não temos prontas entram na próxima produção, e avisamos o prazo antes.',
  alter column proposta_pagamento_padrao set default 'Pix, dinheiro ou cartão. Combinamos a forma de pagamento na aprovação.',
  alter column proposta_nota_texto set default 'Para emitirmos a nota fiscal, precisamos destes dados. Preencha aqui ou mande pelo WhatsApp.',
  alter column proposta_acordo_texto set default 'Aprovo esta proposta nas condições acima.';
