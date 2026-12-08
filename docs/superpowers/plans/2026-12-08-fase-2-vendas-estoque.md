# Fase 2 — Vendas do dia a dia: Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A mãe registra vendas, clientes, produção e ajustes de estoque pelo celular, vê as pendências (nota, entrega, a receber, estoque baixo) na tela inicial, e os dados têm backup diário fora do Supabase.

**Architecture:** Mesma base da fase 1 (Next 16 App Router + Cache Components, Supabase com RLS, Server Actions). Toda gravação que mexe em estoque passa por **funções SQL** (`salvar_venda`, `cancelar_venda`, `registrar_producao`), que gravam venda/itens/movimentos numa transação só. O estoque nunca é digitado: é a soma de `movimentos_estoque` (view `estoque_atual`). Cálculos de dinheiro e textos ficam em funções puras testadas no Vitest. As telas do admin seguem `AdminShell`, `CabecalhoPagina`, `ConteudoAdmin`, `Field` e `BigAction` da fase 1.

**Tech Stack:** Next.js 16.5 · React 19.3 · Tailwind 4 · Supabase (Postgres, Auth, Storage) · zod 4 · Vitest · Playwright · exceljs (nova) · GitHub Actions (backup).

**Spec:** `docs/superpowers/specs/2026-12-08-arteblocos-site-design.md` — §7.2, §7.5, §7.6, §7.8, §7.10 (cadastros auxiliares), §8, §9 (backups, exportar), §10 fase 2. Plano anterior: `docs/superpowers/plans/2026-12-08-fase-1-catalogo-produtos.md`.

## Global Constraints

- Tudo da fase 1 continua valendo: pt-BR, sem jargão, alvos ≥ 48 px, fonte 18 px no admin mobile, tokens de cor, `exigirUsuario()` em toda página e Server Action do admin, `export const instant = false` nas páginas do admin.
- Dinheiro em `numeric(12,2)`; na tela, `R$ 1.250,50` via `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`. Entrada de valores com `numeroBR` (aceita `1.250,50`).
- Datas `dd/mm/aaaa`; "hoje" é sempre o dia em **America/Sao_Paulo**, nunca UTC.
- Custo por peça **não existe ainda** (fase 3): `venda_itens.custo_unitario_snapshot` fica `null` nesta fase; a sugestão de quantidade pela receita do traço no "Fiz uma betonada" também fica para a fase 3.
- Estoque pode ficar negativo: mostra alerta, nunca bloqueia (§7.5).
- Nada é apagado: venda cancelada fica marcada; formas de pagamento e contas são desativadas, não excluídas. Confirmação antes de cancelar (§9).
- **Privado:** clientes, vendas, movimentos e o bucket `notas` não podem ser lidos pela chave publishable (anon). PDFs de nota só por URL assinada de 60 s.
- Botão de salvar fica desabilitado enquanto salva (evita venda duplicada com dois toques).
- Testes que gravam no banco usam o projeto **dev** e limpam o que criaram.

## Review Focus

1. **Editar uma venda trocando produto ou quantidade.** O estoque reflete exatamente os itens novos, sem sobrar movimento dos antigos. *(teste de RPC na Task 1)*
2. **Cancelar a mesma venda duas vezes** (toque duplo ou outra pessoa ao mesmo tempo). O estoque volta uma vez só. *(teste de RPC na Task 1)*
3. **Desconto no total e pagamento maior que o total.** Total final menor que a soma dos itens é aceito. "A receber" nunca fica negativo. *(teste unitário na Task 2)*
4. **Venda para cliente avulso** (sem cadastro). Salva normalmente, e "Copiar dados para nota" diz "Cliente avulso (sem cadastro)" em vez de quebrar. *(testes nas Tasks 2 e 6)*
5. **Visitante com a chave pública tentando ler clientes, vendas ou o PDF de uma nota.** Recebe vazio ou erro. *(teste de RLS na Task 1)*

---

## File Structure

