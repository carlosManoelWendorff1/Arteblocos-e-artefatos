# Arteblocos e Artefatos — Site + Sistema de Gestão

**Data:** 2026-12-08
**Status:** aprovado (2026-12-08), com ajustes do roast: fases de entrega, backups e % de perda

## 1. Intenção e porquê

A Arteblocos e Artefatos é uma pequena fábrica familiar de artefatos de cimento (Jaraguá do Sul/SC). Hoje todo o controle — estoque, custos, vendas, notas — é feito **no caderno ou de cabeça**. O objetivo é:

1. **Catálogo público** com a identidade da empresa, que leva o cliente para conversar no WhatsApp com quem vende (a mãe).
2. **Sistema de gestão (admin)** que substitui o caderno: produtos, custo de produção por traço, margem, estoque, vendas, clientes e um relatório mensal.

Os usuários do admin **não têm familiaridade com tecnologia** (o pai mal usa computador). Se o sistema for mais difícil que o caderno, eles voltam para o caderno — esse é o critério que guia todas as decisões de interface.

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**
- Catálogo bonito, rápido no celular, fiel à identidade visual, com botão de WhatsApp por produto.
- Calcular o custo real de cada peça a partir do traço (receita da betonada) e dos preços dos insumos, e mostrar a margem.
- Saber a qualquer momento quanto tem de cada peça em estoque.
- Registrar todas as vendas com os dados necessários para emitir nota, e acompanhar o que falta (nota, entrega, pagamento).
- Gerar com um botão o relatório consolidado do mês.

**Não-objetivos (fora desta versão)**
- Emitir nota fiscal (o sistema só registra que foi emitida e guarda o PDF).
- Mostrar preços no catálogo (vendas são negociadas no WhatsApp/presencialmente, com desconto).
- Venda/pagamento online, carrinho, checkout.
- Controle de estoque de insumos (quanto cimento tem no galpão).
- Despesas gerais da fábrica (luz, combustível, salários) como módulo próprio.
- Níveis de permissão entre usuários.

**Fase 2 (depois)**
- Tela de relatórios com gráficos (vendas por mês, produtos mais vendidos, margem ao longo do tempo).

**Anti-objetivos (seria fracasso mesmo funcionando)**
- Telas que exigem digitação longa ou várias etapas para tarefas do dia a dia (registrar betonada, registrar venda).
- Jargão técnico na interface ("SKU", "CRUD", "dashboard", "submit").
- Perder dados por erro de clique sem possibilidade de corrigir/desfazer.
- Admin que só funciona bem no computador.

## 3. Restrições

- **Stack:** Next.js (App Router), deploy na Vercel. Supabase para banco (Postgres), autenticação e armazenamento de arquivos.
- **Mobile first** em tudo; o admin também precisa funcionar bem no computador (a mãe cadastra produtos por lá).
- **Idioma:** português do Brasil, valores em R$, datas dd/mm/aaaa.
- **Custo:** caber nos planos gratuitos (Vercel Hobby, Supabase Free).
- **Privacidade:** PDFs de notas e dados de clientes (CPF/CNPJ, endereço) nunca são públicos.

## 4. Abordagens consideradas

| Abordagem | Prós | Contras |
|---|---|---|
| **A) Next.js + Supabase** ✅ escolhida | Banco, login e arquivos num serviço só; sessão persistente pronta; bucket privado para notas; painel de tabela para corrigir dados manualmente | Plano grátis pausa após 7 dias sem nenhum acesso (mitigado com ping diário — ver §9) |
| B) Next.js + Neon + Vercel Blob + Better Auth/Auth.js | Tudo gerenciado pelo painel da Vercel | Três peças para integrar e manter; login montado à mão |
| C) Google Sheets / CMS headless como backend | Rápido para o catálogo | Ruim para dados relacionados (traço → custo → estoque → vendas) e cálculos |

**Escolha do usuário:** A (Supabase).

## 5. Identidade visual

Fonte: pasta `design choices/`.

