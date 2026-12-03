# Homya: o mapa central

> Base: `main` 35ebd24 (24/11/2026). Regras para IAs: [AGENTS.md](AGENTS.md). Base de conhecimento: [docs/product/](docs/product/README.md).
> Para achar qualquer coisa: `npm run context -- "<termo, ID, rota, tabela ou símbolo>"`. Antes de mudar: `npm run impact -- <ID ou arquivo#Simbolo>`.

## O que é
App (iOS, Android e web em homya.app, pelo mesmo código Expo) para organizar a vida pessoal e a da casa num lugar só, substituindo aos poucos
apps separados e planilhas. "Casa" é o lar onde a pessoa mora, sozinha ou com até 6 pessoas. [Visão completa](docs/product/visao.md).

## Princípios
1. Profundidade por módulo: cada área boa o bastante para substituir o especialista.
2. Integração entre módulos: o valor está no que um app isolado não faz.
3. Personalização sem perder capacidade: esconder não apaga nem desliga regras.
4. Você primeiro, depois a casa. 5. Funciona sem internet. 6. Simples para o leigo.

## Módulos (38; [catálogo](docs/product/catalogos/modulos.yaml), [páginas](docs/product/modulos/))
- **Abas:** Hoje · Pessoal (hábitos: dieta, treino e luta, corrida, leitura, estudo, saúde) · Casa · Compras · Dinheiro (com Carro).
- **No Hoje:** Tarefas, Agenda, Rotina, Remédios, Projetos. **Na Casa:** Anotações, Para assistir, Pontos, Liga, Mural, Votos, Cômodos, Faxina.
- **Seu perfil (pela foto):** ajustes, Personalizar, Plus, moedas, ajuda, conta.
- **Técnicos:** sync (fila e leitura por partes), notificações, widgets, busca e Criar, onboarding, design system, observabilidade, operação, plataforma, privacidade.

## Arquitetura em 5 linhas ([detalhe](docs/product/arquitetura.md))
- `src/app/` rotas (Expo Router) · `src/components/<área>/` telas e janelas · `src/components/ui/` peças · `src/tema/` tokens.
- `src/dados/*.ts` hooks que gravam (`useCompras`, `useDinheiro`…) · `src/dados/regras/` regras puras e testadas.
- Toda gravação pela fila (`src/dados/fila.ts`); leitura por partes (`src/dados/partes.ts`, `dados.tsx`).
- Banco no Supabase (75 tabelas com RLS, 226 funções, 16 cron, 7 Edge Functions), versionado em `supabase/` com banco local e testes ([supabase/README.md](supabase/README.md), [banco.md](docs/product/banco.md)).
- Web no Cloudflare Workers (merge na `main` publica); celular pelo EAS ([infraestrutura.md](docs/product/infraestrutura.md)).

## Onde está cada coisa
| Preciso de | Vá para |
|---|---|
| uma funcionalidade (154, com ID) | `npm run context -- <id ou nome>` · [catálogo](docs/product/catalogos/funcionalidades/) |
| integrações (43) | [integracoes.yaml](docs/product/catalogos/integracoes.yaml) · [mapa](docs/product/mapa-modulos.md) |
| personalizações (28) | [personalizacoes.yaml](docs/product/catalogos/personalizacoes.yaml) |
| problemas conhecidos (150: IA, F) | [problemas-conhecidos.md](docs/product/problemas-conhecidos.md) |
| decisões (78 + ADRs) | [decisoes/](docs/product/decisoes/README.md) |
| propostas e roadmap (523) | [docs/evolution/](docs/evolution/README.md) · [roadmap.md](docs/product/roadmap.md) |
| Homya 2.0 (conector da IA da pessoa, por flag): rumo, estado, escopo | [ADR 0008](docs/product/decisoes/0008-homya-2-conector.md) · [execucao.md](docs/evolution/homya-2/execucao.md) · [mvp.md](docs/evolution/homya-2/mvp.md) · [especificacao.md](docs/evolution/homya-2/especificacao.md) |
| padrões de interface | [padroes/interface.md](docs/product/padroes/interface.md) (os de um módulo, na página dele) |
| como usar o app (para pessoas) | [LEIA-ME.md](LEIA-ME.md) |
| auditorias (históricas, não editar) | [docs/audit/](docs/audit/README.md) e as branches `audit/*`, `docs/independent-audit` |
| como investigar e manter | [protocolo-ia.md](docs/product/protocolo-ia.md) · [manutencao.md](docs/product/manutencao.md) · [economia-de-tokens.md](docs/product/economia-de-tokens.md) |

## Papéis
O Claude conduz estratégia, especificação, documentação e desenvolvimento (Gus, 03/12); outras IAs revisam quando o Gus pedir. O GitHub é a fonte compartilhada: o que não está aqui não existe para a próxima IA.
O Gus e o Marcel decidem com o mesmo peso (layout, banco, produção, monetização, prioridades): o ok de qualquer um dos dois basta (DEC-M-016).
