# Plano de modularização (proposta, não executada)

> Estado: **em análise**, aguardando decisão do Gus. Nada aqui foi feito no código. Base: [diagnostico.md](diagnostico.md).
> Restrições: manter o Expo Router (`src/app/` só com rotas), sem microsserviços, sem quebrar o app em pacotes publicados, sem mudar comportamento.

## Objetivo
Que uma correção numa funcionalidade peça ler só a pasta dela, e que o efeito em outras funcionalidades seja visível (import explícito ou
integração catalogada), sem reescrever o app. É um **monólito modular por funcionalidade**: as mesmas camadas de hoje, agrupadas por módulo.

## Camadas propostas

| Camada | Onde ficaria | Pode importar |
|---|---|---|
| Rotas (Expo Router) | `src/app/` (sem mudança) | módulos (só o `index.ts` deles), `ui` |
| Módulos de funcionalidade | `src/modulos/<id>/` com `telas/`, `janelas/`, `dados.ts` (hooks de gravação), `regras/` (puro), `index.ts` (o que é público) | `nucleo`, `ui`, `lib`, e outro módulo só pelo `index.ts` dele (integração) |
| Núcleo de dados (sync, persistência) | `src/nucleo/` (`fila`, `partes`, `DadosProvider`, `supabase`, `sessao`) | `lib` |
| Autenticação e conta | `src/modulos/auth` | `nucleo`, `ui` |
| Design system | `src/components/ui` + `src/tema` (sem mudança) | `lib` |
| Contratos | os tipos gerados do banco (hoje `src/dados/banco.tipos.ts`, iriam para o núcleo) e os tipos públicos de cada módulo no `index.ts` | — |
| Utilidades | `src/lib` (sem mudança) | nada do app |

Os IDs de módulo são os de [modulos.yaml](../catalogos/modulos.yaml), então o catálogo, o índice e as pastas passam a coincidir.

## Três alternativas

| | Conservadora | Evolutiva (recomendada) | Abrangente |
|---|---|---|---|
| O que muda | nenhuma pasta; só separar os 5 arquivos mais misturados dentro da pasta atual (Registrar por hábito, Janelas de Dinheiro por janela, membros do `useDinheiro` em hooks menores) e as 3 exceções de fronteira | a conservadora + mover **um módulo por vez** para `src/modulos/<id>/`, começando pelos mais isolados, com `index.ts` público e regra de lint de fronteira | todas as áreas de uma vez para `src/modulos`, `DadosProvider` dividido por módulo (um contexto por área) |
| Prós | risco baixo; PRs pequenos; ganho imediato de leitura | ganho contínuo; cada passo reversível e testado; o lint impede voltar | estrutura final em semanas |
| Contras | o grafo de módulos continua um só bloco | leva vários lotes; convivência de dois estilos por um tempo | muitos conflitos com PRs abertos; risco de regressão em sync e render; difícil revisar |
| Riscos | baixo (mover componente, sem mudar lógica) | médio-baixo por passo | alto |
| Depende de | testes de componente das janelas tocadas | R0 (baseline real dos testes) e a conservadora | R0–R2 concluídos e congelamento de funcionalidades |
| Critério de sucesso | `FormDaConta`, `Form` da tarefa e `FormComum` com < 250 linhas cada; os testes passam sem mudança | ciclo de módulos quebrado (o SCC de 32 módulos cai); `npm run context` aponta para 1 pasta por funcionalidade | idem, de uma vez |

## Plano incremental (evolutiva), ligado ao roadmap de estabilização da auditoria (R0–R14)

| Passo | O quê | Quando no roadmap | Pronto quando |
|---|---|---|---|
| M0 | Regra de fronteira só como aviso no `docs:check` (`regras/` não importa `dados/`, `tema/`; componente não importa `supabase`) | junto do **R0** (preparação) | aviso aparece; zero erro novo |
| M1 | Corrigir as 3 exceções de fronteira e o ciclo `Instalar` ↔ `LigarAvisos` | R0 | `diagnostico.js` sem exceções |
| M2 | Separar `dinheiro/Janelas.tsx` em um arquivo por janela (sem mudar código interno) | depois do **R4** (Compras e dinheiro estabilizados), para não colidir com as correções IA-009/010/014… | 9 arquivos, mesmos testes verdes, telas da web iguais |
| M3 | Separar `eu/Registrar.tsx` por hábito | depois do **R5** (saúde e histórico) | idem |
| M4 | Quebrar `useDinheiro` em hooks por assunto (contas, gastos, renda, objetivos, carro), cada um com os seus membros | depois do **R2** (fila) e do R4 | mesmos membros, mesmas gravações (teste de fila) |
| M5 | Primeiro módulo para `src/modulos/`: `filmes` (isolado, 1 tabela) e `carro` | **R9/R10** (primeiras versões) | lint de fronteira ligado como erro para esses módulos |
| M6 | Demais módulos, um por PR, do mais isolado ao mais central (hábitos, compras, dinheiro, tarefas, hoje por último) | **R10–R13** | SCC de módulos quebrado |
| M7 | `DadosProvider` em contextos por área (só se a medição mostrar re-render caro) | depois de M6, com medição | medição antes e depois |

Cada passo: um PR pequeno, só movimentação ou separação, nenhuma regra mudada, `npm run docs:gerar` e `docs:check` atualizados, IDs das
funcionalidades preservados (o catálogo só troca o caminho em `simbolos`; o `docs:check` acusa o que ficou para trás).

## O que não fazer
- Não criar pacotes npm internos nem monorepo: o ganho não paga o custo de build no Expo.
- Não separar o banco por módulo: RLS por casa e RPCs ficam como estão.
- Não mover arquivo de rota (`src/app/`): muda endereço e quebra links e widgets.
