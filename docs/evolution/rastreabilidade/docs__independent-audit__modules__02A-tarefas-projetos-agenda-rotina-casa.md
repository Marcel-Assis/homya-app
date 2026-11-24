# Rastro de `audit/operacao-ci-cd:docs/independent-audit/modules/02A-tarefas-projetos-agenda-rotina-casa.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data: 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Primeira passagem independente, inspeção estática selecionada e benchmark… | sem proposta: cabeçalho (data/base do documento) |
| 6 | tabela | ¦ R066 Tarefas ¦ tarefas.tsx; regras/tarefas.ts; dados/tarefas.ts; J012/J067 JanelaTarefa (gravação, limites, agenda, recorrência);… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 7 | tabela | ¦ R063 Projetos ¦ projeto/[id].tsx, regras/projetos.ts, J031 Etapa, J059 Projetos ¦ editar, etapas, quadro, atividade, notas, links,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 8 | tabela | ¦ Agenda (em R066) ¦ Agenda.tsx, J021 JanelaCompromisso, dados/compromissos.ts, regras/tarefas.ts ¦ semana, mês, passado, filtros,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 9 | tabela | ¦ R064/R065 Rotina ¦ rotina.tsx, rotina/[tipo].tsx, dados/rotina.ts, regras/rotina.ts, J016 JanelaBloco ¦ J007/J049/J074, integração Hoje,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 10 | tabela | ¦ R004 Casa ¦ casa.tsx, dados/casa.ts, regras/casa.ts, J035 Faxina (trechos) ¦ J002/J003/J020/J023/J026/J040/J048/J069/J072,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 11 | tabela | ¦ R009/R015 Morador/Quem fez ¦ J085 Morador, J092 QuemFez; regras/tarefas.ts tempoGasto ¦ permissões servidor, análise de pontos, justiça e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 12 | paragrafo | R006/R007 filmes, R012/R013 notas, R016/R037 casas e J061 remédio terão lotes próprios; não marcar como concluídos. Denominador global… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 14 | item | - **IA-023 P1 (integridade, confiança alta estática)**: regras/projetos.ts 10,23–34,118–125 associa conclusão pelo título mesmo quando o… | EVO-02ATAREFAS-001 |
| 15 | item | - **IA-024 P1 (integridade de recorrência, confiança alta na projeção cliente)**: dados/tarefas.ts 124–143 altera due_date ao adiar;… | EVO-02ATAREFAS-002 |
| 16 | item | - **IA-025 P2 (consistência visual)**: Agenda.tsx 75–86 usa caiNoDia sem repeat_until; regras/tarefas.ts 343–348 inclui fim da série no… | EVO-02ATAREFAS-003 |
| 17 | item | - **IA-026 P1 (planejamento, confiança alta no código, impacto a testar)**: JanelaBloco.tsx 94–123 valida nome/hora; rotina/[tipo].tsx… | EVO-02ATAREFAS-004 |
| 18 | item | - **IA-027 P2 (modelo de justiça doméstica)**: QuemFez.tsx 276–281 define equilíbrio por distância de divisão igual; regras/casa.ts 159–183… | EVO-02ATAREFAS-005 |
| 19 | item | - **IA-028 P2 (paridade funcional Agenda)**: dados/compromissos.ts 9–26 e JanelaCompromisso.tsx 66–118 oferecem início, dias múltiplos,… | EVO-02ATAREFAS-006 |
| 20 | item | - **IA-029 P1 (escopo e privacidade analítica)**: QuemFez.tsx 346–389 passa dados.conclusoes sem filtrar para tempoGasto; regras/tarefas.ts… | EVO-02ATAREFAS-007 |
| 21 | item | - **IA-030 P2 (semântica de previsão)**: regras/tarefas.ts 103–146 calcula próxima data a partir da conclusão quando ad, mas caiNoDia… | EVO-02ATAREFAS-008 |
| 25 | tabela | ¦ Tarefas, subtarefas, atribuição, recorrência flexível, rodízio, pular, desfazer, edição em lote de atrasadas ¦ C/P ¦ Todoist/Things;… | EVO-02ATAREFAS-009 |
| 26 | tabela | ¦ Captura em linguagem natural, cronômetro ¦ C parcial ¦ Todoist/TickTick; revisar caixa de entrada, Siri, widget e criação rápida ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 27 | tabela | ¦ Prioridade, tags, filtros salvos, áreas, listas de contexto ¦ NV ¦ Todoist e Things; oferecer organização opcional e filtros por… | EVO-02ATAREFAS-010 |
| 28 | tabela | ¦ Data planejada separada do prazo real ¦ NV ¦ Things/Todoist; preservar deadline ao reagendar ¦ | EVO-02ATAREFAS-011 |
| 29 | tabela | ¦ Projetos com etapas, responsável, prazo, quadro, notas, atividade ¦ C/P ¦ Notion e Things; ID estável, edição de etapas e fluxo mais… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | tabela | ¦ Dependências, marcos, Gantt, templates e orçamento de projeto ¦ NV ¦ Notion, Vertex42; primeiro dependências simples, custos vinculados e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 31 | tabela | ¦ Agenda semanal/mensal, compromissos, sessões de filme e tarefas ¦ C/P ¦ Structured/TickTick; filtros coerentes, duração e conflitos ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 32 | tabela | ¦ Importação/sincronização calendário externo ¦ NV (inventário cita .ics, não validado) ¦ Structured/Todoist/FamilyWall; importar leitura… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 33 | tabela | ¦ Tipos de dia, escala cíclica/semanal, exceção, bloco com duração, dia difícil/livre ¦ C/P ¦ Structured, TickTick; vantagem potencial em… | EVO-02ATAREFAS-012 |
| 34 | tabela | ¦ Revisão de pendências, replanejamento por capacidade ¦ P/NV ¦ Structured Replan; ação explícita para mover, pular, delegar, retirar do… | EVO-02ATAREFAS-013 |
| 35 | tabela | ¦ Cômodos, sugestões de tarefas, faxina, responsabilidade compartilhada ¦ C/P ¦ Sweepy/Tody; frequência personalizável, planejamento… | EVO-02ATAREFAS-014 |
| 36 | tabela | ¦ Meta e placar, tempo de tarefas e harmonia ¦ C/P ¦ Sweepy/Tody FairShare; cooperação, metas acordadas, qualidade dos dados e privacidade ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 37 | tabela | ¦ Calendário familiar, compras, orçamento, refeições ¦ C/P em módulos separados ¦ FamilyWall prova que integração semelhante já é… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 39 | item | - Todoist: https://www.todoist.com/help/todoist/features/introduction-to-filters-V98wIH ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 40 | item | - Things: https://culturedcode.com/things/support/articles/4001304/ ; https://culturedcode.com/things/support/articles/3743733/ ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 41 | item | - TickTick: https://ticktick.com/features ; https://ticktick.com/upgrade?language=en_us ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 42 | item | - Structured: https://help.structured.app/en/articles/338050 ; https://help.structured.app/en/articles/4511874 ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 43 | item | - Notion: https://www.notion.com/help/tasks-and-dependencies ; https://www.notion.com/product/projects . Dependências, subtarefas,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 44 | item | - Sweepy: https://sweepy.com/ ; https://apps.apple.com/br/app/sweepy-home-cleaning-schedule/id1498897320 . Urgência por cômodo, divisão de… | EVO-02ATAREFAS-015 |
| 45 | item | - Tody: https://todyapp.com/method ; https://todyapp.com/faq . Limpeza por necessidade, metas de contribuição FairShare no Premium+. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 46 | item | - FamilyWall: https://support.familywall.com/en/support/solutions/articles/47001239196-what-is-included-in-familywall-premium-%26 ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 47 | item | - Planilhas: https://www.vertex42.com/ExcelTemplates/schedules.html ; https://www.vertex42.com/ExcelTemplates/kids-chore-chart.html ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 49 | paragrafo | Uma ação, várias visualizações. Fonte única tarefa/ocorrência ou evento, vínculo estável de hábito/projeto/cômodo. Separar prazo real, data… | EVO-02ATAREFAS-016 |
| 52 | tabela | ¦ Concluir tarefa ligada ao hábito/projeto ¦ uma ocorrência e conclusão; ambas as vistas refletem resultado, sem pontos duplicados ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 53 | tabela | ¦ Mudar folga/turno ¦ preservar compromissos fixos, prazos e histórico; sugerir reorganizar flexíveis ¦ | EVO-02ATAREFAS-017 |
| 54 | tabela | ¦ Mudar tarefa recorrente ¦ escolha de ocorrência ou série; rodízio e lembretes coerentes ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 55 | tabela | ¦ Criar tarefa doméstica ¦ estimar duração e esforço opcional, responsável ou voluntário; visibilidade explícita ¦ | EVO-02ATAREFAS-018 |
| 56 | tabela | ¦ Desativar módulo ¦ não perde tarefas, dados ou agenda; mostrar origem e controles de integração ¦ | EVO-02ATAREFAS-019 |
| 57 | tabela | ¦ Projeto com gastos ¦ referenciar compra existente, valor realizado/previsto separado; não gerar duplicação financeira ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 59 | item | - Conservadora: manter navegação atual e unificar filtros, captura, data planejada/prazo, estados e recorrência. | EVO-02ATAREFAS-020 |
| 60 | item | - Evolutiva: oferecer Hoje/Agenda como espaço de planejamento unificado com timeline e inbox opcional; áreas pessoais/casa, filtros salvos… | EVO-02ATAREFAS-021 |
| 61 | item | - Disruptiva (protótipo, não implementar agora): planejar por capacidade de tempo e restrições da vida, não por módulo; sugerir… | EVO-02ATAREFAS-022 |
| 62 | item | - Free: tarefas e colaboração essenciais, recorrência básica suficiente para rotina real, agenda e correções de dados,… | EVO-02ATAREFAS-023 |
| 63 | item | - Retenção: primeira tarefa concluída, primeira rotina útil, primeiro convite aceito, primeira integração usada; revisão diária/semana com… | EVO-02ATAREFAS-024 |
| 65 | paragrafo | Lote 2B aprofundar Hoje, rotina (turnos e histórico, troca de dias, notificações, vínculos), casa (cômodos, convites, mural, papéis,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