```
supabase/migrations/20261209120000_fase2.sql   # tabelas, view, funções, bucket notas, RLS
lib/datas.ts                                   # hojeSP(), formatarData()
lib/format.ts                                  # + formatarReais()
lib/vendas/calculo.ts                          # totais, a receber
lib/vendas/texto-nota.ts                       # "Copiar dados para nota"
lib/validation/cliente.ts  lib/validation/venda.ts  lib/validation/movimento.ts
lib/data/consultas-admin.ts                    # leituras do admin com `db` injetado (testáveis)
lib/data/admin.ts                              # wrappers com createServerSupabase()
lib/exportar/planilha.ts                       # montarPlanilha() com exceljs
app/admin/clientes/{page,novo/page,[id]/page,actions}.tsx
app/admin/estoque/{page,[produtoId]/page,producao/page,actions}.tsx
app/admin/vendas/{page,nova/page,[id]/page,actions}.tsx
app/admin/exportar/route.ts
app/admin/configuracoes/cadastros.tsx (+ actions)
components/admin/{SeletorProdutos,SeletorCliente,VendaForm,ListaVendas,Pendencias,Quantidade}.tsx
.github/workflows/backup.yml
scripts/backup-storage.mjs  scripts/restaurar-backup.mjs
tests/rls/fase2.test.ts  tests/unit/{datas,vendas,texto-nota,validation-fase2,planilha}.test.ts
tests/e2e/{admin-clientes,admin-estoque,admin-vendas,admin-vendas-lista,admin-pendencias}.spec.ts
```

---

### Task 1: Banco da fase 2 (tabelas, estoque, funções e RLS)

**Files:**
- Create: `supabase/migrations/20261209120000_fase2.sql`, `tests/rls/fase2.test.ts`
- Modify: `lib/types.ts`

**Interfaces:**
- Produces (SQL):
  - Tabelas:
    - `clientes(id, nome not null, telefone, cpf_cnpj, endereco, observacao, criado_por default auth.uid(), criado_em, atualizado_em)`.
    - `formas_pagamento(id, nome unique, ativo bool default true, ordem int)` e `contas_recebimento` (mesmas colunas). Já criadas com os valores:
      - formas: Pix, Dinheiro, Cartão de crédito, Cartão de débito, Boleto;
      - contas: Viacred, Caixa, Dinheiro em mãos.
    - `producoes(id, data date, betonadas int null, observacao, criado_por, criado_em)`.
    - `movimentos_estoque(id, produto_id not null, tipo check in ('producao','venda','ajuste','cancelamento'), quantidade int check <> 0, producao_id, venda_id, motivo, data date, criado_por, criado_em)`, com `check (tipo <> 'ajuste' or length(trim(motivo)) > 0)`.
    - `vendas(id, data date default (now() at time zone 'America/Sao_Paulo')::date, cliente_id null, total_produtos, frete_cobrado bool default false, frete_valor numeric default 0, total, forma_pagamento_id, parcelas int default 1, valor_pago numeric default 0, conta_id, pago bool default false, nota_emitida bool default false, nota_pdf_caminho, entregue bool default false, observacao, cancelada bool default false, cancelada_em, criado_por, criado_em, atualizado_em)`.
    - `venda_itens(id, venda_id on delete cascade, produto_id, quantidade int > 0, valor_unitario numeric >= 0, custo_unitario_snapshot numeric null)`.
  - View `estoque_atual(produto_id, nome, slug, estoque_minimo, visivel_site, quantidade)`, `security_invoker`: todos os produtos, com `coalesce(sum(m.quantidade), 0)`.
  - Funções (`security invoker`, plpgsql, numa transação):
    - `salvar_venda(p_id uuid, p_venda jsonb, p_itens jsonb) returns uuid`:
      - `p_id null` cria a venda; com `p_id`, atualiza.
      - Exige ao menos 1 item e recusa editar venda cancelada.
      - Calcula `total_produtos` no banco.
      - Apaga os `venda_itens` e os movimentos `tipo='venda'` da venda e insere de novo, com quantidade negativa no movimento.
      - Itens de um `produto_id` que já existia mantêm o `custo_unitario_snapshot` antigo.
    - `cancelar_venda(p_id uuid) returns void`: se a venda já está cancelada, não faz nada. Senão marca `cancelada`, preenche `cancelada_em` e insere um movimento `cancelamento` (+quantidade) por item. Usa `select … for update` na venda.
    - `registrar_producao(p_data date, p_betonadas int, p_observacao text, p_itens jsonb) returns uuid`: `p_itens` = `[{produto_id, quantidade}]`, com quantidade > 0. Insere um movimento `producao` por item.
  - Bucket `notas`: privado, 10 MB, só `application/pdf`. Policies de select/insert/update/delete para `authenticated`.
  - RLS habilitado. `authenticated` faz tudo; `anon` não tem nenhum grant nas tabelas novas. `service_role` recebe todos os grants, como na migração `20261208130000`.
- Produces (TS, em `lib/types.ts`):
  - `Cliente`, `FormaPagamento`, `ContaRecebimento`, `Venda`, `VendaItem`, `MovimentoEstoque`, `EstoqueProduto`, nos formatos das colunas acima;
  - `type TipoMovimento = 'producao'|'venda'|'ajuste'|'cancelamento'`.

