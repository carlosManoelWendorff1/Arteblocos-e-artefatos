# Fase 1 — Catálogo + Produtos: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Colocar no ar o catálogo público da Arteblocos e Artefatos (sem preços, com botão de WhatsApp) e o admin mínimo para login, cadastro de produtos com fotos e configurações da empresa.

**Architecture:** Next.js (App Router, TypeScript) na Vercel, com Supabase (Postgres + Auth + Storage). As páginas públicas são Server Components que leem só dados públicos (RLS) e são revalidadas por tag quando o admin salva. O admin fica em `/admin/*` e é protegido por sessão Supabase (`@supabase/ssr`). As escritas acontecem por Server Actions validadas com zod. A lógica pura (WhatsApp, slug, medidas, validação) fica em `lib/` com testes Vitest. Três fluxos ponta a ponta usam Playwright.

**Tech Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · `@supabase/supabase-js` + `@supabase/ssr` · zod · Vitest · Playwright · `next/font/google` (Teko, Jost).

**Spec:** `docs/superpowers/specs/2026-12-08-arteblocos-site-design.md` (seções 5, 6, 7.1, 7.4, 7.10, 8, 9, 10 — fase 1)

## Global Constraints

- Interface **em português do Brasil**. Datas dd/mm/aaaa, moeda R$ via `Intl` pt-BR. Sem jargão ("SKU", "dashboard", "submit").
- **Mobile first.** Alvos de toque ≥ 48 px. Fonte base ≥ 16 px (18 px no admin mobile).
- Cores (tokens, exatamente estes valores): terracota `#D18A5C`, terracota-escuro `#B06F44`, terracota-claro `#F3E1D4`, verde `#3F4E41`, verde-escuro `#2C372E`, verde-claro `#E4E9E3`, fundo `#F6F4F0`, superficie `#FFFFFF`, texto `#2A302B`, texto-suave `#5F665F`, borda `#DDD8D0`, whatsapp `#25D366`, alerta `#C2410C`, sucesso `#3F7D4E`.
- Fontes: **Teko** (títulos: 500/600) e **Jost** (texto: 400/500/600 + 300 itálico para o slogan).
- Nome da marca: "arteblocos e artefatos", em minúsculas. Slogan: "produção artesanal".
- **O catálogo nunca mostra preço nem estoque.** Só aparecem produtos com `visivel_site = true`.
- WhatsApp inicial de vendas: `47 99926-6767`, configurável no admin.
- Sem cadastro público. As contas são criadas pelo administrador no painel do Supabase.
- Plano grátis: Vercel Hobby + Supabase Free (dois projetos: `arteblocos-dev` e `arteblocos-prod`).
- Fotos de produto têm `tipo` em `estudio | ambiente | medidas`. A foto principal do card é a de estúdio. PNG com transparência deve continuar transparente.
- Fotos e produtos reais virão depois. Usar **placeholders** (seed).

## Review Focus

1. **Telefone digitado com máscara**, como `(47) 99926-6767`, `47999266767` ou `+55 47 99926-6767`. O link do WhatsApp sempre vira `https://wa.me/5547999266767`. *(teste na Task 3)*
2. **Produto sem nenhuma foto.** O card e a página mostram o placeholder com o monograma, nunca uma imagem quebrada. *(teste na Task 7)*
3. **Produto oculto (`visivel_site = false`) acessado pela URL direta.** Responde 404 e não vaza nada. *(teste e2e na Task 7)*
4. **Nomes com acento ou duplicados** ("Capa de muro 21" duas vezes, "Pisante Ø40"). O slug é estável, sem acento e único (`capa-de-muro-21-2`). *(testes nas Tasks 3 e 9)*
5. **Visitante não logado tentando `/admin` ou gravar via API.** É redirecionado para `/entrar`, e o RLS bloqueia a escrita mesmo com a chave anônima. *(teste e2e na Task 5 e teste de RLS na Task 2)*

---

## File Structure

```
app/
  layout.tsx                    # fontes, metadata base, <html lang="pt-BR">
  globals.css                   # @theme com tokens (Tailwind 4)
  (site)/layout.tsx             # Header, Footer, WhatsAppFab
  (site)/page.tsx               # Início
  (site)/catalogo/page.tsx      # Catálogo com filtro ?categoria=
  (site)/produtos/[slug]/page.tsx
  entrar/page.tsx               # login
  admin/layout.tsx              # AdminShell (menu lateral / inferior)
  admin/page.tsx                # início do admin (fase 1: atalhos)
  admin/produtos/page.tsx       # lista
  admin/produtos/novo/page.tsx
  admin/produtos/[id]/page.tsx  # editar
  admin/produtos/actions.ts     # Server Actions de produto e foto
  admin/configuracoes/page.tsx
  admin/configuracoes/actions.ts
  api/keepalive/route.ts        # ping diário (Vercel Cron)
  manifest.ts                   # PWA
proxy.ts                        # sessão Supabase + proteção /admin (Next 16: proxy no lugar de middleware)
components/site/                # Header, Footer, WhatsAppFab, ProductCard, ProductGallery, SpecsTable, CategoryChips
components/admin/               # AdminShell, ProductForm, PhotoManager, Field
components/brand/               # Logo, Monograma (SVG)
lib/whatsapp.ts  lib/slug.ts  lib/format.ts  lib/validation/produto.ts  lib/validation/empresa.ts
lib/images.ts                   # compressão no navegador
lib/supabase/server.ts  lib/supabase/client.ts  lib/supabase/admin-guard.ts
lib/data/catalogo.ts            # leituras públicas
lib/data/produtos-admin.ts      # leituras do admin
lib/types.ts                    # tipos do domínio
supabase/migrations/0001_fase1.sql
supabase/seed.sql
docs/design/README.md           # tokens + mapa das telas
docs/design/telas/              # PNGs exportados do Figma (usuário)
tests/unit/*.test.ts            # Vitest
tests/e2e/*.spec.ts             # Playwright
tests/rls/rls.test.ts           # Vitest contra o projeto dev
public/brand/                   # logos e padrão (copiados de design choices/)
```

