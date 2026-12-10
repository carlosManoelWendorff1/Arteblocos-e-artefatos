
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "categorias": {
                  Row: {
                    "descricao": string | null,"id": string,"nome": string,"ordem": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "descricao"?: string | null,"id"?: string,"nome": string,"ordem"?: number,"slug": string
                  }
                  Update: {
                    "descricao"?: string | null,"id"?: string,"nome"?: string,"ordem"?: number,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"clientes": {
                  Row: {
                    "atualizado_em": string,"cep": string | null,"cpf_cnpj": string | null,"criado_em": string,"criado_por": string | null,"endereco": string | null,"id": string,"nome": string,"observacao": string | null,"telefone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"cep"?: string | null,"cpf_cnpj"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"endereco"?: string | null,"id"?: string,"nome": string,"observacao"?: string | null,"telefone"?: string | null
                  }
                  Update: {
                    "atualizado_em"?: string,"cep"?: string | null,"cpf_cnpj"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"endereco"?: string | null,"id"?: string,"nome"?: string,"observacao"?: string | null,"telefone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"config_empresa": {
                  Row: {
                    "atualizado_em": string,"cnpj": string | null,"credito_link": string | null,"credito_logo": string | null,"credito_nome": string | null,"email": string | null,"endereco": string | null,"facebook": string | null,"id": number,"instagram": string | null,"mensagem_base": string,"nome": string,"proposta_acordo_texto": string | null,"proposta_entrega_padrao": string | null,"proposta_nota_texto": string | null,"proposta_observacao_padrao": string | null,"proposta_pagamento_padrao": string | null,"proposta_texto_padrao": string | null,"proposta_validade_dias": number,"sobre": string | null,"whatsapp": string,"whatsapp_2": string | null,"whatsapp_2_nome": string | null,"whatsapp_nome": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"cnpj"?: string | null,"credito_link"?: string | null,"credito_logo"?: string | null,"credito_nome"?: string | null,"email"?: string | null,"endereco"?: string | null,"facebook"?: string | null,"id"?: number,"instagram"?: string | null,"mensagem_base"?: string,"nome"?: string,"proposta_acordo_texto"?: string | null,"proposta_entrega_padrao"?: string | null,"proposta_nota_texto"?: string | null,"proposta_observacao_padrao"?: string | null,"proposta_pagamento_padrao"?: string | null,"proposta_texto_padrao"?: string | null,"proposta_validade_dias"?: number,"sobre"?: string | null,"whatsapp": string,"whatsapp_2"?: string | null,"whatsapp_2_nome"?: string | null,"whatsapp_nome"?: string | null
                  }
                  Update: {
                    "atualizado_em"?: string,"cnpj"?: string | null,"credito_link"?: string | null,"credito_logo"?: string | null,"credito_nome"?: string | null,"email"?: string | null,"endereco"?: string | null,"facebook"?: string | null,"id"?: number,"instagram"?: string | null,"mensagem_base"?: string,"nome"?: string,"proposta_acordo_texto"?: string | null,"proposta_entrega_padrao"?: string | null,"proposta_nota_texto"?: string | null,"proposta_observacao_padrao"?: string | null,"proposta_pagamento_padrao"?: string | null,"proposta_texto_padrao"?: string | null,"proposta_validade_dias"?: number,"sobre"?: string | null,"whatsapp"?: string,"whatsapp_2"?: string | null,"whatsapp_2_nome"?: string | null,"whatsapp_nome"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"contas_recebimento": {
                  Row: {
                    "ativo": boolean,"id": string,"nome": string,"ordem": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"id"?: string,"nome": string,"ordem"?: number
                  }
                  Update: {
                    "ativo"?: boolean,"id"?: string,"nome"?: string,"ordem"?: number
                  }
                  Relationships: [
                    
                  ]
                },"formas_pagamento": {
                  Row: {
                    "ativo": boolean,"id": string,"nome": string,"ordem": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"id"?: string,"nome": string,"ordem"?: number
                  }
                  Update: {
                    "ativo"?: boolean,"id"?: string,"nome"?: string,"ordem"?: number
                  }
                  Relationships: [
                    
                  ]
                },"insumo_precos_historico": {
                  Row: {
                    "id": string,"insumo_id": string,"preco": number,"valido_ate": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"insumo_id": string,"preco": number,"valido_ate"?: string
                  }
                  Update: {
                    "id"?: string,"insumo_id"?: string,"preco"?: number,"valido_ate"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "insumo_precos_historico_insumo_id_fkey"
      columns: ["insumo_id"]
isOneToOne: false
      referencedRelation: "insumos"
      referencedColumns: ["id"]
    }
                  ]
                },"insumos": {
                  Row: {
                    "ativo": boolean,"atualizado_em": string,"criado_em": string,"fator_conversao": number,"id": string,"nome": string,"preco_compra": number,"unidade_compra": string,"unidade_uso_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"fator_conversao": number,"id"?: string,"nome": string,"preco_compra": number,"unidade_compra": string,"unidade_uso_id": string
                  }
                  Update: {
                    "ativo"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"fator_conversao"?: number,"id"?: string,"nome"?: string,"preco_compra"?: number,"unidade_compra"?: string,"unidade_uso_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "insumos_unidade_uso_id_fkey"
      columns: ["unidade_uso_id"]
isOneToOne: false
      referencedRelation: "unidades_uso"
      referencedColumns: ["id"]
    }
                  ]
                },"movimentos_estoque": {
                  Row: {
                    "chave_envio": string | null,"criado_em": string,"criado_por": string | null,"data": string,"id": string,"motivo": string | null,"producao_id": string | null,"produto_id": string,"quantidade": number,"tipo": string,"venda_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "chave_envio"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"id"?: string,"motivo"?: string | null,"producao_id"?: string | null,"produto_id": string,"quantidade": number,"tipo": string,"venda_id"?: string | null
                  }
                  Update: {
                    "chave_envio"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"id"?: string,"motivo"?: string | null,"producao_id"?: string | null,"produto_id"?: string,"quantidade"?: number,"tipo"?: string,"venda_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "movimentos_estoque_producao_id_fkey"
      columns: ["producao_id"]
isOneToOne: false
      referencedRelation: "producoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentos_estoque_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "custo_produtos"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "movimentos_estoque_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "estoque_atual"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "movimentos_estoque_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentos_estoque_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_publicos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentos_estoque_venda_id_fkey"
      columns: ["venda_id"]
isOneToOne: false
      referencedRelation: "vendas"
      referencedColumns: ["id"]
    }
                  ]
                },"perfis": {
                  Row: {
                    "criado_em": string,"equipe": boolean,"id": string,"is_admin": boolean,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"equipe"?: boolean,"id": string,"is_admin"?: boolean,"nome": string
                  }
                  Update: {
                    "criado_em"?: string,"equipe"?: boolean,"id"?: string,"is_admin"?: boolean,"nome"?: string
                  }
                  Relationships: [
                    
                  ]
                },"perguntas_frequentes": {
                  Row: {
                    "criado_em": string,"id": string,"ordem": number,"pergunta": string,"resposta": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"id"?: string,"ordem"?: number,"pergunta": string,"resposta": string
                  }
                  Update: {
                    "criado_em"?: string,"id"?: string,"ordem"?: number,"pergunta"?: string,"resposta"?: string
                  }
                  Relationships: [
                    
                  ]
                },"producoes": {
                  Row: {
                    "betonadas": number | null,"chave_envio": string | null,"criado_em": string,"criado_por": string | null,"data": string,"id": string,"observacao": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "betonadas"?: number | null,"chave_envio"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"id"?: string,"observacao"?: string | null
                  }
                  Update: {
                    "betonadas"?: number | null,"chave_envio"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"id"?: string,"observacao"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"produto_fotos": {
                  Row: {
                    "altura": number | null,"caminho": string,"criado_em": string,"criado_por": string | null,"id": string,"largura": number | null,"ordem": number,"produto_id": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "altura"?: number | null,"caminho": string,"criado_em"?: string,"criado_por"?: string | null,"id"?: string,"largura"?: number | null,"ordem"?: number,"produto_id": string,"tipo": string
                  }
                  Update: {
                    "altura"?: number | null,"caminho"?: string,"criado_em"?: string,"criado_por"?: string | null,"id"?: string,"largura"?: number | null,"ordem"?: number,"produto_id"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "produto_fotos_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "custo_produtos"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "produto_fotos_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "estoque_atual"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "produto_fotos_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_fotos_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_publicos"
      referencedColumns: ["id"]
    }
                  ]
                },"produto_itens_por_peca": {
                  Row: {
                    "insumo_id": string,"produto_id": string,"quantidade": number
                  }
                  ComputedFields: never
                  Insert: {
                    "insumo_id": string,"produto_id": string,"quantidade": number
                  }
                  Update: {
                    "insumo_id"?: string,"produto_id"?: string,"quantidade"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "produto_itens_por_peca_insumo_id_fkey"
      columns: ["insumo_id"]
isOneToOne: false
      referencedRelation: "insumos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_itens_por_peca_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "custo_produtos"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "produto_itens_por_peca_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "estoque_atual"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "produto_itens_por_peca_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_itens_por_peca_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_publicos"
      referencedColumns: ["id"]
    }
                  ]
                },"produtos": {
                  Row: {
                    "altura_cm": number | null,"atualizado_em": string,"categoria_id": string | null,"comprimento_cm": number | null,"criado_em": string,"criado_por": string | null,"custo_manual": number | null,"descricao": string,"destaque": boolean,"estoque_minimo": number,"id": string,"kg_massa_por_peca": number | null,"largura_cm": number | null,"nome": string,"peso_kg": number | null,"preco_sugerido": number | null,"slug": string,"tamanho": string | null,"traco_id": string | null,"visivel_site": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "altura_cm"?: number | null,"atualizado_em"?: string,"categoria_id"?: string | null,"comprimento_cm"?: number | null,"criado_em"?: string,"criado_por"?: string | null,"custo_manual"?: number | null,"descricao"?: string,"destaque"?: boolean,"estoque_minimo"?: number,"id"?: string,"kg_massa_por_peca"?: number | null,"largura_cm"?: number | null,"nome": string,"peso_kg"?: number | null,"preco_sugerido"?: number | null,"slug": string,"tamanho"?: string | null,"traco_id"?: string | null,"visivel_site"?: boolean
                  }
                  Update: {
                    "altura_cm"?: number | null,"atualizado_em"?: string,"categoria_id"?: string | null,"comprimento_cm"?: number | null,"criado_em"?: string,"criado_por"?: string | null,"custo_manual"?: number | null,"descricao"?: string,"destaque"?: boolean,"estoque_minimo"?: number,"id"?: string,"kg_massa_por_peca"?: number | null,"largura_cm"?: number | null,"nome"?: string,"peso_kg"?: number | null,"preco_sugerido"?: number | null,"slug"?: string,"tamanho"?: string | null,"traco_id"?: string | null,"visivel_site"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "produtos_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produtos_traco_id_fkey"
      columns: ["traco_id"]
isOneToOne: false
      referencedRelation: "custo_tracos"
      referencedColumns: ["traco_id"]
    },{
      foreignKeyName: "produtos_traco_id_fkey"
      columns: ["traco_id"]
isOneToOne: false
      referencedRelation: "tracos"
      referencedColumns: ["id"]
    }
                  ]
                },"proposta_itens": {
                  Row: {
                    "id": string,"ordem": number,"produto_id": string,"proposta_id": string,"quantidade": number,"valor_unitario": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"ordem"?: number,"produto_id": string,"proposta_id": string,"quantidade": number,"valor_unitario": number
                  }
                  Update: {
                    "id"?: string,"ordem"?: number,"produto_id"?: string,"proposta_id"?: string,"quantidade"?: number,"valor_unitario"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "proposta_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "custo_produtos"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "proposta_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "estoque_atual"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "proposta_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "proposta_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_publicos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "proposta_itens_proposta_id_fkey"
      columns: ["proposta_id"]
isOneToOne: false
      referencedRelation: "propostas"
      referencedColumns: ["id"]
    }
                  ]
                },"propostas": {
                  Row: {
                    "aceita_em": string | null,"ano": number,"atualizado_em": string,"chave_envio": string | null,"cliente_id": string | null,"criado_em": string,"criado_por": string | null,"data": string,"entrega_texto": string | null,"enviada_em": string | null,"frete_tipo": string,"frete_valor": number,"id": string,"numero": string | null,"observacao": string | null,"pagamento_texto": string | null,"sequencia": number,"status": string,"texto_explicativo": string | null,"total": number,"total_produtos": number,"validade": string,"venda_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aceita_em"?: string | null,"ano": number,"atualizado_em"?: string,"chave_envio"?: string | null,"cliente_id"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"entrega_texto"?: string | null,"enviada_em"?: string | null,"frete_tipo"?: string,"frete_valor"?: number,"id"?: string,"numero"?: never,"observacao"?: string | null,"pagamento_texto"?: string | null,"sequencia": number,"status"?: string,"texto_explicativo"?: string | null,"total"?: number,"total_produtos"?: number,"validade": string,"venda_id"?: string | null
                  }
                  Update: {
                    "aceita_em"?: string | null,"ano"?: number,"atualizado_em"?: string,"chave_envio"?: string | null,"cliente_id"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"entrega_texto"?: string | null,"enviada_em"?: string | null,"frete_tipo"?: string,"frete_valor"?: number,"id"?: string,"numero"?: never,"observacao"?: string | null,"pagamento_texto"?: string | null,"sequencia"?: number,"status"?: string,"texto_explicativo"?: string | null,"total"?: number,"total_produtos"?: number,"validade"?: string,"venda_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "propostas_cliente_id_fkey"
      columns: ["cliente_id"]
isOneToOne: false
      referencedRelation: "clientes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "propostas_venda_id_fkey"
      columns: ["venda_id"]
isOneToOne: false
      referencedRelation: "vendas"
      referencedColumns: ["id"]
    }
                  ]
                },"traco_itens": {
                  Row: {
                    "insumo_id": string,"quantidade": number,"traco_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "insumo_id": string,"quantidade": number,"traco_id": string
                  }
                  Update: {
                    "insumo_id"?: string,"quantidade"?: number,"traco_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "traco_itens_insumo_id_fkey"
      columns: ["insumo_id"]
isOneToOne: false
      referencedRelation: "insumos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "traco_itens_traco_id_fkey"
      columns: ["traco_id"]
isOneToOne: false
      referencedRelation: "custo_tracos"
      referencedColumns: ["traco_id"]
    },{
      foreignKeyName: "traco_itens_traco_id_fkey"
      columns: ["traco_id"]
isOneToOne: false
      referencedRelation: "tracos"
      referencedColumns: ["id"]
    }
                  ]
                },"tracos": {
                  Row: {
                    "ativo": boolean,"atualizado_em": string,"criado_em": string,"id": string,"nome": string,"outros_custos": number,"outros_descricao": string | null,"perda_percentual": number,"rendimento_kg": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"id"?: string,"nome": string,"outros_custos"?: number,"outros_descricao"?: string | null,"perda_percentual"?: number,"rendimento_kg": number
                  }
                  Update: {
                    "ativo"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"id"?: string,"nome"?: string,"outros_custos"?: number,"outros_descricao"?: string | null,"perda_percentual"?: number,"rendimento_kg"?: number
                  }
                  Relationships: [
                    
                  ]
                },"unidades_uso": {
                  Row: {
                    "ativo": boolean,"id": string,"nome": string,"ordem": number,"volume_litros": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"id"?: string,"nome": string,"ordem"?: number,"volume_litros"?: number | null
                  }
                  Update: {
                    "ativo"?: boolean,"id"?: string,"nome"?: string,"ordem"?: number,"volume_litros"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"venda_itens": {
                  Row: {
                    "custo_unitario_snapshot": number | null,"id": string,"produto_id": string,"quantidade": number,"valor_unitario": number,"venda_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "custo_unitario_snapshot"?: number | null,"id"?: string,"produto_id": string,"quantidade": number,"valor_unitario": number,"venda_id": string
                  }
                  Update: {
                    "custo_unitario_snapshot"?: number | null,"id"?: string,"produto_id"?: string,"quantidade"?: number,"valor_unitario"?: number,"venda_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "venda_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "custo_produtos"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "venda_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "estoque_atual"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "venda_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venda_itens_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_publicos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venda_itens_venda_id_fkey"
      columns: ["venda_id"]
isOneToOne: false
      referencedRelation: "vendas"
      referencedColumns: ["id"]
    }
                  ]
                },"vendas": {
                  Row: {
                    "atualizado_em": string,"cancelada": boolean,"cancelada_em": string | null,"chave_envio": string | null,"cliente_id": string | null,"conta_id": string | null,"criado_em": string,"criado_por": string | null,"data": string,"entregue": boolean,"forma_pagamento_id": string | null,"frete_cobrado": boolean,"frete_valor": number,"id": string,"nota_emitida": boolean,"nota_pdf_caminho": string | null,"observacao": string | null,"pago": boolean,"parcelas": number,"proposta_id": string | null,"total": number,"total_produtos": number,"valor_pago": number
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"cancelada"?: boolean,"cancelada_em"?: string | null,"chave_envio"?: string | null,"cliente_id"?: string | null,"conta_id"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"entregue"?: boolean,"forma_pagamento_id"?: string | null,"frete_cobrado"?: boolean,"frete_valor"?: number,"id"?: string,"nota_emitida"?: boolean,"nota_pdf_caminho"?: string | null,"observacao"?: string | null,"pago"?: boolean,"parcelas"?: number,"proposta_id"?: string | null,"total"?: number,"total_produtos"?: number,"valor_pago"?: number
                  }
                  Update: {
                    "atualizado_em"?: string,"cancelada"?: boolean,"cancelada_em"?: string | null,"chave_envio"?: string | null,"cliente_id"?: string | null,"conta_id"?: string | null,"criado_em"?: string,"criado_por"?: string | null,"data"?: string,"entregue"?: boolean,"forma_pagamento_id"?: string | null,"frete_cobrado"?: boolean,"frete_valor"?: number,"id"?: string,"nota_emitida"?: boolean,"nota_pdf_caminho"?: string | null,"observacao"?: string | null,"pago"?: boolean,"parcelas"?: number,"proposta_id"?: string | null,"total"?: number,"total_produtos"?: number,"valor_pago"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendas_cliente_id_fkey"
      columns: ["cliente_id"]
isOneToOne: false
      referencedRelation: "clientes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendas_conta_id_fkey"
      columns: ["conta_id"]
isOneToOne: false
      referencedRelation: "contas_recebimento"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendas_forma_pagamento_id_fkey"
      columns: ["forma_pagamento_id"]
isOneToOne: false
      referencedRelation: "formas_pagamento"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendas_proposta_id_fkey"
      columns: ["proposta_id"]
isOneToOne: true
      referencedRelation: "propostas"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "custo_produtos": {
                  Row: {
                    "custo_por_peca": number | null,"produto_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"custo_tracos": {
                  Row: {
                    "custo_betonada": number | null,"custo_por_kg": number | null,"massa_aproveitada_kg": number | null,"traco_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"estoque_atual": {
                  Row: {
                    "estoque_minimo": number,"nome": string,"produto_id": string,"quantidade": number | null,"slug": string,"visivel_site": boolean
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"produtos_publicos": {
                  Row: {
                    "altura_cm": number | null,"atualizado_em": string,"categoria_id": string | null,"comprimento_cm": number | null,"criado_em": string,"descricao": string,"destaque": boolean,"id": string,"largura_cm": number | null,"nome": string,"peso_kg": number | null,"slug": string,"tamanho": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "altura_cm"?: number | null,"atualizado_em"?: string | null,"categoria_id"?: string | null,"comprimento_cm"?: number | null,"criado_em"?: string | null,"descricao"?: string | null,"destaque"?: boolean | null,"id"?: string | null,"largura_cm"?: number | null,"nome"?: string | null,"peso_kg"?: number | null,"slug"?: string | null,"tamanho"?: string | null
                         }
                        Update: {
                           "altura_cm"?: number | null,"atualizado_em"?: string | null,"categoria_id"?: string | null,"comprimento_cm"?: number | null,"criado_em"?: string | null,"descricao"?: string | null,"destaque"?: boolean | null,"id"?: string | null,"largura_cm"?: number | null,"nome"?: string | null,"peso_kg"?: number | null,"slug"?: string | null,"tamanho"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "produtos_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "cancelar_venda":
{ Args: { "p_id": string }; Returns: undefined
                           },
"definir_itens_por_peca":
{ Args: { "p_itens": Json,"p_produto": string }; Returns: undefined
                           },
"duplicar_produto":
{ Args: { "p_id": string,"p_nome": string,"p_slug": string }; Returns: string
                           },
"e_da_equipe":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"estoque_em":
{ Args: { "p_data": string }; Returns: {
              "nome": string,"produto_id": string,"quantidade": number
            }[]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"proposta_para_venda":
{ Args: { "p_id": string }; Returns: string
                           },
"registrar_producao":
{ Args: { "p_betonadas": number,"p_chave"?: string,"p_data": string,"p_itens": Json,"p_observacao": string }; Returns: string
                           },
"reordenar_fotos":
{ Args: { "p_ids": (string)[],"p_produto": string }; Returns: undefined
                           },
"reordenar_perguntas":
{ Args: { "p_ids": (string)[] }; Returns: undefined
                           },
"salvar_produto":
{ Args: { "p_id": string,"p_itens": Json,"p_produto": Json }; Returns: string
                           },
"salvar_proposta":
{ Args: { "p_id": string,"p_itens": Json,"p_proposta": Json }; Returns: string
                           },
"salvar_traco":
{ Args: { "p_id": string,"p_itens": Json,"p_traco": Json }; Returns: string
                           },
"salvar_venda":
{ Args: { "p_id": string,"p_itens": Json,"p_venda": Json }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
