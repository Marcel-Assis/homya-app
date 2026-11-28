# Dieta (`habitos.dieta`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: dieta, refeição, refeições, alimento, alimentos, calorias, kcal, cardápio, comida, nutrição, macro, proteína, diet. Consulta rápida: `npm run context -- habitos.dieta`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (5)

Catálogo: [habitos.yaml](../catalogos/funcionalidades/habitos.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `habitos.dieta` | Dieta | + › Dieta; /habito/[id] de kind diet | implementada | todos |
| · `habitos.dieta.alimentos` | Base de alimentos, medidas caseiras e kcal | — | implementada | todos |
| · `habitos.dieta.custo` | Custo da dieta (lista do período, verba e gasto real) | — | implementada | todos |
| · `habitos.dieta.energia` | Calorias de hoje e balanço com o treino | — | implementada | todos |
| · `habitos.dieta.refeicoes` | Refeições feitas no dia (e extras) | — | implementada | todos |

### O que cada uma faz

- **Dieta** (`habitos.dieta`): Refeições e alimentos por dia em medidas caseiras, kcal e macros, quantidade e preço do período (das compras), verba, pôr na lista, troca mais barata. _Também: refeições, cardápio, calorias, alimentação._

### Regras

Estado das regras das 5 funcionalidades: 3 lido-no-codigo, 2 parcial (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- As kcal de um alimento vêm do que a pessoa escreveu (por 100 g ou ml, ou por unidade), senão da base de alimentos ou da tabela; sem dado, não se sabe (null). (`habitos.dieta`; evidência: `src/dados/regras/habitos/dieta.ts#kcal`)
- As sugestões trazem primeiro o que começa com o texto, depois o que tem uma palavra que começa com ele. (`habitos.dieta.alimentos`; evidência: `src/dados/regras/habitos/alimentos.ts#buscarAlimentos`)
- A medida caseira só mostra como a pessoa mede; compra, kcal e preço continuam pelo peso (comentário de MEDIDAS; corpo não lido). (`habitos.dieta.alimentos`; sem evidência)
- A lista do período junta cada alimento uma vez (o frango do almoço e o do jantar somam), do que custa mais para o que custa menos. (`habitos.dieta.custo`; evidência: `src/dados/regras/habitos/dieta.ts#listaDaDieta`)
- Pôr a dieta na lista acrescenta alimentos e aumenta quantidades compatíveis quando necessário. Desfazer reverte as alterações iniciadas em ordem inversa. (`habitos.dieta.custo`; evidência: `src/dados/regras/habitos/dieta.ts#aplicarPlanoLista`)
- O preço do alimento é o do pacote que a pessoa escreveu, senão o antigo escrito, senão o da última compra. (`habitos.dieta.custo`; evidência: `src/dados/regras/habitos/dieta.ts#precoDoAlimento`)
- A verba vale no período dela; nos outros períodos, a parte proporcional. (`habitos.dieta.custo`; evidência: `src/dados/regras/habitos/dieta.ts#verbaNoPeriodo`)
- A barra de custo previsto destaca quando os alimentos ultrapassam a verba e informa o percentual integral ao leitor de tela. (`habitos.dieta.custo`; evidência: `src/components/eu/Registrar.tsx#Dieta`)
- O gasto real conta, de cada compra do alimento, só a parte que a dieta come no período (por dia × dias × pessoas), pelo preço daquela compra, e só desde o dia em que a dieta nasceu. (`habitos.dieta.custo`; evidência: `src/dados/regras/habitos/dieta.ts#gastoReal`)
- O que resta no dia é a meta menos o que comeu mais o que gastou; sem meta de kcal, não há balanço. (`habitos.dieta.energia`; evidência: `src/dados/regras/habitos/energia.ts#balancoDoDia`)
- O gasto do treino, da corrida e da luta é o escrito no registro; sem ele, estimado pelo peso da pessoa; sem peso, só o escrito conta. Só os hábitos da própria pessoa entram. (`habitos.dieta.energia`; evidência: `src/dados/regras/habitos/energia.ts#gastoDoDia`)
- As refeições com horário que faltam hoje entram no Hoje na ordem das horas; as sem horário ficam na linha da dieta. (`habitos.dieta.refeicoes`; evidência: `src/dados/regras/hoje-mais.ts#refeicoesNoHoje`)
- Um registro por dia guarda as refeições feitas (comentário de registroDoDia; corpo não lido). (`habitos.dieta.refeicoes`; sem evidência)

## Personalizações (1)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-DIETA-MOSTRAR` | O que a dieta mostra no anel (refeições de hoje, kcal, semana, gasto) | — | banco, goals.cfg da dieta | pessoa (o hábito) | sim |

## Integrações (4)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I01` | habitos.dieta → compras | existente | A lista do período da dieta (listaDaDieta) soma cada alimento por dia × dias × pessoas e o botão põe na lista do mercado pelo anotarItem. |
| `I04` | compras → habitos.dieta | existente | O preço de cada alimento sai da última compra do mesmo produto (precoDoAlimento) e o gasto real só conta a parte que a dieta come (gastoReal). |
| `I14` | habitos.treino → habitos.dieta | existente | gastoDoDia soma as kcal gastas nos registros de treino, corrida e luta; balancoDoDia tira das kcal comidas. |
| `I39` | habitos.dieta → dinheiro | existente | gastoReal calcula só a parte das compras que a dieta usa no período; mostrado na dieta, não lançado de novo em Dinheiro. |

## Código (5 arquivos, 1913 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/habitos/dieta.ts` | 881 | Dieta (js/dieta.js, kind 'diet'): | DIETA, PERIODOS_DIETA, OPCOES_PERIODO_DIETA, MOSTRAR_DIETA, REFEICOES_INICIAIS, BASE_DIETA, VERBAS_DIETA, unidadeDe, nomeDaUnidade, MEDIDAS, OPCOES_MEDIDA, pes… |
| `src/components/eu/FormDieta.tsx` | 606 | O formulário da dieta (dietForm do PWA): | FormDieta |
| `src/dados/regras/habitos/alimentos.ts` | 288 | A base de alimentos da dieta (Gus, 25/10): | BASE, daBase, buscarAlimentos, gramas, nutrientes, porcaoTexto |
| `src/dados/regras/habitos/energia.ts` | 102 | Kcal e proteína do dia, como no MyFitnessPal e no Yazio: | proteina, macros, somaMacros, macrosDasRefeicoes, alvoMacros, somaProteina, kcalEscrita, KCAL_GASTA_MAX, gastoDoDia, balancoDoDia, diarioDoBalanco, mediasDoBal… |
| `src/components/eu/Alimentos.tsx` | 36 | A base de alimentos na tela (Gus, 25/10): | SugestoesAlimento, macrosTexto |

## Testes

`__tests__/dieta-compra.test.ts`, `__tests__/dieta-medida.test.ts`, `__tests__/dieta-passos.test.ts`, `__tests__/energia.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/metricas-do-assunto.test.ts`, `__tests__/r1-privacidade.test.ts`. Rodar: `npx jest __tests__/dieta-compra.test.ts __tests__/dieta-medida.test.ts __tests__/dieta-passos.test.ts __tests__/energia.test.ts __tests__/ligacoes.test.tsx __tests__/metricas-do-assunto.test.ts __tests__/r1-privacidade.test.ts`.

## Problemas conhecidos (6, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-020` | P0 | corrigido | Bloqueado no backend | IA-020 — P0 condicional (gate privacidade) — FormDieta.tsx 153–174: rascunho private:true, criação direta private=dados.membros.length<=1, então em casa compar… |
| `IA-009` | P1 | aberto | Confirmado no consumidor · P1 | IA-009 P1, comprovado estaticamente: Registrar.tsx 1158–1161 aplica P.add mas não P.up; dieta.ts 537–576 gera atualizações e mensagem de sucesso. Caso: lista 1… |
| `IA-011` | P1 | aberto | Pendente | IA-011 P1, distinção econômica: dieta.ts 420–455 usa cost proporcional para totais e pack.v para desembolso potencial; Registrar 1195–1222 usa cost no comparat… |
| `IA-012` | P1 | aberto | Pendente | IA-012 P1, novo: histórico nutricional mutável. dieta.ts 458–470 salva IDs de refeições e extras, 801–807 kcalDoDia recalcula usando cfgDieta(g).meals atual; e… |
| `IA-045` | P1 | aberto | Pendente | IA-045 P1 (precisão nutricional): energia.ts 52–74 prioriza qualquer kcal digitada >0 e ignora estimativa das outras sessões do mesmo hábito/dia; corrida agreg… |
| `IA-013` | P2 | aberto | Pendente | IA-013 P2 (P1 para rotulagem): dieta.ts 490–524 chama gastoReal mas calcula apropriação por necessidade planejada e compras no período, não consumo efetivament… |

## Oportunidades de evolução (12)

Estados: em análise 12. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.dieta.yaml](../../evolution/oportunidades/habitos.dieta.yaml).

- `EVO-01BCOBERTU-003` [em análise] - fatsecret: fluxo Diário → refeição → selecionar alimento → editar/excluir; copiar itens/refeições para…
- `EVO-01COMPRASD-006` [em análise; P1] Gasto de treino/corrida/luta no balanço
- `EVO-01COMPRASD-007` [em análise; P1] Verba alimentar, preços e trocas
- `EVO-01COMPRASD-016` [em análise] - FatSecret…
- `EVO-IA-009` [em análise; P1] Resolver IA-009: IA-009 P1, comprovado estaticamente: Registrar.tsx 1158–1161 aplica P.add mas não P.up; dieta.ts 537–576 gera…
- `EVO-IA-011` [em análise; P1] Resolver IA-011: IA-011 P1, distinção econômica: dieta.ts 420–455 usa cost proporcional para totais e pack.v para desembolso potencial;…
- `EVO-IA-012` [em análise; P1] Resolver IA-012: IA-012 P1, novo: histórico nutricional mutável. dieta.ts 458–470 salva IDs de refeições e extras, 801–807 kcalDoDia…
- `EVO-IA-013` [em análise; P2] Resolver IA-013: IA-013 P2 (P1 para rotulagem): dieta.ts 490–524 chama gastoReal mas calcula apropriação por necessidade planejada e…
- `EVO-IA-020` [em análise; P0] Resolver IA-020: Dados de saúde individuais privados por padrão, opção separada de compartilhar apenas ingredientes/quantidades; testes…
- `EVO-IA-045` [em análise; P1] Resolver IA-045: IA-045 P1 (precisão nutricional): energia.ts 52–74 prioriza qualquer kcal digitada >0 e ignora estimativa das outras…
- `EVO-INT-I01` [em análise] Integração I01: Dieta → Compras
- `EVO-INT-I04` [em análise] Integração I04: Compras/estoque → dieta

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-071` Gus, 25/10/2026: Base de alimentos e macros (Gus, 25/10): `regras/habitos/alimentos.ts` tem uns 270 alimentos como se comem (kcal, proteína, (main:LEIA-ME.md#L441)
