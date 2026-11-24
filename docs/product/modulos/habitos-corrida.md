# Corrida (`habitos.corrida`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: corrida, correr, pace, km, distância, run. Consulta rápida: `npm run context -- habitos.corrida`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [habitos.yaml](../catalogos/funcionalidades/habitos.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `habitos.corrida` | Corrida | — | implementada | todos |

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Código (3 arquivos, 289 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/habitos/corrida.ts` | 110 | Corrida (js/goals-kits.js): | CORRIDA, km, corridas, semanaDeCorrida, ritmoSeg, ritmo, minutosDaCorrida, ritmoMedio, tempoComoSeDigita, tempoDaCorrida, segParaRitmo, ritmoDoMes |
| `src/components/eu/PaginaCorrida.tsx` | 97 | A corrida na página do hábito (Strava, Nike Run Club): | diaCurto, detalheDaCorrida, recordeDeDistancia, Corridas, EvolucaoCorrida |
| `src/app/(abas)/habito/[id]/corrida/[dia].tsx` | 82 | A página de uma corrida (Strava): |  |

## Testes

`__tests__/mascaras.test.ts`. Rodar: `npx jest __tests__/mascaras.test.ts`.

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-041` | P1 | aberto | Pendente | IA-041 P1 (precisão): Registrar.tsx 419–442 soma distância e tempo de corridas no mesmo dia, tempo opcional vira zero; corrida.ts 32–38 calcula pace ponderado … |

## Oportunidades de evolução (1)

Estados: em análise 1. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.corrida.yaml](../../evolution/oportunidades/habitos.corrida.yaml).

- `EVO-IA-041` [em análise; P1] Resolver IA-041: IA-041 P1 (precisão): Registrar.tsx 419–442 soma distância e tempo de corridas no mesmo dia, tempo opcional vira zero;…
