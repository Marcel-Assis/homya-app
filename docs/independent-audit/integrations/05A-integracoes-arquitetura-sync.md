# Lote 5A — Integrações transversais, dados, sincronização e segurança
Data: 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática de dados.tsx, fila.ts, fila-regras.ts, partes.ts, sessao.tsx, supabase.ts, guardado.ts, regras/leitura.ts, compras.ts, idas.ts, habitos.ts e testes existentes; três simulações sintéticas isoladas de lógica. Sem execução do repositório, sem acesso/testes em banco real ou staging, sem alterações de código. Revisão de documentação oficial Supabase/PostgREST.
## 1. Achados
| ID | Prioridade | Evidência / consequência / aceitação |
|---|---|---|
| IA-077 | P0 condicional | dados.tsx 190–212,219–234,278–294: cache/revs por casa, leitura e descarte de resposta por casa, sem uid/sessão no escopo. Perfil e dados privados podem ser reutilizados entre membros da mesma casa; a sessão/shell e RLS podem limitar a exposição, não testados. Cache por uid+casa+geração de sessão, invalidar antes de renderizar nova conta, bloquear leitura obsoleta, limpar dados sensíveis e revogar acesso. Teste A/B mesma casa e conta removida, offline, cache antigo e resposta atrasada; nenhum dado privado de A visível a B. Bloquear submissão se exposição confirmada. |
| IA-078 | P1 (P0 se efeito entre contas confirmado) | fila.ts 48–57 muda uid e log enquanto enviar 118–153 aguarda mandar; depois usa log global, slice(1), salvar pela chave uid atual. carregarFila também não guarda geração após await ler. Pode perder entrada de B ou executar operação sob sessão errada em troca concorrente. Vincular worker a uid/sessão, pausar/barreira antes da troca, resultado só afeta operação exata, não reusar auth de B, persistir fila de A separadamente e reconciliar. Teste A→B durante request, duas trocas rápidas, logout e relogin, fila pendente em duas casas. |
| IA-079 | P1 | fila.ts 59–69 enfileira mesmo enquanto enviando; fila-regras.ts 27–41 pode juntar na posição zero, sem distinguir in-flight; fila.ts 140 remove primeira após resposta. Ex.: patch quantity=2 enviado, novo patch=3 funde, confirmação 2 remove 3. Criar envelope imutável por operação, nunca compactar in-flight, remover por id confirmado, manter ordem/dependência. Teste patch durante insert/patch/delete, compactação e undo antes/depois da resposta. |
| IA-080 | P1 | fila.ts 130–131 trata todo 409 de insert como ok. PostgREST mapeia 23503 (foreign key) e 23505 (unique) para 409; mesmo 23505 pode ser outra constraint. Reconhecer idempotência apenas quando ID/constraint e payload correspondem ou servidor retorna resultado da operação; caso contrário recusa recuperável. Testar FK inválida, conflito de chave não correspondente e replay genuíno. |
| IA-081 | P1 | guardado.ts 5–22 retorna default/false em erro de storage, fila.ts 29–36 não aguarda/inspeciona gravar; UI otimista pode indicar sucesso apesar de fila não durável. Distinguir pendente em memória, persistido localmente e confirmado; oferecer retry/export de rascunho e aviso de falha; garantir ordenação de writes e teste encerramento do app, storage cheio/indisponível, corrupção. Não afirmar ausência de criptografia em nível de plataforma; revisar armazenamento de tokens, saúde/finanças e proteção de dispositivo, minimizar cache. |
| IA-082 | P1 | partes.ts 29–37 todas limita 20 mil sem indicar truncamento e metas ordenadas ascendente; 95–115 tarefas feitas 90d, conclusões 120d, pagamentos 12m; 145–155 compras 80 últimas; 200–207 despesas 4m; 278–286 notas 1000 e filmes 500. Limites legítimos para tela/cache, mas não podem representar universo de relatório histórico ou exportação (IA-068). Não afirmar que dados foram apagados no banco. Paginação por cursor e agregados servidor, indicar período/cobertura, carregar mais e distinguir zero/desconhecido, testes 81 compras, 5 meses, 501 filmes, 20001 entradas. |
| IA-083 | P1 | compras.ts 130–158 e 166–186 finish_purchase seguido de patch bolso em operação separada; idas.ts 119–148 nota+desconto+remoção carrinho em operações separadas. Se etapa posterior falhar, classificação/total/carrinho podem divergir; RPC real não validada. Comando transacional com compra, itens, bolso, desconto, escopo e efeitos consistentes; retry por chave, retorno canônico, compensação explícita. Testar falha em cada etapa, retry, offline, privacidade e 2 moradores. |
| IA-084 | P1 | dados.tsx 409–424: fecha tarefa mãe antes de complete_task e insere registros de hábitos depois, em comandos distintos; 425–436 undo combina exclusão/undo independente. Se conclusão recusada, registro relacionado ainda pode ser enviado, ou mãe fechada indevidamente. Além de IA-023/043 (título), usar comando único com IDs e ocorrência, autorização e política de undo, validar servidor transacional. Teste recusa de conclusão, filho final, pausa/retry, duas pessoas, conclusão retroativa. |
| IA-085 | P1 investigação | fila.ts 118–147 repete RPC em rede/5xx e não exige identificador de operação universal. Alguns já têm p_op/p_id (goal_day_add, finish_purchase) e podem ser idempotentes; complete_task envia p_task_id/p_done_at, sem p_op explícito. Não concluir duplicação real sem ver RPC. Inventariar idempotência de cada comando com efeito acumulativo e validar resposta perdida após commit, recorrência e saldo. |
| IA-086 | P1 investigação segurança | supabase.ts 13–25 usa x-casa global; comentário indica fallback para casa padrão quando não membro; partes.ts várias consultas sem filtro explícito de household_id, dependem de RLS e contexto. Header controlável não é autorização. Validar RLS e grants/SECURITY DEFINER, falhar fechado em casa inválida/revogada, escopo explícito por requisição e token, não confiar em user_metadata. Não afirmar vulnerabilidade backend sem teste. Dois usuários/casas, membro removido, header errado, ID de outro escopo, Realtime e RPC com acesso direto; nenhum dado cruzado ou fallback silencioso para escrita. |
## 2. Reproduções sintéticas executadas
Código JS isolado da lógica (não teste da suíte nem servidor):
- IA-079: patch 2 capturado pelo envio; fundir patch 3 na posição 0; slice(1) após retorno; persistido 2 e fila 0, esperado 3.
- IA-078: capturar operação A, trocar fila para B, remover posição 0 após resposta A; fila B vazia, esperado B pendente.
- IA-080: status 409, code 23503; condição classifica ok, esperado recusada. Documentação oficial confirma mapeamento.
Testes existentes __tests__/fila.test.ts 7–42 cobrem compactação antes de envio e barreira RPC, não demonstram concorrência em voo no trecho; __tests__/ligacoes.test.tsx tem testes simulados de compras, tarefas, hábitos, notas; não executados. Não afirmar ausência de outros testes.
## 3. Matriz transversal de integrações
Status: C = fluxo observado estaticamente, P = existente com lacuna/risco, PR = proposta, NV = não verificado. Nenhuma linha significa teste ponta a ponta.
| ID | Origem → destino | Status / referência | Invariante de negócio |
|---|---|---|---|
| I01 | Dieta → Compras | P IA-009/011 | ingredientes por porção/estoque, origem e revisão, sem duplicar |
| I02 | Compras → Dinheiro | P IA-010/017/022/083 | um gasto real por compra, preço parcial explícito |
| I03 | Compras → preços/estoque | P IA-014/016/018 | preço com unidade/data; conciliar nota e lista |
| I04 | Compras/estoque → dieta | PR IA-011/013 | consumo e aquisição distintos, autorização, estoque opcional |
| I05 | Outras listas → dinheiro | P IA-019 | id de origem, undo correto |
| I06 | Hábitos ↔ tarefas | P IA-043/084 | vínculo explícito, ocorrência, execução parcial distinta |
| I07 | Tarefas ↔ projetos | P IA-023 | task_id/step_id, sem título como chave |
| I08 | Projetos → compras/finanças | PR 02A | orçamento e gasto vinculados, sem contabilizar duas vezes |
| I09 | Rotina → Hoje/agenda | P IA-026/031/032/033 | projeção temporal, preservar compromissos fixos |
| I10 | Escala → disponibilidade/limpeza/estudo | PR 02A/02B | sugerir, confirmar e compartilhar só janelas autorizadas |
| I11 | Tarefas → pontos/casa/ligas | P IA-027/029/035/074 | pontos por evento elegível, privacidade, sem duplo ganho |
| I12 | Remédio → tarefas/Hoje | P IA-049/051 | ocorrência da dose estável e status tomado/pulado/não registrado |
| I13 | Remédio → estoque/compras/dinheiro | PR 03B | reposição opt-in, despesa só compra real, nome privado |
| I14 | Treino/corrida/luta → energia/dieta | P IA-041/042/045 | sessão/fonte, tempo desconhecido, sem dupla contagem |
| I15 | Sono/água → humor | P IA-052/053 | pares do titular, ausência de dado ≠ falha, não causal |
| I16 | Saúde externa → hábitos | NV/PR 03A/03B | autorização por tipo, origem, dedupe, revogação |
| I17 | Carro → dinheiro/previsão | P IA-058/059/066 | manutenção e combustível reais, histórico arquivado |
| I18 | Carro → calendário/tarefas | PR/ NV fluxo automático 04A | aviso de prazo/km estimado, usuário confirma |
| I19 | Filmes → agenda/sessões | P IA-060/063 | RSVP ≠ presença, sessão individual |
| I20 | Nota → tarefa | P IA-061/062/067 | privacidade herdada, cópia/vínculo explícitos |
| I21 | Nota ↔ estudo/livro/projeto | PR 04A | referência estável, exportação, sem duplicar sessões |
| I22 | Conta → meta financeira | P IA-064 | depósito, transferência, principal e juros distintos |
| I23 | Abandono → meta financeira | PR IA-057 | economia potencial ≠ depósito real |
| I24 | Metas → módulos diversos | PR 04A | métricas separadas, sem percentual arbitrário |
| I25 | Mural → tarefa/agenda | PR 02B | conversão confirmada, escopo e destinatários |
| I26 | Personalização → projeções | P IA-019/033/075 | ocultar não altera dado nem conclusão |
| I27 | Permissões → todos módulos | P IA-020/036/050/061/077/086 | servidor autoriza por titular, papel, casa e finalidade |
| I28 | Plano → módulos/entitlements | P IA-003/004/071/076 | downgrade conserva dados; limites coerentes, servidor |
| I29 | Fila → gravações/undo | P IA-078–085 | persistência durável, idempotência, transação e estado |
| I30 | Notificações → todos módulos | P IA-034/048–056 | evento único, cancelamento, horário, conteúdo privado |
| I31 | Exportação/importação → módulos | P IA-068/082 | todos dados autorizados, schema/IDs, prévia e dedupe |
| I32 | Gamificação → moedas | P desativada IA-070–076 | ledger independente, custo/consentimento, não premiar saúde |
A matriz é uma consolidação das relações identificadas até agora, não inventário exaustivo; referências às propostas e achados anteriores, sem declarar implementação.
## 4. Arquitetura recomendada, incremental
Preservar Supabase, React Native e offline-first; não introduzir microserviços ou reescrita total. Usar Postgres transacional para efeitos de domínio e projeções read-only para Hoje, Casa, Finanças e relatórios. Modelo proposto:
- Entidade de domínio: ID, owner_id, household_id/escopo, versão, criado/modificado, estado. Evento/ocorrência: ID, fonte, data local/fuso e instante, snapshot necessário; não usar title+day como identidade.
- Comando: operation_id, actor_id autenticado (servidor confere), scope, tipo, target_id, expected_version quando aplicável e payload; resultado persistido por chave idempotente para retry. Não confiar nos campos de identidade enviados.
- Vínculo: source_type/id, target_type/id, relação, política de propagação/visibilidade e estado. Preferir FKs explícitas por domínio nos fluxos essenciais; se genérico, checar integridade e autorização no servidor. Evitar event bus genérico prematuro.
- Ledger financeiro e recompensas: origem única, valor em centavos/moeda, status previsto/real/estornado; transferência ≠ despesa; edição e undo auditáveis. Projeções recalculáveis sem criar novas transações.
- Outbox local durável por uid+casa e geração; in-flight imutável; estado pendente/enviando/confirmado/recusado/conflito; retry com mesma chave. Conflito de edição: merge por campo se independente, delta atômico para contadores, revisão explícita quando mesma propriedade muda. Evitar last-write-wins silencioso nos dados críticos. Realtime invalida projeções e não substitui autorização.
- Segurança: RLS de leitura/escrita por escopo e titular, validação grants e funções privilegiadas, Storage e Realtime, exportação e revogação. Dados saúde privados por padrão; consentimento por destino, não apenas por casa. Headers selecionam contexto, não concedem acesso. Revisar tokens locais, caches e logout. Não coletar conteúdo sensível em analytics.
- Migração gradual: mapear dados legados, preservar IDs, versionar snapshots, vínculos por título ambíguos vão para revisão; dual-read/compatibilidade PWA com janela explícita, teste rollback, sem backfill inventando histórico. Corrigir fila e cache antes de ampliar domínios. 
## 5. Plano de validação executável
Pré-requisitos: checkout da base, dependências lockadas, inventário git ls-files (rotas, modais, componentes, hooks, migrations, testes); ambiente descartável Supabase/local com migrações equivalentes, seeds fictícios A/B da mesma casa, C de outra, dependente e admin; não usar credenciais ou dados reais; executar npm scripts identificados no package.json, registrar saída, versões, casos e evidências. Web e iOS separados. 
| Grupo | Cenários mínimos | Critério de aprovação |
|---|---|---|
| G1 fila | IA-078–081, troca conta/casa, crash, resposta perdida, FK 409, dois patches | nenhuma perda/sessão cruzada; falhas recuperáveis e transparentes |
| G2 autorização | IA-020/035/050/061/069/077/086; RLS SELECT/INSERT/UPDATE/DELETE, RPC e Realtime; revogação | zero acesso fora de escopo; bloqueia lançamento se exposição confirmada |
| G3 transações | IA-009/019/023/043/083/084, nota duplicada, conta/bolso, undo, sessão, 2 aparelhos | invariantes mantidos após falha em cada etapa, retry idempotente |
| G4 histórico | IA-012/039/059/068/074/082, volume elevado, migração, export | histórico preservado e totais verificáveis, sem truncamento silencioso |
| G5 tempo | recorrência, fuso, meia-noite, turno, medicamento e lembrete, férias | projeção e execução coerentes, histórico não reescrito |
| G6 plano | compra sandbox, restore, expiração, downgrade, flag moedas, privacidade | entitlement consistente, dados anteriores acessíveis, sem gasto real |
| G7 UX/acessibilidade | estado vazio, erro, offline, reconexão, sync parcial, VoiceOver, Dynamic Type | status perceptível e ação de recuperação acessível |
Não executar em produção. Cada teste com ID, arquivo/rota, seed, passos, expectativa, resultado, captura/log redigido, dispositivo e data. Classificação não testado/confirmado/refutado/limitado/bloqueado. Não usar teste de regra isolada para declarar jornada concluída.
## 6. Referências
https://supabase.com/docs/guides/api/rest/postgrest-error-codes (409 23503 e 23505); https://docs.postgrest.org/en/stable/references/errors.html ; https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/database/functions ; https://supabase.com/changelog.md (16/11/2026 mudança de permissão para merge de branch, não aplicável à inspeção estática e não requer acesso produção). Regras backend não verificadas. Não houve alteração Supabase.
## 7. Próximo
5B: UX/UI, design system, acessibilidade, navegação, microcopy, estados e jornadas; preparar matriz de cobertura e validação sem inventar inspeção visual. Depois retenção, monetização e consolidação adversarial. Todos lotes parciais.