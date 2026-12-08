# Fase 3 — Custos: Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Os pais cadastram insumos (com preço de compra), unidades e traços, e o sistema mostra o custo de cada peça e a margem. A tela de comparativo aponta os produtos que dão pouco lucro, cada venda guarda o custo da época e o "Fiz uma betonada" sugere quantas peças saem.

**Architecture:**
- **Fonte da verdade no banco:**
  - Os custos são sempre calculados pelas views `custo_tracos` e `custo_produtos` e nunca ficam gravados. A única exceção é o snapshot em `venda_itens`.
  - Gravações com vários itens usam funções SQL numa transação só: `salvar_traco` e `definir_itens_por_peca`.
- **Na tela:** as mesmas contas existem como funções puras em `lib/custos/calculo.ts`, só para o resumo ao vivo nos formulários. Um teste de RLS garante que view e funções dão o mesmo número.
- **Telas e padrões:** as telas novas ficam em `/admin/custos`. Seguem os padrões da fase 2: `AdminShell`, `Field` com `mascara`, `Select`, `Opcao` e Server Actions com `exigirUsuario()`.

**Tech Stack:** Next.js 16.5 · React 19.3 · Tailwind 4 · Supabase (Postgres, Auth) · Vitest · Playwright. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-08-arteblocos-site-design.md`:
- §7.3 (insumos e custos, o coração desta fase);
- §7.4 (traço no produto);
- §7.5 (sugestão no "Fiz uma betonada");
- §7.6 (custo snapshot);
- §8 (modelo de dados);
- §10, fase 3.

Telas de referência: `docs/design/Arteblocos e Artefatos — Site e Admin (1).pdf`, páginas 2 ("Fiz uma betonada"), 4 ("Custo e venda" no cadastro de produto) e 5 ("Massa padrão", traço). Plano anterior: `docs/superpowers/plans/2026-12-08-fase-2-vendas-estoque.md`.

## Global Constraints

- **Tudo das fases 1 e 2 continua valendo:**
  - pt-BR sem jargão, alvos ≥ 48 px, fonte 18 px no admin mobile, tokens de cor;
  - `exigirUsuario()` em toda página e Server Action do admin, `export const instant = false` nas páginas do admin;
  - botão de salvar desabilitado enquanto salva.
- **Campos e selects:** todo campo numérico usa `Field mascara` (`"dinheiro"` para R$, `"decimal"` para quantidades, kg, %, fator) ou as funções de `lib/mascaras.ts`. Todo `<select>` usa `components/admin/Select.tsx`.
- **Contas derivadas (§7.3):** custo é sempre derivado, nunca copiado. Mudar o preço de um insumo muda na hora o custo de todos os produtos. A única cópia é `venda_itens.custo_unitario_snapshot`.
- **Arredondamento:** as contas usam precisão total, e só a exibição e o snapshot arredondam (2 casas).
- **Margem:**
  - margem % = (preço − custo) ÷ preço × 100, **arredondada para baixo** (nunca exagera o lucro: R$ 1,07 de custo com venda de R$ 24,00 dá 95%, como no design);
  - sem preço ou sem custo, mostra "—" e nunca R$ 0 nem 100%.
- **Nada é apagado:** insumos, traços e unidades são **desativados**. Um inativo some das listas de escolha, mas continua contando nos traços e produtos que já o usam.
- **Privado:** a chave publishable (visitante) não lê:
  - `insumos`, `insumo_precos_historico`, `unidades_uso`, `tracos`, `traco_itens` e `produto_itens_por_peca`;
  - as views `custo_tracos` e `custo_produtos`;
  - as colunas novas de `produtos` (`traco_id`, `kg_massa_por_peca`, `custo_manual`).

  O `grant select (colunas…) on produtos to anon` da fase 1 já é por coluna: **não** ampliar.
- **Testes:** os que gravam no banco usam o projeto **dev**, marcam o que criam com nomes `Teste E2E …` / `teste-rls-fase3` e limpam no fim (antes, tiram o `traco_id` dos produtos).
- **Trabalho e publicação:** o trabalho acontece na branch `fase-3`, criada a partir da `main`. A publicação é merge na `main`, e o CI aplica a migração e publica. Isso só com OK do usuário.

## Review Focus

1. **Traço com rendimento 0 ou perda de 100%** (divisão por zero).
   - O banco recusa: `rendimento_kg > 0` e `0 ≤ perda_percentual < 100`.
   - As funções puras devolvem `null`, e a tela mostra "—".
   - *Testes na Task 1 (RLS) e na Task 2 (unitário).*
2. **Produto sem traço e sem custo manual, ou com traço mas sem peso nem massa por peça.**
   - O custo é `null`; o comparativo diz "Sem custo" e manda configurar.
   - Nunca mostra R$ 0,00 nem margem de 100%.
   - *Testes nas Tasks 1, 2 e 6.*
3. **O cimento sobe depois de vendas feitas.**
   - O custo do produto muda na hora, e o snapshot das vendas antigas não muda.
   - Editar uma venda antiga mantém o snapshot dos itens que já existiam (salvo se for `null`; aí recebe o custo atual).
   - Itens novos recebem o custo atual.
   - *Teste de RLS na Task 1.*
4. **Visitante com a chave publishable** tentando ler insumos, custo do produto ou `produtos.custo_manual`: recebe erro ou vazio. *(teste de RLS na Task 1)*
5. **"Fiz uma betonada" com produtos de traços diferentes, ou sem traço.**
   - Não sugere nada.
   - Nunca sugere com base no traço errado nem sobrescreve o que a pessoa já digitou: a sugestão só entra com o botão "Usar sugestão".
   - *Teste e2e na Task 7.*

---

## File Structure

```
supabase/migrations/20261210120000_fase3_custos.sql  # tabelas, views de custo, funções, snapshot, RLS
lib/types.ts                                         # + UnidadeUso, Insumo, PrecoAnterior, Traco, TracoItem, CustoProduto
lib/custos/calculo.ts                                # contas puras (espelham as views) + sugestão da betonada
lib/custos/unidades.ts                               # UNIDADES_COMPRA e fatorSugerido()
lib/validation/custos.ts                             # parseInsumoForm, parseTracoForm, parseCustoProduto
lib/data/custos.ts                                   # consultas de insumos, traços, unidades, margens
lib/data/admin.ts                                    # + wrappers do servidor
app/admin/custos/page.tsx                            # "Insumos e traços": listas de traços e insumos
app/admin/custos/actions.ts                          # salvarInsumo, alternarInsumo, salvarTraco, alternarTraco
app/admin/custos/insumos/{novo,[id]}/page.tsx
app/admin/custos/tracos/{novo,[id]}/page.tsx
app/admin/custos/margens/page.tsx                    # comparativo de margens
app/admin/configuracoes/cadastros*.ts(x)             # + unidades de medida (com litros)
components/admin/InsumoForm.tsx, TracoForm.tsx, CustoVenda.tsx, CartoesCusto.tsx, ListaMargens.tsx
components/admin/ProductForm.tsx, ProducaoForm.tsx, MenuAdmin.tsx, Icones.tsx, AdminShell.tsx
app/admin/mais/page.tsx, app/admin/produtos/actions.ts, lib/validation/produto.ts
lib/exportar/planilha.ts, app/admin/exportar/route.ts
tests/rls/fase3.test.ts, tests/unit/custos.test.ts, tests/unit/validation-custos.test.ts
tests/e2e/admin-insumos.spec.ts, admin-tracos.spec.ts, admin-custo-produto.spec.ts, admin-margens.spec.ts
```

**Fixture do design (usada nas Tasks 1, 2 e 4).** Os valores vêm da página 5 do PDF:

| Item | Cadastro | Custo |
|---|---|---|
| Cimento | compra `saco` R$ 38,00, uso Saco, fator 1, 1 saco no traço | R$ 38,00 |
| Areia | compra `m³` R$ 100,00, uso Balde, fator 55, 3 baldes | R$ 5,4545… |
| Brita | compra `m³` R$ 110,00, uso Balde, fator 55, 3 baldes | R$ 6,00 |
| Outros | — | R$ 15,00 |
| **Betonada** | | **R$ 64,4545…** |

O traço rende 600 kg com 5% de perda: massa aproveitada de **570 kg**, custo por kg de **R$ 0,11308…**.

| Peça | Massa | Custo por peça | Margem (preço R$ 11,00) |
|---|---|---|---|
| Pisante 40×40 | 20 kg | **R$ 2,26** | **79%** |
| Capa | 10 kg | **R$ 1,13** | — |

---

### Task 1: Banco — tabelas, views de custo, funções e snapshot

**Files:**
- Create: `supabase/migrations/20261210120000_fase3_custos.sql`, `tests/rls/fase3.test.ts`
- Modify: `lib/types.ts`

**Interfaces:**
- Produces (SQL), tabelas:
  - `unidades_uso(id, nome unique, volume_litros numeric null check > 0, ativo, ordem)`. Seed: Balde 18, Carrinho 60, Saco, kg, Metro, Unidade.
  - `insumos(id, nome unique, unidade_compra text check in ('m³','saco','kg','litro','metro','unidade'), preco_compra numeric(12,2) check ≥ 0, unidade_uso_id fk, fator_conversao numeric(12,4) check > 0, ativo, criado_em, atualizado_em)`.
  - `insumo_precos_historico(id, insumo_id fk, preco numeric(12,2), valido_ate timestamptz default now())`. É preenchida por um trigger `after update of preco_compra` quando o preço muda (guarda o **antigo**).
  - `tracos(id, nome unique, rendimento_kg numeric check > 0, perda_percentual numeric default 0 check ≥ 0 and < 100, outros_custos numeric(12,2) default 0 check ≥ 0, outros_descricao text, ativo, criado_em, atualizado_em)`.
  - `traco_itens(traco_id fk cascade, insumo_id fk, quantidade numeric check > 0, primary key(traco_id, insumo_id))`.
  - `produtos`: colunas novas `traco_id uuid null fk`, `kg_massa_por_peca numeric null check > 0`, `custo_manual numeric(12,2) null check ≥ 0`.
  - `produto_itens_por_peca(produto_id fk cascade, insumo_id fk, quantidade numeric check > 0, primary key(produto_id, insumo_id))`.
- Produces (SQL), views `security_invoker`:
  - `custo_tracos(traco_id, custo_betonada, massa_aproveitada_kg, custo_por_kg)`;
  - `custo_produtos(produto_id, custo_por_peca)`. Regra:
    - com traço: `coalesce(kg_massa_por_peca, peso_kg) × custo_por_kg + Σ itens por peça`;
    - sem traço: `custo_manual + Σ itens por peça`;
    - `null` se faltar massa (com traço) ou `custo_manual` (sem traço).
  - O custo por unidade de uso de um insumo é `preco_compra / fator_conversao`.
- Produces (SQL), funções `security invoker`:
  - `salvar_traco(p_id uuid, p_traco jsonb, p_itens jsonb) returns uuid`: insere ou atualiza o traço e troca todos os itens numa transação;
  - `definir_itens_por_peca(p_produto uuid, p_itens jsonb) returns void`.
- Modifies (SQL): `salvar_venda`. Item novo, ou item que existia com snapshot `null`, recebe `round(custo_por_peca, 2)` de `custo_produtos`. Item que existia com snapshot mantém o snapshot.
- Grants: as tabelas e views novas, e as funções, para `authenticated` e `service_role`; nada para `anon`. RLS "equipe faz tudo" nas tabelas novas.
- Produces (TS), em `lib/types.ts`:
  - `UnidadeUso`, `Insumo`, `PrecoAnterior { preco: number; valido_ate: string }`, `Traco`, `TracoItem { insumo_id: string; quantidade: number }`, `CustoProduto { produto_id: string; custo_por_peca: number | null }`;
  - `ProdutoAdmin` ganha `traco_id`, `kg_massa_por_peca` e `custo_manual`.

- [ ] **Step 1: Write the failing RLS tests** in `tests/rls/fase3.test.ts`.
  - **Setup:** o usuário logado cria a fixture do design com nomes `teste-rls-fase3 …` e liga o produto `pisante-40x40` ao traço com `kg_massa_por_peca = 20`.
  - **Limpeza (afterAll):** a chave secreta devolve `traco_id`, `kg_massa_por_peca` e `custo_manual` do pisante para o que eram, e depois apaga o que o teste criou.

  | Teste | O que garante |
  |---|---|
  | `visitante não lê custos` | Com a chave publishable, cada tabela e view nova dá erro ou vazio, e `from('produtos').select('custo_manual')` dá erro. |
  | `custo do traço bate com o design` | `custo_tracos`: `custo_betonada` ≈ 64,4545 (precisão 3), `massa_aproveitada_kg` = 570, `custo_por_kg` ≈ 0,11308 (precisão 4). |
  | `custo do pisante bate com o design` | `custo_produtos.custo_por_peca` ≈ 2,2615 (precisão 3). |
  | `rendimento zero é recusado` e `perda de 100% é recusada` | `salvar_traco` devolve erro. |
  | `produto com traço sem massa nem peso fica sem custo` | Um produto de teste com traço, sem `peso_kg` e sem `kg_massa_por_peca`, tem `custo_por_peca` `null`. |
  | `produto sem traço usa custo manual` | `custo_manual` 7,5 dá 7,5. Sem `custo_manual`, dá `null`. |
  | `mudar preço guarda o anterior e recalcula` | Muda o cimento para 42. `insumo_precos_historico` tem uma linha com preço 38, e o custo do pisante sobe. |
  | `venda guarda custo da época` | Lê `custo_produtos` do pisante logo antes. `salvar_venda` com o pisante grava o snapshot igual a esse custo arredondado a 2 casas. Depois o cimento sobe para 50 e a venda é editada adicionando o produto `banco-de-jardim`: o pisante mantém o snapshot antigo, e o banco recebe o custo atual dele, `null` se não tiver traço. |

- [ ] **Step 2: Run** `npm run test:rls -- tests/rls/fase3.test.ts`. Expected: FAIL (a tabela `insumos` não existe).
- [ ] **Step 3: Implement** a migração descrita nas Interfaces. Em `salvar_venda`, troque a expressão do snapshot por `coalesce((v_snapshots->>(i->>'produto_id'))::numeric, (select round(c.custo_por_peca, 2) from custo_produtos c where c.produto_id = (i->>'produto_id')::uuid))`. Aplique no dev com `node scripts/db-push.mjs`. Atualize `lib/types.ts`.
- [ ] **Step 4: Run** `npm run test:rls`. Expected: PASS em `fase3.test.ts` e nos testes das fases 1 e 2.
- [ ] **Step 5: Commit** `feat(db): insumos, traços, custo por peça e custo nas vendas`.

---

### Task 2: Contas puras, unidades de compra e validação

**Files:**
- Create: `lib/custos/calculo.ts`, `lib/custos/unidades.ts`, `lib/validation/custos.ts`, `tests/unit/custos.test.ts`, `tests/unit/validation-custos.test.ts`

**Interfaces:**
- Produces, `lib/custos/calculo.ts`. Todas as funções devolvem `null` quando falta dado ou a conta não faz sentido:
  - `custoPorUnidadeUso(precoCompra: number, fator: number): number | null`
  - `custoBetonada(itens: { quantidade: number; custoUso: number }[], outros: number): number`
  - `massaAproveitada(rendimentoKg: number, perdaPercentual: number): number | null`
  - `custoPorKg(custoBetonada: number, massaAproveitadaKg: number | null): number | null`
  - `custoPorPeca(p: { custoPorKg: number | null; kgPorPeca: number | null; custoManual: number | null; temTraco: boolean; itensPorPeca: number }): number | null`
  - `margem(preco: number | null, custo: number | null): { reais: number; percentual: number } | null`. O percentual é `Math.floor`.
  - `rendimentoPorPecas(pecas: number, kgPorPeca: number): number`
  - `sugestaoBetonada(massaPorBetonadaKg: number, betonadas: number, kgPorPeca: number[]): number[]`. Divide a massa igualmente entre os produtos: cada um recebe `floor(massa × betonadas ÷ n ÷ kg)`.
- Produces, `lib/custos/unidades.ts`:
  - `UNIDADES_COMPRA: readonly { valor: 'm³'|'saco'|'kg'|'litro'|'metro'|'unidade'; rotulo: string; litros: number | null }[]`, com m³ = 1000 e litro = 1;
  - `fatorSugerido(compra: string, uso: { nome: string; volume_litros: number | null }): number | null`. Calcula `litros da compra ÷ volume_litros` quando os dois existem, `1` quando os nomes são iguais (sem diferenciar maiúsculas) e `null` nos outros casos.
- Produces, `lib/validation/custos.ts`, usando `numeroBR` e o tipo `Resultado` de `comum.ts`:
  - `parseInsumoForm(fd): Resultado<{ nome; unidade_compra; preco_compra; unidade_uso_id; fator_conversao }>`
  - `parseTracoForm(fd): Resultado<{ traco: { nome; rendimento_kg; perda_percentual; outros_custos; outros_descricao }; itens: TracoItem[] }>`. Os itens vêm dos campos repetidos `item_insumo` e `item_qtd`.
  - `parseCustoProduto(fd): Resultado<{ traco_id: string | null; kg_massa_por_peca: number | null; custo_manual: number | null; itens: TracoItem[] }>`. Os itens vêm dos campos repetidos `peca_insumo` e `peca_qtd`.

- [ ] **Step 1: Write the failing tests.**
  - **Em `custos.test.ts`, com a fixture do design:**
    - `custoBetonada` dá ≈ 64,4545;
    - `massaAproveitada(600, 5)` dá 570;
    - `custoPorKg` dá ≈ 0,11308;
    - custo por peça com 20 kg dá ≈ 2,2615;
    - `margem(11, 2.2615)` dá `{ reais ≈ 8,7385, percentual: 79 }`;
    - `margem(24, 1.07)` dá `percentual: 95`;
    - `margem(null, 2)`, `margem(0, 2)` e `margem(10, null)` dão `null`;
    - `massaAproveitada(0, 0)` e `massaAproveitada(600, 100)` dão `null`;
    - `custoPorPeca` com traço e `kgPorPeca` `null` dá `null`; sem traço e com `custoManual` 7,5 mais itens 1,2, dá 8,7;
    - `rendimentoPorPecas(30, 20)` dá 600;
    - `sugestaoBetonada(570, 1, [20, 25])` dá `[14, 11]`; `sugestaoBetonada(570, 2, [20])` dá `[57]`;
    - `fatorSugerido('m³', { nome: 'Balde', volume_litros: 18 })` ≈ 55,56; `fatorSugerido('saco', { nome: 'Saco', volume_litros: null })` dá 1; `fatorSugerido('kg', { nome: 'Balde', volume_litros: 18 })` dá `null`.
  - **Em `validation-custos.test.ts`:**
    - insumo sem nome dá "Informe o nome do insumo";
    - fator "0" dá "O fator precisa ser maior que zero";
    - traço com perda "100" dá "A perda precisa ser menor que 100%";
    - rendimento vazio dá "Informe quanto rende uma betonada (kg)";
    - traço sem itens é aceito (só "outros");
    - `parseCustoProduto` sem traço e sem custo manual é aceito, com custo `null`;
    - um insumo repetido nos itens dá "Esse insumo já está na lista".
- [ ] **Step 2: Run** `npx vitest run tests/unit/custos.test.ts tests/unit/validation-custos.test.ts`. Expected: FAIL (os módulos não existem).
- [ ] **Step 3: Implement** os três módulos.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(custos): contas de custo, margem e sugestão da betonada`.

