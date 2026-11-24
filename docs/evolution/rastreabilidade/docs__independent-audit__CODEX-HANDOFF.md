# Rastro de `audit/operacao-ci-cd:docs/independent-audit/CODEX-HANDOFF.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data 2026-11-24. Base auditada 35ebd247863ca21dfb2acd26e37479aede6a43ea. Documentação em refs/heads/docs/independent-audit; primeiro… | sem proposta: cabeçalho (data/base do documento) |
| 4 | paragrafo | Validar, refutar e completar lacunas da auditoria, sem recomeçar pesquisa ou alterar código de produção. Use os arquivos MASTER-SPEC.md,… | EVO-CODEXHANDO-001 |
| 6 | item | - Use checkout/branch isolada de validação. Registre commit, versões e git status, compare com base. Copie ou leia os docs via git show da… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 7 | item | - Sem segredos de produção, login real, chamadas de escrita a serviços reais, deploy, envio Sentry de sourcemaps, assinatura real ou… | EVO-CODEXHANDO-002 |
| 8 | item | - package.json verificado no commit-base: scripts test (jest), tipos (tsc --noEmit), lint (eslint src __tests__), build:web (expo export… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 10 | item | 1. Enumerar git ls-files de src/app, src/components, src/dados, __tests__, testes-web, scripts e migrations/backend disponíveis.… | EVO-CODEXHANDO-003 |
| 11 | item | 2. Executar npm run tipos, npm run lint e npm test -- --runInBand (ajustar gerenciador conforme lockfile); registrar comandos, códigos de… | EVO-CODEXHANDO-004 |
| 12 | item | 3. Inspecionar testes web existentes e executar somente contra ambiente local com fixtures fictícias, sem rede real. Capturar topo/fim e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 14 | paragrafo | Os testes devem importar código original e usar mocks do ambiente RN/Supabase, Promises controladas e timers falsos. Reproduzir em testes… | EVO-CODEXHANDO-005 |
| 17 | tabela | ¦ V01 IA-079 ¦ Fila A vazia; patch title=2 para tasks/t; iniciar enviar sem resolver; patch title=3; resolver primeira resposta 200 ¦… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 18 | tabela | ¦ V02 IA-078 ¦ carregar A; iniciar envio patch A; carregar B com operação pré-existente armazenada; resolver A ¦ fila B preservada e worker… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 19 | tabela | ¦ V03 IA-080 ¦ inserir tasks/t; retornar status 409 code 23503 ¦ callback de recusa ou erro recuperável; não sucesso ¦ zero recusas, fila… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 20 | tabela | ¦ V04 IA-081 ¦ gravar retorna false/rejeição; fila recebe alteração ¦ estado de falha durável distinguido de confirmação local; recuperação… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 21 | tabela | ¦ V05 IA-039 ¦ cfgDosLivros com 70 concluídos fictícios e título ASCII, cfg vazio ¦ preservar biblioteca ou limite explícito sem perda; não… | EVO-CODEXHANDO-006 |
| 22 | tabela | ¦ V06 IA-098 ¦ produto com introPrice.price=0, usuário inelegível/eligibilidade desconhecida ¦ interface não promete trial; termos e preço… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 23 | tabela | ¦ V07 IA-001 ¦ abrir item sem preços por mercado mas com histórico de idas ¦ render estável, sem acessar lojas[0] inexistente ¦ estático ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 24 | tabela | ¦ V08 IA-002 ¦ reset e-mail, link recovery, tela, senha nova; expirado/reutilizado ¦ recuperação ponta a ponta; login novo ¦ estático ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 25 | tabela | ¦ V09 IA-009/019/022/083 ¦ dieta P.up, dois gastos idênticos, nota com paid divergente, falha após finish_purchase ¦ quantidade real, gasto… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 26 | tabela | ¦ V10 IA-020/050/061/069/077/086 ¦ A/B mesma casa, C diferente, dependente, membro revogado; troca offline e API direta ¦ nenhum dado… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 27 | tabela | ¦ V11 IA-049/051/048 ¦ inserir horário intermediário em tratamento, data final antes do dia selecionado, claims de jejum ¦ histórico… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 28 | tabela | ¦ V12 IA-005/006/098/099/101 ¦ excluir conta, Apple revoke, sandbox compra, restore, downgrade, webhook atrasado ¦ sessão/conta/entitlement… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 29 | paragrafo | Os resultados de V01–V05 são execução isolada de fontes com stripping TS/imports/exports e mocks, não Jest. V06 confirma apenas predicado.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 31 | paragrafo | Seguir PRE-LAUNCH G0–G9, ROADMAP R0–R8 e os 15 grupos FINDINGS. Para cada ID, reproduzir/refutar/limitar/bloquear; se não houver risco… | EVO-CODEXHANDO-007 |
| 33 | paragrafo | COVERAGE-RESULTS.md: ID, caminho real, estado, método, versão, evidência, resultado e lacuna. VALIDATION-RUN.md: comandos e saídas, testes… | EVO-CODEXHANDO-008 |
| 35 | paragrafo | Ao concluir a bateria viável, registrar checkpoint verificável e próximos testes, não declare auditoria integral concluída. Aguardar… | sem proposta: contexto, evidência ou método (sem ação proposta) |
