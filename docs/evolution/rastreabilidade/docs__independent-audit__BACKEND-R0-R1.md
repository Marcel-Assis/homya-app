# Rastro de `audit/operacao-ci-cd:docs/independent-audit/BACKEND-R0-R1.md`

Autor: Codex (validação executável). Branches que têm o arquivo: audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | 24/11/2026. Aplicativo na base `35ebd247863ca21dfb2acd26e37479aede6a43ea`. Referência histórica… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 7 | paragrafo | Apliquei as **151 migrações históricas** com o runner original `tools/check_migrations.sh` em PostgreSQL 17 vazio. O contêiner usou… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 9 | paragrafo | O teste conservou as políticas SQL e a modelagem histórica, com usuários fictícios definidos em `regras.sql`. O runner usa stubs para… | EVO-BACKENDR0R-001 |
| 13 | paragrafo | Comparei `public.Tables.*.Row` com `information_schema.columns` do replay e `public.Functions` com os nomes em `pg_proc` do schema público.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 17 | tabela | ¦ Compras e finanças ¦ Ausência de `store_prices` (v168), `pockets` (v174), `purchases.private` e `pocket` em compras, contas, gastos e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 18 | tabela | ¦ Liga, vídeo e moedas ¦ Ausentes `house_seasons`, `house_video_days`, `house_video_rounds`, `coin_catalog`, `coin_ledger`,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 19 | tabela | ¦ Contas e filmes ¦ Ausentes `bill_payments.left_unpaid` (v176) e `movies.kind` (v177). ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 20 | tabela | ¦ Diferenças sem nova coluna ¦ O cliente cita `private.libera_enfeites` (v167), semântica de recorrência (v173) e `goals.kind = 'rotina'`… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | paragrafo | A lista descreve diferenças entre duas referências versionadas. Ainda faltam o histórico posterior à v165, a proveniência das alterações… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 24 | paragrafo | O snapshot histórico contém `account`, `agenda`, `backup`, `filmes`, `nfce`, `push` e `revenuecat`. A presença das funções comprova fonte… | EVO-BACKENDR0R-002 |
| 28 | item | 1. **Recuperar a fonte autoritativa.** Solicitar os SQL posteriores à migração e um catálogo somente de schema aprovado pelo titular, sem… | EVO-BACKENDR0R-003 |
| 29 | item | 2. **Versionar num PR próprio.** Consolidar `supabase/migrations/`, `functions/`, `tests/`, configuração local e um seed estritamente… | EVO-BACKENDR0R-004 |
| 30 | item | 3. **Manter duas camadas de teste.** Fixar versão de PostgreSQL/Supabase e imagens em CI. A camada rápida repete o replay SQL. A camada de… | EVO-BACKENDR0R-005 |
| 31 | item | 4. **Fechar G2 por evidência no backend reconciliado.** Testar o contrato de autorização com usuários sintéticos da mesma casa e de casas… | EVO-BACKENDR0R-006 |
| 33 | paragrafo | **Decisão R0/R1.** O laboratório SQL histórico é viável e o replay passou. A equivalência com o backend atual e o gate de autorização… | EVO-BACKENDR0R-007 |
