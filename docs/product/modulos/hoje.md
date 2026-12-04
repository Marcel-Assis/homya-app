# Hoje (`hoje`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: hoje, início, inicial, linha do tempo, próxima, agora, resumo, seu dia, para hoje, feito hoje, dia escolhido. Consulta rápida: `npm run context -- hoje`.

## Notas (escritas à mão)

<!-- manual -->
- **O Hoje na Homya Seda** (Gus, 04/12/2026, DEC-M-020; prints aprovados em `homya-casa-visual/v13`, aplicado em 04/12). O Hoje mostra **só o dia**
  (`TelaSeda` com a luz do fundo): o `CampoIA` no alto (com a IA liberada abre o Peça ao Homya, `/pedir`; sem ela, o Criar);
  o cartão **Seu dia** (Gus 04/12, opção A, prints em `homya-casa-visual/v16-cartao-hoje`; no lugar do "Hoje na casa", que misturava o pessoal
  e mostrava "Nenhuma"): a barra em segmentos com quantas de hoje foram feitas, a frase do dia (`resumoDaFrase`, sem o mercado, que tem linha
  própria) e até 3 coisas para fazer primeiro (`cartaoSeuDia`: o que venceu, a conta de hoje, depois a agenda), cada uma dizendo se é da
  **Casa** ou **Pessoal** (`donoDoItem`, pelo "só eu"; quem mora sozinho não vê o rótulo), a conta com o valor e a `Pilula` no fim
  (`valorDaContaSeda`), e a linha do mercado que abre Compras. Linha vazia não aparece; e a agenda em **Hoje** e **Amanhã** (`LinhaAgenda`: a hora à esquerda, "TODO dia" sem hora, o dia da semana na que venceu,
  a faixa da categoria, de quem é a vez e o check à direita; o que você fez fica riscado; até 8 e "Ver mais"). Ordem: o que venceu, o que já
  passou, o sem hora no lugar do agora, o que ainda vem (`ordemDaAgenda`). Regras sem tela em `regras/hojeSeda.ts`, testadas em
  `__tests__/hoje-seda.test.ts`. O mês e o acerto ficam no Dinheiro; a semana, na agenda da Casa. Saíram do Hoje (o código fica): a capa
  Próxima, os atalhos, a semana do alto e outro dia, o Resumo por seção, as pílulas, os filtros e os planos pessoais na linha, Próximos dias,
  Próximo passo e o Editar. Isto substitui, na Seda, a regra de 16/11 de nunca pôr a hora numa coluna à esquerda e as regras abaixo
  que falam da linha do tempo e do Resumo no Hoje.

**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **O Hoje é uma linha do tempo** (Gus 16/11, `components/hoje/LinhaDoTempo.tsx`, regras em `regras/linhaDoTempo.ts`): no alto a capa Próxima
  (a próxima coisa do dia, a hora e quanto falta, o Feito ali mesmo, o que vem depois e a barra do dia; à noite, com a rotina, a Hora de dormir).
  Abaixo, o dia em ordem: fio fino com os pontos à esquerda e a hora como rótulo acima de cada coisa ("11h · em 20 min"), nunca numa coluna
  à esquerda (espremia os cartões); os nomes todos na mesma coluna. O Agora é um ponto com halo e a pílula "Agora · 10h40"; o que não tem
  hora e o que venceu vêm logo abaixo dele. A rotina é opção (`rotina` em `DENTRO_DO_HOJE`): os blocos dela entram na mesma linha.
  Coisa nova com hora no dia: um `ItemHoje` com `hora`, desenhado pela mesma `linha(i)` do Hoje.
- **O Resumo do Hoje** (Gus 02/11): um `Cartao` por seção (`ResumoDoHoje`, texto em `regras/resumo-hoje.ts`) com o que espera a pessoa ali hoje
  (o que pede atenção no detalhe, em vermelho), no fim do Hoje por padrão (Gus 02/11); Personalizar › Hoje (`EscolherResumo`) escolhe quais cartões, a ordem
  (`CARTOES_DO_HOJE`, prefixo `r_` na tela "hoje") e no alto ou no fim (`resumoalto`). No fim do Hoje, as pílulas (`PilulasDoHoje`: a surpresa e
  os resumos de uma vez). Seção nova que espera algo no dia: um cartão ali; aviso de uma vez: uma pílula. Nunca um bloco novo no Hoje.