- **Nome:** "arteblocos e artefatos" (com "e", como no cartão de visita), sempre em minúsculas no logotipo. Slogan: "produção artesanal".
- **Cores:**
  - Terracota ≈ `#D18A5C` (ícone, destaques, botões de ação).
  - Verde escuro oficial: **`#3F4E41`** (decidido pelo usuário; o `#2E4B32` do cartão não é usado).
  - Fundos claros: off-white/cinza-claro com a textura de padrão geométrico do verso do cartão como recurso decorativo.
- **Tipografia:** o documento cita "fonte com serifa", mas o logotipo usa uma sans-serif condensada e muito pesada (nome) e uma sans-serif leve em itálico espaçado (slogan). **Seguir o que o logotipo usa.** Identificar as fontes no `.ai` original; se não for possível, usar equivalentes do Google Fonts (decisão do builder).
- **Ícone:** o monograma "a b f" — usar como favicon e ícone do app instalado (PWA).
- **Logos disponíveis:** PNGs `Logotipo Arteblocos Artefatos-01..07`, `.ai` e `.pdf` vetoriais.
- Telas desenhadas no Figma (arquivo "Arteblocos e Artefatos — Site e Admin") e aprovadas pelo usuário. Como o plano gratuito do Figma limita a integração, a referência de design passa a viver no repositório (`docs/design/`: tokens + PNGs exportados das telas), e o refinamento visual é feito no próprio site, com preview no navegador.
- **Fontes escolhidas:** Teko (títulos — a mais próxima do logotipo) e Jost (texto e slogan), via Google Fonts.

## 6. Parte pública — Catálogo

**Páginas**
- **Início:** logo + slogan, breve "quem somos / produção artesanal", produtos em destaque, lista de categorias, contato.
- **Catálogo:** grade de produtos, filtro por categoria.
- **Produto:** galeria de fotos, nome, descrição, medidas/peso, botão **"Pedir no WhatsApp"**.
- **Contato/rodapé:** WhatsApp, e-mail, Instagram, Facebook, endereço com link para o mapa.

**Botão WhatsApp:** abre `https://wa.me/<número configurado>?text=<mensagem>` com mensagem pré-preenchida, ex.: "Olá! Vi no site e tenho interesse no *Banco de jardim*." Número e texto-base configuráveis no admin. Também um botão flutuante de WhatsApp geral em todas as páginas.

**Regras:** sem preços. Só aparecem produtos marcados como "mostrar no site". Estoque não aparece no site.

**Técnico:** páginas renderizadas no servidor com revalidação ao salvar um produto no admin (rápido e bom para Google). Metadados para compartilhamento (foto do produto aparece ao mandar o link no WhatsApp). SEO local básico (nome, cidade, endereço).

## 7. Parte privada — Admin

### 7.1 Acesso
- Login por e-mail + senha (Supabase Auth). **Sem cadastro público**: o administrador (filho) cria as contas.
- Usuários previstos: filho, mãe, pai. Todos veem e fazem tudo. **Cada registro guarda quem o criou.**
- Sessão longa (fica logado no celular).
- Admin instalável na tela inicial do celular (PWA: manifest, ícone, tela cheia).

### 7.2 Tela inicial do admin
Pensada para o celular, com botões grandes:

```
[ + Fiz uma betonada ]   [ + Registrar venda ]
[ + Nova proposta ]

⚠ Pendências
  3 vendas sem nota emitida
  2 vendas não entregues
  1 venda a receber (R$ 450,00)
  2 produtos com estoque baixo

Menu: Produtos · Estoque · Vendas · Propostas · Clientes · Insumos e Traços · Relatórios · Configurações
```
Cada pendência leva à lista filtrada correspondente.

### 7.3 Insumos e custos

**Unidades de medida de uso** (cadastráveis): ex. "Balde" = 18 litros, "Carrinho" = 60 litros, "Saco".

