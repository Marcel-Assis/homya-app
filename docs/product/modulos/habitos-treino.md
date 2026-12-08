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

### Regras

Estado das regras das 2 funcionalidades: 2 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I14` | habitos.treino → habitos.dieta | existente | gastoDoDia soma as kcal gastas nos registros de treino, corrida e luta; balancoDoDia tira das kcal comidas. |

## Código (4 arquivos, 403 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/habitos/treino.ts` | 191 | Treino (js/goals-kits.js): | anotado, todosDoTreino, ultimaVez, series, sugestaoCarga, ordemSemana, naOrdemDaSemana, planos, exercicios, nomeDoExercicio, tarefaDoTreino, treinoDoDia, trein… |
| `src/components/eu/Luta.tsx` | 92 | O cronômetro da luta (js/luta.js do PWA): | Luta |
| `src/dados/regras/habitos/luta.ts` | 65 |  | LUTA, PRONTOS_LUTA, PREPARAR, lutaHoje, minSeg, lutaTexto, cfgLuta, fasesDaLuta, textoDaFase, diasDeLuta |
| `src/app/(abas)/habito/[id]/[ex].tsx` | 55 | A página do exercício (Hevy, Strong): |  |

## Testes

`__tests__/treino-tarefas.test.ts`, `__tests__/treino.test.ts`. Rodar: `npx jest __tests__/treino-tarefas.test.ts __tests__/treino.test.ts`.

## Oportunidades de evolução (8)

Estados: em análise 8. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.treino.yaml](../../evolution/oportunidades/habitos.treino.yaml).

- `EVO-03AHABITOS-001` [em análise] Treino
- `EVO-03AHABITOS-002` [em análise] Treino
- `EVO-03AHABITOS-003` [em análise] Treino
- `EVO-03AHABITOS-009` [em análise] Free: registro de treino/estudo/leitura/hábitos funcional, histórico suficiente para evolução e exportação…
- `EVO-05CPOSICIO-005` [em análise] Treino
- `EVO-INT-I14` [em análise] Integração I14: Treino/corrida/luta → energia/dieta
- `EVO-ROADMAP-001` [em análise; P0] P0 = impede liberação por falha crítica confirmada ou gate condicional não verificado; P1 = antes de…
- `EVO-M-002` [em análise] Luta: modelos de sessão, pausa, tempo efetivo, alertas visuais/sonoros/hápticos, treino parcial e ligação com a sessão esportiva