---

### Task 1: Base do projeto, tokens e fontes

**Files:**
- Create: projeto Next.js na raiz (`create-next-app` com TypeScript, Tailwind, App Router, ESLint, sem `src/`), `app/globals.css`, `app/layout.tsx`, `components/brand/Logo.tsx`, `components/brand/Monograma.tsx`, `vitest.config.ts`, `playwright.config.ts`, `docs/design/README.md`, `public/brand/*`, `.env.example`
- Test: `tests/unit/smoke.test.ts`

**Interfaces:**
- Produces: classes Tailwind dos tokens (`bg-terracota`, `text-verde`, `bg-fundo`, `font-display`, `font-body` etc.), `<Logo variant="verde" | "branco" />`, `<Monograma className />`. Scripts `npm test` (Vitest), `npm run test:e2e` (Playwright) e `npm run build`.

- [ ] **Step 1:** Rodar `npx create-next-app@latest` com `--ts --tailwind --eslint --app --no-src-dir --import-alias "@/*"`. Se ele recusar a raiz por causa de `docs/` e `design choices/`, gerar numa pasta temporária e mover os arquivos para a raiz. Instalar `vitest @vitejs/plugin-react vite-tsconfig-paths @playwright/test zod @supabase/supabase-js @supabase/ssr`. Criar os scripts `test` (`vitest run tests/unit`), `test:rls` (`vitest run tests/rls`) e `test:e2e` (`playwright test`). O Playwright usa `webServer: npm run dev`, e cada spec e2e apaga no `afterAll`, com a service role, os registros que criou, para não quebrar as contagens do seed.
- [ ] **Step 2:** Em `app/globals.css`, declarar no `@theme` os 14 tokens de cor de *Global Constraints* (`--color-terracota: #D18A5C` …), `--font-display` e `--font-body`, e raios de 8/12/16 px. Em `app/layout.tsx`, carregar Teko (500, 600) e Jost (300 itálico, 400, 500, 600) com `next/font/google` e as variáveis CSS, e usar `lang="pt-BR"`. Corpo com `bg-fundo text-texto font-body`.
- [ ] **Step 3:** Copiar `design choices/Logotipo Arteblocos Artefatos-01 (1).png` para `public/brand/logo-claro.png`, o `-07.png` para `logo-verde.png` e o `-05.png` para `padrao-terracota.png`. Criar `Monograma.tsx` como SVG inline (viewBox `0 0 138 148`, com os retângulos usados no Figma, `fill="currentColor"`). Criar `Logo.tsx` com Monograma + "arteblocos e artefatos" (Teko 600) + "produção artesanal" (Jost 300 itálico, tracking 0.18em).
- [ ] **Step 4:** Escrever `docs/design/README.md` com: a tabela de tokens, o mapa das telas (Fundação; Site Início celular/computador; Produto celular; Admin Início, Fiz uma betonada, Registrar venda, Cadastro de produto, Traço, Proposta A4, Relatório A4) com uma linha de descrição cada, e a instrução "exportar PNGs do Figma para `docs/design/telas/`".
- [ ] **Step 5:** Teste smoke em `tests/unit/smoke.test.ts`: `expect(1 + 1).toBe(2)`, só para validar a configuração do Vitest (environment `node`, alias `@/`).
- [ ] **Step 6:** Rodar `npm test` (esperado: 1 passed) e `npm run build` (esperado: build sem erros).
- [ ] **Step 7:** Commit `chore: base Next.js com tokens da marca, fontes e testes`.

---

### Task 2: Banco de dados da fase 1 (Supabase) com RLS

**Files:**
- Create: `supabase/config.toml` (`npx supabase init`), `supabase/migrations/0001_fase1.sql`, `supabase/seed.sql`, `lib/types.ts`, `tests/rls/rls.test.ts`

**Interfaces:**
- Produces (tabelas e tipos usados por todas as tasks seguintes):