---

### Task 3: Unidades, insumos e a tela "Insumos e traços"

**Files:**
- Create: `lib/data/custos.ts`, `app/admin/custos/page.tsx`, `app/admin/custos/actions.ts`, `app/admin/custos/insumos/novo/page.tsx`, `app/admin/custos/insumos/[id]/page.tsx`, `components/admin/InsumoForm.tsx`, `tests/e2e/admin-insumos.spec.ts`
- Modify: `lib/data/admin.ts`, `app/admin/configuracoes/{page.tsx,cadastros.tsx,cadastros-actions.ts}`, `components/admin/{MenuAdmin,Icones,AdminShell}.tsx`, `app/admin/mais/page.tsx`

**Interfaces:**
- Consumes: as tabelas da Task 1; `fatorSugerido`, `UNIDADES_COMPRA` e `custoPorUnidadeUso` da Task 2; `parseInsumoForm`.
- Produces, `lib/data/custos.ts`, com wrappers equivalentes em `lib/data/admin.ts`:
  - `buscarUnidades(db, { ativas? })`
  - `buscarInsumos(db, { ativos? })`. Cada insumo vem com `unidade_uso` (nome, volume_litros) e `custo_uso`.
  - `buscarInsumo(db, id)`. Inclui `historico: PrecoAnterior[]`, do mais recente para o mais antigo.
  - `buscarTracos(db)`. Inclui `custo_por_kg` da view.