- [ ] **Step 1: Write the failing tests** in `tests/rls/fase2.test.ts`.

  Dois clientes: `visitante` (publishable) e `logado` (publishable + `signInWithPassword(E2E_EMAIL, E2E_SENHA)`). `afterAll` apaga com a chave secreta as vendas, produções e movimentos criados (marcar com `observacao = 'teste-rls-fase2'`).

  Testes:
  - `visitante não lê clientes, vendas, venda_itens nem movimentos_estoque` — cada `select` devolve `data` vazio ou erro.
  - `visitante não baixa PDF do bucket notas` — `storage.from('notas').download('x/y.pdf')` dá erro.
  - `formas e contas iniciais` — `formas_pagamento` com os 5 nomes e `contas_recebimento` com os 3.
  - `produção soma no estoque` — `registrar_producao` com 10 peças do `pisante-40x40` faz `estoque_atual.quantidade` subir 10.
  - `venda tira do estoque e editar refaz` — `salvar_venda` com 3 peças → −3. Editar para 1 peça do pisante + 2 do `banco-de-jardim` → o pisante fica em −1 e o banco em −2, comparando com o início.
  - `cancelar devolve uma vez só` — `cancelar_venda` chamado duas vezes devolve o estoque uma vez só; `vendas.cancelada = true`.
  - `não edita venda cancelada` — `salvar_venda` com o id cancelado dá erro.
  - `ajuste sem motivo é recusado` — insert direto em `movimentos_estoque` com `tipo 'ajuste'` e motivo `''` dá erro.
  - `venda sem itens é recusada`.

- [ ] **Step 2: Run** `npm run test:rls`. Expected: FAIL (as tabelas não existem).
- [ ] **Step 3: Write the migration and the types.** Aplicar no dev com `node scripts/db-push.mjs`. Seguir o padrão de grants da migração da fase 1 (`revoke all` → `grant` explícito).
- [ ] **Step 4: Run** `npm run test:rls`. Expected: todos passam, incluindo os 17 antigos.
- [ ] **Step 5: Commit** `feat(db): vendas, clientes e estoque por movimentos`.

---

### Task 2: Cálculos, datas, validações e texto para nota

**Files:**
- Create: `lib/datas.ts`, `lib/vendas/calculo.ts`, `lib/vendas/texto-nota.ts`, `lib/validation/cliente.ts`, `lib/validation/venda.ts`, `lib/validation/movimento.ts`
- Modify: `lib/format.ts`
- Test: `tests/unit/datas.test.ts`, `tests/unit/vendas.test.ts`, `tests/unit/texto-nota.test.ts`, `tests/unit/validation-fase2.test.ts`

**Interfaces:**
- Produces:
  - `hojeSP(agora?: Date): string`. Retorna `'aaaa-mm-dd'` no fuso de São Paulo.
  - `formatarData(iso: string): string`. Retorna `'dd/mm/aaaa'`.
  - `formatarReais(v: number): string`.
  - `totalProdutos(itens: {quantidade:number; valor_unitario:number}[]): number`. Arredondado a 2 casas.
  - `totalSugerido({ itens, freteCobrado, freteValor }): number`.
  - `aReceber({ total, valorPago, pago }): number`. Retorna `pago ? 0 : max(total − valorPago, 0)`.
  - `textoParaNota({ cliente: Cliente | null, itens: {nome, quantidade, valor_unitario}[], freteCobrado, freteValor, total, observacao }): string`.
  - `parseClienteForm(fd): Resultado<ClienteInput>`, `parseVendaForm(fd): Resultado<VendaInput>` e `parseAjusteForm(fd): Resultado<AjusteInput>`.
  - `VendaInput` = colunas editáveis de `vendas` + `itens: {produto_id, quantidade, valor_unitario}[]`. Os itens vêm de `fd.getAll('item_produto')`, `getAll('item_qtd')` e `getAll('item_valor')`, na mesma ordem.