**Insumo:**
- Nome (Areia, Brita, Cimento, Ferro, Desmoldante…)
- Unidade de compra (m³, saco 50 kg, kg, metro, unidade…) e **preço por unidade de compra**
- Unidade de uso (balde, saco, kg…) e **fator de conversão**: quantas unidades de uso cabem em 1 unidade de compra.
  - Assistente: se a compra é em m³ e a unidade de uso tem volume em litros, o sistema calcula sozinho (1 m³ = 1000 L ÷ 18 L ≈ 55,6 baldes). O valor pode ser sobrescrito manualmente.
  - Ex.: Cimento comprado em saco e usado em saco → fator 1.
- Custo por unidade de uso = preço de compra ÷ fator (exibido).
- **Histórico de preços:** ao alterar o preço, guarda o anterior com data.

**Traço (receita da massa)** — cadastro próprio, independente do produto, porque **uma betonada pode encher formas de produtos diferentes** (decidido pelo usuário). Pode haver mais de um traço (ex.: "massa padrão", "massa fina").
- Itens por betonada: insumo + quantidade em unidade de uso (ex.: 1 saco de cimento, 3 baldes de areia, 3 baldes de brita). Aceita decimais.
- **Outros custos por betonada** (valor em R$ com descrição livre, ex.: "energia + desmoldante" R$ 15,00).
- **Rendimento em kg de massa** por betonada. Para quem pensa em peças, um assistente pergunta "uma betonada enche quantas peças de qual produto?" (ex.: 30 pisantes de 20 kg) e calcula o rendimento (600 kg). Editável.
- **% de perda** por betonada (massa que sobra, cai ou é descartada; padrão 0%, editável). O custo por kg considera só a massa aproveitada.
- Resultado: custo da betonada e **custo por kg de massa**.

**Custo do produto:**
- Traço usado + **kg de massa por peça** (padrão = peso da peça; editável).
- **Itens por peça** opcionais (ex.: ferro: 2 m por peça). *Decisão minha.*
- Custo por peça = kg de massa × custo/kg do traço + itens por peça.
- **Produto sem traço** (ex.: item comprado para revenda): **custo manual por peça**. *Decisão minha.*
- Sempre exibido: **custo por peça**, preço de venda sugerido, **margem em R$ e %**.

*Decisão minha (modelo):* custo por kg de massa em vez de "rendimento em peças por produto" — é o que permite dividir uma betonada entre produtos e bate com o raciocínio do usuário ("a peça pesa 20 kg e é feita com 20 kg de massa").

```
Massa padrão — 1 betonada rende 600 kg
  1 saco de cimento   R$ 38,00
  3 baldes de areia   R$  5,40
  3 baldes de brita   R$  6,00
  Outros              R$ 15,00
  ------------------------------
  Custo da betonada: R$ 64,40  →  R$ 0,107 por kg

Pisante 40×40 — 20 kg de massa padrão
  Massa  20 kg × R$ 0,107   R$ 2,15
  Custo por peça: R$ 2,15   Venda: R$ 6,00   Margem: R$ 3,85 (64%)
```
- Ao mudar o preço de um insumo, o custo de **todos** os produtos é recalculado na hora (cálculo sempre derivado, nunca copiado).
- **Comparativo de margens:** lista de todos os produtos com custo, preço sugerido e margem, ordenável — para ver quais estão dando pouco lucro.

### 7.4 Produtos
- Nome, categoria, descrição, **medidas (comprimento × largura × altura), tamanho e peso** de cada peça, **preço de venda sugerido** (só no admin), estoque mínimo (alerta), "mostrar no site" (sim/não), traço.
- **Fotos, com tipo:**
  - **Estúdio** — a peça solta, com fundo transparente (PNG). É a imagem principal, usada nos cards do catálogo. Deve ficar bem sobre os fundos da identidade.
  - **Ambiente/instalação** — a peça aplicada no cliente (ex.: pisante num gramado). Aparecem na galeria da página do produto.
  - **Medidas** — imagem editada com as cotas/dimensões (será produzida depois; o tipo já existe no cadastro).
