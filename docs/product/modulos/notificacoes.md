# Avisos e notificações (`notificacoes`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: aviso, avisos, notificação, notificações, push, lembrete, sino, silêncio, alerta. Consulta rápida: `npm run context -- notificacoes`.

## Notas (escritas à mão)

<!-- manual -->
- **Seu dia e O que a casa faz** (Gus, 12/12/2026, DEC-M-125, 127, 128; v225): o resumo da manhã e o fechar o dia vêm ligados (`morning`/`evening` null = ligado), cada um na hora escolhida (`morning_at`, `evening_at`, minutos do dia) e saem mesmo dentro do silêncio da pessoa (`CHOSEN` no `allowed`). `house_feed` (`meu` padrão, `tudo`, `nada`) filtra conta paga (`billSees`), compra (só quem pôs item; `comprouOSeu`), tarefa feita (a vez ou quem criou; `feitoPor(..., suaVez)`) e item novo na lista (só `tudo`). `eveningClose` roda no agendamento de 5 min. Publicar a função push precisa do ok do Gus ou do Marcel.
- **"from Homya"** (12/12/2026): é o iPhone que põe essa linha em todo aviso do homya.app aberto pela Tela de Início; a Apple não deixa tirar. O app instalado não tem a linha. Por isso a função push manda só pelo app para quem tem o app no celular (`celular(ua)` em `sendTo`), e o navegador do computador continua recebendo. Se o app for apagado, a Expo responde DeviceNotRegistered, o código sai do banco e o navegador volta a receber no aviso seguinte.
- **Textos** (DEC-M-107): todos em `supabase/functions/push/textos.ts`, testados em `__tests__/push-textos.test.ts`. Título diz o que aconteceu; nunca "Homya"; sem emoji.
- **Ideias da Mya** (DEC-M-108): regras e textos em `supabase/functions/push/mya.ts`, horários pela hora da casa no agendamento de 5 em 5 min (`myaIdeias` e `myaPrecos` no `remind`). O tipo `mya` conta no limite do dia (1 por dia); `w:mya-<chave>` no push_log guarda a ideia que saiu, sem contar no limite (7 dias; as do mês, 40). Só para quem abriu o app nas últimas 3 semanas. Plus como `private.plus_de` (plano próprio ou Plus Casa de alguém da casa). O limite e o mês apertado usam `user_state.mya_fin`, que o app grava quando Finanças mostra a ideia (`financasParaAviso`): sem abrir Finanças no mês, essas duas não saem.
- **Publicar**: o merge não publica a função; depois do merge, Actions › Publicar função › push (com o ok do Gus ou do Marcel). A v221 precisa estar no banco antes do merge (a chave e o `mya_guardar_financas`).
- **Resumo da semana** (Gus 27/12/2026, DEC-M-247, v243): `resumoSemanal` no `remind`, domingo 19h–19h15 pela hora da casa, antes de `myaIdeias` (no Grátis a ideia do domingo pula quem já recebeu o resumo: `resumoSaiu`). Texto em `resumoDaSemana` (textos.ts), url `./?aba=resumo&de=<segunda>`, que `destinoDoAviso` e o `sw.js` levam a `/resumo?tipo=semana&parte=casa&de=…`. Categoria `semana` (Cat e `set_push_cat`, v243 antes do merge). O resumo de pontos da segunda 8h saiu (o tipo `week` é do jogo, barrado no `hidOff` desde a DEC-M-034).
<!-- /manual -->

## Funcionalidades (3)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `notificacoes` | Sino e avisos (push) | — | implementada | todos |
| · `notificacoes.semana` | Resumo da semana no domingo | Seu perfil › Avisos; função push do Supabase (domingo 19h) | implementada | todos |
| · `notificacoes.seudia` | Resumo da manhã, Fechar o dia e O que a casa faz | Seu perfil › Avisos; função push do Supabase | implementada | todos |

### O que cada uma faz