- [ ] **Step 1: Write the failing tests**
  - `hojeSP(new Date('2026-12-09T02:30:00Z'))` → `'2026-12-08'`; `hojeSP(new Date('2026-12-09T03:30:00Z'))` → `'2026-12-09'`.
  - `formatarData('2026-12-08')` → `'08/12/2026'`.
  - `formatarReais(1250.5)` → `'R$ 1.250,50'`.
  - `totalProdutos([{quantidade:3,valor_unitario:30},{quantidade:2,valor_unitario:12.5}])` → `115`.
  - `totalSugerido({itens:[{quantidade:2,valor_unitario:30}], freteCobrado:true, freteValor:50})` → `110`; com `freteCobrado:false` → `60`.
  - `aReceber({total:100,valorPago:40,pago:false})` → `60`; `{total:100,valorPago:150,pago:false}` → `0`; `{total:100,valorPago:0,pago:true}` → `0`.
  - `textoParaNota` com cliente completo é igual a este texto (exatamente):
    ```
    CLIENTE
    Nome: Maria Souza
    CPF/CNPJ: 123.456.789-09
    Telefone: (47) 99999-0000
    Endereço: Rua A, 10, Jaraguá do Sul/SC

    ITENS
    2 × Pisante 40×40 — R$ 30,00 cada — R$ 60,00

    Frete: R$ 50,00
    TOTAL: R$ 110,00
    ```
    (Espaços dos valores em R$ normalizados para espaço comum no texto copiado.)
  - `textoParaNota` com `cliente: null` começa com `CLIENTE\nCliente avulso (sem cadastro)`. Sem frete, não tem a linha `Frete`. Com observação, termina em `Observação: …`. Campos vazios do cliente são omitidos.
  - `parseVendaForm`:
    - sem itens → `erros.itens = 'Adicione pelo menos um produto'`;
    - quantidade `0` → `erros['itens.0.quantidade'] = 'Quantidade mínima é 1'`;
    - total `'95,00'`, menor que a soma, é aceito;
    - `frete_cobrado` desmarcado força `frete_valor = 0`.
  - `parseClienteForm`:
    - sem nome → `'Informe o nome do cliente'`;
    - telefone inválido → `'Telefone inválido — use DDD + número'`;
    - CPF/CNPJ com nº de dígitos diferente de 11 ou 14 → `'CPF tem 11 números e CNPJ tem 14'`;
    - tudo opcional exceto o nome.
  - `parseAjusteForm`:
    - sem motivo → `'Escolha ou escreva o motivo'`;
    - quantidade `0` → `'Informe quantas peças'`;
    - direção `saida` deixa a quantidade negativa.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** O telefone do cliente é guardado normalizado sem o 55 (mesma regra da empresa). O CPF/CNPJ é guardado só com dígitos e mostrado com máscara.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: cálculos de venda, datas e validações da fase 2`.

---

### Task 3: Menu ampliado e Clientes

**Files:**
- Create: `lib/data/consultas-admin.ts`, `lib/data/admin.ts`, `app/admin/clientes/page.tsx`, `app/admin/clientes/novo/page.tsx`, `app/admin/clientes/[id]/page.tsx`, `app/admin/clientes/actions.ts`, `components/admin/ClienteForm.tsx`
- Modify: `components/admin/MenuAdmin.tsx`, `app/admin/mais/page.tsx`
- Test: `tests/e2e/admin-clientes.spec.ts`

**Interfaces:**
- Consumes: `parseClienteForm` (Task 2).
- Produces:
  - Em `consultas-admin.ts`, cada função recebe `db: SupabaseClient`, no padrão de `consultas-catalogo.ts`:
    - `buscarClientes(db, busca?: string)`;
    - `buscarCliente(db, id)`, que retorna o cliente com `vendas` (resumo: id, data, total, cancelada);
  - `admin.ts`: as mesmas leituras, já com `createServerSupabase()`.
  - Actions:
    - `salvarCliente(id: string|null, prev, fd)`: ao criar, redireciona para `/admin/clientes/{id}?salvo=1`;
    - `criarClienteRapido(dados: {nome, telefone?}): Promise<Cliente | {erro}>`, usado na venda.
  - Menus:
    - inferior (celular): **Início, Vendas, Estoque, Produtos, Mais**;
    - lateral: **Início, Vendas, Estoque, Produtos, Clientes, Configurações**;
    - `/admin/mais`: Clientes, Configurações, Exportar planilha, Ver o site, Sair.

- [ ] **Step 1: Write the failing e2e** (nomes com prefixo `Teste E2E`, apagados com a chave secreta no `afterAll`):
  - `cadastrar cliente` — preencher Nome, Telefone `(47) 98888-1111`, CPF/CNPJ `12345678909` e Endereço; salvar → aparece `Cliente salvo`. Na lista, a busca por `Teste E2E` mostra o cliente.
  - `botão WhatsApp do cliente` — na página do cliente, o link "Conversar no WhatsApp" tem `href` começando com `https://wa.me/5547988881111`.
  - `CPF inválido` — `123` → `CPF tem 11 números e CNPJ tem 14`.
  - `menu novo` — no celular, o menu inferior tem 5 links (Início, Vendas, Estoque, Produtos, Mais).