- Produces (actions), seguindo o padrão `EstadoX` de `salvarVenda`:
  - `salvarInsumo(id: string | null, _prev, fd)`. Salvar um novo redireciona para `/admin/custos/insumos/{id}?salvo=1`.
  - `alternarInsumo(id, ativo): Promise<{ erro?: string }>`
- Produces (cadastros): `TabelaOpcao` ganha `'unidades_uso'`. `salvarOpcao(tabela, id, nome, litros?: number | null)`. `Cadastro` ganha a prop `comLitros`, que adiciona um campo "Litros (opcional)" com `mascara="decimal"`.
- Produces (rotas e menu):
  - a rota `/admin/custos` tem o título **"Insumos e traços"**;
  - no menu lateral, o item novo "Insumos e traços" fica entre Clientes e Configurações, com um ícone novo `IconeCustos`;
  - em `/admin/mais`, um link para ele;
  - no menu de baixo, o "Mais" fica ativo também em `/admin/custos`.

- [ ] **Step 1: Write the failing e2e** `admin-insumos.spec.ts`. A limpeza apaga insumos e unidades `Teste E2E%` com a chave secreta.
  - `unidade com litros`: em Configurações → "Unidades de medida", adicionar `Teste E2E Lata` com 20 litros. Ela aparece como "Teste E2E Lata · 20 L".
  - `cadastrar insumo com fator automático`:
    - em `/admin/custos`, tocar "+ Novo insumo";
    - preencher nome `Teste E2E Areia`, compra "m³", preço `100`, uso "Balde";
    - o campo "Quantos baldes cabem em 1 m³" é preenchido com `55,556`;
    - trocar para `55` e salvar;
    - a página mostra **"Insumo salvo"** e "R$ 1,82 por balde".
  - `mudar preço mostra histórico`: editar o preço para `120` e salvar. Aparece "Preços anteriores" com "R$ 100,00" e a data de hoje (dd/mm/aaaa).
  - `desativar insumo`: "Desativar" faz o insumo aparecer em `/admin/custos` na seção "Desativados".
