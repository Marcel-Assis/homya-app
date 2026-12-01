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

## Contrato candidato v1 da fatia real (sem persistência)

Local: `src/dados/regras/assistente/primeiraFatia.ts`, testes em `__tests__/assistente-primeira-fatia.test.ts`. Não altera o contrato de propostas atual. Consulta por período civil inclusivo de até 31 dias, fuso explícito e escopo implícito derivado da sessão confiável; criar/concluir/reabrir/reagendar em união discriminada fechada; revisão inteira esperada e UUID v4 estável por operação (gerado pelo cliente confiável, não pelo modelo). Referências efêmeras tN de recorte autorizado, nunca UUID de entidade real na resposta do modelo. Pré-condição recusa referência ausente, compromisso e estado incompatível; revisão divergente retorna conflito. Resultado distingue pendente local, confirmado, indeterminado, recusado e conflito. Não há executor, autorização efetiva, leitura, persistência, idempotência comprovada ou integração UI/IA ainda.

### Regras para a implementação de persistência (proposta, não DDL)

- Tarefas simples: titular FK auth.users, UUID estável, título, dia civil planejado, horário opcional, estado, revisão, instantes de criação/atualização. Não confundir dia planejado e prazo; na importação H1, mapear due_date conforme regra e manter semântica original. Recorrência e integrações H1 não podem ser importadas como simples sem tratamento.
- Compromissos: entidade separada, titular, UUID, título, intervalo civil com hora/fuso quando necessário, revisão; sem conclusão/pontos. Limites multi-dia/ano, local/participantes e edição continuam pendentes da fatia.
- Histórico de conclusão: preservar instantes e autoria, ligado à tarefa e ao titular, reabertura não apaga histórico. Sem representar recorrências como sobrescrita de uma série. Definir a semântica de desfazer, métricas e paridade de H1 antes de congelar DDL.
- Replay: chave de operação segregada por titular e ambiente, fingerprint canônico do comando, mesma chave + parâmetros devolve o resultado original; chave reutilizada com outro payload recusa. Transação deve resolver replay antes da revisão e revalidar titularidade/revisão na escrita, com constraint única e concorrência comprovada. Não tratar UUID ou mapa de refs como autorização. Sem tabela universal nem gravação direta pela IA.
- Projeção de consulta: titular derivado de Auth, filtros autorizados, intervalo, limites, ordenação estável, sem identidade de terceiros. IDs reais ficam no cliente/servidor; recorte efêmero e escopo vinculado ao contexto antes de transmitir à IA.
- Classificação: títulos/agenda/histórico são dados pessoais; evitar logs de conteúdo e transmissão indiscriminada, proteção de cache e backups; retenção/exportação e exclusão a definir antes da liberação. RLS/grants/constraints, testes negativos e concorrência obrigatórios. Nenhuma tabela ou migração criada neste lote, aguardando validação e autorização específica.

### Respostas versionadas (candidatas)
Consulta devolve envelope com versão, intervalo e fuso da requisição, estado completo/limite e até 200 projeções de tarefa ou compromisso simples. Validador recusa registro fora do período, referência repetida, campo desconhecido ou ID interno, compromisso com término incompatível e tipo/estado inválido. Incompleto por limite não equivale a vazio; não usar para concluir ausência de conflito. Regra de paginação/limite final depende de consulta real; compromisso multi-dia e recorrência ainda não representados. Recorte autorizado e completude exigem adaptador e servidor.
Mutação devolve versão, UUID de operação e estado. Confirmado exige revisão inicial zero na criação ou revisão esperada + 1 na edição. Resposta incompatível, perdida ou malformada após tentativa de escrita vira indeterminada, não erro definitivo nem novo UUID. Repetir somente com a mesma operação, quando executor idempotente estiver validado. Contratos puros; não há confirmação fabricada nem integração com catálogo externo.

### Casos de uso e porta de persistência

`src/dados/regras/assistente/casosPrimeiraFatia.ts` recebe porta vinculada à sessão/ambiente pelo adaptador confiável. Consulta valida o envelope e entrega UUID opaco de recorte separado da projeção; recorte não deve ser enviado ao modelo. Escrita só entra após aprovação explícita do fluxo confiável, edição exige recorte válido, criação não usa recorte. A porta é responsável pela vinculação do recorte ao titular/sessão e identidade imutável do alvo, autorização e revisão na escrita, replay antes de checar estado, fingerprint do comando resolvido, histórico atômico. Não confiar no booleano de aprovação, UUID ou cliente para autorização server-side. Resposta perdida não dispara retry automático, conserva UUID e estado indeterminado. Não há adaptador real nem persistência. Testes com mocks verificam fronteira, não RLS ou transação. Próximo: modelo relacional e autorização da migração incremental; sem DDL antecipado. DEC-M-014 permite avançar implementação funcional isolada sem aprovar estética definitiva.