- [ ] **Step 2: Run** `npx playwright test admin-clientes`. Expected: FAIL.
- [ ] **Step 3: Implement.** A página do cliente mostra os dados com máscara e o histórico de vendas (data, total, "Cancelada" quando for o caso), cada venda com link para `/admin/vendas/{id}`. Ajustar `admin-shell.spec.ts` se a contagem de itens mudar.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): clientes e menu da fase 2`.

---

### Task 4: Estoque — tela, "Fiz uma betonada" e ajustes

**Files:**
- Create: `app/admin/estoque/page.tsx`, `app/admin/estoque/[produtoId]/page.tsx`, `app/admin/estoque/producao/page.tsx`, `app/admin/estoque/actions.ts`, `components/admin/SeletorProdutos.tsx`, `components/admin/Quantidade.tsx`
- Modify: `lib/data/consultas-admin.ts`, `lib/data/admin.ts`
- Test: `tests/e2e/admin-estoque.spec.ts`

**Interfaces:**
- Consumes: as funções SQL e a view da Task 1, `parseAjusteForm` (Task 2).
- Produces:
  - `buscarEstoque(db, { soBaixo?: boolean })`: retorna `EstoqueProduto[]` com a foto principal. "Baixo" = `quantidade < estoque_minimo`, ou `quantidade < 0`.
  - `buscarMovimentos(db, produtoId, limite = 50)`: retorna `MovimentoEstoque[]`, os mais novos primeiro.
  - Actions:
    - `registrarProducao(prev, fd)`: chama `registrar_producao` e depois `redirect('/admin/estoque?producao=ok')`;
    - `registrarAjuste(produtoId, prev, fd)`.
  - `<SeletorProdutos selecionados onAlternar />`: grade de cards com foto e nome que se marcam com um toque. Reutilizado na venda.
  - `<Quantidade name valor onChange min=1 />`: botões − e + de 48 px e um campo numérico.

- [ ] **Step 1: Write the failing e2e** (`afterAll` apaga produções e movimentos com `observacao`/`motivo` começando por `Teste E2E`):
  - `fiz uma betonada em poucos toques`:
    1. início do admin → "Fiz uma betonada";
    2. tocar em "Pisante 40×40";
    3. tocar em `+` até 12;
    4. "Salvar produção" → aparece `Produção registrada`.
    O estoque do pisante sobe 12; o valor inicial é lido antes pela tela `/admin/estoque`.
  - `ajuste com motivo` — na página do produto, "Ajustar estoque": Saída, 2 peças, motivo "Quebra" → aparece `Estoque ajustado` e o histórico mostra `Ajuste — Quebra −2`.
  - `ajuste sem motivo` → `Escolha ou escreva o motivo`.
  - `estoque baixo destacado` — com `estoque_minimo` do pisante ajustado pelo teste (chave secreta) acima do estoque atual, `/admin/estoque?filtro=baixo` lista o pisante com o selo `Estoque baixo`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **"Fiz uma betonada"** (`/admin/estoque/producao`): seletor de produtos; para cada escolhido, `Quantidade` começando em 1; campos opcionais "Betonadas" e "Observação", e a data começando em `hojeSP()`. O caso comum (1 produto) precisa caber em ≤ 4 toques além dos `+`, conforme o §7.5.
  - **Ajuste:** motivos em botões (Quebra, Contagem, Uso próprio, Doação) mais "Outro" com campo de texto.
  - **Lista:** quantidade grande, selo `Estoque baixo` em terracota e `Negativo` em `alerta`.
  - Adicionar o `BigAction` "Fiz uma betonada" (terracota) no início do admin.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): estoque com produção e ajustes`.

---

### Task 5: Registrar e editar venda

**Files:**
- Create: `app/admin/vendas/nova/page.tsx`, `app/admin/vendas/[id]/page.tsx`, `app/admin/vendas/actions.ts`, `components/admin/VendaForm.tsx`, `components/admin/SeletorCliente.tsx`
- Modify: `lib/data/consultas-admin.ts`, `lib/data/admin.ts`, `app/admin/page.tsx`
- Test: `tests/e2e/admin-vendas.spec.ts`