- **Sino e avisos (push)** (`notificacoes`): Avisos depois da 1ª coisa feita (Gus 12/12/2026, print a1, DEC-M-104; retenção 21/12/2026, print A, DEC-M-205): a primeira conta marcada como paga abre o pedido dos avisos com o exemplo "Gus pagou a luz", e a primeira tarefa feita abre "Quer um lembrete?" com o resumo da manhã feito das tarefas de verdade da pessoa; nos primeiros 7 dias da conta o aviso do alto do Hoje espera esse momento. O sino (Para você, Novo no Homya), as bolinhas das abas, o que avisar e o silêncio; push pelo Expo no celular e web push. Avisos na Seda (Gus, 10/12/2026, print 18): faixa curta quando os avisos não chegam neste aparelho, a prévia de um aviso, cada chave com uma linha que diz o que avisa, Quantos avisos e Silêncio em pílulas; as regras não mudaram. "from Homya" (Gus 12/12/2026): o iPhone põe essa linha em todo aviso do homya.app aberto pela tela de início e a Apple não deixa tirar; quem tem o app instalado no celular recebe só por ele (a função push pula o aviso do navegador do celular dessa pessoa; o do computador continua), e nenhum aviso sai mais com o título "Homya". Textos amigáveis (DEC-M-107, supabase/functions/push/textos.ts). Ideias da Mya no celular (DEC-M-108, supabase/functions/push/mya.ts): os horários de cada ideia, 1 por dia, a mesma não volta por 7 dias, chave Ideias da Mya (push_off mya, v221); o limite e o mês apertado usam o número que Finanças calculou no aparelho (user_state.mya_fin, financasParaAviso); o toque abre a Mya com o pedido (destinoDoAviso aba=mya); no Grátis, 1 por semana com o que a Mya teria feito. _Também: notificação, push, lembrete, sino._
- **Resumo da semana no domingo** (`notificacoes.semana`): O aviso de domingo às 19h (Gus 27/12/2026, DEC-M-247): "Como foi a semana de vocês", em conversa ("Vocês fizeram 12 tarefas, pagaram 3 contas e foram 2 vezes ao mercado. Tudo bem dividido."), com o que a casa fez de segunda a domingo; o toque abre o Resumo na parte da casa, na semana do aviso. Semana vazia não avisa. Chave "Resumo da semana" em Seu perfil › Avisos. _Também: resumo da semana, recap da semana, aviso de domingo, como foi a semana._
- **Resumo da manhã, Fechar o dia e O que a casa faz** (`notificacoes.seudia`): Dar vontade de voltar ao app todo dia (Gus aprovou os prints em 12/12/2026, project-files/voltar-todo-dia; DEC-M-125, DEC-M-127, DEC-M-128). Botões no próprio aviso (retenção 21/12/2026, print B, DEC-M-206): no app do celular, o resumo da manhã diz o nome da primeira tarefa e traz Feito e Amanhã (e Paguei, quando há uma conta só, com valor, para hoje ou amanhã); o Fechar o dia com uma tarefa só traz Feito e Amanhã. Marcam sem abrir o app, pela fila. Em Seu perfil › Avisos, a seção Seu dia: o resumo da manhã vem ligado, na hora escolhida (6h a 10h), com tarefas, contas, o que falta no mercado e o compromisso do dia; o Fechar o dia vem ligado às 21h (20h a 21h30) e só avisa quando sobrou algo de hoje. A seção O que a casa faz (só com mais gente na casa): "Só o que tem a ver comigo" (padrão), "Tudo" ou "Nada"; os avisos da casa dizem por que importam ("Era a sua vez: não precisa fazer nada", "Léo comprou leite"). _Também: resumo da manhã, bom dia, fechar o dia, o que a casa faz, a casa se mexendo, avisos da casa._

### Regras

Estado das regras das 3 funcionalidades: 1 nao-verificado, 2 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Sai no domingo entre 19h e 19h15 na hora da casa (agendamento de 5 em 5 min), uma vez por dia por pessoa (o tipo semana no push_log), dentro do limite de avisos e do silêncio; chave própria push_off semana (set_push_cat aceita semana desde a v243). Conta só o que é da casa (private = false) e de quem mora nela; semana sem tarefa, conta paga nem ida ao mercado não avisa. (`notificacoes.semana`; evidência: `supabase/functions/push/index.ts`)
- No Grátis, a ideia da Mya do domingo 19h só vai quando o resumo da semana não saiu para a pessoa no dia; no Plus, o domingo 19h não tem ideia da Mya (o Resumo termina com ela). (`notificacoes.semana`; evidência: `supabase/functions/push/index.ts`)
- user_state.morning e evening: null = ligado (o padrão); quem estava com o resumo desligado sem nunca ter escolhido volta ao padrão (v225, como a v182). As horas ficam em minutos do dia (morning_at 6h a 10h, evening_at 20h a 22h, de meia em meia hora). O resumo e o fechar saem na hora escolhida mesmo dentro do silêncio da pessoa, e contam no limite do dia. (`notificacoes.seudia`; evidência: `supabase/migrations/20261212220000_v225_voltar_todo_dia.sql`)
- Com "Só o que tem a ver comigo": a conta paga chega a quem vê a conta (billSees); a compra feita, só a quem pôs algum item dela na lista; a tarefa feita, só a quem era a vez ou a quem criou; item novo na lista não avisa. "Nada" não recebe nenhum desses; o que é direto (tarefa para você, horário, mural) segue igual. (`notificacoes.seudia`; evidência: `supabase/functions/push/index.ts`)