- Upload de foto direto da câmera do celular ou do computador; o sistema redimensiona/comprime preservando a transparência dos PNG.
- Enquanto não houver fotos reais, usar **placeholders** (produtos e imagens de exemplo).
- Categorias cadastráveis.
- **Variações** (ex.: capa de muro de 17, 21 e 23 cm de largura) são cadastradas como **produtos diferentes**, cada um com estoque, custo e fotos próprios (decidido pelo usuário). Botão **"Duplicar produto"** para agilizar o cadastro de variações. *Decisão minha.*

### 7.5 Estoque
- Estoque é calculado a partir de **movimentações** (nunca um número digitado solto):
  - **Produção:** data, nº de betonadas (informativo) e **um ou mais produtos com a quantidade de peças boas** produzidas de cada. Entrada.
  - **Venda:** saída automática ao registrar a venda.
  - **Ajuste:** correção manual com motivo obrigatório (quebra, contagem, uso próprio, doação). Entrada ou saída.
- Tela de estoque: lista de produtos com quantidade atual, destaque para os abaixo do mínimo; histórico de movimentações por produto.
- Estoque pode ficar negativo (vendeu antes de registrar a produção) — mostra alerta, não bloqueia.

**Fluxo "Fiz uma betonada"** (meta: poucos toques, caso comum de 1 produto em ≤ 4): tocar nos produtos feitos (lista com foto) → informar quantas peças de cada (botões +/−; sugestão calculada pelo rendimento do traço ÷ kg por peça, dividida entre os produtos escolhidos) → salvar.

### 7.6 Vendas
**Venda:**
- Data (padrão hoje), cliente (busca ou cadastro rápido na mesma tela; pode ser "cliente avulso" sem cadastro)
- Itens: produto + quantidade + **valor unitário** (pré-preenchido com o preço sugerido, editável para desconto). Vários itens por venda. Total calculado, com possibilidade de editar o total final (desconto no total).
- **Forma de pagamento** — lista cadastrável (Pix, Dinheiro, Cartão de crédito, Cartão de débito, Boleto…)
- **Frete** — opcional: cobrado (valor) ou não cobrado. Somado ao total da venda, mas **separado** da receita dos produtos (não entra no lucro dos produtos; aparece à parte no relatório).
- **Condição** — à vista / parcelado (nº de parcelas), apenas informativo. **Parcelas não são controladas individualmente** (decidido pelo usuário).
- **Valor pago** e **conta que recebeu** — lista cadastrável (Viacred, Caixa, Dinheiro em mãos…). Opcional.
- **Pagamento:** pago / a receber (a pendência "a receber" mostra total − valor pago)
- **Nota fiscal emitida:** sim/não + **anexo PDF** da nota (opcional). Armazenado em bucket privado.
- **Entregue:** sim/não
- Observação livre
- Quem registrou (automático)
- **Custo snapshot:** ao salvar, grava o custo por peça vigente de cada item (para o relatório de lucro não mudar quando o cimento subir no mês seguinte).

**Lista de vendas:** filtros por mês, cliente, "sem nota", "não entregue", "a receber". Marcar nota/entregue/pago direto na lista com um toque.

**Editar venda:** permitido (erros de digitação serão comuns). Ao salvar, as movimentações de estoque da venda são refeitas para refletir os novos itens; o custo snapshot dos itens que já existiam é mantido, itens novos recebem o custo vigente. *Decisão minha.*

**Cancelar venda:** marca como cancelada (não apaga) e devolve o estoque.

**Botão "Copiar dados para nota":** copia num texto organizado cliente, CPF/CNPJ, endereço, itens, quantidades e valores, para colar no emissor que a mãe já usa.

### 7.7 Propostas de venda (versão inicial)
Hoje a empresa envia ao cliente uma proposta com o pedido, frete e uma explicação de como o serviço será prestado, para o cliente saber exatamente o que está comprando. O sistema gera essa proposta em **PDF** com a identidade da empresa. É uma **primeira versão** para o filho mostrar aos pais e ajustar.