**Interfaces:**
- Consumes: `salvar_venda` (Task 1); `parseVendaForm`, `totalSugerido`, `aReceber`, `formatarReais` e `hojeSP` (Task 2); `criarClienteRapido` (Task 3); `SeletorProdutos` e `Quantidade` (Task 4).
- Produces:
  - `buscarVenda(db, id)`: retorna `Venda & { itens: (VendaItem & {nome})[], cliente: Cliente|null, forma: string|null, conta: string|null }`.
  - `buscarOpcoesVenda(db)`: retorna `{ produtos (com preco_sugerido e foto), formas (ativas), contas (ativas) }`.
  - Action `salvarVenda(id: string|null, prev, fd)`. Na criação, redireciona para `/admin/vendas/{id}?salvo=1`. Na edição, retorna `{ok:true}`.

- [ ] **Step 1: Write the failing e2e** (vendas com observação `Teste E2E`, canceladas e apagadas com a chave secreta no `afterAll`):
  - `venda com cliente avulso`:
    1. "Registrar venda" → adicionar "Pisante 40×40" (valor vem `30,00`, o preço sugerido do seed) e pôr quantidade 3;
    2. o total mostra `R$ 90,00`;
    3. forma "Pix", "Pago" marcado → Salvar → aparece `Venda salva`.
    O estoque do pisante desce 3.
  - `venda com cliente novo e frete`: "Novo cliente" com o nome `Teste E2E Venda` (cadastro rápido na mesma tela) e frete cobrado `50,00` → total `R$ 140,00` com 3 pisantes.
  - `desconto no total`: trocar o total final para `80,00` → salva, e a venda mostra `R$ 80,00`.
  - `editar venda refaz o estoque`: abrir a venda e mudar a quantidade de 3 para 1 → o estoque fica −1 em relação ao início.
  - `venda sem produto` → `Adicione pelo menos um produto`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** a tela única, rolável, nesta ordem:
  1. Data (`hojeSP()`) e Cliente: `SeletorCliente` com busca por nome, "Novo cliente" (nome e telefone, na mesma tela) ou "Sem cadastro" (avulso), que é o padrão.
  2. Produtos: `SeletorProdutos`, e para cada item `Quantidade` e "Valor por peça" (pré-preenchido com o preço sugerido, editável). Botão para remover o item.
  3. Frete: "Cobrar frete" com o valor.
  4. Total: mostra `totalSugerido`. O campo "Total final" começa igual a ele e pode ser editado; se o usuário mexer, um aviso mostra o desconto (`Desconto de R$ X`).
  5. Pagamento:
     - forma em botões (as formas ativas);
     - condição: "À vista" ou "Parcelado", com o nº de parcelas;
     - "Valor pago" e "Conta que recebeu";
     - interruptor "Já está pago" (ao ligar, preenche o valor pago com o total).
  6. Nota e entrega: interruptores "Nota emitida" e "Entregue". O PDF da nota fica na Task 6.
  7. Observação.

  Botão fixo "Salvar venda". A edição usa o mesmo formulário (`/admin/vendas/{id}`). Venda cancelada abre só para leitura, com a faixa `Venda cancelada em dd/mm/aaaa`. Adicionar o `BigAction` "Registrar venda" (verde) no início do admin.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): registrar e editar vendas`.

---

### Task 6: Lista de vendas, marcações rápidas, cancelar, nota PDF e "Copiar dados para nota"

**Files:**
- Create: `app/admin/vendas/page.tsx`, `components/admin/ListaVendas.tsx`
- Modify: `app/admin/vendas/actions.ts`, `app/admin/vendas/[id]/page.tsx`, `lib/data/consultas-admin.ts`, `lib/data/admin.ts`
- Test: `tests/e2e/admin-vendas-lista.spec.ts`, `tests/e2e/fixtures/nota.pdf` (PDF válido de 1 página)

**Interfaces:**
- Consumes: `cancelar_venda` (Task 1), `textoParaNota` e `aReceber` (Task 2), `buscarVenda` (Task 5).
- Produces:
  - `buscarVendas(db, { mes?: 'aaaa-mm'; clienteId?: string; filtro?: 'sem-nota'|'nao-entregue'|'a-receber' })`. Por padrão retorna o mês atual (SP) e exclui canceladas, exceto com `?canceladas=1`.
  - Actions:
    - `marcarVenda(id, campo: 'nota_emitida'|'entregue'|'pago', valor: boolean)`: ao marcar `pago`, também grava `valor_pago = total`;
    - `cancelarVenda(id)`;
    - `registrarNotaPdf(vendaId, caminho)`;
    - `removerNotaPdf(vendaId)`;
    - `linkNotaPdf(vendaId): Promise<string|null>`: URL assinada de 60 s.

- [ ] **Step 1: Write the failing e2e** (cria as vendas de teste com a chave secreta em `beforeAll` via `salvar_venda`; limpa no `afterAll`):
  - `filtros` — `/admin/vendas?filtro=sem-nota` lista a venda de teste sem nota e não lista a de teste com nota.
  - `marcar entregue na lista` — tocar no interruptor "Entregue" da venda → `aria-checked="true"` depois de `aria-busy="false"`. Recarregar mantém.
  - `cancelar pede confirmação e devolve estoque`:
    1. na venda, "Cancelar venda" → aparece o diálogo `Cancelar esta venda? O estoque volta.`;
    2. "Sim, cancelar" → aparece a faixa `Venda cancelada`;
    3. o estoque volta.
  - `copiar dados para nota` — com permissão de clipboard no contexto, o botão copia um texto que contém `CLIENTE` e `TOTAL: R$`.
  - `anexar PDF da nota` — enviar `nota.pdf` → aparece o link "Ver nota (PDF)", e o objeto existe no bucket `notas` em `{vendaId}/…pdf`. Enviar `pisante.png` → aparece `Envie o PDF da nota`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Lista:**
    - no celular, cards com data, cliente (ou "Avulso"), total, e três interruptores (Nota, Entregue, Pago) iguais ao `InterruptorSite`, com `aria-busy`;
    - no computador, uma tabela;
    - topo com seletor de mês (‹ dezembro de 2026 ›), chips de filtro e o total do mês das vendas não canceladas.
  - **Nota PDF:** upload direto do navegador para `notas/{vendaId}/{uuid}.pdf`, igual às fotos, sem compressão.
  - **Copiar:** usa `navigator.clipboard.writeText(textoParaNota(...))` e mostra `Dados copiados`.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): lista de vendas, cancelamento e dados para nota`.

