# Hoje (`hoje`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: hoje, início, inicial, linha do tempo, próxima, agora, resumo, seu dia, para hoje, feito hoje, dia escolhido. Consulta rápida: `npm run context -- hoje`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (8)

Catálogo: [hoje.yaml](../catalogos/funcionalidades/hoje.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `hoje` | Hoje | aba Hoje (/) | implementada | todos |
| · `hoje.editar` | Editar o Hoje (endereço antigo) | — | legado | todos |
| · `hoje.instalar` | Instalar o app e ligar avisos | — | implementada | web do celular (instalar); todas (avisos) |
| · `hoje.linhadotempo` | Linha do tempo do dia | — | implementada | todos |
| · `hoje.outrodia` | Ver outro dia | — | implementada | todos |
| · `hoje.pilulas` | Pílulas do Hoje (surpresa e avisos de uma vez) | — | implementada | todos |
| · `hoje.proxima` | Capa Próxima | — | implementada | todos |
| · `hoje.resumo` | Resumo do Hoje | — | implementada | todos |

### O que cada uma faz

- **Hoje** (`hoje`): A tela inicial é uma linha do tempo do dia (capa Próxima, o Agora, o que tem hora, o sem hora e o que venceu), só com o que é seu. _Também: início, tela inicial, home, meu dia._
- **Editar o Hoje (endereço antigo)** (`hoje.editar`): /hoje/editar leva a Personalizar › Hoje.
- **Capa Próxima** (`hoje.proxima`): A próxima coisa do dia, a hora e quanto falta, o Feito ali mesmo, o que vem depois e a barra do dia; à noite, a Hora de dormir.
- **Resumo do Hoje** (`hoje.resumo`): Um cartão por seção com o que espera a pessoa ali hoje; Personalizar escolhe quais, a ordem e se fica no alto ou no fim.

## Personalizações (3)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-HOJE-BLOCOS` | Blocos do Hoje (Próximos dias, Próximo passo, Amanhã depois das 20h) | Próximos dias desligado; Próximo passo e Amanhã ligados (BLOCOS_HOJE) | banco, função set_tela (tela "hoje"; lida por get_orders) | pessoa | sim |
| `P-HOJE-DENTRO` | O que entra na linha do tempo (hábitos de hoje, contas que vencem, a sua rotina) | todos ligados (DENTRO_DO_HOJE) | banco, set_tela (tela "hoje") | pessoa | sim |
| `P-HOJE-RESUMO` | Resumo do Hoje (quais cartões, a ordem, no alto ou no fim) | no fim (resumoalto desligado); cartões de CARTOES_DO_HOJE | banco, set_tela (tela "hoje", prefixo r_) | pessoa | sim |

## Integrações (3)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I09` | rotina → hoje | existente | O tipo do dia e os blocos (escalaDoDia, linhaDoDia) entram na linha do tempo do Hoje quando a rotina está ligada em DENTRO_DO_HOJE. |
| `I19` | filmes → hoje | existente | A sessão marcada (quando, quem vai) aparece no Hoje (filmesNoHoje). |
| `I34` | hoje → transversal | existente | montarHoje e linhaDoHoje juntam tarefas, contas, hábitos, refeições, remédios, compromissos, carro, filmes, etapas de projeto e a rotina numa linha do tempo; só o que é seu (forMe). |

## Código (16 arquivos, 2828 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/app/(abas)/index.tsx` | 561 | Hoje: | Hoje |
| `src/components/hoje/Blocos.tsx` | 445 | Os blocos do fim do Hoje: | useSurpresaDoDia, BlocoAmanha, usePrimeirosPassos, PrimeirosPassos, PilulasDoHoje, PassarParaAlguem, ProximoPasso, EditarHoje, ConteudoEditarHoje, ProximosDias… |
| `src/dados/regras/hoje.ts` | 441 | O que entra no Hoje, sem tela e sem rede (testado em __tests__/hoje.test.ts). | ehFreq, venceu, textoVenceu, ehMinha, deixada, MESES_ATRASADA, vencimento, contaNoMes, guardarDe, compromissoHoje, maesComDentro, blocosDoHoje, maeQueFecha, pa… |
| `src/components/hoje/LinhaDoTempo.tsx` | 206 | O Hoje como a Rotina (Gus 16/11): | CapaProxima, LinhaDoTempoDoHoje |
| `src/components/hoje/Resumo.tsx` | 195 | O Resumo do Hoje (Gus, 02/11; no fim por padrão, ou no alto): | ResumoDoHoje, EscolherResumo |
| `src/components/hoje/LigarAvisos.tsx` | 161 | Ligar as notificações à vista (Gus, 12/11): | usePedidoDeAvisos, AvisoLigarNotificacoes, passosParaLiberar |
| `src/components/hoje/DiaEscolhido.tsx` | 160 | Outro dia no Hoje (Gus, 01/11): | nomeDoDia, DiaEscolhido |
| `src/dados/regras/diaEscolhido.ts` | 135 | Outro dia no Hoje (Gus, 01/11): | diaEscolhido, resumoDoDiaEscolhido |
| `src/dados/regras/hoje-mais.ts` | 127 | O que entra no Hoje além das tarefas, contas e compromissos (testado em __tests__/ligacoes.test.tsx): | carroNoHoje, habitosNoHoje, filmesNoHoje, refeicoesNoHoje, habitosFeitosHoje, contasPagasHoje, linhaDoMercado, etapasNoHoje, etapasFeitasHoje |
| `src/components/hoje/Instalar.tsx` | 119 | O aviso de instalar, no alto do Hoje, só na web do celular (as regras em src/dados/regras/instalar.ts): | AvisoInstalar, JanelaInstalar |
| `src/dados/regras/linhaDoTempo.ts` | 84 | A linha do tempo do Hoje (Gus 16/11: | temHora, sefaz, linhaDoHoje, proximaDoDia, quandoFalta, semAHora, feitosDoHoje |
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

`__tests__/agenda-habito.test.ts`, `__tests__/amanha.test.ts`, `__tests__/analises-real.test.ts`, `__tests__/assinaturas.test.ts`, `__tests__/bolsos.test.ts`, `__tests__/cartaoTarefas.test.ts`, `__tests__/dia-escolhido.test.ts`, `__tests__/dinheiro-sobra.test.ts`, `__tests__/dinheiro.test.ts`, `__tests__/energia.test.ts`, `__tests__/guardar.test.ts`, `__tests__/hoje.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/linhaDoTempo.test.ts`, `__tests__/paginas-dinheiro.test.ts`, `__tests__/plano.test.ts`, `__tests__/projetos.test.ts`, `__tests__/remedios.test.ts`, `__tests__/resumo-hoje.test.ts`, `__tests__/tarefas.test.ts`, `__tests__/treino-tarefas.test.ts`, `__tests__/widgets.test.ts`. Rodar: `npx jest __tests__/agenda-habito.test.ts __tests__/amanha.test.ts __tests__/analises-real.test.ts __tests__/assinaturas.test.ts __tests__/bolsos.test.ts __tests__/cartaoTarefas.test.ts __tests__/dia-escolhido.test.ts __tests__/dinheiro-sobra.test.ts __tests__/dinheiro.test.ts __tests__/energia.test.ts __tests__/guardar.test.ts __tests__/hoje.test.ts __tests__/ligacoes.test.tsx __tests__/linhaDoTempo.test.ts __tests__/paginas-dinheiro.test.ts __tests__/plano.test.ts __tests__/projetos.test.ts __tests__/remedios.test.ts __tests__/resumo-hoje.test.ts __tests__/tarefas.test.ts __tests__/treino-tarefas.test.ts __tests__/widgets.test.ts`.

## Problemas conhecidos (4, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-033` | P1 | aberto | Pendente | IA-033 P1, consistência de resumo — useHojeDoDia.ts 33–57 remove hábitos/contas da lista mas chama habitosFeitosHoje e contasPagasHoje sem mesma condição; hoje… |
| `IA-102` | P2 | aberto | Pendente | IA-102 — P2 — Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da casa, não ação do novo usuário… |
| `F-041` | P4 | aberto | Confirmado em parte | Lista de compras a partir da Dieta e da Rotina no Hoje |
| `F-043` | P4 | aberto | Pendente | Sombra com cor fixa na semana do Hoje |

## Oportunidades de evolução (23)

Estados: em análise 23. Nada aqui está aprovado só por estar listado. Arquivo: [hoje.yaml](../../evolution/oportunidades/hoje.yaml).

- `EVO-02BHOJEROT-002` [em análise] - Todoist: https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU e…
- `EVO-05AINTEGRA-003` [em análise] A matriz é uma consolidação das relações identificadas até agora, não inventário exaustivo; referências às…
- `EVO-05AINTEGRA-004` [em análise] Preservar Supabase, React Native e offline-first; não introduzir microserviços ou reescrita total. Usar…
- `EVO-05CPOSICIO-009` [em análise] E01
- `EVO-CFINDINGS-002` [em análise] M-001 a M-010
- `EVO-F-041` [em análise; P4] Resolver F-041: Lista de compras a partir da Dieta e da Rotina no Hoje
- `EVO-F-043` [em análise; P4] Resolver F-043: Sombra com cor fixa na semana do Hoje
- `EVO-FINALREPOR-006` [em análise] P-04 monetização
- `EVO-IA-033` [em análise; P1] Resolver IA-033: Definir se personalização só oculta ou muda universo da métrica; calcular completude a partir de registros e mesma…
- `EVO-IA-102` [em análise; P2] Resolver IA-102: Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da…
- `EVO-OPERACAOCI-021` [em análise] Agora
- `EVO-P-06` [em análise] P-06 O Hoje
- … +11 (veja o arquivo)

## Decisões do proprietário (8)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-026` Gus, 16/11/2026: A página Rotina (abre pela Linha do tempo do Hoje, Gus 16/11; acende a aba Hoje) mostra os próximos dias, o dia escolhido e os tipos de dia; os ajustes (Dias da rotina, aviso antes de dormir, rotinas antigas, apagar) moram em Personalizar … (main:CLAUDE.md#L100)
- `DEC-029` Gus, 01/11/2026: está primeiro (`gruposDaSecao`, Gus 01/11; no Hoje, o de acesso rápido). (main:CLAUDE.md#L108)
- `DEC-035` Gus, 02/11/2026: na web só o Android vibra), e a linha fica riscada 420 ms antes de chamar `aoConcluir` (`ANTES_DE_SAIR`); o `Anel` pula quando sobe (o do Seu dia, no Hoje, tem traço grosso, `largura={10}`, Gus 02/11); fechar o dia (main:CLAUDE.md#L121)
- `DEC-047` Gus, 16/11/2026: O Hoje é uma linha do tempo (Gus 16/11, `components/hoje/LinhaDoTempo.tsx`, regras em `regras/linhaDoTempo.ts`): no alto a capa Próxima (main:CLAUDE.md#L147)
- `DEC-048` Gus, 02/11/2026: O Resumo do Hoje (Gus 02/11): um `Cartao` por seção (`ResumoDoHoje`, texto em `regras/resumo-hoje.ts`) com o que espera a pessoa ali hoje (main:CLAUDE.md#L153)
- `DEC-060` Gus, 02/11/2026: No fim do Hoje (ou logo abaixo do Seu dia, em Personalizar › Hoje, que também escolhe os cartões e a ordem), o Resumo (Gus, 02/11), um cartão por seção com o que espera você ali hoje (main:LEIA-ME.md#L43)
- `DEC-061` Gus, 16/11/2026: O que você já fez hoje fica riscado (Gus 16/11, `feitosDoHoje`): com hora, no horário dele na linha do tempo; sem hora (e o hábito marcado), no fim de (main:LEIA-ME.md#L46)
- `DEC-062` Gus, 17/11/2026: O Hoje abre sempre no alto, sem rolar sozinho (Gus 17/11); tocar na aba Hoje aberta sobe até a capa. (main:LEIA-ME.md#L47)