```sql
config_empresa (id int primary key default 1 check (id = 1),
  nome text not null default 'arteblocos e artefatos', whatsapp text not null,
  mensagem_base text not null default 'Olá! Vi no site e tenho interesse',
  email text, instagram text, facebook text, endereco text, cnpj text,
  atualizado_em timestamptz default now())
perfis (id uuid primary key references auth.users on delete cascade,
  nome text not null, is_admin boolean not null default false)
categorias (id uuid pk default gen_random_uuid(), nome text not null unique,
  slug text not null unique, ordem int not null default 0)
produtos (id uuid pk default gen_random_uuid(), nome text not null,
  slug text not null unique, categoria_id uuid references categorias,
  descricao text not null default '', comprimento_cm numeric, largura_cm numeric,
  altura_cm numeric, tamanho text, peso_kg numeric, preco_sugerido numeric(10,2),
  estoque_minimo int not null default 0, visivel_site boolean not null default true,
  destaque boolean not null default false,
  criado_por uuid references auth.users default auth.uid(),
  criado_em timestamptz default now(), atualizado_em timestamptz default now())
produto_fotos (id uuid pk default gen_random_uuid(),
  produto_id uuid not null references produtos on delete cascade,
  caminho text not null, tipo text not null check (tipo in ('estudio','ambiente','medidas')),
  ordem int not null default 0, largura int, altura int,
  criado_por uuid references auth.users default auth.uid(), criado_em timestamptz default now())
view produtos_publicos  -- security_invoker; produtos visíveis SEM preco_sugerido, estoque_minimo, criado_por
```

- `lib/types.ts`: `Categoria`, `ProdutoPublico` (sem preço), `ProdutoAdmin`, `FotoProduto { id; caminho; tipo: 'estudio'|'ambiente'|'medidas'; ordem; url }`, `EmpresaConfig`.

- [ ] **Step 1:** Criar os projetos `arteblocos-dev` e `arteblocos-prod` no Supabase (feito pelo usuário no painel). Pôr as chaves do dev em `.env.local` e os nomes das variáveis em `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`).
- [ ] **Step 2:** Escrever o teste RLS que falha, `tests/rls/rls.test.ts` (rodado com `npm run test:rls` contra o dev, usando a chave anônima):
  - `anon lê produtos_publicos e não vê produto oculto` — `select` em `produtos_publicos` não contém o slug `produto-oculto-seed`;
  - `anon não lê preco_sugerido` — `select('preco_sugerido').from('produtos')` retorna erro ou zero linhas;
  - `anon não insere produto` — `insert` em `produtos` retorna erro de RLS (código `42501`);
  - `anon não envia arquivo para fotos-produtos` — `storage.from('fotos-produtos').upload(...)` falha.
- [ ] **Step 3:** Rodar `npm run test:rls`. Esperado: FAIL (as tabelas ainda não existem).
- [ ] **Step 4:** Escrever a migração `0001_fase1.sql`:
  - as tabelas acima, com trigger de `atualizado_em`;
  - a view `produtos_publicos`;
  - RLS ligado em todas as tabelas;
  - `anon`: só `select` em `categorias`, `produtos_publicos`, `produto_fotos` (quando o produto está visível) e nas colunas públicas de `config_empresa`;
  - `authenticated`: tudo;
  - `perfis`: o próprio usuário lê; admin lê todos;
  - bucket `fotos-produtos` **público** para leitura e escrita só para `authenticated`.
  - `seed.sql` com:
    - 5 categorias (Pisantes, Bancos, Capas de muro, Vasos, Blocos);
    - 8 produtos placeholder (os do Figma: Pisante 40×40, Pisante 50×50, Banco de jardim, Capa de muro 17/21/23, Vaso cachepô, Bloco decorativo), com medidas e pesos;
    - `produto-oculto-seed` com `visivel_site=false`;
    - `config_empresa` com whatsapp `47999266767`, e-mail `arteblocoseartefatos@gmail.com`, instagram `@arteblocos_vestire`, facebook `Arteblocos Artefatos`, endereço `Rua José Titz, 130, Três Rios do Sul, Jaraguá do Sul/SC, 89254-190`.
- [ ] **Step 5:** Aplicar com `npx supabase link --project-ref <dev>` + `npx supabase db push` e rodar o seed (`psql` ou SQL editor). Rodar `npm run test:rls`. Esperado: 4 passed.
- [ ] **Step 6:** Commit `feat(db): esquema da fase 1 com RLS e dados de exemplo`.

---

### Task 3: Funções puras — WhatsApp, slug, medidas

**Files:**
- Create: `lib/whatsapp.ts`, `lib/slug.ts`, `lib/format.ts`
- Test: `tests/unit/whatsapp.test.ts`, `tests/unit/slug.test.ts`, `tests/unit/format.test.ts`

