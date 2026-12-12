# Avisos e notificações (`notificacoes`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: aviso, avisos, notificação, notificações, push, lembrete, sino, silêncio, alerta. Consulta rápida: `npm run context -- notificacoes`.

## Notas (escritas à mão)

<!-- manual -->
- **"from Homya"** (12/12/2026): é o iPhone que põe essa linha em todo aviso do homya.app aberto pela Tela de Início; a Apple não deixa tirar. O app instalado não tem a linha. Por isso a função push manda só pelo app para quem tem o app no celular (`celular(ua)` em `sendTo`), e o navegador do computador continua recebendo. Se o app for apagado, a Expo responde DeviceNotRegistered, o código sai do banco e o navegador volta a receber no aviso seguinte.
- **Textos** (DEC-M-107): todos em `supabase/functions/push/textos.ts`, testados em `__tests__/push-textos.test.ts`. Título diz o que aconteceu; nunca "Homya"; sem emoji.
- **Ideias da Mya** (DEC-M-108): regras e textos em `supabase/functions/push/mya.ts`, horários pela hora da casa no agendamento de 5 em 5 min (`myaIdeias` e `myaPrecos` no `remind`). O tipo `mya` conta no limite do dia (1 por dia); `w:mya-<chave>` no push_log guarda a ideia que saiu, sem contar no limite (7 dias; as do mês, 40). Só para quem abriu o app nas últimas 3 semanas. Plus como `private.plus_de` (plano próprio ou Plus Casa de alguém da casa). O limite e o mês apertado usam `user_state.mya_fin`, que o app grava quando Finanças mostra a ideia (`financasParaAviso`): sem abrir Finanças no mês, essas duas não saem.
- **Publicar**: o merge não publica a função; depois do merge, Actions › Publicar função › push (com o ok do Gus ou do Marcel). A v221 precisa estar no banco antes do merge (a chave e o `mya_guardar_financas`).
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `notificacoes` | Sino e avisos (push) | — | implementada | todos |

### O que cada uma faz

- **Sino e avisos (push)** (`notificacoes`): Avisos depois do 1º "pagou" (Gus 12/12/2026, print a1, DEC-M-104): a primeira conta marcada como paga abre o pedido dos avisos com o exemplo "Gus pagou a luz"; nos primeiros 7 dias da conta o aviso do alto do Hoje espera esse momento. O sino (Para você, Novo no Homya), as bolinhas das abas, o que avisar e o silêncio; push pelo Expo no celular e web push. Avisos na Seda (Gus, 10/12/2026, print 18): faixa curta quando os avisos não chegam neste aparelho, a prévia de um aviso, cada chave com uma linha que diz o que avisa, Quantos avisos e Silêncio em pílulas; as regras não mudaram. "from Homya" (Gus 12/12/2026): o iPhone põe essa linha em todo aviso do homya.app aberto pela tela de início e a Apple não deixa tirar; quem tem o app instalado no celular recebe só por ele (a função push pula o aviso do navegador do celular dessa pessoa; o do computador continua), e nenhum aviso sai mais com o título "Homya". Textos amigáveis (DEC-M-107, supabase/functions/push/textos.ts). Ideias da Mya no celular (DEC-M-108, supabase/functions/push/mya.ts): os horários de cada ideia, 1 por dia, a mesma não volta por 7 dias, chave Ideias da Mya (push_off mya, v221); o limite e o mês apertado usam o número que Finanças calculou no aparelho (user_state.mya_fin, financasParaAviso); o toque abre a Mya com o pedido (destinoDoAviso aba=mya); no Grátis, 1 por semana com o que a Mya teria feito. _Também: notificação, push, lembrete, sino._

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

