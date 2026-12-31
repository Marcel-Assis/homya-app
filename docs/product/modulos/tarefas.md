# Tarefas (`tarefas`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: tarefa, tarefas, afazer, fazer, repetir, recorrente, recorrência, atrasada, quem faz, passos, subtarefa, revezamento, vez, ideias, cronômetro, tempo, tasks. Consulta rápida: `npm run context -- tarefas`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (10)

Catálogo: [tarefas.yaml](../catalogos/funcionalidades/tarefas.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `tarefas` | Tarefas | Hoje › Tarefas (/tarefas) | implementada | Grátis: 30 tarefas por fazer e 3 que se repetem |
| · `tarefas.acompanhamento` | Acompanhamento das tarefas | — | implementada | todos |
| · `tarefas.adiar` | Pular, adiar e mover atrasadas | — | implementada | todos |
| · `tarefas.amanha` | Amanhã (depois das 20h) | — | implementada | todos |
| · `tarefas.concluir` | Concluir tarefa | — | implementada | todos |
| · `tarefas.criar` | Nova tarefa | + › Tarefa | implementada | todos |
| · `tarefas.ideias` | Ideias de tarefas para a casa | — | removida | todos |
| · `tarefas.passos` | Passos e tarefas dentro de tarefas | — | implementada | todos |
| · `tarefas.repetir` | Tarefa que se repete | — | implementada | todos |
| · `tarefas.tempo` | Cronômetro da tarefa | Hoje e Tarefas, em cada linha | implementada | todos |

### O que cada uma faz

- **Tarefas** (`tarefas`): As tarefas da pessoa e da casa nas abas Hoje · Todas · Semana · Mês (Homya Seda); morando junto, "de quem" à direita troca entre Ver só as minhas e Ver de todos; abre com as de todos (DEC-M-258). Abre pela ficha Tarefas do Hoje. _Também: afazeres, to-do, todo, lista de tarefas._
- **Acompanhamento das tarefas** (`tarefas.acompanhamento`): O bloco e o gráfico por semana saíram da página Tarefas (DEC-M-255); quem fez o quê fica na página própria, e a última vez de cada tarefa, na janela dela.
- **Concluir tarefa** (`tarefas.concluir`): O círculo conclui com retorno (estouro e vibração), dá pontos e pode registrar o hábito ligado; Desfazer volta. _Também: marcar feito, feito._
- **Nova tarefa** (`tarefas.criar`): O quê, dia (nasce em Hoje; calendário) e hora (pílula Sem hora \| Escolher hora, que abre ali o campo 00:00, DEC-M-193), quem vê (chave A casa \| Só eu no alto, antes do nome, DEC-M-124; nasce Só eu quando criada a partir do Pessoal), quem faz (a vez entre moradores), repetição, aviso, cômodo, passos e pontos; dois níveis (Mais detalhes). Desde a DEC-M-255 a janela só tem o essencial à vista (o nome com o círculo de concluir, as pílulas (com o calendário, os dias da semana e a ordem do revezamento dentro delas), Marcar quem fez e quando, Pular esta vez e Excluir); cômodo, aviso, até quando e passos ficam em Mais detalhes. Dia, hora, repetição e pessoa escritos no nome acendem as pílulas e valem ao salvar; o que a pessoa escolhe (nas pílulas ou no Mais) vale por cima (comEscolha).
- **Passos e tarefas dentro de tarefas** (`tarefas.passos`): Subtarefas marcáveis; a tarefa mãe com horário e as de dentro nos dias delas. Pôr uma tarefa dentro de outra só aparece em quem já usa (DEC-M-255).
- **Tarefa que se repete** (`tarefas.repetir`): Diária, semanal (dias), a cada N dias, mensal; a vez gira entre moradores; o próximo dia sai da regra.
- **Cronômetro da tarefa** (`tarefas.tempo`): No Plus, a bolinha do cronômetro ao lado da de concluir, no Hoje e em Tarefas, só na tarefa de hoje ou atrasada que é sua ou de qualquer um (DEC-M-259; volta, mais simples, o que a DEC-M-255 tirou da janela). Um toque começa, outro pausa; começar outra tarefa pausa a que contava. O check conclui e leva os minutos, e o Desfazer devolve a contagem. A contagem fica no aparelho e segue com o app fechado; menos de meio minuto ou 4 horas direto não viram tempo. O relatório mora em Casa › Quem fez o quê › Tempo nas tarefas. _Também: cronômetro, tempo gasto, tempo da tarefa._

### Regras

Estado das regras das 10 funcionalidades: 1 nos-filhos, 8 nao-verificado, 1 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Adiar ou mover a data de "a cada N dias contando da data" ou "a cada 2 semanas ou mais" guarda a âncora (opts.ac) com a data de antes: as próximas seguem o ritmo antigo, no app e no banco (private.task_next_due, v215). Salvar pelo formulário marca o ritmo de novo pela data escolhida (IA-024, 12/12/2026). (`tarefas.repetir`; evidência: `src/dados/regras/tarefas.ts#optsAoAdiar`)
- A que repete "depois de feita" só aparece na data marcada no calendário: a próxima depende de quando for feita, então não há datas futuras para mostrar (IA-030, 12/12/2026). (`tarefas.repetir`; evidência: `src/dados/regras/tarefas.ts#caiNoDia`)

## Integrações (9)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I06` | habitos → tarefas | existente | A agenda do hábito cria tarefas (agendaEmTarefas, tarefasDoHabito); concluir a tarefa registra o hábito (concluirDoRegistro, habitoDaTarefa). |
| `I07` | tarefas → projetos | existente | A etapa do projeto vive em goals (kind projeto) e a tarefa liga pelo título; projetoDaTarefa e etapasDeHoje levam ao Hoje. |
| `I11` | tarefas → gamificacao | existente | complete_task (banco) grava a conclusão e os pontos; a meta da semana, o ranking e a liga somam no banco (league_of_pts, close_house_month). |
| `I12` | remedios → tarefas | existente | Cada horário do remédio é uma tarefa com opts.rem; a linha no Hoje é LinhaRemedio. |
| `I18` | carro → tarefas | existente | proximaVez e carroVence calculam o próximo gasto por data ou km estimado; o Hoje mostra o que venceu (carroNoHoje). Não cria tarefa sozinho. |
| `I20` | notas → tarefas | existente | paraTarefa cria a tarefa (com passos dos itens) e liga a nota a ela. |
| `I25` | casa → tarefas | proposta | conversão confirmada; escopo e destinatários |
| `I36` | casa → tarefas | existente | A tarefa diz o cômodo (comodosDaTarefa); a página do cômodo mostra o que está em dia e o mais esquecido; o Dia da faxina cria os passos por cômodo. |
| `I43` | tarefas → perfil | existente | tarefaFeita conta as conclusões e, pelas regras de avaliar.ts, pede a janela de estrelas do sistema. |

## Código (11 arquivos, 2451 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/tarefas/JanelaTarefa.tsx` | 1001 | A janela da tarefa (SHEETS.task do PWA, js/tasks.js): | JanelaTarefa, FormTarefaDaMeta, FormTarefaNova |
| `src/dados/regras/tarefas.ts` | 621 | Tarefas (a aba tasks do PWA, js/tasks.js): | filtrar, porDia, diaCurto, comExtras, detalheDaTarefa, proximoDaVez, ateDomingo, optsAoAdiar, regraDe, proximaData, quandoVolta, caiNoDia, rotuloRepetir, formD… |
| `src/app/(abas)/tarefas.tsx` | 283 | Tarefas: | Tarefas |
| `src/dados/tarefas.ts` | 211 | As gravações de Tarefas, como saveTask, taskEditSave, deleteTask e o "pular esta vez" do PWA (js/tasks.js): | useTarefas |
| `src/dados/regras/amanha.ts` | 75 | Amanhã, depois das 20h (hojeAmanhaHtml e amanhaOf em js/home.js do PWA), sem tela e sem rede (testado em __te… | AMANHA_H, caiNoDia, montarAmanha, mostraAmanha |
| `src/dados/cronometro.ts` | 60 | O cronômetro da tarefa (DEC-M-259, Homya Plus): | tocarCronometro, levarTempo, minutosParaAviso, useCronometro |
| `src/components/tarefas/acoes.ts` | 59 | As ações de deslizar uma tarefa (Hoje e Tarefas), como no Todoist, no Things e no Lembretes: | useAcoesDaTarefa |
| `src/components/tarefas/BolinhaDoTempo.tsx` | 51 | A bolinha do cronômetro, ao lado da de concluir (Marcel, 31/12/2026, DEC-M-259), só no Plus. | BolinhaDoTempo |
| `src/components/tarefas/LinhaAtrasadas.tsx` | 34 | "Mover para Hoje · Amanhã": | LinhaAtrasadas |
| `src/dados/regras/cronometro.ts` | 31 | As contas do cronômetro da tarefa (DEC-M-259), sem tela nem aparelho. | ESQUECIDO_MS, msContados, semEsquecidos, tocar, minutosDaTarefa, relogio |
| `src/dados/regras/pilulasRapidas.ts` | 25 | As escolhas de um toque das janelas de criar (redesenho etapa 2, Gus 10/12/2026, print 20): | diasPerto, diasDeVencer |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `tasks` (altera, exclui, insere), `templates` (altera).

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/adicionar-rapido.test.ts`, `__tests__/amanha.test.ts`, `__tests__/boasvindas.test.ts`, `__tests__/comecar.test.ts`, `__tests__/cronometro.test.ts`, `__tests__/mcp-pessoal.test.ts`, `__tests__/p1-somas.test.ts`, `__tests__/passo-tempo.test.ts`, `__tests__/pilulas-rapidas.test.ts`, `__tests__/tarefas.test.ts`, `__tests__/treino-tarefas.test.ts`. Rodar: `npx jest __tests__/adicionar-rapido.test.ts __tests__/amanha.test.ts __tests__/boasvindas.test.ts __tests__/comecar.test.ts __tests__/cronometro.test.ts __tests__/mcp-pessoal.test.ts __tests__/p1-somas.test.ts __tests__/passo-tempo.test.ts __tests__/pilulas-rapidas.test.ts __tests__/tarefas.test.ts __tests__/treino-tarefas.test.ts`.

## Problemas conhecidos (4, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-024` | P1 | corrigido | Pendente | **IA-024 P1 (integridade de recorrência, confiança alta na projeção cliente)**: dados/tarefas.ts 124–143 altera due_date ao adiar; regras/tarefas.ts 103–146 us… |
| `PRB-008` | P1 | corrigido |  | Ao criar uma tarefa com dia escrito no nome, escolher outro dia nas pílulas (ex. Hoje) não valia; salvava o dia entendido do nome |
| `F-018` | P2 | corrigido | Pendente | Tarefas com três camadas de filtro |
| `IA-030` | P2 | corrigido | Pendente | **IA-030 P2 (semântica de previsão)**: regras/tarefas.ts 103–146 calcula próxima data a partir da conclusão quando ad, mas caiNoDia projeta dias futuros pelo i… |

## Oportunidades de evolução (12)

Estados: em análise 12. Nada aqui está aprovado só por estar listado. Arquivo: [tarefas.yaml](../../evolution/oportunidades/tarefas.yaml).

- `EVO-02ATAREFAS-009` [em análise] Tarefas, subtarefas, atribuição, recorrência flexível, rodízio, pular, desfazer, edição em lote de atrasadas
- `EVO-02ATAREFAS-018` [em análise] Criar tarefa doméstica
- `EVO-02ATAREFAS-020` [em análise] - Conservadora: manter navegação atual e unificar filtros, captura, data planejada/prazo, estados e…
- `EVO-02ATAREFAS-024` [em análise] - Retenção: primeira tarefa concluída, primeira rotina útil, primeiro convite aceito, primeira integração…
- `EVO-05AINTEGRA-011` [em análise] Não executar em produção. Cada teste com ID, arquivo/rota, seed, passos, expectativa, resultado, captura/log…
- `EVO-CBENCHMARK-006` [em análise] - **Desvantagens**: punição por tarefa não feita (OurHome) gera culpa; evitar.
- `EVO-CBENCHMARK-007` [em análise] - **Como adaptar**: os limites do Grátis (30 tarefas por fazer, 3 que se repetem) seguem essa lógica; Tarefas…
- `EVO-CFINDINGS-003` [em análise] M-002
- `EVO-F-018` [em análise; P2] Resolver F-018: Tarefas com três camadas de filtro
- `EVO-IA-024` [em análise; P1] Resolver IA-024: **IA-024 P1 (integridade de recorrência, confiança alta na projeção cliente)**: dados/tarefas.ts 124–143 altera…
- `EVO-IA-030` [em análise; P2] Resolver IA-030: **IA-030 P2 (semântica de previsão)**: regras/tarefas.ts 103–146 calcula próxima data a partir da conclusão quando ad,…
- `EVO-INT-I20` [em análise] Integração I20: Nota → tarefa

## Decisões do proprietário (8)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-042` Gus, 01/11/2026: Janela que fecha fica montada com `aberta={false}` (como `JanelaTarefa`), em vez de sumir com `return null`: no iPhone o X da página do passo não fechava (Gus 01/11). (main:CLAUDE.md#L138)
- `DEC-057` Gus, 02/11/2026: O que se repete é o empurrão para o Plus (Gus 02/11): no Grátis, até 3 contas e 3 tarefas se repetem, 3 hábitos e 1 lista além da do mercado (`PLAN_LIMITS`); passado o limite, a conta e a tarefa nova entram de uma vez (nunca ficam de fora:… (main:CLAUDE.md#L171)
- `DEC-073` Gus, 16/11/2026: O + flutuante abre o Criar (Gus 16/11): uma folha curta, sem campo de escrever, com as 4 opções que mais servem na seção (no Hoje: Tarefa, Compra, Gasto, Anotação) e o resto em Mais opções; cada uma abre a janela ou a página dela. (main:LEIA-ME.md#L477)
- `DEC-M-045` Gus, 06/12/2026: O que se cria a partir do Pessoal (a aba e as páginas dela: Rotina, hábitos, Minhas listas) nasce "Só eu": tarefa, compromisso, hábito, projeto, e o gasto e a conta do + vão para o bolso Pessoal. O chat da IA aberto pelo Pessoal propõe tud… (thread "Deixar o Pessoal realmente privado" (projeto Homya), mensagem do Gus às 13:38Z ("quero que a parte pessoal seja totalmente pessoal ... tive que achar o menu de quem vê, em mais opcoes, precisamos melhorar isso geral"))
- `DEC-M-046` Gus, 06/12/2026: Dia e Hora aceitam qualquer valor: o Dia abre o calendário do mês (‹ › troca o mês) e a Hora abre um campo 00:00 (a grade de horas foi recusada nos prints), no lugar dos próximos 7 dias e dos 4 horários; peça CalendarioDia. Vale para taref… (thread "Deixar o Pessoal realmente privado" (projeto Homya), mensagens do Gus às 13:52Z ("quando abro o Dia aparece apenas opções limitadas de data, deveria aparecer qualquer data", "na hora também", "o comportamento do repetir está estranho ... deixar simplificado"))
- `DEC-M-193` Gus, 14/12/2026: Na nova tarefa (e ao mudar uma), a pílula Hora abre só duas escolhas: Sem hora e Escolher hora. Escolher hora abre ali mesmo o campo "Que horas?", no formato 00:00 como todo campo de hora do app (digita 1830 e vira 18:30; só "18" vira 18:0… (thread "Simplificar o horário ao criar tarefa" (projeto Homya): o Gus pediu às 10:43Z ("o horario que nao gostei que ficou sem horario / manha / tarde / noite / outro horario, deveria ser sem horario / escolher horas") e aprovou o print às 10:55Z ("ok"); print em project-files/hora-tarefa)
- `DEC-M-255` Marcel, 31/12/2026: Cada informação e cada botão num lugar só. Na tarefa, à vista ficam o nome com o círculo de concluir, as pílulas (dia, hora, repete e quem faz, sem corte na borda), Marcar quem fez e quando, Pular esta vez e Excluir; o resto fica em Mais d… (thread "Simplificar as telas do Homya" (projeto Homya): "o homya tem um excesso de funcionalidades desnecessarias ... arrume tudo por favor" (01:18Z) e "Aprovar tudo" no cartão "Aprovar as telas mais simples e publicar no homya.app?", com os prints de antes e depois (01:41Z))
- `DEC-M-259` Marcel, 31/12/2026: No Plus, a tarefa de hoje ou atrasada, sua ou de qualquer um, ganha a bolinha do cronômetro ao lado da de concluir, no Hoje e em Tarefas (revê a DEC-M-255, que tirou o cronômetro da janela da tarefa, e abre uma exceção à regra de só a boli… (thread "Criar cronômetro de tarefas no Plus" (projeto Homya): "seria legal do lado da bolinha de check uma bolinha de cronômetro pras tarefas, com relatório de tempo gasto em cada tarefa, no plus" (08:26Z) e "Aprovar e publicar" no cartão, com os prints do fluxo (12:48Z))
