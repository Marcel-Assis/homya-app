# Rotina (`rotina`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: rotina, escala, plantão, turno, 12x36, tipo de dia, bloco, hora de dormir, imprevisto, dia normal. Consulta rápida: `npm run context -- rotina`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Rotina** (Gus 12/11): a escala e os tipos de dia moram num `goals` de kind `rotina` (Só eu, `cfg` até 16 KB, v178) e ficam fora das listas de hábitos (`FORA` em `habitos/base.ts`; lista nova de `goals`: tire o kind `rotina`). Trocar a escala nunca reescreve o passado (escala nova com `desde`, tipo que sai vai para `arq`); imprevisto muda só um dia (`trocas`, `atrasos`). Bloco que mostra algo do app: um caso em `conteudoDaLiga` (`regras/rotinaLigas.ts`). A rotina não pressupõe trabalho (Gus 12/11): o primeiro caminho é "Um dia normal" (um tipo só, "Meu dia", sem turno), e o Hoje não mostra selo de tipo nem de escala, só o "Mudar"; texto da Rotina fala de rotina e de dia, e escala só para quem alterna dias (`alternaOsDias`). A página Rotina (abre pela Linha do tempo do Hoje, Gus 16/11; acende a aba Hoje) mostra os próximos dias, o dia escolhido e os tipos de dia; os ajustes (Dias da rotina, aviso antes de dormir, rotinas antigas, apagar) moram em Personalizar › Rotina (`EscolherRotina`).
<!-- /manual -->

## Funcionalidades (7)