## Código (10 arquivos, 713 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/avisos.ts` | 233 | Avisos no celular. | avisosNoAparelho, esquecerAparelho, useAvisos, useOuvirAvisos |
| `src/components/Sino.tsx` | 186 | O sino, à direita do topo de toda tela. | SinoProvider, Sino |
| `src/dados/regras/avisos.ts` | 105 | Avisos no celular: | ABAS, destinoDoAviso, tokenValido, CHAVE_DO_PUSH_WEB, bytesDaChave, webPushDoAparelho, DIAS_SEM_PEDIR_AVISOS, pedidoDeAvisos, DIAS_ATE_PEDIR_NO_HOJE, cedoParaP… |
| `src/dados/bolinhas.ts` | 56 | A bolinha nas abas do menu: | useBolinhas |
| `src/dados/pedirAvisos.ts` | 34 | Avisos depois do 1º "pagou" (Gus 12/12/2026, P0 da avaliação, print a1): | avisosJaPedidos, marcarAvisosPedidos, depoisDoPagou, usePedirAvisos |
| `src/dados/regras/bolinhas.ts` | 32 | A bolinha nas abas do menu (tabHasNew do PWA, js/render.js), sem tela e sem rede (testado em __tests__/bolinh… | ABA_DO_EVENTO, abasComNovidade |
| `src/dados/regras/myaAvisos.ts` | 22 | As ideias da Mya no celular (Gus 12/12/2026, DEC-M-108; a função push decide quando e o texto, em supabase/fu… | financasParaAviso |
| `src/app/(abas)/eu/mensagens.tsx` | 20 | Seu perfil › Mensagens da equipe: | Pagina |
| `src/components/SinoCtx.ts` | 13 | O contexto do sino, num arquivo à parte: | CtxDoSino, useSino |
| `src/app/(abas)/eu/ajustes/avisos.tsx` | 12 | Seu perfil › Avisos (Homya Seda, redesenho etapa 2): | Pagina |

## Banco (o que o código deste módulo lê e grava)

Funções do banco: `remove_app_push`, `save_app_push`, `save_push_subscription`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/avisos.test.ts`, `__tests__/bolinhas.test.ts`, `__tests__/push-mya.test.ts`, `__tests__/pwa.test.ts`, `__tests__/uso.test.ts`. Rodar: `npx jest __tests__/avisos.test.ts __tests__/bolinhas.test.ts __tests__/push-mya.test.ts __tests__/pwa.test.ts __tests__/uso.test.ts`.

## Oportunidades de evolução (4)

Estados: em análise 4. Nada aqui está aprovado só por estar listado. Arquivo: [notificacoes.yaml](../../evolution/oportunidades/notificacoes.yaml).

- `EVO-02BHOJEROT-001` [em análise] - Structured: https://help.structured.app/en/articles/4511874 e https://structured.app/blog/replan — revisão…
- `EVO-05CPOSICIO-006` [em análise] D0 ação significativa, D1 lembrete só se compromisso/ação acordada, D7 resumo e revisão opcional, D30 visão…
- `EVO-INT-I30` [em análise] Integração I30: Notificações → todos módulos
- `EVO-VVALIDATION-005` [em análise; P1] V04 · IA-081

## Decisões do proprietário (2)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-107` Gus, 12/12/2026: Os avisos no celular falam como gente: o título já diz o que aconteceu ("Luz vence hoje", "Ana pagou: Luz", "Bom dia, Ana") e o texto é curto, leve e sem emoji nem termo técnico; nenhum aviso sai com o título "Homya". Quando cada aviso che… (thread "Melhorar as notificações no celular" (projeto Homya): Gus "vale a pena termos notificacoes mais amigaveis do que tecnicas?" e o cartão "Trocar todos" (print project-files/notificacoes-mya/3-avisos-mais-amigaveis.png))
- `DEC-M-108` Gus, 12/12/2026: As ideias da Mya viram aviso no celular, só quando o caso acontece: 9h (3 atrasadas ou mais; dia com 6 tarefas ou mais), sábado 10h (tarefa fixa parada há 2 semanas; o que a casa costuma comprar e já passou do tempo), 18h (hábito parado há… (thread "Melhorar as notificações no celular" (projeto Homya): pedido do Gus ("acrescente mais sugestoes de notificacoes baseado nas sugestoes da mya durante o dia") e o cartão "Aprovar as 10 e o aviso do Grátis" (prints project-files/notificacoes-mya/1-notificacoes-da-mya.png e 2-gratis.png))
