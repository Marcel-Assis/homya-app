# Primeira fatia — Hoje, Agenda e Tarefas

01/12/2026. Proposta de implementação seguindo DEC-M-010/013 e G-CODIGO/G-DADOS/G-SEG. Layout ainda não aprovado. Protótipo em [prototipos/homya-2/primeira-fatia](../../../prototipos/homya-2/primeira-fatia/README.md), isolado de Expo, Auth, banco e rede. Não publicar nem substituir rotas. 

## Contratos candidatos e limites

- Tarefa e compromisso são entidades distintas; a linha do tempo é projeção, não tabela que duplica dados. Tarefa aceita conclusão/reabertura e reagendamento explícito; compromisso rígido não é concluído nem movimentado automaticamente. Dia civil, hora opcional, fuso e duração explícitos quando necessários. Identidade da entidade separada da ocorrência; conclusão histórica de recorrência não sobrescreve a série.
- Capacidade de consulta recebe período, escopo autorizado e fuso; retorna referências tipadas e projeções de leitura, sem criar entidades. Capacidade de escrita recebe ação tipada, versão esperada, parâmetros e identidade derivada do servidor, não do prompt. Em produção: validação, RLS, concorrência, idempotência, transação, confirmação e fila segregada por projeto. O protótipo implementa apenas estado em memória e rejeição de revisão obsoleta.
- Candidatas a primeira migração: tarefas pessoais simples, compromissos pessoais simples, histórico de conclusão quando a operação exigir. Não criar espaços, recorrência, participantes, jobs, notificações ou preferências antecipadamente. Decidir nomes, PK/FK, RLS e invariantes na fatia real; histórico próprio de migrações H2. Tabelas atuais H2 permanecem vazias até autorização e testes do schema.

## Mapeamento H1 → H2 inicial (inventário, não migração)

| Origem confirmada em tipos H1 | Significado a preservar | Projeção/contrato inicial H2 | Lacunas para migração final |
|---|---|---|---|
| tasks.id/title/due_date/due_time/status | Identidade, nome, data/hora, estado | Tarefa pessoal e item de dia | status completos, dados históricos, data planejada vs prazo |
| tasks.created_by/assigned_to/household_id/private | Autor, responsável, casa, visibilidade | Escopo pessoal no MVP inicial | associação, convites e compartilhamento; nenhum dado de outros importado |
| tasks.recurrence_days/repeat_until/opts | Séries e regras de repetição/rodízio/frequência | Fora do protótipo | datas base, intervalos, exceções, fim, pós-conclusão e histórico; não achatar para tarefas simples |
| tasks.subtasks/points/timer_by/timer_secs/timer_started_at/reminded_at/reminded2_at | Passos, pontuação, cronômetro e avisos | Fora do protótipo | preservar semântica e vínculos com hábitos, remédios, projetos e gamificação |
| tasks.completed_at/completed_by/created_at/updated_at | Autoria, histórico e datas | Estado visual simulado, revisão local | preservação de timestamps e autor |
| completions.id/task_id/user_id/logged_by/household_id/private/title/due_date/completed_at/on_time/held/minutes/points | Histórico de cada conclusão e métricas | Não implementado na demo | registros órfãos, recorrências, métricas, pontuação e confidencialidade; nunca perder ou reconstruir por aproximação |
| events.id/title/on_day/at_time/end_day/end_time/yearly/kind/place/people/alert/alerted_for/created_by/household_id/private/created_at/updated_at | Compromisso, intervalo, recorrência anual, participantes, local, aviso e visibilidade | Item fixo, dia e horário da fixture | múltiplos dias, aniversário, edição, exportação .ics, acesso compartilhado, fuso e lembretes |

Ler schema e regras H1 antes da migração; tipos não comprovam constraints nem semântica completa. Campos sem destino ficam explicitamente pendentes. ID e relações conciliados conforme transicao-dados.md. Nenhum usuário real importado.

## Ficha de paridade e testes

| Comportamento | Prova da demo | Gate ainda pendente |
|---|---|---|
| hoje.linhadotempo / tarefas | Agrupar vencidas, horários, flexíveis e concluídas; ordenar sem duplicar | Agenda mês, outras origens e estados, recorrências |
| hoje.proxima / hoje.resumo | Próximo horário e progresso somente de tarefas do dia; vazio honesto | Agora real, fuso, personalização, outros módulos |
| tarefas.criar/concluir/adiar | Criar, concluir/reabrir e mover o mesmo ID; rejeitar inválido, obsoleto, duplicado | persistência, desfazer real, histórico, fila, integração IA |
| agenda | Compromisso rígido, consulta dia/semana, não concluir | criação/edição, duração, vários dias, anual, calendário externo |
| espaços | Mesmo registro referenciado em projeções dia/semana | editor de componentes, permissões |
| segurança | sem rede e sem dados reais no protótipo | Auth, RLS e testes negativos em H2 descartável |

Oito casos Node nativos em modelo.test.mjs e check de sintaxe de interface, modo prototipo do workflow Testes (restrito aos caminhos isolados; full quando muda infraestrutura), sem npm install, build Expo ou Playwright nos PRs exclusivamente desse estudo. Não remover nenhum teste H1. Não afirmar que os testes de modelo provam UI ou banco. Após aprovação visual, construir componentes reais com tokens do app, acessibilidade, testes de integração browser focados e schema necessário. Mês, recorrência, histórico, offline, edição de compromisso, compartilhamento e IA continuam pendentes. 

### Revisão de interação — lote seguinte

O estudo permite navegar por semanas anteriores/seguintes e retornar a Hoje, reagendar além da semana inicial, recuperar foco após concluir/reabrir e cancelar edição, e mostrar erro dentro do diálogo. A data/hora de referência ainda é sintética. Teste adicional cobre reagendamento distante; o teste de modelo não substitui teclado, contraste, viewport ou aprovação visual. Nenhum comportamento H1 removido.