**Interfaces:**
- Produces:
  - `normalizarTelefoneBR(raw: string): string | null` → dígitos com DDI 55 (`'5547999266767'`), ou `null` quando inválido
  - `linkWhatsApp(opts: { telefone: string; mensagemBase: string; produto?: string }): string | null`
  - `slugify(nome: string): string`
  - `slugUnico(base: string, existentes: string[]): string`
  - `formatarMedidas(p: { comprimento_cm?: number|null; largura_cm?: number|null; altura_cm?: number|null }): string | null`
  - `formatarPeso(kg?: number|null): string | null`
  - `resumoCard(p): string` → `"40 × 40 × 5 cm · 18 kg"`

- [ ] **Step 1:** Escrever os testes que falham:

```ts
// whatsapp.test.ts
expect(normalizarTelefoneBR('(47) 99926-6767')).toBe('5547999266767')
expect(normalizarTelefoneBR('47999266767')).toBe('5547999266767')
expect(normalizarTelefoneBR('+55 47 99926-6767')).toBe('5547999266767')
expect(normalizarTelefoneBR('9926-6767')).toBeNull()          // sem DDD
expect(normalizarTelefoneBR('')).toBeNull()
expect(linkWhatsApp({ telefone: '(47) 99926-6767', mensagemBase: 'Olá! Vi no site e tenho interesse', produto: 'Banco de jardim' }))
  .toBe('https://wa.me/5547999266767?text=' + encodeURIComponent('Olá! Vi no site e tenho interesse no *Banco de jardim*.'))
expect(linkWhatsApp({ telefone: '47999266767', mensagemBase: 'Olá! Vi no site e tenho interesse' }))
  .toBe('https://wa.me/5547999266767?text=' + encodeURIComponent('Olá! Vi no site e tenho interesse.'))
expect(linkWhatsApp({ telefone: 'abc', mensagemBase: 'x' })).toBeNull()
// slug.test.ts
expect(slugify('Capa de muro 21')).toBe('capa-de-muro-21')
expect(slugify('Pisante Ø40 — redondo')).toBe('pisante-o40-redondo')
expect(slugify('  Banco  de   Jardim ')).toBe('banco-de-jardim')
expect(slugify('Vaso cachepô')).toBe('vaso-cachepo')
expect(slugify('Pisante 40×40')).toBe('pisante-40x40')          // × vira x
expect(slugUnico('capa-de-muro-21', ['capa-de-muro-21'])).toBe('capa-de-muro-21-2')
expect(slugUnico('capa-de-muro-21', ['capa-de-muro-21','capa-de-muro-21-2'])).toBe('capa-de-muro-21-3')
// format.test.ts
expect(formatarMedidas({ comprimento_cm: 40, largura_cm: 40, altura_cm: 5 })).toBe('40 × 40 × 5 cm')
expect(formatarMedidas({ comprimento_cm: 17, largura_cm: 50 })).toBe('17 × 50 cm')
expect(formatarMedidas({})).toBeNull()
expect(formatarPeso(18)).toBe('18 kg')
expect(formatarPeso(2.5)).toBe('2,5 kg')
expect(resumoCard({ comprimento_cm: 40, largura_cm: 40, altura_cm: 5, peso_kg: 18 })).toBe('40 × 40 × 5 cm · 18 kg')
```

- [ ] **Step 2:** Rodar `npm test`. Esperado: FAIL (módulos inexistentes).
- [ ] **Step 3:** Implementar. Abordagens:
  - **telefone:** remover os não-dígitos e tirar um `55` inicial só quando sobrarem 12 ou 13 dígitos. Exigir 10 ou 11 dígitos (DDD + número) e prefixar `55`.
  - **mensagem:** com produto, `${base} no *${produto}*.`; sem produto, `${base}.`.
  - **slugify:** `normalize('NFD')`, remover os diacríticos, `Ø→o`, `×→x`, minúsculas, trocar não-alfanuméricos por `-`, colapsar e aparar os hífens.
  - **números:** `Intl.NumberFormat('pt-BR')`.
- [ ] **Step 4:** Rodar `npm test`. Esperado: todos passam.
- [ ] **Step 5:** Commit `feat: utilitários de WhatsApp, slug e medidas`.

---

### Task 4: Validação de formulários (zod)

**Files:**
- Create: `lib/validation/produto.ts`, `lib/validation/empresa.ts`
- Test: `tests/unit/validation.test.ts`

**Interfaces:**
- Produces:
  - `produtoSchema` (zod) → `ProdutoInput { nome; categoria_id: string|null; descricao; comprimento_cm; largura_cm; altura_cm; tamanho; peso_kg; preco_sugerido; estoque_minimo; visivel_site; destaque }`
  - `parseProdutoForm(fd: FormData): { ok: true; data: ProdutoInput } | { ok: false; erros: Record<string,string> }`
  - `empresaSchema`, `parseEmpresaForm(fd)` com o mesmo formato de retorno. O `whatsapp` é validado com `normalizarTelefoneBR`.

