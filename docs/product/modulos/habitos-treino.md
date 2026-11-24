# Treino e luta (`habitos.treino`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: treino, musculação, academia, série, séries, carga, exercício, ficha, luta, rounds, boxe, gym, fight. Consulta rápida: `npm run context -- habitos.treino`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (2)

Catálogo: [habitos.yaml](../catalogos/funcionalidades/habitos.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `habitos.treino` | Treino (musculação) | — | implementada | todos |
| · `habitos.treino.luta` | Luta (rounds) | — | implementada | todos |

### O que cada uma faz

- **Treino (musculação)** (`habitos.treino`): Exercícios por dia da semana, séries, repetições e carga com sugestão, descanso, recordes e evolução. _Também: academia, séries, carga, ficha._
- **Luta (rounds)** (`habitos.treino.luta`): Rounds e descanso com aviso e o áudio da sessão (toca com a tela bloqueada).

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I14` | habitos.treino → habitos.dieta | existente | gastoDoDia soma as kcal gastas nos registros de treino, corrida e luta; balancoDoDia tira das kcal comidas. |

## Código (4 arquivos, 393 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/habitos/treino.ts` | 181 | Treino (js/goals-kits.js): | anotado, todosDoTreino, ultimaVez, series, sugestaoCarga, ordemSemana, naOrdemDaSemana, planos, exercicios, nomeDoExercicio, tarefaDoTreino, treinoDoDia, trein… |
| `src/components/eu/Luta.tsx` | 92 | O cronômetro da luta (js/luta.js do PWA): | Luta |
| `src/dados/regras/habitos/luta.ts` | 65 |  | LUTA, PRONTOS_LUTA, PREPARAR, lutaHoje, minSeg, lutaTexto, cfgLuta, fasesDaLuta, textoDaFase, diasDeLuta |
| `src/app/(abas)/habito/[id]/[ex].tsx` | 55 | A página do exercício (Hevy, Strong): |  |

## Testes

`__tests__/treino-tarefas.test.ts`, `__tests__/treino.test.ts`. Rodar: `npx jest __tests__/treino-tarefas.test.ts __tests__/treino.test.ts`.

## Oportunidades de evolução (14)

Estados: em análise 14. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.treino.yaml](../../evolution/oportunidades/habitos.treino.yaml).

- `EVO-03AHABITOS-001` [em análise] Treino
- `EVO-03AHABITOS-002` [em análise] Treino
- `EVO-03AHABITOS-003` [em análise] Treino
- `EVO-03AHABITOS-006` [em análise] - Strava https://support.strava.com/en-us/articles/15402137-how-do-i-record-an-activity-on-strava ;…
- `EVO-03AHABITOS-007` [em análise] - Streaks https://streaksapp.com/ : metas automáticas com Saúde Apple; Apple…
- `EVO-03AHABITOS-009` [em análise] Free: registro de treino/estudo/leitura/hábitos funcional, histórico suficiente para evolução e exportação…
- `EVO-05CPOSICIO-005` [em análise] Treino
- `EVO-CFINALREPOR-005` [em análise; P0] Não lançar nesta semana. Resolver os 3 P0 (poucos dias), os P1 que são texto e configuração (F-004, F-005,…
- `EVO-CROADMAP-002` [em análise] 4. F-003 ficha das lojas e privacidade; F-038 corrigir a documentação do AdMob.
- `EVO-INT-I14` [em análise] Integração I14: Treino/corrida/luta → energia/dieta
- `EVO-MASTERSPEC-005` [em análise] 5. UX/UI por tela: Nielsen, HIG iOS, WCAG pertinente, Gestalt, Hick/Fitts, carga cognitiva, Fogg,…
- `EVO-PROGRESS-010` [em análise] - Próximo lote 3A: hábitos, treino, corrida, saúde, estudos e leitura; manter validação e inventário…
- … +2 (veja o arquivo)