- **Evolução de UX (Marcel, 27/11/2026)**: preservar os módulos e os checks privados; separar vencidas, flexíveis e concluídas, agrupar horários, permitir retornar ao Agora e mostrar falhas de leitura. A capa sugere atividades marcáveis não opcionais do plano sem incorporá-las aos pontos, widgets ou métricas de tarefas. As concluídas ficam recolhidas por padrão, com expansão reversível. Próximas etapas: registros rápidos por unidade, exceções e lembretes (dependem da validação do banco), filtros persistentes, modo foco e outros dias.
- **Lote 2**: o registro abre o indicador pelo ID efetivo, mantém a data consultada e mostra a observação existente sem duplicar dados de hábitos. Outros dias exibem planos ativos; datas futuras são apenas prévias. Preferência de concluídas no Personalizar usa `set_tela`. Adiamento, pular e lembretes dependem de validação das exceções; cronômetro e atalhos de incremento ainda não implementados.
- **Lote 4 (primeira parte)**: filtros locais para reduzir distração, sem ocultação definitiva nem mudanças em métricas, widgets ou registros. Foco inclui pendências acionáveis, flexíveis e próximas em até 60 min. Tudo restaura a visão completa. Cronômetro e incrementos rápidos continuam planejados.
<!-- /manual -->

## Funcionalidades (8)

