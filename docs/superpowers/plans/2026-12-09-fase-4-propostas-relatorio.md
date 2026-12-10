# Fase 4 — Propostas e Relatório mensal — Plano

> Execução inline (superpowers:executing-plans), TDD nos cálculos e no banco; e2e por fluxo.

**Goal:** proposta de venda em PDF (criar, editar, status, enviar no WhatsApp, virar venda) e relatório mensal para imprimir.

**Spec:** `docs/superpowers/specs/2026-12-08-arteblocos-site-design.md` §7.7, §7.8 (histórico), §7.9, §7.10, §8, §10 fase 4.

## Global Constraints

- Next 16 (`node_modules/next/dist/docs/`), Supabase RLS por `e_da_equipe()`, RPCs `security invoker` com revoke public/anon e grant authenticated/service_role.
- Migrações só acrescentam (funcionam com o código anterior) — regra de `docs/deploy.md`.
- PDF no servidor com `@react-pdf/renderer`; fotos WebP convertidas para PNG com `sharp` (o react-pdf não lê WebP).
- Validade padrão 15 dias; número `AAAA-NNN` sequencial por ano.
- Proposta não mexe no estoque; a venda gerada sim (pelo `salvar_venda`).
- Interface em português simples, alvos ≥ 48 px, confirmação antes de ações sem volta.

## Decisões

- Total da proposta = produtos + frete (se cobrado). Sem total digitado: desconto se dá no valor por peça.
- Proposta que já virou venda não é editada (AV003); "Transformar em venda" chamado de novo devolve a mesma venda.
- Status: rascunho → enviada (guarda `enviada_em`) → aceita (`aceita_em`) / recusada. Relatório conta enviadas/aceitas pelo mês dessas datas.
- Estoque no fim do mês: função SQL `estoque_em(p_data)`; o resto do relatório é agregado em TypeScript puro (`lib/relatorio/mensal.ts`, testável).
- Fonte do PDF: Helvetica (embutida) + logo PNG e cores da marca; sem baixar fontes.

## Tarefas

1. **Banco** — migração `20261218120000_propostas.sql`: `propostas`, `proposta_itens`, `vendas.proposta_id`, `config_empresa.proposta_texto_padrao/proposta_validade_dias`, RPCs `salvar_proposta`, `proposta_para_venda`, `estoque_em`; RLS. Teste: `tests/rls/propostas.test.ts` (numeração, visitante bloqueado, virar venda idempotente e tira do estoque, não edita depois).
2. **Validação e cálculos** — `lib/validation/proposta.ts` (`parsePropostaForm`), `lib/propostas/calculo.ts` (totais, validade, rótulos de status/frete, mensagem do WhatsApp). Testes unitários.
3. **Telas** — `/admin/propostas` (lista com status), `/nova`, `/[id]` (form + status + ações), `PropostaForm`; menu lateral, "Mais", atalho no Início; histórico de propostas no cliente; Configurações → modelo de texto e validade.
4. **PDF e WhatsApp** — `app/admin/propostas/[id]/pdf/route.ts` + `lib/propostas/pdf.tsx`; botão Baixar PDF; Enviar no WhatsApp (compartilhar arquivo no celular, senão baixa e abre o WhatsApp do cliente com a mensagem).
5. **Virar venda** — action `transformarEmVenda` → `/admin/vendas/{id}`; venda mostra "Da proposta 2026-014".
6. **Relatório** — `/admin/relatorio?mes=AAAA-MM` (padrão: mês anterior), versão para imprimir; testes de `montarRelatorio`.
7. **Fechamento** — planilha com aba Propostas; e2e `admin-propostas.spec.ts` e `admin-relatorio.spec.ts`; lint, tsc, unit, build; commit.

## Review Focus

- Duas propostas salvas ao mesmo tempo não repetem número (trava por ano).
- Proposta com produto excluído/sem foto: PDF sai sem foto, não quebra.
- Cliente sem telefone: "Enviar no WhatsApp" abre o WhatsApp sem destinatário.
- Mês sem vendas: relatório mostra zeros, não erro.
- Vendas sem custo registrado: lucro bruto avisa quantas peças ficaram sem custo.
