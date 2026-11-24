# Rastro de `audit/independent-validation:docs/independent-audit/VALIDATION-RUN.md`

Autor: Codex (validação executável). Branches que têm o arquivo: audit/independent-validation.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | Execução em 24/11/2026, na branch `audit/independent-validation`. A base da aplicação coincide com a `main` remota… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 5 | paragrafo | Linux x86_64, Node 22.23.5, npm 11.19.1, Expo 58.0.17, RN 0.88.0, Jest 29.7.0, Playwright 1.63.0 e Chromium de sistema 156.0.8078.79. As… | EVO-VVALIDATION-001 |
| 11 | tabela | ¦ `npm run tipos` ¦ 0 ¦ [Base](evidence/tipos.log) e [checagem final com testes de auditoria](evidence/tipos-entregaveis.log) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 12 | tabela | ¦ `npm run lint` ¦ 0 ¦ [Lint configurado para src e testes existentes](evidence/lint.log) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 13 | tabela | ¦ `npm test -- --runInBand` ¦ 0 ¦ 111 suítes, 936 passaram e 1 TODO, 0 falhas. [Log](evidence/jest-baseline.log) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 14 | tabela | ¦ `expo export --platform web --output-dir /tmp/homya-audit-dist --max-workers 2` ¦ 0 ¦ Bundle web, 4.552 módulos. Aviso de resolução de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 15 | tabela | ¦ `bash docs/independent-audit/regressions/web-local.sh /tmp/homya-audit-dist telas` ¦ 0 ¦ 75 endereços concretos em dois temas, 150… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 16 | tabela | ¦ `bash docs/independent-audit/regressions/web-local.sh /tmp/homya-audit-dist rolagem` ¦ 0 ¦ 1 linha exercitada. Escopo restrito à fixture,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 17 | tabela | ¦ `node --require ./docs/independent-audit/regressions/offline-chromium.cjs docs/independent-audit/regressions/visual-local.cjs… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 18 | tabela | ¦ `npm test -- --runInBand --testMatch '**/regressions/*.case.ts?(x)'` ¦ 1 ¦ 19 testes executados, 9 controles/caracterizações passaram e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 20 | paragrafo | Reprodução a partir da raiz, com dependências do lock instaladas e Chromium/Playwright disponíveis: | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | codigo | ```bash export PATH="/workspace/.homya-toolchain/node_modules/.bin:$PATH" export NODE_PATH=/workspace/.homya-web-tests/node_modules CI=1… | sem proposta: bloco de código/evidência bruta (log ou JSON de execução) |
| 31 | paragrafo | O endereço acima identifica o namespace da sessão fictícia da CI. `chave-de-teste` é um valor de fixture. Os scripts web usam uma cópia… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 33 | paragrafo | As quatro capturas visuais registram estados sintéticos em dois viewports. Os logs registram deslocamentos de 1.017 px em Tarefas e 1.419… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 35 | item | - Tarefas, tema claro. [Topo](evidence/visual/tarefas-light-topo.png) · [Fim](evidence/visual/tarefas-light-fim.png) | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 36 | item | - Compras, tema escuro. [Topo](evidence/visual/compras-dark-topo.png) · [Fim](evidence/visual/compras-dark-fim.png) | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 42 | tabela | ¦ V01 · IA-079; F-027 relacionado ¦ Depois do ACK de título 2, título 3 deve permanecer ou sair. Apenas 2 foi enviado e a… | EVO-VVALIDATION-002 |
| 43 | tabela | ¦ V02 · IA-078; F-015 relacionado ¦ ACK de A deve liberar A e preservar/processar B sob sua conta. A ficou persistida e B foi apagada, com… | EVO-VVALIDATION-003 |
| 44 | tabela | ¦ V03 · IA-080 ¦ 409 com FK 23503 deve ser recusado ou ficar recuperável. Fila vazia, zero recusas. ¦ Falhou · P1. Confirma tratamento… | EVO-VVALIDATION-004 |
| 45 | tabela | ¦ V04 · IA-081 ¦ Armazenamento recusado deve ter estado distinto de uma escrita guardada. `gravar` devolveu false, sem registro persistido,… | EVO-VVALIDATION-005 |
| 46 | tabela | ¦ V05 · IA-039 ¦ Preservar biblioteca ou avisar de limite explícito. 37 de 70 metadados conservaram-se, começando em b33, com 1.687 bytes.… | EVO-VVALIDATION-006 |
| 47 | tabela | ¦ V06 · IA-098; IA-004/F-007 ¦ Diferenciar elegibilidade de oferta. `temTeste` aceita preço introdutório zero sem dados do usuário; nulo e… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 48 | tabela | ¦ V07 · IA-001/F-001 ¦ Abrir item sem preço com histórico de outras compras. Render lança TypeError em `lojas[0].suf`; controle sem… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 49 | tabela | ¦ V08 · IA-002/F-002 ¦ Confirmar caminho reset, link, nova senha e novo login. Mock registrou destino fixo na raiz; callback de sessão não… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 50 | tabela | ¦ V09 · IA-009/F-041 ¦ Planejador gerou P.up 1→3 e aviso, sem inclusão. O handler só consome P.add. ¦ Caracterização passou e inspeção… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 51 | tabela | ¦ V09 · IA-019 ¦ Desmarcar deve apontar ao gasto de origem. O seletor retornou o gasto manual quando ele era o primeiro entre dois… | EVO-VVALIDATION-007 |
| 52 | tabela | ¦ V09 · IA-022 ¦ O total exibido e o gravado devem ser conciliados. Nota sintética mostrou 11, retorno do hook local foi 10. ¦ Falhou · P1… | EVO-VVALIDATION-008 |
| 53 | tabela | ¦ V09 · IA-083 ¦ Compra e bolso devem permanecer coerentes. Hook emitiu duas operações. Com ACK da RPC e 503 no patch, só o patch ficou… | EVO-VVALIDATION-009 |
| 54 | tabela | ¦ V10 · IA-020/050/061/069/077/086 ¦ Isolar A/B da mesma casa, C de outra, dependente e revogado. V02 cobre somente a fila. ¦ Bloqueado.… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 55 | tabela | ¦ V11 · IA-049 ¦ Horário antigo deve manter ID. Ao inserir 14h, o ID de 20h passou a apontar a 14h. ¦ Falhou · P1. Hook original e casa em… | EVO-VVALIDATION-010 |
| 56 | tabela | ¦ V11 · IA-051 ¦ Início 23/11, fim 25/11, regra sexta 27/11. Não deveria haver dose. Validação não acusou erro e a regra gerou 25/11. ¦… | EVO-VVALIDATION-011 |
| 57 | tabela | ¦ V11 · IA-048 ¦ Etapas atribuídas somente por horas. O predicado passa a rotular autofagia às 24h. A UI também explicita que são… | EVO-VVALIDATION-012 |
| 58 | tabela | ¦ V12 · IA-005/006/098/099/101 ¦ Exclusão, Apple revoke e ciclo de compra/restore/downgrade. ¦ Bloqueado pela ausência de build iOS de… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 60 | paragrafo | [Regressões executáveis](regressions/) · [Triagem dos 150 identificadores](FINDING-RESULTS.md) · [Cobertura](COVERAGE-RESULTS.md). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 64 | item | - IA-065 foi refutado para projeto, meta, rotina e objetivos financeiros no fluxo atual. `ctxDe` aplica `ehHabito` antes de PausarDias… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 65 | item | - IA-087/F-034 identifica duplicatas reais em Tabs.Screen. A exportação e os dois redirecionamentos web medidos funcionaram. Impacto de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 66 | item | - IA-072 foi limitado pela verificação do deep link web. `SoComPlanos` redirecionou `/eu/recompensas` a `/voce`. O comportamento com planos… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 67 | item | - IA-058 depende de premissas sobre consumo e combustível residual. A leitura do algoritmo não prova qual resultado é correto no tanque… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 68 | item | - F-039 foi confirmado na configuração do smoke. F-012 e F-023 exigem telemetria de teste e inspeção do backend fixado. A existência de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 69 | item | - Benchmarks práticos, planilhas, VoiceOver, Dynamic Type, baixo desempenho, notificações, recuperação nativa e comportamento em aparelhos… | sem proposta: contexto, evidência ou método (sem ação proposta) |