- [ ] **Step 1:** Testes que falham:
  - `parseProdutoForm` com nome vazio → `erros.nome === 'Informe o nome do produto'`;
  - `'24,50'` em `preco_sugerido` → `24.5` (vírgula brasileira);
  - `'10'` em `peso_kg` → `10`;
  - campo de medida vazio → `null`;
  - `peso_kg = '-3'` → `erros.peso_kg === 'O valor não pode ser negativo'`;
  - checkbox `visivel_site` ausente → `false`, e `'on'` → `true`;
  - `parseEmpresaForm` com whatsapp `'123'` → `erros.whatsapp === 'Telefone inválido — use DDD + número'`;
  - `'(47) 99926-6767'` → `data.whatsapp === '47999266767'` (guardado sem o 55; o 55 entra no link).
- [ ] **Step 2:** `npm test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar com `z.preprocess` para os números em formato pt-BR e as mensagens em português exatamente como nos testes.
- [ ] **Step 4:** `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: validação de produto e dados da empresa`.

---

### Task 5: Supabase no Next, login e proteção do admin

**Files:**
- Create: `lib/supabase/server.ts`, `lib/supabase/client.ts`, `lib/supabase/admin-guard.ts`, `proxy.ts`, `app/entrar/page.tsx`, `app/entrar/actions.ts`, `app/admin/layout.tsx` (temporário: só o "sair"), `app/admin/page.tsx`
- Test: `tests/e2e/auth.spec.ts`

**Interfaces:**
- Produces:
  - `createServerSupabase(): Promise<SupabaseClient>` (cookies via `next/headers`)
  - `createBrowserSupabase(): SupabaseClient`
  - `exigirUsuario(): Promise<{ user: User; perfil: { nome: string; is_admin: boolean } }>` (redireciona para `/entrar?volta=<path>` quando não há sessão)
  - Server Actions `entrar(fd)` e `sair()`

- [ ] **Step 1:** Escrever o e2e que falha (`tests/e2e/auth.spec.ts`, rodando contra `npm run dev` com o projeto dev):
  - `visitante em /admin vai para /entrar` — `page.goto('/admin')` → URL contém `/entrar?volta=%2Fadmin`;
  - `login errado mostra mensagem` — o texto `E-mail ou senha incorretos` fica visível;
  - `login certo volta para /admin e mostra "Bom dia"` — credenciais de `E2E_EMAIL`/`E2E_SENHA` (usuário de teste criado no dev).
- [ ] **Step 2:** `npm run test:e2e -- auth`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `proxy.ts` (Next 16; padrão `updateSession` do `@supabase/ssr`) com o matcher em `/admin/:path*`. Configurar a sessão longa (`jwt_expiry` padrão + refresh token; nunca deslogar por inatividade). A página `/entrar` tem e-mail, senha e o botão "Entrar", grande e mobile-first. A saudação muda pela hora: "Bom dia" (5h–12h), "Boa tarde" (12h–18h), "Boa noite".
- [ ] **Step 4:** `npm run test:e2e -- auth`. Esperado: 3 passed.
- [ ] **Step 5:** Commit `feat(auth): login e proteção do admin`.

---

### Task 6: Leituras do catálogo

**Files:**
- Create: `lib/data/catalogo.ts`
- Test: `tests/rls/catalogo.test.ts` (contra o dev, com o seed)

**Interfaces:**
- Consumes: tipos da Task 2.
- Produces (todos com `unstable_cache`/`'use cache'` e a tag `'catalogo'`):
  - `listarCategorias(): Promise<Categoria[]>`
  - `listarProdutosPublicos(opts?: { categoriaSlug?: string; destaque?: boolean; limite?: number }): Promise<ProdutoPublico[]>`, cada item com `fotoPrincipal: FotoProduto | null` (a primeira de `estudio` por `ordem`)
  - `obterProdutoPublico(slug: string): Promise<(ProdutoPublico & { fotos: FotoProduto[]; categoria: Categoria | null }) | null>`
  - `obterEmpresa(): Promise<EmpresaConfig>`
  - `urlFoto(caminho: string): string` (URL pública do bucket)

- [ ] **Step 1:** Testes que falham:
  - `listarProdutosPublicos()` tem 8 itens e nenhum com slug `produto-oculto-seed`;
  - `listarProdutosPublicos({ categoriaSlug: 'capas-de-muro' })` tem 3 itens;
  - `obterProdutoPublico('produto-oculto-seed')` é `null`;
  - `obterProdutoPublico('pisante-40x40')` tem `fotos` como array (vazio no seed) e `fotoPrincipal` `null`;
  - nenhum objeto retornado tem a chave `preco_sugerido`.
- [ ] **Step 2:** Rodar. Esperado: FAIL.
- [ ] **Step 3:** Implementar com o cliente anônimo (não usar a sessão, para poder cachear). Ordenar por `destaque desc, nome`. As fotos ficam ordenadas por `tipo` (estudio, ambiente, medidas) e depois por `ordem`.
- [ ] **Step 4:** Rodar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: leituras públicas do catálogo`.

---

### Task 7: Site público — layout, Início, Catálogo, Produto

**Files:**
- Create: `app/(site)/layout.tsx`, `app/(site)/page.tsx`, `app/(site)/catalogo/page.tsx`, `app/(site)/produtos/[slug]/page.tsx`, `app/(site)/produtos/[slug]/not-found.tsx`, `components/site/{Header,Footer,WhatsAppFab,WhatsAppButton,ProductCard,ProductGallery,SpecsTable,CategoryChips,FotoOuPlaceholder}.tsx`
- Test: `tests/e2e/site.spec.ts`

