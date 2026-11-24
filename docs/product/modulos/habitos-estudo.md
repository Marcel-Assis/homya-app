# Estudo e pomodoro (`habitos.estudo`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: estudo, estudar, matéria, matérias, pomodoro, foco, study. Consulta rápida: `npm run context -- habitos.estudo`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [habitos.yaml](../catalogos/funcionalidades/habitos.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `habitos.estudo` | Estudo e pomodoro | — | implementada | todos |

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I21` | notas → habitos.estudo | proposta | referência estável; exportação; sem duplicar sessões |

## Código (5 arquivos, 552 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/habitos/estudo.ts` | 138 | Estudo e pomodoro (js/estudo.js): | ESTUDO, CICLO, REVISOES, HORAS_ESTUDO, POMO_MAX, hm, doEstudo, minutos, porDia, alvoTexto, diasTexto, ehCiclo, peso, deHoje, daVez, revisarTitulo, estadoPomodo… |
| `src/dados/cronometro.ts` | 117 | O cronômetro da tarefa (js/timer.js do PWA): | minutosDe, segundosNaTarefa, acabou, textoDoTempo, iniciar, pausar, continuar, parar, useCronometro, tempoMedio |
| `src/dados/pomodoro.ts` | 114 | O pomodoro do estudo (js/estudo.js do PWA): | começar, pausarOuContinuar, pularPausa, parar, usePomodoro |
| `src/components/eu/PaginaEstudo.tsx` | 97 | O estudo na página do hábito (os apps de concurso, como o Estudei, e o Forest): | provaTexto, Materias, EvolucaoEstudo |
| `src/app/(abas)/habito/[id]/materia/[sid].tsx` | 86 | A página de uma matéria (os apps de concurso, como o Estudei): |  |

## Testes

`__tests__/cronometro.test.ts`, `__tests__/estudo-pagina.test.ts`, `__tests__/pomodoro.test.ts`. Rodar: `npx jest __tests__/cronometro.test.ts __tests__/estudo-pagina.test.ts __tests__/pomodoro.test.ts`.

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-034` | P1 | aberto | Pendente | IA-034 P1, corrida assíncrona de timer — dados/pomodoro.ts 24–75: avisar aguarda scheduleNotificationAsync e só guarda id se atual.t0/sid coincide; ao parar an… |

## Oportunidades de evolução (3)

Estados: em análise 3. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.estudo.yaml](../../evolution/oportunidades/habitos.estudo.yaml).

- `EVO-03AHABITOS-004` [em análise] Estudos
- `EVO-IA-034` [em análise; P1] Resolver IA-034: Geração/token de agendamento por sessão e fase, cancelar ids obsoletos após await, cancelar em logout/troca conta;…
- `EVO-INT-I10` [em análise] Integração I10: Escala → disponibilidade/limpeza/estudo
