# Avisos e notificações (`notificacoes`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: aviso, avisos, notificação, notificações, push, lembrete, sino, silêncio, alerta. Consulta rápida: `npm run context -- notificacoes`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `notificacoes` | Sino e avisos (push) | — | implementada | todos |

### O que cada uma faz

- **Sino e avisos (push)** (`notificacoes`): Avisos depois do 1º "pagou" (Gus 12/12/2026, print a1, DEC-M-104): a primeira conta marcada como paga abre o pedido dos avisos com o exemplo "Gus pagou a luz"; nos primeiros 7 dias da conta o aviso do alto do Hoje espera esse momento. O sino (Para você, Novo no Homya), as bolinhas das abas, o que avisar e o silêncio; push pelo Expo no celular e web push. Avisos na Seda (Gus, 10/12/2026, print 18): faixa curta quando os avisos não chegam neste aparelho, a prévia de um aviso, cada chave com uma linha que diz o que avisa, Quantos avisos e Silêncio em pílulas; as regras não mudaram. _Também: notificação, push, lembrete, sino._

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Personalizações (3)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-AVISOS-CATEGORIAS` | O que avisar (Tarefas, Compras, Contas, Desafio da semana, Lembretes) | todas ligadas | banco, função set_push_cat | pessoa | sim |
| `P-AVISOS-SILENCIO` | Silêncio e limite diário de avisos | 22h–7h | banco, função set_push_prefs (cap, de, até) | pessoa | sim |
| `P-AVISOS-EXTRAS` | Incentivos, resumo da manhã e aviso do que a casa concluiu | — | banco, funções set_nudges, set_morning, set_notify_done | pessoa | sim |

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I30` | notificacoes → transversal | existente | Os avisos saem do banco (crons casa-lembretes-5min, homya-avisos-1min e os resumos) pela função push; o app registra o aparelho (avisosNoAparelho) e as preferências (usePrefsAvisos). |

## Código (9 arquivos, 685 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/avisos.ts` | 233 | Avisos no celular. | avisosNoAparelho, esquecerAparelho, useAvisos, useOuvirAvisos |
| `src/components/Sino.tsx` | 186 | O sino, à direita do topo de toda tela. | SinoProvider, Sino |
| `src/dados/regras/avisos.ts` | 99 | Avisos no celular: | ABAS, destinoDoAviso, tokenValido, CHAVE_DO_PUSH_WEB, bytesDaChave, webPushDoAparelho, DIAS_SEM_PEDIR_AVISOS, pedidoDeAvisos, DIAS_ATE_PEDIR_NO_HOJE, cedoParaP… |
| `src/dados/bolinhas.ts` | 56 | A bolinha nas abas do menu: | useBolinhas |
| `src/dados/pedirAvisos.ts` | 34 | Avisos depois do 1º "pagou" (Gus 12/12/2026, P0 da avaliação, print a1): | avisosJaPedidos, marcarAvisosPedidos, depoisDoPagou, usePedirAvisos |
| `src/dados/regras/bolinhas.ts` | 32 | A bolinha nas abas do menu (tabHasNew do PWA, js/render.js), sem tela e sem rede (testado em __tests__/bolinh… | ABA_DO_EVENTO, abasComNovidade |
| `src/app/(abas)/eu/mensagens.tsx` | 20 | Seu perfil › Mensagens da equipe: | Pagina |
| `src/components/SinoCtx.ts` | 13 | O contexto do sino, num arquivo à parte: | CtxDoSino, useSino |
| `src/app/(abas)/eu/ajustes/avisos.tsx` | 12 | Seu perfil › Avisos (Homya Seda, redesenho etapa 2): | Pagina |

## Banco (o que o código deste módulo lê e grava)

Funções do banco: `remove_app_push`, `save_app_push`, `save_push_subscription`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/avisos.test.ts`, `__tests__/bolinhas.test.ts`, `__tests__/pwa.test.ts`, `__tests__/uso.test.ts`. Rodar: `npx jest __tests__/avisos.test.ts __tests__/bolinhas.test.ts __tests__/pwa.test.ts __tests__/uso.test.ts`.

## Oportunidades de evolução (4)

Estados: em análise 4. Nada aqui está aprovado só por estar listado. Arquivo: [notificacoes.yaml](../../evolution/oportunidades/notificacoes.yaml).

- `EVO-02BHOJEROT-001` [em análise] - Structured: https://help.structured.app/en/articles/4511874 e https://structured.app/blog/replan — revisão…
- `EVO-05CPOSICIO-006` [em análise] D0 ação significativa, D1 lembrete só se compromisso/ação acordada, D7 resumo e revisão opcional, D30 visão…
- `EVO-INT-I30` [em análise] Integração I30: Notificações → todos módulos
- `EVO-VVALIDATION-005` [em análise; P1] V04 · IA-081