**Interfaces:**
- Consumes: Task 3 (`linkWhatsApp`, `resumoCard`, `formatarMedidas`), Task 6 (leituras), Task 1 (Logo, tokens).
- Produces:
  - `<ProductCard produto={ProdutoPublico} />`
  - `<WhatsAppButton empresa={EmpresaConfig} produto?={string} className? />`
  - `<FotoOuPlaceholder foto={FotoProduto|null} alt sizes />`, que mostra o fundo terracota-claro com o Monograma quando não há foto

Layout de referência: telas "Site / Início — celular", "Site / Início — computador" e "Site / Produto — celular" (`docs/design/`):
- **Início:** cabeçalho com Logo e menu; destaque verde com o padrão em 8% de opacidade, título Teko e os botões "Pedir no WhatsApp" (verde WhatsApp) e "Ver catálogo"; chips de categoria; "Mais procurados" (até 4, ou 8 no computador, com `destaque=true` primeiro); bloco "Feito à mão, peça por peça" em terracota-claro; "Fale com a gente" com mapa (link do Google Maps para o endereço); rodapé verde-escuro.
- **Produto:** galeria (a principal em 4:3 sobre terracota-claro, miniaturas "Estúdio/Instalada/Medidas" só para os tipos que existem); categoria; nome em Teko 56; descrição; tabela de medidas e peso (só as linhas preenchidas); o texto "Preço e frete sob consulta — fale com a gente e faça seu orçamento."; "Veja também" (2 da mesma categoria); barra fixa no rodapé do celular com "Pedir o {nome} no WhatsApp".
- **WhatsApp flutuante** em todas as páginas do site, menos na de produto no celular (lá já existe a barra fixa).

- [ ] **Step 1:** Escrever o e2e que falha, `tests/e2e/site.spec.ts`:
  - `início mostra produtos do seed e nenhum preço` — vê `Pisante 40×40` e `page.getByText(/R\$/)` tem count 0;
  - `filtro de categoria` — clicar em "Capas de muro" → URL `?categoria=capas-de-muro` e 3 cards;
  - `produto sem foto mostra placeholder` — em `/produtos/pisante-40x40`, `getByTestId('foto-placeholder')` está visível e não há `img` com `naturalWidth === 0`;
  - `botão WhatsApp do produto` — o `href` do link "Pedir o Pisante 40×40 no WhatsApp" começa com `https://wa.me/5547999266767?text=` e contém `Pisante%2040%C3%9740`;
  - `produto oculto dá 404` — `page.goto('/produtos/produto-oculto-seed')` → status 404 e o texto `Produto não encontrado`.
- [ ] **Step 2:** `npm run test:e2e -- site`. Esperado: FAIL.
- [ ] **Step 3:** Implementar as páginas e os componentes. Usar `generateMetadata` no produto (título `{nome} — arteblocos e artefatos`, `openGraph.images` = a foto principal ou `/brand/logo-verde.png`). Na raiz, metadata com `description` e JSON-LD `LocalBusiness` (nome, endereço, telefone). Usar `next/image` com `remotePatterns` do domínio do Supabase. Sem foto, usar `FotoOuPlaceholder` com `data-testid="foto-placeholder"`.
- [ ] **Step 4:** `npm run test:e2e -- site`. Esperado: 5 passed. Abrir `npm run dev` no navegador embutido em 390 px e em 1440 px e comparar com os PNGs de `docs/design/telas/`, se já tiverem sido exportados.
- [ ] **Step 5:** Commit `feat(site): início, catálogo e página de produto`.

---

### Task 8: Casca do admin (celular e computador)

**Files:**
- Create: `components/admin/AdminShell.tsx`, `components/admin/Field.tsx`, `components/admin/BigAction.tsx`
- Modify: `app/admin/layout.tsx`, `app/admin/page.tsx`
- Test: `tests/e2e/admin-shell.spec.ts`

**Interfaces:**
- Consumes: `exigirUsuario` (Task 5).
- Produces:
  - `<AdminShell>`: menu lateral verde ≥ 1024 px, menu inferior com 5 itens < 1024 px. Na fase 1, os itens ativos são Início, Produtos e Configurações; os das fases seguintes não aparecem.
  - `<Field label name defaultValue? error? type? inputMode? suffix? />`, com rótulo acima, input de 48 px, erro em `text-alerta` e `aria-describedby`.
  - `<BigAction href titulo subtitulo cor="terracota"|"verde" icone />`

- [ ] **Step 1:** e2e que falha:
  - logado em 390 px, o menu inferior está visível com "Início", "Produtos" e "Mais";
  - em 1440 px, o menu lateral está visível e o inferior escondido;
  - o início mostra os BigActions "Cadastrar produto" e "Ver catálogo no site" (abre `/` em nova aba).