---

### Task 7: Início com pendências e cadastros auxiliares

**Files:**
- Create: `components/admin/Pendencias.tsx`, `app/admin/configuracoes/cadastros.tsx`, `app/admin/configuracoes/cadastros-actions.ts`
- Modify: `app/admin/page.tsx`, `app/admin/configuracoes/page.tsx`, `lib/data/consultas-admin.ts`, `lib/data/admin.ts`
- Test: `tests/rls/fase2.test.ts` (pendências), `tests/e2e/admin-pendencias.spec.ts`

**Interfaces:**
- Produces:
  - `contarPendencias(db): Promise<{ semNota: number; naoEntregue: number; aReceber: { quantidade: number; valor: number }; estoqueBaixo: number }>`. Ignora canceladas, considera todas as datas, e calcula `valor` com `aReceber()`.
  - `<Pendencias dados />`: lista com ⚠ em que cada linha é um link:
    - `/admin/vendas?filtro=sem-nota`;
    - `/admin/vendas?filtro=nao-entregue`;
    - `/admin/vendas?filtro=a-receber`;
    - `/admin/estoque?filtro=baixo`.
    Linhas zeradas somem. Sem nenhuma pendência, mostra `Tudo em dia ✓`.
  - Actions:
    - `salvarOpcao(tabela: 'formas_pagamento'|'contas_recebimento', id: string|null, nome: string)`;
    - `alternarOpcao(tabela, id, ativo: boolean)`.

- [ ] **Step 1: Write the failing tests**
  - RLS: `contarPendencias conta vendas de teste` — cria 1 venda sem nota, não entregue e com 40 pagos de 100 → `semNota ≥ 1`, `naoEntregue ≥ 1` e `aReceber.valor` cresce exatamente 60 (comparar antes e depois). Uma venda cancelada não muda os números.
  - e2e:
    - `pendência leva à lista filtrada` — no início do admin, tocar na linha `vendas sem nota emitida` leva para `/admin/vendas?filtro=sem-nota`;
    - `nova forma de pagamento` — em Configurações, "Adicionar forma" `Teste E2E Cheque` aparece nas opções de nova venda; "Desativar" tira ela das opções, e ela continua listada como desativada em Configurações.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** O texto das linhas segue o §7.2:
  - `3 vendas sem nota emitida`;
  - `2 vendas não entregues`;
  - `1 venda a receber (R$ 450,00)`;
  - `2 produtos com estoque baixo`.
  Singular e plural estão corretos.

  Início do admin: `BigAction` "Fiz uma betonada" e "Registrar venda" no topo, pendências logo abaixo, e os atalhos de produto da fase 1 por último.
- [ ] **Step 4: Run** `npm run test:rls` and `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): pendências no início e formas de pagamento/contas`.

---

### Task 8: Backups diários e "Exportar tudo para planilha"