## Personalizações (3)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-AVISOS-CATEGORIAS` | O que avisar (Tarefas, Contas, Compras, Lembretes, Resumo da semana, Ideias da Mya) | todas ligadas | banco, função set_push_cat | pessoa | sim |
| `P-AVISOS-SILENCIO` | Silêncio e limite diário de avisos | 22h–7h | banco, função set_push_prefs (cap, de, até) | pessoa | sim |
| `P-AVISOS-EXTRAS` | Incentivos, resumo da manhã e aviso do que a casa concluiu | — | banco, funções set_nudges, set_morning, set_notify_done | pessoa | sim |

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I30` | notificacoes → transversal | existente | Os avisos saem do banco (crons casa-lembretes-5min, homya-avisos-1min e os resumos) pela função push; o app registra o aparelho (avisosNoAparelho) e as preferências (usePrefsAvisos). |

## Código (12 arquivos, 881 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/avisos.ts` | 240 | Avisos no celular. | avisosNoAparelho, esquecerAparelho, useAvisos, useOuvirAvisos |
| `src/components/Sino.tsx` | 159 | O sino, à direita do topo de toda tela. | SinoProvider, Sino |
| `src/dados/regras/avisos.ts` | 137 | Avisos no celular: | ABAS, destinoDoAviso, tokenValido, CHAVE_DO_PUSH_WEB, bytesDaChave, webPushDoAparelho, DIAS_SEM_PEDIR_AVISOS, pedidoDeAvisos, DIAS_ATE_PEDIR_NO_HOJE, cedoParaP… |
| `src/dados/acaoDoAviso.ts` | 92 | Botões no próprio aviso (retenção 21/12/2026, print B, DEC-M-206): | ehBotaoDoAviso, registrarBotoesDoAviso, fazerAcaoDoAviso, ligarBotoesEmSegundoPlano |
| `src/dados/bolinhas.ts` | 56 | A bolinha nas abas do menu: | useBolinhas |
| `src/dados/regras/acaoDoAviso.ts` | 55 | Botões no próprio aviso (retenção 21/12/2026, print B, DEC-M-206): | CATEGORIAS, ehAcaoDoAviso, lerDadosDaAcao, passoDoAviso, chaveDaResposta |
| `src/dados/pedirAvisos.ts` | 43 | Avisos depois da 1ª coisa feita (Gus 12/12/2026, P0 da avaliação, print a1; retenção 21/12/2026, print A, DEC… | avisosJaPedidos, marcarAvisosPedidos, depoisDoPagou, depoisDaTarefa, usePedirAvisos |
| `src/dados/regras/bolinhas.ts` | 32 | A bolinha nas abas do menu (tabHasNew do PWA, js/render.js), sem tela e sem rede (testado em __tests__/bolinh… | ABA_DO_EVENTO, abasComNovidade |
| `src/dados/regras/myaAvisos.ts` | 22 | As ideias da Mya no celular (Gus 12/12/2026, DEC-M-108; a função push decide quando e o texto, em supabase/fu… | financasParaAviso |
| `src/app/(abas)/eu/mensagens.tsx` | 20 | Ajustes › Mensagens da equipe: | Pagina |
| `src/components/SinoCtx.ts` | 13 | O contexto do sino, num arquivo à parte: | CtxDoSino, useSino |
| `src/app/(abas)/eu/ajustes/avisos.tsx` | 12 | Ajustes › Avisos (Homya Seda, redesenho etapa 2): | Pagina |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `bill_payments` (insere, le), `tasks` (altera, le).

Funções do banco: `complete_task`, `remove_app_push`, `save_app_push`, `save_push_subscription`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/acao-do-aviso.test.ts`, `__tests__/avisos.test.ts`, `__tests__/bolinhas.test.ts`, `__tests__/push-mya.test.ts`, `__tests__/pwa.test.ts`, `__tests__/uso.test.ts`, `__tests__/voltar.test.ts`. Rodar: `npx jest __tests__/acao-do-aviso.test.ts __tests__/avisos.test.ts __tests__/bolinhas.test.ts __tests__/push-mya.test.ts __tests__/pwa.test.ts __tests__/uso.test.ts __tests__/voltar.test.ts`.

## Oportunidades de evolução (4)

Estados: em análise 4. Nada aqui está aprovado só por estar listado. Arquivo: [notificacoes.yaml](../../evolution/oportunidades/notificacoes.yaml).

- `EVO-02BHOJEROT-001` [em análise] - Structured: https://help.structured.app/en/articles/4511874 e https://structured.app/blog/replan — revisão…
- `EVO-05CPOSICIO-006` [em análise] D0 ação significativa, D1 lembrete só se compromisso/ação acordada, D7 resumo e revisão opcional, D30 visão…
- `EVO-INT-I30` [em análise] Integração I30: Notificações → todos módulos
- `EVO-VVALIDATION-005` [em análise; P1] V04 · IA-081

## Decisões do proprietário (7)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-107` Gus, 12/12/2026: Os avisos no celular falam como gente: o título já diz o que aconteceu ("Luz vence hoje", "Ana pagou: Luz", "Bom dia, Ana") e o texto é curto, leve e sem emoji nem termo técnico; nenhum aviso sai com o título "Homya". Quando cada aviso che… (thread "Melhorar as notificações no celular" (projeto Homya): Gus "vale a pena termos notificacoes mais amigaveis do que tecnicas?" e o cartão "Trocar todos" (print project-files/notificacoes-mya/3-avisos-mais-amigaveis.png))
- `DEC-M-108` Gus, 12/12/2026: As ideias da Mya viram aviso no celular, só quando o caso acontece: 9h (3 atrasadas ou mais; dia com 6 tarefas ou mais), sábado 10h (tarefa fixa parada há 2 semanas; o que a casa costuma comprar e já passou do tempo), 18h (hábito parado há… (thread "Melhorar as notificações no celular" (projeto Homya): pedido do Gus ("acrescente mais sugestoes de notificacoes baseado nas sugestoes da mya durante o dia") e o cartão "Aprovar as 10 e o aviso do Grátis" (prints project-files/notificacoes-mya/1-notificacoes-da-mya.png e 2-gratis.png))
- `DEC-M-125` Gus, 12/12/2026: O resumo da manhã vem ligado (quem nunca escolheu volta ao padrão), na hora que a pessoa escolhe (6h a 10h) em Seu perfil › Avisos › Seu dia, e conta também o que falta no mercado e o compromisso do dia. Um aviso só; sem nada no dia, não m… (thread "Dar vontade de voltar ao app todo dia" (projeto Homya): Gus escolheu as ideias 1, 2, 3 e 4 às 19:34Z; prints em project-files/voltar-todo-dia aprovados às 19:39Z ("de resto ok"), com o pedido de não deixar marcar o que é de amanhã)
- `DEC-M-127` Gus, 12/12/2026: A casa se mexendo: os avisos de conta paga, compra e tarefa feita dizem por que importam ("Era a sua vez", "o que você pôs na lista") e, por padrão, só chega o que tem a ver com a pessoa (O que a casa faz: Só o que tem a ver comigo, Tudo o… (thread "Dar vontade de voltar ao app todo dia" (projeto Homya): Gus escolheu as ideias 1, 2, 3 e 4 às 19:34Z; prints em project-files/voltar-todo-dia aprovados às 19:39Z ("de resto ok"), com o pedido de não deixar marcar o que é de amanhã)
- `DEC-M-205` Gus, 21/12/2026: Os avisos são pedidos depois da 1ª coisa feita, não só do 1º "pagou": a primeira tarefa concluída abre "Quer um lembrete?" com o resumo da manhã feito das tarefas de verdade da pessoa ("Bom dia, Ana. Hoje: lavar a louça e tirar o lixo."), … (thread "Melhorar a retenção do Homya" (projeto Homya): cartão de decisão "A, B e C" às 07:17Z; print project-files/retencao/1-tres-mudancas.png (A))
- `DEC-M-206` Gus, 21/12/2026: O resumo da manhã e o Fechar o dia trazem botões no próprio aviso, só no app do celular: Feito e Amanhã para a tarefa que o aviso nomeia, e Paguei para a única conta do dia (ou de amanhã) com valor. O texto do botão é fixo (o iPhone e o An… (thread "Melhorar a retenção do Homya": cartão "A, B e C" às 07:17Z; print project-files/retencao/1-tres-mudancas.png (B))
- `DEC-M-247` Gus, 27/12/2026: O resumo da semana vira aviso no domingo às 19h (hora da casa), para todos da casa, com o essencial da página Resumo: em conversa com quem lê ("Vocês fizeram 12 tarefas, pagaram 3 contas e foram 2 vezes ao mercado. Tudo bem dividido."; Gus… (thread "Avisar o resumo da semana aos domingos" (projeto Homya): "ainda nao temos o recap da semana sendo acessado pelas notificacoes e por um botao?" (23:42Z) e "Sim, aos domingos" (23:43Z))
