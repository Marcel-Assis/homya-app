# Rastro de `audit/operacao-ci-cd:docs/independent-audit/integrations/05A-integracoes-arquitetura-sync.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data: 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática de dados.tsx, fila.ts, fila-regras.ts, partes.ts,… | sem proposta: cabeçalho (data/base do documento) |
| 6 | tabela | ¦ IA-077 ¦ P0 condicional ¦ dados.tsx 190–212,219–234,278–294: cache/revs por casa, leitura e descarte de resposta por casa, sem uid/sessão… | EVO-IA-077 |
| 7 | tabela | ¦ IA-078 ¦ P1 (P0 se efeito entre contas confirmado) ¦ fila.ts 48–57 muda uid e log enquanto enviar 118–153 aguarda mandar; depois usa log… | EVO-IA-078 |
| 8 | tabela | ¦ IA-079 ¦ P1 ¦ fila.ts 59–69 enfileira mesmo enquanto enviando; fila-regras.ts 27–41 pode juntar na posição zero, sem distinguir… | EVO-IA-079 |
| 9 | tabela | ¦ IA-080 ¦ P1 ¦ fila.ts 130–131 trata todo 409 de insert como ok. PostgREST mapeia 23503 (foreign key) e 23505 (unique) para 409; mesmo… | EVO-IA-080 |
| 10 | tabela | ¦ IA-081 ¦ P1 ¦ guardado.ts 5–22 retorna default/false em erro de storage, fila.ts 29–36 não aguarda/inspeciona gravar; UI otimista pode… | EVO-IA-081 |
| 11 | tabela | ¦ IA-082 ¦ P1 ¦ partes.ts 29–37 todas limita 20 mil sem indicar truncamento e metas ordenadas ascendente; 95–115 tarefas feitas 90d,… | EVO-IA-082 |
| 12 | tabela | ¦ IA-083 ¦ P1 ¦ compras.ts 130–158 e 166–186 finish_purchase seguido de patch bolso em operação separada; idas.ts 119–148… | EVO-IA-083 |
| 13 | tabela | ¦ IA-084 ¦ P1 ¦ dados.tsx 409–424: fecha tarefa mãe antes de complete_task e insere registros de hábitos depois, em comandos distintos;… | EVO-IA-084 |
| 14 | tabela | ¦ IA-085 ¦ P1 investigação ¦ fila.ts 118–147 repete RPC em rede/5xx e não exige identificador de operação universal. Alguns já têm… | EVO-IA-085 |
| 15 | tabela | ¦ IA-086 ¦ P1 investigação segurança ¦ supabase.ts 13–25 usa x-casa global; comentário indica fallback para casa padrão quando não membro;… | EVO-IA-086 |
| 17 | paragrafo | Código JS isolado da lógica (não teste da suíte nem servidor): | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 18 | item | - IA-079: patch 2 capturado pelo envio; fundir patch 3 na posição 0; slice(1) após retorno; persistido 2 e fila 0, esperado 3. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 19 | item | - IA-078: capturar operação A, trocar fila para B, remover posição 0 após resposta A; fila B vazia, esperado B pendente. | EVO-05AINTEGRA-001 |
| 20 | item | - IA-080: status 409, code 23503; condição classifica ok, esperado recusada. Documentação oficial confirma mapeamento. Testes existentes… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 23 | paragrafo | Status: C = fluxo observado estaticamente, P = existente com lacuna/risco, PR = proposta, NV = não verificado. Nenhuma linha significa… | EVO-05AINTEGRA-002 |
| 26 | tabela | ¦ I01 ¦ Dieta → Compras ¦ P IA-009/011 ¦ ingredientes por porção/estoque, origem e revisão, sem duplicar ¦ | EVO-INT-I01 |
| 27 | tabela | ¦ I02 ¦ Compras → Dinheiro ¦ P IA-010/017/022/083 ¦ um gasto real por compra, preço parcial explícito ¦ | EVO-INT-I02 |
| 28 | tabela | ¦ I03 ¦ Compras → preços/estoque ¦ P IA-014/016/018 ¦ preço com unidade/data; conciliar nota e lista ¦ | EVO-INT-I03 |
| 29 | tabela | ¦ I04 ¦ Compras/estoque → dieta ¦ PR IA-011/013 ¦ consumo e aquisição distintos, autorização, estoque opcional ¦ | EVO-INT-I04 |
| 30 | tabela | ¦ I05 ¦ Outras listas → dinheiro ¦ P IA-019 ¦ id de origem, undo correto ¦ | EVO-INT-I05 |
| 31 | tabela | ¦ I06 ¦ Hábitos ↔ tarefas ¦ P IA-043/084 ¦ vínculo explícito, ocorrência, execução parcial distinta ¦ | EVO-INT-I06 |
| 32 | tabela | ¦ I07 ¦ Tarefas ↔ projetos ¦ P IA-023 ¦ task_id/step_id, sem título como chave ¦ | EVO-INT-I07 |
| 33 | tabela | ¦ I08 ¦ Projetos → compras/finanças ¦ PR 02A ¦ orçamento e gasto vinculados, sem contabilizar duas vezes ¦ | EVO-INT-I08 |
| 34 | tabela | ¦ I09 ¦ Rotina → Hoje/agenda ¦ P IA-026/031/032/033 ¦ projeção temporal, preservar compromissos fixos ¦ | EVO-INT-I09 |
| 35 | tabela | ¦ I10 ¦ Escala → disponibilidade/limpeza/estudo ¦ PR 02A/02B ¦ sugerir, confirmar e compartilhar só janelas autorizadas ¦ | EVO-INT-I10 |
| 36 | tabela | ¦ I11 ¦ Tarefas → pontos/casa/ligas ¦ P IA-027/029/035/074 ¦ pontos por evento elegível, privacidade, sem duplo ganho ¦ | EVO-INT-I11 |
| 37 | tabela | ¦ I12 ¦ Remédio → tarefas/Hoje ¦ P IA-049/051 ¦ ocorrência da dose estável e status tomado/pulado/não registrado ¦ | EVO-INT-I12 |
| 38 | tabela | ¦ I13 ¦ Remédio → estoque/compras/dinheiro ¦ PR 03B ¦ reposição opt-in, despesa só compra real, nome privado ¦ | EVO-INT-I13 |
| 39 | tabela | ¦ I14 ¦ Treino/corrida/luta → energia/dieta ¦ P IA-041/042/045 ¦ sessão/fonte, tempo desconhecido, sem dupla contagem ¦ | EVO-INT-I14 |
| 40 | tabela | ¦ I15 ¦ Sono/água → humor ¦ P IA-052/053 ¦ pares do titular, ausência de dado ≠ falha, não causal ¦ | EVO-INT-I15 |
| 41 | tabela | ¦ I16 ¦ Saúde externa → hábitos ¦ NV/PR 03A/03B ¦ autorização por tipo, origem, dedupe, revogação ¦ | EVO-INT-I16 |
| 42 | tabela | ¦ I17 ¦ Carro → dinheiro/previsão ¦ P IA-058/059/066 ¦ manutenção e combustível reais, histórico arquivado ¦ | EVO-INT-I17 |
| 43 | tabela | ¦ I18 ¦ Carro → calendário/tarefas ¦ PR/ NV fluxo automático 04A ¦ aviso de prazo/km estimado, usuário confirma ¦ | EVO-INT-I18 |
| 44 | tabela | ¦ I19 ¦ Filmes → agenda/sessões ¦ P IA-060/063 ¦ RSVP ≠ presença, sessão individual ¦ | EVO-INT-I19 |
| 45 | tabela | ¦ I20 ¦ Nota → tarefa ¦ P IA-061/062/067 ¦ privacidade herdada, cópia/vínculo explícitos ¦ | EVO-INT-I20 |
| 46 | tabela | ¦ I21 ¦ Nota ↔ estudo/livro/projeto ¦ PR 04A ¦ referência estável, exportação, sem duplicar sessões ¦ | EVO-INT-I21 |
| 47 | tabela | ¦ I22 ¦ Conta → meta financeira ¦ P IA-064 ¦ depósito, transferência, principal e juros distintos ¦ | EVO-INT-I22 |
| 48 | tabela | ¦ I23 ¦ Abandono → meta financeira ¦ PR IA-057 ¦ economia potencial ≠ depósito real ¦ | EVO-INT-I23 |
| 49 | tabela | ¦ I24 ¦ Metas → módulos diversos ¦ PR 04A ¦ métricas separadas, sem percentual arbitrário ¦ | EVO-INT-I24 |
| 50 | tabela | ¦ I25 ¦ Mural → tarefa/agenda ¦ PR 02B ¦ conversão confirmada, escopo e destinatários ¦ | EVO-INT-I25 |
| 51 | tabela | ¦ I26 ¦ Personalização → projeções ¦ P IA-019/033/075 ¦ ocultar não altera dado nem conclusão ¦ | EVO-INT-I26 |
| 52 | tabela | ¦ I27 ¦ Permissões → todos módulos ¦ P IA-020/036/050/061/077/086 ¦ servidor autoriza por titular, papel, casa e finalidade ¦ | EVO-INT-I27 |
| 53 | tabela | ¦ I28 ¦ Plano → módulos/entitlements ¦ P IA-003/004/071/076 ¦ downgrade conserva dados; limites coerentes, servidor ¦ | EVO-INT-I28 |
| 54 | tabela | ¦ I29 ¦ Fila → gravações/undo ¦ P IA-078–085 ¦ persistência durável, idempotência, transação e estado ¦ | EVO-INT-I29 |
| 55 | tabela | ¦ I30 ¦ Notificações → todos módulos ¦ P IA-034/048–056 ¦ evento único, cancelamento, horário, conteúdo privado ¦ | EVO-INT-I30 |
| 56 | tabela | ¦ I31 ¦ Exportação/importação → módulos ¦ P IA-068/082 ¦ todos dados autorizados, schema/IDs, prévia e dedupe ¦ | EVO-INT-I31 |
| 57 | tabela | ¦ I32 ¦ Gamificação → moedas ¦ P desativada IA-070–076 ¦ ledger independente, custo/consentimento, não premiar saúde ¦ | EVO-INT-I32 |
| 58 | paragrafo | A matriz é uma consolidação das relações identificadas até agora, não inventário exaustivo; referências às propostas e achados anteriores,… | EVO-05AINTEGRA-003 |
| 60 | paragrafo | Preservar Supabase, React Native e offline-first; não introduzir microserviços ou reescrita total. Usar Postgres transacional para efeitos… | EVO-05AINTEGRA-004 |
| 61 | item | - Entidade de domínio: ID, owner_id, household_id/escopo, versão, criado/modificado, estado. Evento/ocorrência: ID, fonte, data local/fuso… | EVO-05AINTEGRA-005 |
| 62 | item | - Comando: operation_id, actor_id autenticado (servidor confere), scope, tipo, target_id, expected_version quando aplicável e payload;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 63 | item | - Vínculo: source_type/id, target_type/id, relação, política de propagação/visibilidade e estado. Preferir FKs explícitas por domínio nos… | EVO-05AINTEGRA-006 |
| 64 | item | - Ledger financeiro e recompensas: origem única, valor em centavos/moeda, status previsto/real/estornado; transferência ≠ despesa; edição e… | EVO-05AINTEGRA-007 |
| 65 | item | - Outbox local durável por uid+casa e geração; in-flight imutável; estado pendente/enviando/confirmado/recusado/conflito; retry com mesma… | EVO-05AINTEGRA-008 |
| 66 | item | - Segurança: RLS de leitura/escrita por escopo e titular, validação grants e funções privilegiadas, Storage e Realtime, exportação e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 67 | item | - Migração gradual: mapear dados legados, preservar IDs, versionar snapshots, vínculos por título ambíguos vão para revisão;… | EVO-05AINTEGRA-009 |
| 69 | paragrafo | Pré-requisitos: checkout da base, dependências lockadas, inventário git ls-files (rotas, modais, componentes, hooks, migrations, testes);… | EVO-05AINTEGRA-010 |
| 72 | tabela | ¦ G1 fila ¦ IA-078–081, troca conta/casa, crash, resposta perdida, FK 409, dois patches ¦ nenhuma perda/sessão cruzada; falhas recuperáveis… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 73 | tabela | ¦ G2 autorização ¦ IA-020/035/050/061/069/077/086; RLS SELECT/INSERT/UPDATE/DELETE, RPC e Realtime; revogação ¦ zero acesso fora de escopo;… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 74 | tabela | ¦ G3 transações ¦ IA-009/019/023/043/083/084, nota duplicada, conta/bolso, undo, sessão, 2 aparelhos ¦ invariantes mantidos após falha em… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 75 | tabela | ¦ G4 histórico ¦ IA-012/039/059/068/074/082, volume elevado, migração, export ¦ histórico preservado e totais verificáveis, sem truncamento… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 76 | tabela | ¦ G5 tempo ¦ recorrência, fuso, meia-noite, turno, medicamento e lembrete, férias ¦ projeção e execução coerentes, histórico não reescrito ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 77 | tabela | ¦ G6 plano ¦ compra sandbox, restore, expiração, downgrade, flag moedas, privacidade ¦ entitlement consistente, dados anteriores… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 78 | tabela | ¦ G7 UX/acessibilidade ¦ estado vazio, erro, offline, reconexão, sync parcial, VoiceOver, Dynamic Type ¦ status perceptível e ação de… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 79 | paragrafo | Não executar em produção. Cada teste com ID, arquivo/rota, seed, passos, expectativa, resultado, captura/log redigido, dispositivo e data.… | EVO-05AINTEGRA-011 |
| 81 | paragrafo | https://supabase.com/docs/guides/api/rest/postgrest-error-codes (409 23503 e 23505);… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 83 | paragrafo | 5B: UX/UI, design system, acessibilidade, navegação, microcopy, estados e jornadas; preparar matriz de cobertura e validação sem inventar… | sem proposta: contexto, evidência ou método (sem ação proposta) |