Catálogo: [hoje.yaml](../catalogos/funcionalidades/hoje.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `hoje` | Hoje | aba Hoje (/) | implementada | todos |
| · `hoje.editar` | Editar o Hoje (endereço antigo) | — | legado | todos |
| · `hoje.instalar` | Instalar o app e ligar avisos | — | implementada | web do celular (instalar); todas (avisos) |
| · `hoje.linhadotempo` | Linha do tempo do dia | — | legado | todos |
| · `hoje.outrodia` | Ver outro dia | — | legado | todos |
| · `hoje.pilulas` | Pílulas do Hoje (surpresa e avisos de uma vez) | — | legado | todos |
| · `hoje.proxima` | Capa Próxima | — | legado | todos |
| · `hoje.resumo` | Resumo do Hoje | — | implementada | todos |

### O que cada uma faz

- **Hoje** (`hoje`): A tela inicial na Homya Seda (Gus, 04/12/2026, DEC-M-020): só o dia. O campo da IA no alto (com a IA liberada abre o Peça ao Homya; sem ela, o Criar), o cartão Seu dia (Gus 04/12, opção A: quantas de hoje foram feitas, a frase do dia e até 3 coisas para fazer primeiro, cada uma dizendo se é da casa ou pessoal, com o valor e a pílula da conta, e o mercado; o que não existe não aparece) e a agenda de Hoje e de Amanhã, com a hora à esquerda, a faixa da categoria e o check à direita (conclui ou paga, com Desfazer). Só o que é seu. _Também: início, tela inicial, home, meu dia._
- **Editar o Hoje (endereço antigo)** (`hoje.editar`): /hoje/editar leva a Personalizar › Hoje.
- **Linha do tempo do dia** (`hoje.linhadotempo`): Agrupa tarefas e atividades do plano por horário; separa vencidas, flexíveis e concluídas; permite recolher concluídas, expandir listas e ir para o Agora. Falha de leitura dos planos mostra opção de tentar novamente. Atividades com indicador associado oferecem acesso direto ao registro e exibem o último valor do período. Filtros opcionais Tudo, Foco, Planos pessoais e Tarefas e agenda alteram apenas a leitura; Foco mantém pendências e a próxima hora, sem alterar a capa nem os totais. Fora do Hoje desde a Homya Seda (Gus, 04/12/2026, DEC-M-020: o Hoje mostra só o dia); o código fica guardado.
- **Ver outro dia** (`hoje.outrodia`): Consulta atividades dos planos ativos na data selecionada; o passado usa a revisão efetiva e o futuro é apenas uma prévia sem registros. Fora do Hoje desde a Homya Seda (Gus, 04/12/2026, DEC-M-020: o Hoje mostra só o dia); o código fica guardado.
- **Pílulas do Hoje (surpresa e avisos de uma vez)** (`hoje.pilulas`): Fora do Hoje desde a Homya Seda (Gus, 04/12/2026, DEC-M-020: o Hoje mostra só o dia); o código fica guardado.
- **Capa Próxima** (`hoje.proxima`): A próxima coisa do dia, incluindo atividade marcável não opcional do plano quando relevante, com progresso privado separado; à noite, a Hora de dormir. Fora do Hoje desde a Homya Seda (Gus, 04/12/2026, DEC-M-020: o Hoje mostra só o dia); o código fica guardado.
- **Resumo do Hoje** (`hoje.resumo`): Um cartão por seção com o que espera a pessoa ali hoje; Personalizar escolhe quais, a ordem e se fica no alto ou no fim. Planos pessoais ativos têm atalho privado para acompanhamento. Após importação, a pessoa pode ativar a linha do tempo no próprio módulo; quando ligada, o Resumo mostra marcações e registros diários e atividades marcáveis aceitam registro direto por círculo individual no Hoje, com confirmação e retentativa, sem alterar contagens gerais; indicadores e atividades informativas abrem o detalhe.

### Regras

Estado das regras das 8 funcionalidades: 1 nos-filhos, 7 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Personalizações (3)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-HOJE-BLOCOS` | Blocos do Hoje (Próximos dias, Próximo passo, Amanhã depois das 20h, concluídas) | Próximos dias e concluídas desligados; Próximo passo e Amanhã ligados (BLOCOS_HOJE) | banco, função set_tela (tela "hoje"; lida por get_orders) | pessoa | sim |
| `P-HOJE-DENTRO` | O que entra na linha do tempo (hábitos de hoje, contas que vencem, a sua rotina) | todos ligados (DENTRO_DO_HOJE) | banco, set_tela (tela "hoje") | pessoa | sim |
| `P-HOJE-RESUMO` | Resumo do Hoje (quais cartões, a ordem, no alto ou no fim) | no fim (resumoalto desligado); cartões de CARTOES_DO_HOJE | banco, set_tela (tela "hoje", prefixo r_) | pessoa | sim |

## Integrações (3)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I09` | rotina → hoje | existente | O tipo do dia e os blocos (escalaDoDia, linhaDoDia) entram na linha do tempo do Hoje quando a rotina está ligada em DENTRO_DO_HOJE. |
| `I19` | filmes → hoje | existente | A sessão marcada (quando, quem vai) aparece no Hoje (filmesNoHoje). |
| `I34` | hoje → transversal | existente | montarHoje e linhaDoHoje juntam tarefas, contas, hábitos, refeições, remédios, compromissos, carro, filmes, etapas de projeto e a rotina numa linha do tempo; só o que é seu (forMe). |

## Código (17 arquivos, 2939 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/hoje/Blocos.tsx` | 445 | Os blocos do fim do Hoje: | useSurpresaDoDia, BlocoAmanha, usePrimeirosPassos, PrimeirosPassos, PilulasDoHoje, PassarParaAlguem, ProximoPasso, EditarHoje, ConteudoEditarHoje, ProximosDias… |
| `src/dados/regras/hoje.ts` | 441 | O que entra no Hoje, sem tela e sem rede (testado em __tests__/hoje.test.ts). | ehFreq, venceu, textoVenceu, ehMinha, deixada, MESES_ATRASADA, vencimento, contaNoMes, guardarDe, compromissoHoje, maesComDentro, blocosDoHoje, maeQueFecha, pa… |
| `src/app/(abas)/index.tsx` | 359 | Hoje, na Homya Seda (Gus, 04/12/2026, DEC-M-020; prints v13 aprovados: | Hoje |
| `src/components/hoje/LinhaDoTempo.tsx` | 279 | O Hoje como a Rotina (Gus 16/11): | CapaProxima, AcaoPlanoNaLinha, LinhaDoTempoDoHoje |
| `src/components/hoje/Resumo.tsx` | 216 | O Resumo do Hoje (Gus, 02/11; no fim por padrão, ou no alto): | ResumoDoHoje, EscolherResumo |
| `src/dados/regras/hojeSeda.ts` | 169 | O Hoje na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): | colunaDaHora, categoriaDoItem, ordemDaAgenda, segmentos, donoDoItem, valorDaContaSeda, cartaoSeuDia, resumoDaFrase, sugestoesDoHoje |
| `src/components/hoje/DiaEscolhido.tsx` | 167 | Outro dia no Hoje (Gus, 01/11): | nomeDoDia, DiaEscolhido |
| `src/components/hoje/LigarAvisos.tsx` | 161 | Ligar as notificações à vista (Gus, 12/11): | usePedidoDeAvisos, AvisoLigarNotificacoes, passosParaLiberar |
| `src/dados/regras/diaEscolhido.ts` | 135 | Outro dia no Hoje (Gus, 01/11): | diaEscolhido, resumoDoDiaEscolhido |
| `src/dados/regras/hoje-mais.ts` | 127 | O que entra no Hoje além das tarefas, contas e compromissos (testado em __tests__/ligacoes.test.tsx): | carroNoHoje, habitosNoHoje, filmesNoHoje, refeicoesNoHoje, habitosFeitosHoje, contasPagasHoje, linhaDoMercado, etapasNoHoje, etapasFeitasHoje |
| `src/dados/regras/linhaDoTempo.ts` | 127 | A linha do tempo do Hoje (Gus 16/11: | temHora, sefaz, linhaDoHoje, proximaDoDia, quandoFalta, semAHora, feitosDoHoje, progressoPlanoHoje, proximoPlanoHoje, agruparLinhaHoje, filtrarVisaoHoje |
| `src/components/hoje/Instalar.tsx` | 119 | O aviso de instalar, no alto do Hoje, só na web do celular (as regras em src/dados/regras/instalar.ts): | AvisoInstalar, JanelaInstalar |
| `src/components/hoje/useHojeDoDia.ts` | 68 | O seu dia, montado uma vez só para o Hoje e para o widget Hoje da tela inicial do celular (os dois mostram o … | minAgora, useDia, useHojeDoDia |
| `src/dados/regras/resumo-hoje.ts` | 68 | O Resumo no fim do Hoje (Gus, 02/11: | cartoesDoResumo |
| `src/components/hoje/OQueMudou.tsx` | 30 | "O que mudou": | OQueMudou |
| `src/dados/diaDois.ts` | 21 | O aviso do dia 2 (curadoria 01/11): | marcarAvisoDoDia2 |
| `src/app/(abas)/hoje/editar.tsx` | 7 | Editar Hoje virou Personalizar › Hoje (projeto de UX, Gus 12/11): | EditarHojePagina |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `members` (altera).

Funções do banco: `mark_guide_done`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/agenda-habito.test.ts`, `__tests__/amanha.test.ts`, `__tests__/analises-real.test.ts`, `__tests__/assinaturas.test.ts`, `__tests__/bolsos.test.ts`, `__tests__/cartaoTarefas.test.ts`, `__tests__/dia-escolhido.test.ts`, `__tests__/dinheiro-sobra.test.ts`, `__tests__/dinheiro.test.ts`, `__tests__/energia.test.ts`, `__tests__/guardar.test.ts`, `__tests__/hoje-seda.test.ts`, `__tests__/hoje.test.ts`, `__tests__/homya2-blocos.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/linhaDoTempo.test.ts`, `__tests__/paginas-dinheiro.test.ts`, `__tests__/plano.test.ts`, `__tests__/planos-pessoais.test.ts`, `__tests__/projetos.test.ts`, `__tests__/remedios.test.ts`, `__tests__/resumo-hoje.test.ts`, `__tests__/tarefas.test.ts`, `__tests__/treino-tarefas.test.ts`, `__tests__/widgets.test.ts`. Rodar: `npx jest __tests__/agenda-habito.test.ts __tests__/amanha.test.ts __tests__/analises-real.test.ts __tests__/assinaturas.test.ts __tests__/bolsos.test.ts __tests__/cartaoTarefas.test.ts __tests__/dia-escolhido.test.ts __tests__/dinheiro-sobra.test.ts __tests__/dinheiro.test.ts __tests__/energia.test.ts __tests__/guardar.test.ts __tests__/hoje-seda.test.ts __tests__/hoje.test.ts __tests__/homya2-blocos.test.ts __tests__/ligacoes.test.tsx __tests__/linhaDoTempo.test.ts __tests__/paginas-dinheiro.test.ts __tests__/plano.test.ts __tests__/planos-pessoais.test.ts __tests__/projetos.test.ts __tests__/remedios.test.ts __tests__/resumo-hoje.test.ts __tests__/tarefas.test.ts __tests__/treino-tarefas.test.ts __tests__/widgets.test.ts`.

## Problemas conhecidos (4, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-033` | P1 | aberto | Pendente | IA-033 P1, consistência de resumo — useHojeDoDia.ts 33–57 remove hábitos/contas da lista mas chama habitosFeitosHoje e contasPagasHoje sem mesma condição; hoje… |
| `IA-102` | P2 | aberto | Pendente | IA-102 — P2 — Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da casa, não ação do novo usuário… |
| `F-041` | P4 | aberto | Confirmado em parte | Lista de compras a partir da Dieta e da Rotina no Hoje |
| `F-043` | P4 | aberto | Pendente | Sombra com cor fixa na semana do Hoje |

## Oportunidades de evolução (12)

Estados: em análise 12. Nada aqui está aprovado só por estar listado. Arquivo: [hoje.yaml](../../evolution/oportunidades/hoje.yaml).

- `EVO-02BHOJEROT-002` [em análise] - Todoist: https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU e…
- `EVO-05AINTEGRA-003` [em análise] A matriz é uma consolidação das relações identificadas até agora, não inventário exaustivo; referências às…
- `EVO-05AINTEGRA-004` [em análise] Preservar Supabase, React Native e offline-first; não introduzir microserviços ou reescrita total. Usar…
- `EVO-CFINDINGS-002` [em análise] M-001 a M-010
- `EVO-F-041` [em análise; P4] Resolver F-041: Lista de compras a partir da Dieta e da Rotina no Hoje
- `EVO-F-043` [em análise; P4] Resolver F-043: Sombra com cor fixa na semana do Hoje
- `EVO-FINALREPOR-006` [em análise] P-04 monetização
- `EVO-IA-033` [em análise; P1] Resolver IA-033: Definir se personalização só oculta ou muda universo da métrica; calcular completude a partir de registros e mesma…
- `EVO-IA-102` [em análise; P2] Resolver IA-102: Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da…
- `EVO-P-06` [em análise] P-06 O Hoje
- `EVO-PROGRESS-009` [em análise] - Próxima passagem 2B: aprofundar Hoje, turnos/rotina/links, cômodos, mural, convites, perfis, faxina,…
- `EVO-PROGRESS-014` [em análise] - Consolidação documental concluída: FINDINGS (106 IA + 44 F, 150 referências, 15 frentes, sem…

## Decisões do proprietário (8)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-026` Gus, 16/11/2026: A página Rotina (abre pela Linha do tempo do Hoje, Gus 16/11; acende a aba Hoje) mostra os próximos dias, o dia escolhido e os tipos de dia; os ajustes (Dias da rotina, aviso antes de dormir, rotinas antigas, apagar) moram em Personalizar … (main:CLAUDE.md#L100)
- `DEC-029` Gus, 01/11/2026: está primeiro (`gruposDaSecao`, Gus 01/11; no Hoje, o de acesso rápido). (main:CLAUDE.md#L108)
- `DEC-047` Gus, 16/11/2026: O Hoje é uma linha do tempo (Gus 16/11, `components/hoje/LinhaDoTempo.tsx`, regras em `regras/linhaDoTempo.ts`): no alto a capa Próxima (main:CLAUDE.md#L147)
- `DEC-048` Gus, 02/11/2026: O Resumo do Hoje (Gus 02/11): um `Cartao` por seção (`ResumoDoHoje`, texto em `regras/resumo-hoje.ts`) com o que espera a pessoa ali hoje (main:CLAUDE.md#L153)
- `DEC-060` Gus, 02/11/2026: No fim do Hoje (ou logo abaixo do Seu dia, em Personalizar › Hoje, que também escolhe os cartões e a ordem), o Resumo (Gus, 02/11), um cartão por seção com o que espera você ali hoje (main:LEIA-ME.md#L43)
- `DEC-061` Gus, 16/11/2026: O que você já fez hoje fica riscado (Gus 16/11, `feitosDoHoje`): com hora, no horário dele na linha do tempo; sem hora (e o hábito marcado), no fim de (main:LEIA-ME.md#L46)
- `DEC-062` Gus, 17/11/2026: O Hoje abre sempre no alto, sem rolar sozinho (Gus 17/11); tocar na aba Hoje aberta sobe até a capa. (main:LEIA-ME.md#L47)
- `DEC-M-004` Gus, 30/11/2026: O Homya 2.0 mora dentro do app atual, liberado por flag por conta (deny by default, verificada no servidor), sem shell, abas ou tema próprios; reaproveita do Homya Lab só o portão, a privacidade da telemetria e o orçamento de IA. O restant… (docs/product/decisoes/0005-homya-2-hospedeiro.md)
