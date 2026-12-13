# Homya: o mapa central

> Atualizado em 10/12/2026 (redesenho das abas, a Mya, o Plus novo). Regras para IAs: [AGENTS.md](AGENTS.md). Base de conhecimento: [docs/product/](docs/product/README.md).
> Para achar qualquer coisa: `npm run context -- "<termo, ID, rota, tabela ou símbolo>"`. Antes de mudar: `npm run impact -- <ID ou arquivo#Simbolo>`.

## O que é
App (iOS, Android e web em homya.app, pelo mesmo código Expo) para quem mora junto organizar a casa: contas (quem paga, aviso quando alguém pagou),
o orçamento do mês no lugar da planilha, tarefas e compras ([ADR 0009](docs/product/decisoes/0009-foco-na-casa.md)); o lado pessoal (hábitos) fica como está.
"Casa" é o lar onde a pessoa mora, sozinha ou com até 6 pessoas. A **Mya** é a IA do Homya: cria e arruma as coisas por frase, só no Plus
([guia](docs/product/padroes/mya.md)). Identidade visual: **Homya Seda** ([interface.md](docs/product/padroes/interface.md)). [Visão completa](docs/product/visao.md).

## Princípios
1. Profundidade por módulo: cada área boa o bastante para substituir o especialista.
2. Integração entre módulos: o valor está no que um app isolado não faz.
3. Personalização sem perder capacidade: esconder não apaga nem desliga regras.
4. Você primeiro, depois a casa. 5. Funciona sem internet. 6. Simples para o leigo.

## Módulos (39; [catálogo](docs/product/catalogos/modulos.yaml), [páginas](docs/product/modulos/))
- **Abas (menu, nesta ordem):** Pessoal (hábitos: dieta, treino e luta, corrida, leitura, estudo, saúde) · Casa · Hoje (no meio, página inicial) · Compras · Finanças (rota `/financas`, módulo `dinheiro`, com Carro).
- **Em toda aba:** a Mya no alto (abre Sua Mya), o campo da Mya abaixo do título (abre o chat) e o + (Criar). Todas seguem a mesma ordem (DEC-M-066).
- **No Hoje:** Tarefas, Agenda, Rotina, Remédios, Projetos. **Na Casa:** Anotações, Para assistir, Pontos, Liga, Mural, Votos, Cômodos, Faxina.
- **Seu perfil (pela foto):** Sua Mya, Sua casa (Minhas casas, Quem mora aqui, Chamar alguém), Aparência, Avisos, Plus, ajuda, conta.
- **IA:** a Mya (chat em `/pedir`, ideias nas abas, Sua Mya em `/eu/mya`), motor de blocos em `supabase/functions/homya-mcp` ([módulo](docs/product/modulos/assistente.md)).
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
| uma funcionalidade (173, com ID) | `npm run context -- <id ou nome>` · [catálogo](docs/product/catalogos/funcionalidades/) |
| integrações (43) | [integracoes.yaml](docs/product/catalogos/integracoes.yaml) · [mapa](docs/product/mapa-modulos.md) |
| personalizações (27) | [personalizacoes.yaml](docs/product/catalogos/personalizacoes.yaml) |
| problemas conhecidos (157: IA, F, PRB) | [problemas-conhecidos.md](docs/product/problemas-conhecidos.md) |
| decisões (143 + ADRs; as do Gus e do Marcel são DEC-M)  | [decisoes/](docs/product/decisoes/README.md) |
| propostas e roadmap (523) | [docs/evolution/](docs/evolution/README.md) · [roadmap.md](docs/product/roadmap.md) |
| rumo do produto (foco na casa; a Mya como motor de blocos) | [ADR 0009](docs/product/decisoes/0009-foco-na-casa.md) · [módulo da IA](docs/product/modulos/assistente.md) |
| padrões de interface | [padroes/interface.md](docs/product/padroes/interface.md) (os de um módulo, na página dele) · a Mya: [padroes/mya.md](docs/product/padroes/mya.md) |
| Plus e monetização | [monetizacao.md](docs/product/monetizacao.md) · [modulos/plus.md](docs/product/modulos/plus.md) |
| como usar o app (para pessoas) | [LEIA-ME.md](LEIA-ME.md) |
| auditorias (históricas, não editar) | [docs/audit/](docs/audit/README.md) e as branches `audit/*`, `docs/independent-audit` |
| como investigar e manter | [protocolo-ia.md](docs/product/protocolo-ia.md) · [manutencao.md](docs/product/manutencao.md) · [economia-de-tokens.md](docs/product/economia-de-tokens.md) |

## Papéis
O Claude conduz estratégia, especificação, documentação e desenvolvimento (Gus, 03/12); outras IAs revisam quando o Gus pedir. O GitHub é a fonte compartilhada: o que não está aqui não existe para a próxima IA.
O Gus e o Marcel decidem com o mesmo peso (layout, banco, produção, monetização, prioridades): o ok de qualquer um dos dois basta (DEC-M-016).
