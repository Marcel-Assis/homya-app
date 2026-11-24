# Rastro de `audit/operacao-ci-cd:docs/independent-audit/modules/02B-hoje-rotina-casa.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data: 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Complemento de 02A. Inspeção estática de trechos selecionados; benchmark… | sem proposta: cabeçalho (data/base do documento) |
| 4 | item | - R001 Hoje (identificador anterior a confirmar): src/app/(abas)/index.tsx, components/hoje/useHojeDoDia.ts, regras/hoje.ts e hoje-mais.ts… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 5 | item | - R064/R065 Rotina: regras/rotina.ts, dados/rotina.ts, J049 JanelaMudarDia, J074 MontarRotina, J016 JanelaBloco; escalas prontas/ciclo,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 6 | item | - R010/J084 Moradores, R009/J085 Morador, J023 ConvidarAgora, dados/convite.ts, dados/morador.ts e regras/acesso.ts. Inspeção dos controles… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 7 | item | - R017 Cômodo, J035 Faxina, dados/casa.ts: edição/exclusão, gravação de lista de cômodos, faxina como tarefa. R004, J020, J040, J072,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 8 | item | - R011/J086 Mural, dados/pontos.ts (trechos); recados/regras, leitura, exclusão própria; J069, R005/J087 atividade, histórico e entrega de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 9 | item | - R008/J077 Liga: Liga.tsx, dados/pontos.ts (publicação); página externa; R014/J090 pontos/prêmios, aprovações, moedas, liga backend e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 10 | item | - Notificações: dados/pomodoro.ts 23–84, dados/diaDois.ts 1–21; busca de scheduleNotificationAsync identifica cronometro.ts (pendente),… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 15 | tabela | ¦ IA-031 P1, comportamento explícito ¦ regras/rotina.ts 249–266 novaEscala filtra escalas e trocas a partir da nova data; MontarRotina.tsx… | EVO-IA-031 |
| 16 | tabela | ¦ IA-032 P2, limitação histórica ¦ regras/rotina.ts 225–247 limparPassado remove trocas/atrasos anteriores a 60 dias; mudarODia chama com a… | EVO-IA-032 |
| 17 | tabela | ¦ IA-033 P1, consistência de resumo ¦ useHojeDoDia.ts 33–57 remove hábitos/contas da lista mas chama habitosFeitosHoje e contasPagasHoje… | EVO-IA-033 |
| 18 | tabela | ¦ IA-034 P1, corrida assíncrona de timer ¦ dados/pomodoro.ts 24–75: avisar aguarda scheduleNotificationAsync e só guarda id se atual.t0/sid… | EVO-IA-034 |
| 19 | tabela | ¦ IA-035 P0 condicional, transparência/privacidade liga ¦ Liga.tsx 92–95 diz só nome/foto/liga/pontos; 160–207 renderiza título, harmonia,… | EVO-IA-035 |
| 20 | tabela | ¦ IA-036 P1, extensão do F-009 ¦ morador.ts 8–18 otimista antes de set_member_access; comentário afirma leitura corrige recusa;… | EVO-IA-036 |
| 21 | tabela | ¦ IA-037 P1, integridade relacional ¦ comodo/[id].tsx 211–220 exclui apenas cômodo da lista; dados/casa.ts 151–161 grava JSON de cômodos,… | EVO-IA-037 |
| 22 | tabela | ¦ IA-038 P1 investigação, não defeito confirmado ¦ convite.ts 26–45 compartilha link baseado no invite_code corrente; Moradores.tsx 45… | EVO-IA-038 |
| 24 | item | - Structured: https://help.structured.app/en/articles/4511874 e https://structured.app/blog/replan — revisão de pendências com… | EVO-02BHOJEROT-001 |
| 25 | item | - Todoist: https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU e… | EVO-02BHOJEROT-002 |
| 26 | item | - Sweepy: https://apps.apple.com/br/app/sweepy-home-cleaning-schedule/id1498897320 — prioridade por sujeira, carga entre moradores,… | EVO-02BHOJEROT-003 |
| 27 | item | - Tody: https://todyapp.com/method e https://todyapp.com/faq — frequência conforme necessidade real, contribuição individual (FairShare… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 28 | item | - Cozi: https://www.cozi.com/feature-overview/ e https://www.cozi.com/faq/ — calendário compartilhado, receitas e lista, lembretes por… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 29 | item | - FamilyWall: https://www.familywall.com/ — calendário, mensageiro, listas e planos de refeição→lista. Integrações não exclusivas; Homya… | EVO-02BHOJEROT-004 |
| 32 | paragrafo | Preservar os módulos especialistas e oferecer Hoje como projeção de dados únicos. Três camadas: (1) agora/próximo compromisso, (2) ações… | EVO-02BHOJEROT-005 |
| 34 | item | - Escala/rotina → disponibilidade para tarefas pessoais e casa → sugestão de distribuição, sem compartilhar escala privada integral;… | EVO-02BHOJEROT-006 |
| 35 | item | - Cômodo → tarefa/faxina → insumo faltante → compras → despesa doméstica (id de origem, não duplicar e não expor hábitos individuais).… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 36 | item | - Mural → ação (converter recado em tarefa/compromisso com confirmação, não converter automaticamente), ciência para avisos relevantes e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 37 | item | - Notificações: registro central por evento/ocorrência/casa/usuário, dedupe local/remoto, cancelamento/atualização em edição, fuso/horário… | EVO-02BHOJEROT-007 |
| 39 | paragrafo | Free: Hoje útil, rotinas e alertas básicos, compartilhamento seguro, convite e privacidade, correções de dados. Plus: revisão semanal… | EVO-02BHOJEROT-008 |
| 41 | paragrafo | Validação isolada com duas contas, duas casas e dependente; escopos público/privado e mudança simultânea de admin; revogação de… | EVO-02BHOJEROT-009 |