- [ ] **Step 2:** Rodar. Esperado: FAIL.
- [ ] **Step 3:** Implementar seguindo as telas "Admin / Início — celular" e o menu lateral das telas de computador. A pendências ainda não existem nesta fase; ficam fora (YAGNI).
- [ ] **Step 4:** Rodar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(admin): casca com menus de celular e computador`.

---

### Task 9: Admin — produtos (lista, criar, editar, duplicar)

**Files:**
- Create: `lib/data/produtos-admin.ts`, `app/admin/produtos/page.tsx`, `app/admin/produtos/novo/page.tsx`, `app/admin/produtos/[id]/page.tsx`, `app/admin/produtos/actions.ts`, `components/admin/ProductForm.tsx`
- Test: `tests/e2e/admin-produtos.spec.ts`

**Interfaces:**
- Consumes: Tasks 3, 4, 5 e 8.
- Produces:
  - `listarProdutosAdmin(busca?: string): Promise<ProdutoAdmin[]>`
  - `obterProdutoAdmin(id): Promise<ProdutoAdmin & { fotos: FotoProduto[] } | null>`
  - Server Actions, todas chamando `exigirUsuario()` e invalidando a tag `'catalogo'` (Next 16: `updateTag('catalogo')` dentro de Server Action; conferir a API na versão instalada):
    - `salvarProduto(id: string|null, prev, fd): Promise<{ erros?: Record<string,string>; ok?: boolean }>`
    - `duplicarProduto(id): Promise<void>` (redireciona para a edição da cópia)
    - `alternarVisivel(id, visivel: boolean)`
    - `criarCategoria(nome): Promise<Categoria>`

- [ ] **Step 1:** e2e que falha:
  - `criar produto aparece no site` — criar "Capa de muro 25" em Capas de muro, com 25×50×5 cm e 12 kg, preço `30,00`, visível → toast `Produto salvo` → em `/catalogo?categoria=capas-de-muro` o card "Capa de muro 25" aparece com `25 × 50 × 5 cm · 12 kg` e sem `R$`;
  - `nome repetido gera slug único` — criar de novo "Capa de muro 25" → a URL pública da segunda é `/produtos/capa-de-muro-25-2`;
  - `ocultar tira do site` — desligar "Mostrar no site" na lista → o produto some de `/catalogo`;
  - `duplicar` — "Duplicar" em "Capa de muro 25" abre a edição de "Capa de muro 25 (cópia)", com as medidas copiadas e sem fotos;
  - `erro de validação em português` — salvar sem nome mostra `Informe o nome do produto` junto ao campo.
- [ ] **Step 2:** Rodar. Esperado: FAIL.
- [ ] **Step 3:** Implementar seguindo a tela "Admin / Cadastro de produto — computador", sem os blocos de custo e traço, que são da fase 3; o preço sugerido fica no bloco "Venda". O slug é gerado com `slugUnico` a partir dos slugs existentes e **não muda** ao editar o nome (links já compartilhados no WhatsApp continuam funcionando). A lista no celular são cards com foto, nome, categoria e um toggle "No site"; no computador é uma tabela com busca. `useActionState` para os erros.
- [ ] **Step 4:** Rodar. Esperado: 5 passed.
- [ ] **Step 5:** Commit `feat(admin): cadastro, edição e duplicação de produtos`.

---

### Task 10: Fotos dos produtos

**Files:**
- Create: `lib/images.ts`, `components/admin/PhotoManager.tsx`
- Modify: `app/admin/produtos/actions.ts`, `app/admin/produtos/[id]/page.tsx`
- Test: `tests/unit/images.test.ts`, `tests/e2e/admin-fotos.spec.ts`, `tests/e2e/fixtures/pisante.png` (PNG com transparência), `tests/e2e/fixtures/grande.jpg` (> 4 MB)

**Interfaces:**
- Produces:
  - `dimensoesAlvo(w: number, h: number, max = 1600): { w: number; h: number }` (pura)
  - `formatoSaida(mime: string): 'image/webp' | 'image/jpeg'`: PNG/WebP → WebP (mantém o alfa); JPEG → JPEG
  - `comprimirNoNavegador(file: File): Promise<{ blob: Blob; w: number; h: number }>` (canvas, qualidade 0.82)
  - Server Actions `registrarFoto(produtoId, { caminho, tipo, w, h })`, `removerFoto(fotoId)` (apaga do Storage também) e `reordenarFotos(produtoId, ids: string[])`
  - Upload direto do navegador para `fotos-produtos/{produtoId}/{uuid}.{webp|jpg}` com a sessão do usuário

- [ ] **Step 1:** Testes unitários que falham:
  - `dimensoesAlvo(4000, 3000)` → `{ w: 1600, h: 1200 }`;
  - `dimensoesAlvo(800, 600)` → `{ w: 800, h: 600 }` (nunca amplia);
  - `dimensoesAlvo(1000, 3000)` → `{ w: 533, h: 1600 }`;
  - `formatoSaida('image/png')` → `'image/webp'`;
  - `formatoSaida('image/jpeg')` → `'image/jpeg'`.
- [ ] **Step 2:** e2e que falha:
  - enviar `pisante.png` como **Estúdio** → a miniatura aparece. No site, o card de "Pisante 40×40" mostra `img`, o placeholder some, e o arquivo salvo é `.webp`;
  - enviar `grande.jpg` como **Instalada** → o objeto no Storage tem menos de 600 KB;
  - **remover** a foto de estúdio → o placeholder volta no site;
  - enviar um `.pdf` → a mensagem `Envie uma imagem (JPG, PNG ou WebP)`.
- [ ] **Step 3:** Rodar. Esperado: FAIL.
- [ ] **Step 4:** Implementar o `PhotoManager` com três grupos (Estúdio principal, Instalada, Medidas) e o botão "+ Foto" com `accept="image/jpeg,image/png,image/webp"` e `capture` desligado, para permitir câmera ou galeria. Na fase 1, a ordem dentro do grupo se ajusta com setas ↑ ↓ (arrastar fica para depois).
- [ ] **Step 5:** Rodar `npm test` e `npm run test:e2e -- fotos`. Esperado: PASS.
- [ ] **Step 6:** Commit `feat(admin): fotos de estúdio, instalada e medidas`.

---

### Task 11: Configurações da empresa

**Files:**
- Create: `app/admin/configuracoes/page.tsx`, `app/admin/configuracoes/actions.ts`
- Test: `tests/e2e/admin-config.spec.ts`

**Interfaces:**
- Consumes: `parseEmpresaForm` (Task 4), `obterEmpresa` (Task 6).
- Produces: `salvarEmpresa(prev, fd)`, que invalida `'catalogo'`.

- [ ] **Step 1:** e2e que falha:
  - trocar o WhatsApp para `(47) 99650-1836` e salvar → no site, o botão flutuante aponta para `https://wa.me/5547996501836`;
  - trocar a mensagem base → o texto aparece no `?text=` do botão de produto;
  - `123` no WhatsApp → `Telefone inválido — use DDD + número`;
  - por fim, restaurar `47999266767`.