**Files:**
- Create: `.github/workflows/backup.yml`, `scripts/backup-storage.mjs`, `scripts/restaurar-backup.mjs`, `lib/exportar/planilha.ts`, `app/admin/exportar/route.ts`, `docs/backup.md`
- Test: `tests/unit/planilha.test.ts`

**Interfaces:**
- Produces:
  - `montarPlanilha(dados: { vendas, itens, clientes, produtos, estoque, movimentos }): Promise<Buffer>` (exceljs). Abas: `Vendas`, `Itens vendidos`, `Clientes`, `Produtos`, `Estoque`, `Movimentações`, com cabeçalhos em português, datas como data e dinheiro com formato `R$ #.##0,00`.
  - `GET /admin/exportar`:
    - sem sessão → 401;
    - com sessão → `.xlsx` com `Content-Disposition: attachment; filename="arteblocos-aaaa-mm-dd.xlsx"`.
    O link "Exportar planilha" fica em `/admin/mais` e no menu lateral, abaixo de "Ver o site".
  - Workflow `backup.yml`:
    1. `schedule: '0 6 * * *'` (3h em SP) + `workflow_dispatch`;
    2. `npx supabase db dump --db-url "$SUPABASE_DB_URL" -f schema.sql`, depois `--data-only -f dados.sql`;
    3. `node scripts/backup-storage.mjs ./storage` (baixa tudo de `fotos-produtos` e `notas` com a chave secreta);
    4. `tar czf backup-$(date +%F).tar.gz`;
    5. `actions/upload-artifact` com `retention-days: 30`.
    Secrets do repositório: `SUPABASE_DB_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` (todos de **produção**).
  - `scripts/restaurar-backup.mjs <pasta-do-backup> [--prod]`: aplica `schema.sql` e `dados.sql` com o pacote `pg` na URL do `.env.local`, ou do `.env.production.local` com `--prod` (pede confirmação digitando `RESTAURAR`), e sobe de volta os arquivos dos buckets.

- [ ] **Step 1: Write the failing unit test** `planilha.test.ts`: com dados mínimos (1 venda, 1 item, 1 cliente), o buffer lido de volta pelo exceljs tem as 6 abas na ordem, `Vendas!A1 = 'Data'`, e o valor da venda como número com o formato de reais.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `montarPlanilha`, a rota, os scripts e o workflow. `docs/backup.md` explica, em português simples, onde ficam os backups e o passo a passo da restauração.
- [ ] **Step 4: Run** `npm test`, then `npx playwright test` (adicionar ao `admin-shell.spec.ts`: "Exportar planilha" baixa um arquivo `.xlsx`). Expected: PASS.
- [ ] **Step 5: Restauração testada (§9).** Depende de o repositório estar no GitHub com os secrets:
  1. rodar o workflow manualmente;
  2. baixar o artefato com `gh run download`;
  3. restaurar no projeto **dev** com `node scripts/restaurar-backup.mjs <pasta>`;
  4. conferir que contagens de produtos, vendas e clientes batem com produção.
  Se o GitHub ainda não estiver configurado, a tarefa fica marcada como pendente com o usuário. As outras tarefas não dependem dela.
- [ ] **Step 6: Commit** `feat: backup diário e exportação para planilha`.

---

### Task 9: Publicar a fase 2

**Files:** nenhum novo.

- [ ] **Step 1:** `npm test`, `npm run test:rls`, `npx playwright test`, `npm run build`. Expected: tudo PASS.
- [ ] **Step 2:** `node scripts/db-push.mjs --prod --dry-run`. Expected: apenas `20261209120000_fase2.sql`. Depois, `node scripts/db-push.mjs --prod`.
- [ ] **Step 3:** `npx vercel deploy --prod --yes`. Verificar por fora que:
  - `/admin/vendas`, `/admin/estoque` e `/admin/clientes` redirecionam para `/entrar` sem login;
  - `/admin/exportar` sem sessão dá 401;
  - com a chave publishable de produção, `select` em `clientes` volta vazio.
- [ ] **Step 4:** Rodar o workflow de backup uma vez em produção (se o GitHub já estiver configurado) e confirmar o artefato.

---

## Fora desta fase

- Custo por peça, insumos, traços e o custo gravado em cada item vendido (fase 3). A coluna `custo_unitario_snapshot` já existe.
- Sugestão de quantidade pelo rendimento do traço no "Fiz uma betonada" (fase 3).
- Propostas e relatório mensal (fase 4); `vendas.proposta_id` entra na migração da fase 4.
- Tela de usuários e papel de administrador (§7.10) — as contas continuam sendo criadas no painel do Supabase.