- [ ] **Step 2: Run** `npx playwright test tests/e2e/admin-insumos.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **`/admin/custos`:** dois blocos, "Traços (receitas da massa)" e "Insumos". Os traços mostram nome e "R$ 0,113 por kg"; os insumos, nome e "R$ 38,00 / saco".
  - **Ações e vazios:** cada bloco tem o botão "+ Novo …". Os desativados ficam num `<details>` "Desativados". Sem nada cadastrado, aparece um texto que explica em uma linha o que cadastrar primeiro: "Comece pelos insumos (cimento, areia, brita…) e depois monte o traço."
  - **`InsumoForm`:**
    - o rótulo do fator é dinâmico: "Quantos {unidade de uso no plural minúsculo, ou o nome} cabem em 1 {unidade de compra}";
    - quando unidade ou compra mudam, o fator é sugerido por `fatorSugerido`, mas só se a pessoa não tiver digitado nele;
    - o custo por unidade de uso aparece ao vivo.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS (as specs antigas continuam verdes).
- [ ] **Step 5: Commit** `feat(admin): unidades e insumos com histórico de preços`.

---

### Task 4: Traços com resumo de custo

**Files:**
- Create: `app/admin/custos/tracos/novo/page.tsx`, `app/admin/custos/tracos/[id]/page.tsx`, `components/admin/TracoForm.tsx`, `tests/e2e/admin-tracos.spec.ts`
- Modify: `app/admin/custos/actions.ts`, `lib/data/custos.ts`, `lib/data/admin.ts`

**Interfaces:**
- Consumes: `salvar_traco` (Task 1); `parseTracoForm`, `custoBetonada`, `massaAproveitada`, `custoPorKg`, `custoPorUnidadeUso`, `rendimentoPorPecas` e `margem` (Task 2); `buscarInsumos` (Task 3).
- Produces:
  - `buscarTraco(db, id)`. Inclui `itens` (com dados do insumo) e `produtos: { id; nome; preco_sugerido; custo_por_peca }[]` dos produtos que usam o traço.
  - Actions `salvarTraco(id | null, _prev, fd)`, que redireciona para `/admin/custos/tracos/{id}?salvo=1` quando o traço é novo, e `alternarTraco(id, ativo)`.

- [ ] **Step 1: Write the failing e2e** `admin-tracos.spec.ts`.
  - **Setup e limpeza:** o `beforeAll` cria, com a chave secreta, os 3 insumos da fixture com nomes `Teste E2E Cimento/Areia/Brita`. A limpeza apaga os traços e insumos `Teste E2E%`.
  - `montar traço mostra o custo`:
    - "+ Novo traço" com nome `Teste E2E Massa`;
    - "+ Adicionar insumo" 3 vezes: cimento 1, areia 3, brita 3;
    - "Outros custos" `15` com a descrição "energia, desmoldante";
    - rendimento `600`, perda `5`;
    - o resumo mostra "R$ 64,45", "570 kg" e "R$ 0,113 por kg" antes de salvar;
    - "Salvar traço" mostra "Traço salvo", e o traço aparece em `/admin/custos` com "R$ 0,113 por kg".
  - `assistente de rendimento`: em "Não sabe em kg?", escolher o produto `Pisante 40×40`. O campo "kg por peça" é preenchido com a massa por peça do produto, ou com o peso, e continua editável. Garanta `20` nele, digite `30` peças e toque "Usar": o rendimento vira `600`.
  - `insumo repetido`: adicionar o cimento duas vezes e salvar mostra "Esse insumo já está na lista".
- [ ] **Step 2: Run** `npx playwright test tests/e2e/admin-tracos.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** o `TracoForm` seguindo a página 5 do design.
  - **Bloco "O que vai em 1 betonada":**
    - linhas com `Select` de insumo (ativos, mais os já usados) e quantidade (`mascara="decimal"`), com a unidade de uso ao lado e o custo da linha;
    - a linha fixa "Outros (energia, desmoldante…)" com descrição e valor;
    - o botão "+ Adicionar insumo".
  - **Bloco "Rendimento":** kg e perda %, e o assistente num bloco `terracota-claro`.
  - **Bloco "Resumo":** à direita no computador, embaixo no celular. Mostra custo da betonada, massa aproveitada e custo por kg (3 casas). Ao editar, lista os produtos que usam o traço, com custo por peça e margem %.
  - **Contas:** são as da Task 2.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): traços com custo da betonada e por kg`.

---

### Task 5: Custo e margem no cadastro de produto

**Files:**
- Create: `components/admin/CustoVenda.tsx`, `components/admin/CartoesCusto.tsx`, `tests/e2e/admin-custo-produto.spec.ts`
- Modify: `components/admin/ProductForm.tsx`, `lib/validation/produto.ts`, `app/admin/produtos/actions.ts`, `lib/data/produtos-admin.ts`, `app/admin/produtos/[id]/page.tsx`, `app/admin/produtos/novo/page.tsx`

**Interfaces:**
- Consumes: `definir_itens_por_peca` (Task 1); `parseCustoProduto`, `custoPorPeca` e `margem` (Task 2); `buscarTracos` e `buscarInsumos` (Task 3).
- Produces:
  - `<CartoesCusto custo={number|null} preco={number|null} />`: os três cartões do design, "Custo por peça", "Margem" (verde se positiva, alerta se negativa) e "Margem %". Com `null`, cada cartão mostra "—" e a dica "Escolha um traço ou informe o custo manual". A Task 6 também usa este componente.
  - `ProductForm` recebe `tracos` (com `custo_por_kg`) e `insumos`. O bloco "Venda" vira **"Custo e venda"**.

- [ ] **Step 1: Write the failing e2e** `admin-custo-produto.spec.ts`.
  - **Setup e limpeza:** o `beforeAll` cria, com a chave secreta, a fixture com o traço `Teste E2E Massa` e os insumos `Teste E2E …`. A limpeza devolve o pisante ao estado original e apaga a fixture.
  - `escolher traço mostra custo e margem`:
    - no produto `Pisante 40×40`, com o preço posto em 11 pelo teste, escolher o traço `Teste E2E Massa`;
    - "Massa por peça (kg)" mostra o peso do produto como placeholder; digitar `20`;
    - aparecem "R$ 2,26", "R$ 8,74" e "79%";
    - salvar e recarregar mantém os valores.
  - `produto sem traço usa custo manual`: escolher "Sem traço (comprado pronto)" mostra o campo "Custo por peça (R$)"; com `7,50` aparece a margem certa.
  - `visitante não vê custo`: o HTML de `/produtos/pisante-40x40` não contém "2,26" nem "Teste E2E Massa".
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** o `CustoVenda`, que fica dentro do `ProductForm`.
  - **Campos:**
    - `Select` de traço, com "Sem traço (comprado pronto)" como primeira opção;
    - massa por peça com `mascara="decimal"`;
    - custo manual, que só aparece sem traço;
    - preço sugerido (o campo que já existe);
    - "Itens por peça (opcional)", num `<details>`: linhas de insumo + quantidade, por exemplo "ferro, 2 metros".
  - **Abaixo dos campos:** os `CartoesCusto` ao vivo.
  - **Ao salvar:** `salvarProduto` grava as colunas novas e chama `definir_itens_por_peca`.
  - **Contas:** a página passa `custo_por_kg` do traço, e as contas são as da Task 2.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS (inclusive `admin-produtos.spec.ts`).
- [ ] **Step 5: Commit** `feat(admin): custo por peça e margem no cadastro de produto`.

---

### Task 6: Comparativo de margens

**Files:**
- Create: `app/admin/custos/margens/page.tsx`, `components/admin/ListaMargens.tsx`, `tests/e2e/admin-margens.spec.ts`
- Modify: `lib/data/custos.ts`, `lib/data/admin.ts`, `app/admin/custos/page.tsx`

**Interfaces:**
- Consumes: `custo_produtos` (Task 1), `margem` (Task 2) e `CartoesCusto` (Task 5).
- Produces: `buscarMargens(db): Promise<{ id; nome; preco_sugerido; custo_por_peca; traco_nome }[]>`.
  - A ordenação é `?ordem=margem` (padrão: menor margem % primeiro), `?ordem=nome` ou `?ordem=lucro` (maior margem em R$ primeiro).
  - Os produtos sem custo ou sem preço vão para o fim, num grupo **"Falta informação"**, com o motivo e um link para o produto.

- [ ] **Step 1: Write the failing e2e.**
  - `ordena pela menor margem`: o setup liga dois produtos de teste a custos manuais conhecidos, um com 50% e outro com 10% de margem. Em `/admin/custos/margens`, o de 10% vem antes do de 50%; com "Ordenar por nome", a ordem é alfabética.
  - `produto sem custo vai para falta informação`: um produto sem traço e sem custo manual aparece no grupo "Falta informação" com "Sem custo".
  - O link "Ver margens de todos os produtos", em `/admin/custos`, leva à página.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Celular:** cards com nome, custo, preço e margem.
  - **Computador:** tabela.
  - **Margem % abaixo de 30%:** em `terracota-escuro`, com "margem baixa".
  - **Ordenação:** chips de ordem como os filtros da lista de vendas.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): comparativo de margens`.

