# Referência de design — arteblocos e artefatos

Os PDFs desta pasta são as telas aprovadas, exportadas do Figma
("Arteblocos e Artefatos — Site e Admin"):

| Arquivo | Conteúdo |
|---|---|
| `Arteblocos e Artefatos — Site e Admin.pdf` | 🎨 Fundação: cores, tipografia, componentes (Logo, Botão, Card de produto), logos originais |
| `Arteblocos e Artefatos — Site e Admin (2).pdf` | 🌐 Site: Início (celular), Produto (celular), Início (computador) |
| `Arteblocos e Artefatos — Site e Admin (1).pdf` | 🔧 Admin: Início, Fiz uma betonada, Registrar venda (celular); Cadastro de produto, Traço e custos (computador); Proposta (A4); Relatório mensal (A4) |

Os tokens abaixo estão implementados em `app/globals.css` (`@theme`) e são a fonte da verdade no código.

## Cores

| Token (Tailwind) | Hex | Uso |
|---|---|---|
| `terracota` | `#D18A5C` | monograma, botão primário (salvar), destaques |
| `terracota-escuro` | `#B06F44` | rótulos de destaque, links |
| `terracota-claro` | `#F3E1D4` | fundo de fotos/placeholder, blocos "dica", seção Sobre |
| `verde` | `#3F4E41` | cor oficial: títulos, topo do admin, menu lateral |
| `verde-escuro` | `#2C372E` | rodapé, item ativo do menu |
| `verde-claro` | `#E4E9E3` | textos sobre verde, itens selecionados |
| `fundo` | `#F6F4F0` | fundo das páginas |
| `superficie` | `#FFFFFF` | cards, cabeçalho, campos |
| `texto` | `#2A302B` | texto principal |
| `texto-suave` | `#5F665F` | texto secundário, rótulos de campos |
| `borda` | `#DDD8D0` | bordas e divisores |
| `whatsapp` | `#25D366` | botões de WhatsApp no site |
| `alerta` | `#C2410C` | erros e pendências importantes |
| `sucesso` | `#3F7D4E` | margens positivas, confirmações |

## Tipografia

- **Títulos:** Teko 600 (`font-display`), a fonte mais próxima da letra do logotipo. Tamanhos 56 / 40 / 30 / 24.
- **Texto:** Jost 400, 16–18 px (`font-body`). Rótulos: Jost 500, 14 px. Botões: Jost 600, 17 px.
- **Slogan:** Jost 300 itálico, espaçamento 0.18em — "— produção artesanal —".

## Componentes-chave

- **Logo:** monograma terracota + "arteblocos e artefatos" (Teko) + "produção artesanal" (Jost itálico).
- **Botões:** altura ≥ 52 px, raio 12. WhatsApp (verde-WhatsApp/verde com ícone de balão), Primário (terracota), Secundário (borda verde).
- **Card de produto:** foto de estúdio sobre terracota-claro, nome em Teko 24, medidas e peso em Jost 14 suave. **Sem preço.**
- **Destaque do site:** fundo verde com a textura geométrica da marca a 8% de opacidade.
- **Admin no celular:** topo verde com título em Teko; ações grandes (terracota = produção, verde = venda); menu inferior com 5 itens.
- **Admin no computador:** menu lateral verde (248 px) e conteúdo em cards brancos.