**Proposta:**
- Número sequencial (ex.: 2026-014), data, **validade** (padrão 15 dias — *decisão minha*), cliente.
- Itens: produto (com a **foto de estúdio**), medidas, quantidade, valor unitário, subtotal.
- **Frete:** cobrado (valor) / não cobrado / retirada na fábrica.
- **Entrega:** prazo e informações de entrega (texto).
- Forma e condição de pagamento.
- **Texto explicativo** (o que é o produto, como o serviço é prestado, cuidados, garantia…): vem de um **modelo padrão** editável em Configurações e pode ser ajustado em cada proposta.
- Observações.
- Status: rascunho / enviada / aceita / recusada.

**PDF:** cabeçalho com logo e contatos, itens com fotos, totais, frete, entrega, pagamento, texto explicativo, validade, espaço para "de acordo" do cliente. Botões **Baixar PDF** e **Enviar no WhatsApp** (abre o WhatsApp do cliente com mensagem + link/arquivo; no celular, usa o compartilhamento nativo para anexar o PDF).

**"Transformar em venda":** proposta aceita vira venda com um toque, já preenchida (itens, cliente, frete). Proposta não mexe no estoque.

*Decisão minha:* gerar o PDF no servidor (`@react-pdf/renderer`), e não pelo "imprimir" do navegador — no celular o imprimir é confuso, e o PDF precisa ser um arquivo para enviar ao cliente.

### 7.8 Clientes
- Nome, telefone (com botão para abrir WhatsApp), CPF/CNPJ, endereço de entrega, observação.
- Histórico de compras e propostas do cliente.

### 7.9 Relatório mensal
- Botão "Gerar relatório de **<mês anterior>**" + seletor para qualquer mês.
- Conteúdo:
  - Total vendido (bruto) e nº de vendas
  - Custo de produção das peças vendidas (pelo snapshot) e **lucro bruto** (vendido − custo)
  - Frete cobrado no mês (separado)
  - Propostas enviadas / aceitas no mês
  - Total por forma de pagamento e por conta de recebimento
  - Produtos mais vendidos (quantidade e valor)
  - Produção do mês (peças por produto)
  - Pendências: vendas a receber, sem nota, não entregues
  - Estoque no fim do mês
- Formato: página otimizada para impressão / "Salvar como PDF" do navegador. Gerado sob demanda a partir dos dados (não precisa armazenar).

### 7.10 Configurações
- Dados da empresa: número de WhatsApp de vendas, mensagem-base, e-mail, Instagram, Facebook, endereço, CNPJ (para o cabeçalho da proposta).
- Modelo de texto padrão da proposta e validade padrão.
- Cadastros auxiliares: formas de pagamento, contas, unidades de medida, categorias.
- Usuários (só visível para quem tem papel de administrador — o único ponto de permissão).

## 8. Modelo de dados (resumo)

```
config_empresa (1 linha)
usuarios (perfil ligado ao auth.users)
categorias
unidades_uso            (nome, volume_litros?)
insumos                 (nome, unidade_compra, preco_compra, unidade_uso_id, fator_conversao)
insumo_precos_historico (insumo_id, preco, data)
tracos                  (nome, rendimento_kg, perda_percentual, outros_custos_betonada)
traco_itens             (traco_id, insumo_id, quantidade)
produtos                (nome, categoria_id, descricao, comprimento, largura, altura, tamanho,
                         peso_kg, preco_sugerido, estoque_minimo, visivel_site,
                         traco_id?, kg_massa_por_peca, custo_manual?)
produto_itens_por_peca  (produto_id, insumo_id, quantidade)
produto_fotos           (produto_id, caminho, tipo[estudio|ambiente|medidas], ordem, principal)
producoes               (data, betonadas, observacao, criado_por)
movimentos_estoque      (produto_id, tipo[producao|venda|ajuste|cancelamento], quantidade ±,
                         producao_id?, venda_id?, motivo?, data, criado_por)
clientes                (nome, telefone, cpf_cnpj, endereco, observacao)
formas_pagamento, contas_recebimento
vendas                  (data, cliente_id?, total_produtos, frete_cobrado, frete_valor, total,
                         forma_pagamento_id, parcelas, valor_pago, conta_id, pago,
                         nota_emitida, nota_pdf_caminho, entregue, observacao,
                         cancelada, proposta_id?, criado_por)
venda_itens             (venda_id, produto_id, quantidade, valor_unitario, custo_unitario_snapshot)
propostas               (numero, data, validade, cliente_id?, frete_tipo, frete_valor,
                         entrega_texto, pagamento_texto, texto_explicativo, observacao,
                         status, criado_por)
proposta_itens          (proposta_id, produto_id, quantidade, valor_unitario)
```
Custo do produto e estoque atual são **calculados** (views/funções SQL), não armazenados.