---

### Task 7: Sugestão de peças no "Fiz uma betonada"

**Files:**
- Modify: `components/admin/ProducaoForm.tsx`, `app/admin/estoque/producao/page.tsx`, `lib/data/custos.ts` (ou `lib/data/consultas-admin.ts`), `tests/e2e/admin-estoque.spec.ts`

**Interfaces:**
- Consumes: `sugestaoBetonada` (Task 2) e `custo_tracos.massa_aproveitada_kg` (Task 1).
- Produces: `ProducaoForm` recebe `infoTraco: Record<produtoId, { tracoId: string; tracoNome: string; kgPorPeca: number; massaKg: number }>`. Só entram os produtos com traço e massa conhecidos.

- [ ] **Step 1: Write the failing e2e** em `admin-estoque.spec.ts`.
  - **Setup:** a fixture tem o traço `Teste E2E Massa`, ligado a Pisante 40×40 (20 kg) e a Pisante 50×50 (25 kg).
  - `sugere peças pela massa do traço`:
    - escolher os dois pisantes;
    - aparece "Uma betonada da Teste E2E Massa rende cerca de 570 kg — sugerimos 14 Pisante 40×40 e 11 Pisante 50×50.";
    - "Usar sugestão" preenche as quantidades com 14 e 11, e o botão diz "+25 peças no estoque".
  - `sem sugestão com traços diferentes`: com um produto sem traço junto, não aparece sugestão nenhuma, e as quantidades continuam em 1.
  - **Contagem de betonadas:** em "Mais detalhes", "Betonadas" `2` faz a sugestão virar 28 e 22.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Quando mostrar:** a dica (bloco `terracota-claro`) só aparece quando todos os produtos escolhidos têm o mesmo `tracoId`.
  - **Contas:** a massa é `massaKg × betonadas`; com o campo vazio, `betonadas` vale 1.
  - **Preenchimento:** nada é preenchido sozinho.