- [ ] **Step 2:** Rodar. Esperado: FAIL.
- [ ] **Step 3:** Implementar o formulário: WhatsApp de vendas, mensagem base (com uma prévia ao vivo do texto que o cliente vai ver), e-mail, Instagram, Facebook, endereço e CNPJ.
- [ ] **Step 4:** Rodar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(admin): configurações da empresa`.

---

### Task 12: PWA, keepalive e deploy

**Files:**
- Create: `app/manifest.ts`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/maskable-512.png` (gerados do Monograma em verde, via `sharp` num script `scripts/gerar-icones.mjs`), `app/icon.svg`, `app/api/keepalive/route.ts`, `vercel.json`
- Test: `tests/unit/keepalive.test.ts`

**Interfaces:**
- Produces:
  - `GET /api/keepalive`: exige `Authorization: Bearer ${CRON_SECRET}`; faz `select id from config_empresa limit 1`; responde `200 {ok:true}`, ou `401` sem segredo
  - manifest com `name: 'arteblocos e artefatos'`, `short_name: 'Arteblocos'`, `start_url: '/admin'`, `display: 'standalone'`, `theme_color: '#3F4E41'` e `background_color: '#F6F4F0'`

- [ ] **Step 1:** Teste que falha (o handler é chamado direto, com o Supabase mockado):
  - sem header → 401;
  - com o header certo → 200 e `{ ok: true }`;
  - com o Supabase retornando erro → 500 e `{ ok: false }`.
- [ ] **Step 2:** `npm test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar a rota e o manifest. `vercel.json` com `crons: [{ path: '/api/keepalive', schedule: '0 9 * * *' }]` (a Vercel envia o `CRON_SECRET` automaticamente).
- [ ] **Step 4:** `npm test` e `npm run build`. Esperado: PASS.
- [ ] **Step 5:** Deploy. Precisa do conector da Vercel autorizado ou do `npx vercel` com login do usuário:
  - aplicar a migração e o seed **sem o produto oculto e sem o usuário de teste** no `arteblocos-prod`;
  - criar o projeto na Vercel com as variáveis de produção;
  - deploy de produção;
  - criar no painel do Supabase as contas do filho, da mãe e do pai, e marcar `is_admin` no filho.
- [ ] **Step 6:** Verificar em produção pelo celular:
  - o site abre no subdomínio `*.vercel.app`;
  - "Pedir no WhatsApp" abre o WhatsApp no número certo;
  - `/admin` pede login;
  - "Adicionar à tela inicial" instala com o ícone do monograma.
- [ ] **Step 7:** Commit `feat: PWA do admin, keepalive diário e configuração de deploy`.

---

## Fora desta fase (próximos planos)

- **Fase 2:** vendas, clientes, pendências, estoque (produção e ajustes), **backups diários + exportar planilha** (obrigatório antes de os pais começarem a lançar vendas).
- **Fase 3:** insumos, unidades, traços, custo e margem.
- **Fase 4:** propostas em PDF e relatório mensal.