Segurança (Row Level Security): leitura pública apenas de `produtos` visíveis, `produto_fotos`, `categorias` e `config_empresa` (campos públicos). Todo o resto exige usuário autenticado. Bucket `fotos-produtos` público; bucket `notas` privado (URLs assinadas).

## 9. Decisões técnicas (do builder / minhas)

- Next.js App Router + TypeScript + Tailwind; Server Actions para gravar; `@supabase/ssr` para sessão.
- Migrações SQL versionadas no repositório (Supabase CLI).
- **Ping diário** (Vercel Cron) a uma rota que consulta o banco, para evitar a pausa do plano grátis do Supabase.
- Projeto **começa do zero** neste repositório (o repositório antigo `arteblocos-artefatos` não é reaproveitado).
- **Backups (obrigatório):** o plano grátis do Supabase não tem restauração automática, e esses dados substituem o caderno. GitHub Action diária com `supabase db dump` + cópia dos buckets para um armazenamento separado, com retenção de 30 dias. Restauração testada uma vez antes de os pais começarem a usar. Botão **"Exportar tudo para planilha"** (CSV/XLSX) no admin.
- Formatação BRL e datas via `Intl` pt-BR.
- Valores monetários armazenados em `numeric`.
- Interface: alvos de toque ≥ 48 px, fonte base ≥ 16 px (18 px no admin mobile), rótulos em português simples, confirmação antes de cancelar/excluir, mensagem clara de sucesso após salvar.
- Testes automatizados para os cálculos (conversão de unidades, custo por peça, margem, estoque, relatório).

## 10. Fases de entrega

Para evitar entregar tudo de uma vez a quem hoje usa caderno (risco de não adoção), o sistema é entregue em fases. Cada fase é colocada em uso pelos pais antes de começar a próxima.

1. **Catálogo + Produtos:** site público, cadastro de produtos e fotos, configurações da empresa, login.
2. **Vendas do dia a dia:** vendas, clientes, pendências (nota/entrega/a receber), estoque com produção e ajustes, backups. *Critério:* a mãe registra uma semana de vendas sem ajuda.
3. **Custos:** insumos, unidades, traços, custo por peça e comparativo de margens.
4. **Propostas + Relatório mensal.**
5. **Relatórios com gráficos** (fase 2 original).

## 11. Pendências com o usuário

Resolvidas:
- Verde oficial: `#3F4E41`.
- WhatsApp de vendas inicial: **47 99926-6767** (configurável no admin).
- Fotos e produtos: o usuário fornece depois; começar com placeholders.
- Domínio: subdomínio da Vercel por enquanto; domínio próprio depois.

- Betonada pode ter vários produtos → modelo de custo por kg de massa (§7.3).
- Variações = produtos diferentes.
- Parcelas não são controladas; só valor pago e forma.
- Frete opcional na venda e na proposta.
- Propostas em PDF entram como versão inicial (§7.7), para validar com os pais.

Em aberto:
- Autorizar a conexão da **Vercel** antes do deploy.
- Texto padrão da proposta (o filho fornece; usar um rascunho até lá).