- [ ] **Step 4: Run** `npx playwright test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(estoque): sugestão de peças pelo rendimento do traço`.

---

### Task 8: Custos na planilha exportada

**Files:**
- Modify: `lib/exportar/planilha.ts`, `app/admin/exportar/route.ts`, `tests/unit/planilha.test.ts`

**Interfaces:**
- Consumes: `buscarInsumos`, `buscarTracos` e `buscarMargens`.
- Produces:
  - `montarPlanilha` recebe também `insumos` e `tracos`;
  - a aba `Produtos` ganha as colunas "Traço", "Custo por peça" (reais) e "Margem %";
  - a aba `Itens vendidos` ganha "Custo na época" (reais);
  - abas novas `Insumos` (nome, compra, preço, unidade de uso, fator, custo por unidade de uso, ativo) e `Traços` (nome, rendimento kg, perda %, outros, custo por kg). As abas da fase 2 continuam na mesma ordem e as novas vêm no fim.

- [ ] **Step 1: Write the failing test.** Em `planilha.test.ts`, as abas são as 6 antigas seguidas de `Insumos` e `Traços`. `Produtos` tem o cabeçalho "Custo por peça", e a célula do produto da fixture é numérica com formato de reais.
- [ ] **Step 2: Run** `npx vitest run tests/unit/planilha.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, depois `npx playwright test tests/e2e/admin-shell.spec.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(exportar): insumos, traços e custos na planilha`.

---

## Fora desta fase

- Controle de estoque de insumos ("quanto cimento tem no galpão"): fora do escopo pela spec (§3).
- Propostas e relatório mensal com lucro bruto (fase 4). O snapshot desta fase é o que vai alimentar o relatório.
- Gráficos de margem ao longo do tempo (fase 5).