Catálogo: [hoje.yaml](../catalogos/funcionalidades/hoje.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `rotina` | Rotina | Hoje › Rotina (/rotina, /rotina/[tipo]) | implementada | todos |
| · `rotina.blocos` | Blocos do dia | — | implementada | todos |
| · `rotina.montar` | Montar a rotina | — | implementada | todos |
| · `rotina.mudardia` | Mudar um dia (imprevisto, trocar dias, atrasar) | — | implementada | todos |
| · `rotina.nohoje` | Rotina no Hoje | — | implementada | todos |
| · `rotina.personalizar` | Personalizar › Rotina | — | implementada | todos |
| · `rotina.validarplano` | Validar modelo de plano pessoal | — | implementada | todos |

### O que cada uma faz

- **Rotina** (`rotina`): A escala e os tipos de dia (com blocos do acordar ao dormir); trocar a escala nunca reescreve o passado; imprevisto muda só um dia. _Também: escala, 12x36, turno, tipos de dia, hora de dormir, dia normal._
- **Validar modelo de plano pessoal** (`rotina.validarplano`): Valida o modelo v1, permite criar e editar programas privados, inclusive modelos públicos independentes, com entrada pela Rotina e importação técnica recolhível, consultar a revisão efetiva, marcar atividades e registrar indicadores por RPC confirmada; oferece check-in separado com filtros e configuração de exibição no Hoje; inclui calendário de marcações, comparação de períodos por série, instruções recolhíveis e favoritos persistentes e privados no check-in, com vínculos prospectivos para hábitos privados compatíveis; atalhos de check-in, evolução e edição contextual, com retorno à atividade, atividades sem horário no Hoje, exceções de horário/duração somente hoje, sugestões de adiamento de 15/30/60 minutos, incrementos de rascunho para contagens e duração em minutos, cronômetro local persistente por conta no check-in sem gravação automática e lembretes privados opt-in por plano. _Também: importação de planos, modelo JSON, indicadores personalizáveis._

### Regras

Estado das regras das 7 funcionalidades: 7 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- A rotina mora num goals de kind rotina (Só eu, cfg até 16 KB, v178) e fica fora das listas de hábitos (FORA). (`rotina`; sem evidência)

## Personalizações (2)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-HOJE-DENTRO` | O que entra na linha do tempo (hábitos de hoje, contas que vencem, a sua rotina) | todos ligados (DENTRO_DO_HOJE) | banco, set_tela (tela "hoje") | pessoa | sim |
| `P-ROTINA` | Rotina (dias da rotina, aviso antes de dormir, rotinas antigas, apagar) | aviso 45 min antes de dormir (AVISO_PADRAO) | banco, goals kind rotina (cfg até 16 KB) | pessoa | sim |

## Integrações (3)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I09` | rotina → hoje | existente | O tipo do dia e os blocos (escalaDoDia, linhaDoDia) entram na linha do tempo do Hoje quando a rotina está ligada em DENTRO_DO_HOJE. |
| `I10` | rotina → casa | proposta | sugerir, confirmar e compartilhar só as janelas autorizadas |
| `I37` | rotina → transversal | existente | Um bloco da rotina pode mostrar tarefas, hábito, refeições ou estudo (conteudoDaLiga). |

## Código (23 arquivos, 4108 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/planosPessoais.ts` | 481 | Contrato de intercâmbio v1, independente de tela, fila, conta e banco. | ErroPlano, LIMITE_PLANO_BYTES, lerPlanoPessoal, valorDeMetrica, validarRascunhoPlano, preverEdicaoPlano, preverDiaPlano, diaDoPlano, deslocarDiaPlano, periodoD… |
| `src/dados/regras/rotina.ts` | 386 | Rotina (Gus, 12/11): | LIVRE, AVISO_PADRAO, ICONES_DO_DIA, minDe, hmDe, horaCurta, duracaoTexto, cfgDe, tipoPorId, escalaDoDia, tipoDaEscala, idDoTipo, tipoDoDia, DIFICIL, tipoDifici… |
| `src/components/rotina/JanelaPlanoPessoal.tsx` | 359 | Editor v1. | JanelaPlanoPessoal |
| `src/dados/planosPessoais.ts` | 317 | Dados da conta, nunca da casa. | listarPlanosPessoais, lerUltimaRevisao, lerDiaPlano, lerSeriesPlano, historicoPlano, operacaoPlano, useRevisaoPlanos, enviarOperacaoPlano, exportarPlanosPessoa… |
| `src/components/rotina/JanelaBloco.tsx` | 305 | Um bloco do dia (Gus, 12/11): | JanelaBloco |
| `src/components/rotina/AcompanharPlanoPessoal.tsx` | 303 | Acompanhamento privado de uma revisão efetiva; sem pontos, atrasados, diagnóstico ou comparação automática en… | AcompanharPlanoPessoal |
| `src/components/rotina/MontarRotina.tsx` | 277 | Montar a rotina em etapas (Gus, 12/11: | MontarRotina |
| `src/components/rotina/NoHoje.tsx` | 277 | A Rotina no Hoje (Gus, 12/11: | useAgora, FaixaDoDia, CapaDaRotina |
| `src/app/(abas)/rotina.tsx` | 207 | A página Rotina (Gus 16/11: | PaginaRotina |
| `src/components/rotina/FazerBloco.tsx` | 154 | Fazer o bloco um passo por vez (TDAH, Gus 12/11): | FazerBloco |
| `src/components/rotina/JanelaMudarDia.tsx` | 154 | Mudar o dia de hoje (Gus, 12/11: | JanelaMudarDia |
| `src/components/tarefas/LinhaBloco.tsx` | 140 | A tarefa com tarefas dentro no Hoje (e, no fim, a tarefa com passos) (blockRowHtml do PWA, js/dentro.js): | LinhaBloco, concluirBloco, useConcluirTarefa, PassosDaTarefa, LinhaComPassos |
| `src/app/(abas)/rotina/[tipo].tsx` | 123 | O modelo de um tipo de dia (Gus, 12/11): |  |
| `src/components/rotina/LinhaDoTempo.tsx` | 122 | A linha do tempo de um dia da rotina (a hora, o ponto e o bloco), do acordar ao dormir: | LinhaDoTempo |
| `src/dados/regras/modelosProgramas.ts` | 102 | Modelos públicos, sem dados pessoais, sem gravação ou notificações automáticas. | MODELOS_PROGRAMAS, criarRascunhoPrograma, copiarEscalaPrograma, atualizarEscalaPrograma, projetarEscalaVinculada |
| `src/components/rotina/PersonalizarRotina.tsx` | 82 | Personalizar › Rotina (Gus 13/11, a porta única do projeto de UX): | detalheDoTipo, EscolherRotina |
| `src/dados/regras/rotinaFoco.ts` | 63 | Rotina com foco (Gus, 12/11: | passosDoBloco, fazPassoAPasso, minutosDoBloco, passoDaVez, tempoDoPasso, textoDoTempo, AVISOS, textoDoAviso, MINUTOS_DO_PASSO |
| `src/components/rotina/VincularEscalaPrograma.tsx` | 60 | Painel de configuração explícita da escala. | VincularEscalaPrograma |
| `src/dados/regras/rotinaLigas.ts` | 56 | O que um bloco ligado da Rotina mostra naquele dia (Gus, 12/11: | vezesDoTipo, planoDoBloco, OPCOES_DO_PLANO, conteudoDaLiga, temEscala |
| `src/dados/rotina.ts` | 54 | Rotina: | ehRotina, useRotina, useGravarRotina |
| `src/dados/tempoPrograma.ts` | 50 | Um cronômetro por conta neste aparelho. | alterarTempoPrograma, limparTempoPrograma, useTempoPrograma |
| `src/components/rotina/icones.ts` | 29 | os ícones dos tipos de dia e dos blocos da Rotina (Lucide, traço 2) | ICONE_DO_DIA, NOME_DO_ICONE, iconeDoDia, iconeDoBloco |
| `src/app/(abas)/eu/rotina/index.tsx` | 7 | o endereço antigo da Rotina (quando ela morava em Pessoal): | RotinaAntiga |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `goals` (le), `personal_plan_activity_entries` (le), `personal_plan_day_overrides` (le), `personal_plan_entries` (le), `personal_plan_habit_links` (le), `personal_plan_preferences` (le), `personal_plan_reminder_settings` (le), `personal_plan_revisions` (le), `personal_plan_schedule_links` (le), `personal_plan_series` (le), `personal_plans` (le).

Funções do banco: `personal_plan_habit_values`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/linhaDoTempo.test.ts`, `__tests__/planos-pessoais.test.ts`, `__tests__/rotina.test.ts`, `__tests__/rotinaFoco.test.ts`. Rodar: `npx jest __tests__/linhaDoTempo.test.ts __tests__/planos-pessoais.test.ts __tests__/rotina.test.ts __tests__/rotinaFoco.test.ts`.

## Problemas conhecidos (3, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-026` | P1 | aberto | Pendente | **IA-026 P1 (planejamento, confiança alta no código, impacto a testar)**: JanelaBloco.tsx 94–123 valida nome/hora; rotina/[tipo].tsx 46–51 salva blocos; regras… |
| `IA-031` | P1 | aberto | Pendente | IA-031 P1, comportamento explícito — regras/rotina.ts 249–266 novaEscala filtra escalas e trocas a partir da nova data; MontarRotina.tsx anuncia preservar dias… |
| `IA-032` | P2 | aberto | Pendente | IA-032 P2, limitação histórica — regras/rotina.ts 225–247 limparPassado remove trocas/atrasos anteriores a 60 dias; mudarODia chama com a data selecionada (inc… |

## Oportunidades de evolução (10)

Estados: em análise 10. Nada aqui está aprovado só por estar listado. Arquivo: [rotina.yaml](../../evolution/oportunidades/rotina.yaml).

- `EVO-02ATAREFAS-004` [em análise; P1] - **IA-026 P1 (planejamento, confiança alta no código, impacto a testar)**: JanelaBloco.tsx 94–123 valida…
- `EVO-02ATAREFAS-012` [em análise] Tipos de dia, escala cíclica/semanal, exceção, bloco com duração, dia difícil/livre
- `EVO-02BHOJEROT-005` [em análise] Preservar os módulos especialistas e oferecer Hoje como projeção de dados únicos. Três camadas: (1)…
- `EVO-02BHOJEROT-006` [em análise] - Escala/rotina → disponibilidade para tarefas pessoais e casa → sugestão de distribuição, sem compartilhar…
- `EVO-02BHOJEROT-009` [em análise] Validação isolada com duas contas, duas casas e dependente; escopos público/privado e mudança simultânea de…
- `EVO-CDESIGNSYST-002` [em análise] 1.3.1 Estrutura
- `EVO-CPROGRESS-003` [em análise] - `evidencias/evidencias-01-hoje-rotina-tarefas.pdf` (Hoje, Rotina, Tarefas, janelas do Criar e do sino)
- `EVO-IA-026` [em análise; P1] Resolver IA-026: **IA-026 P1 (planejamento, confiança alta no código, impacto a testar)**: JanelaBloco.tsx 94–123 valida nome/hora;…
- `EVO-IA-031` [em análise; P1] Resolver IA-031: Mostrar diff de exceções, preservar quando possível, revisar conflitos ou descartar com confirmação; undo; testar uma…
- `EVO-IA-032` [em análise; P2] Resolver IA-032: Separar configuração ativa de histórico versionado de ocorrências, usar data atual para política de retenção, nunca…

## Decisões do proprietário (3)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-013` Gus, 13/11/2026: Sem Metas (Gus 13/11): a seção Metas saiu do app (ninguém tinha criado uma meta) e a Rotina ficou no lugar dela no menu. (main:CLAUDE.md#L51)
- `DEC-025` Gus, 12/11/2026: A rotina não pressupõe trabalho (Gus 12/11): o primeiro caminho é "Um dia normal" (um tipo só, "Meu dia", sem turno), e o Hoje não mostra selo de tipo nem de escala, só o "Mudar"; texto da Rotina fala de rotina e de dia, e escala só para q… (main:CLAUDE.md#L100)
- `DEC-078` Gus, 12/11/2026: Com foco (TDAH, Gus 12/11): cada coisa do bloco pode ter minutos (`Coisa.min`); o bloco de agora ganha "Começar" no Hoje e abre um passo por vez, com o tempo esvaziando (`FazerBloco`, regras em `regras/rotinaFoco.ts`). (main:LEIA-ME.md#L607)
