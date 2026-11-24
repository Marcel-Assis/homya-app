# Lote 0 — diagnóstico inicial e gates iOS
Data: 2026-11-24. Base app: 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática; não houve build, execução, alteração de app ou consulta a dados de produção. Backend legado consultado na main de casa-em-dia, implantação real não verificada.
## Evidências e achados
| ID | Prioridade | Situação | Evidência e ação/aceitação |
|---|---|---|---|
| IA-001 | P0 | Confirmado no código; F-001 | src/components/compras/Item.tsx: grupo renderiza quando lojas.length OU dados.idas.length e acessa lojas[0].suf. Testar com/sem histórico e sem/com preço; manter possibilidade de anotar preço e fallback, não apenas ocultar grupo. |
| IA-002 | P0 | Confirmada lacuna estática; F-002 | src/dados/entrar.ts: resetPasswordForEmail aponta à raiz; src/dados/sessao.tsx não distingue PASSWORD_RECOVERY; public/.well-known/apple-app-site-association só convite. Teste e-mail, link expirado/reusado, abertura em iOS/web, senha nova, novo login; não assumir que link funcionou sem teste. |
| IA-003 | P0 condicional | Confirmada inconsistência documental; F-003 | lojas/ficha.md anuncia ausência de SDK e Anotar, embora app.json e src/dados/anuncios.ts incluam AdMob e SDK_DE_ANUNCIOS=true. Ficha real/flags não verificados. Comparar build exato com metadados, política, IAP, screenshots e App Privacy. |
| IA-004 | P1 | Confirmado texto; F-007 | src/dados/regras/planos.ts promete aviso 2 dias antes, cancelamento web, trial universal; validar elegibilidade real de intro offer e preço da StoreKit, retirar promessas sem prova. Testar usuário elegível e não elegível. |
| IA-005 | P0 se ausência confirmada | Novo: risco de revogação Sign in with Apple | src/dados/entrar.ts usa identityToken; src/dados/conta.ts invoca account; implementação localizada em casa-em-dia/supabase/functions/account/index.ts exclui Supabase Auth sem chamada Apple /auth/revoke no arquivo. Não prova ausência no backend implantado; verificar versão e fluxo server-side, revogar tokens de acordo com Apple TN3194; teste de exclusão/reentrada com Apple em conta dedicada. |
| IA-006 | P1 | Novo: exclusão parcial possível | Mesmo endpoint sai de cada casa sequencialmente, retorna 500 após falha, e não verifica explicitamente errors na consulta de membros e nas duas deleções auxiliares. Se falha intermediária, pode alterar algumas casas sem concluir conta. Testar falhas injetadas/idempotência, último responsável, dados pessoais e compartilhados; não executar em produção. |
| IA-007 | P1 (P0 se não conforme) | Novo: privacidade dos SDKs / publicidade | src/components/AnuncioNativo.tsx usa requestNonPersonalizedAdsOnly e keywords; regras/anuncios.ts inclui saúde/bem-estar e finanças conforme rota, não conteúdo individual. Não é prova de tracking ou infração. Conferir tráfego/configuração e política; excluir anúncios de telas sensíveis como precaução, validar ATT se houver tracking, privacy manifests e required reason APIs no arquivo final. |
| IA-008 | P1 | Novo: mensagem de compra pode ser falsa em erro ambíguo | src/dados/loja.ts captura erro não cancelado com 'Nada foi cobrado'; falha de rede após autorização ou compra pendente não garante isso. Validar estados pending, erro, restauração, reconciliação de entitlement e troca de conta. Não prometer ausência de cobrança sem confirmação. |
## Fontes
- https://github.com/Marcel-Assis/homya-app/tree/35ebd247863ca21dfb2acd26e37479aede6a43ea
- https://github.com/Marcel-Assis/casa-em-dia/blob/main/supabase/functions/account/index.ts
- https://developer.apple.com/app-store/review/guidelines/ (2.1, 2.3, 3.1.2, 4.8, 5.1.1, 5.1.2, 5.1.3)
- https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple
- https://developer.apple.com/support/third-party-SDK-requirements/
- https://developer.apple.com/app-store/app-privacy-details/
- https://developer.apple.com/app-store/user-privacy-and-data-use/
- https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/
## Gate pré-submissão
- Validar release candidate iOS em TestFlight, não só Expo web. Conta teste autorizada; autenticação Apple/Google/email, reset, reentrada, convite multiusuário, exclusão inclusive Sign in with Apple, isolamento de casas, troca de conta, offline e fila, teclado/VoiceOver/Dynamic Type.
- StoreKit/RevenueCat sandbox: oferta/eligibilidade real, compra, pending, cancelar, restore, expirar, troca de conta, entitlement backend e web. Sem prometer benefício não implementado.
- Conferir App Privacy, política, suporte, privacidade saúde/finanças, exclusão/retencão, manifesto e SDKs no build. Se anúncios não forem necessários, considerar lançamento sem SDK; flag desligada não comprova ausência de coleta.
- Conta demo com dados sintéticos, acesso a todos os fluxos para revisão, nota de IAP, links funcionais e QR de exemplo se necessário.
- Android separado; não trava submissão iOS por si só.
## Cobertura / checkpoint
Auditoria anterior reportou 67 rotas, 93 janelas, 53 rotas completas web, 37 janelas completas web, 67 itens parciais, 3 bloqueados e zero teste nativo. Referência: docs/audit/COVERAGE.md na branch claude/project-thread-jxnte6. Estes números NÃO são cobertura independente. Denominador independente pendente de reconciliação da árvore; não atribuir percentual. Neste lote: revisão estática de autenticação, exclusão, compras (um componente), configuração de lojas, anúncios e IAP. Nenhum teste executado. Próximo lote: inventário reconciliado, matrizes por estado e benchmark compras/dieta/dinheiro. Pendentes: ambiente executável e acesso à release candidate (não requer produção).


## Checkpoint — lote 1A (2026-11-24)
- Publicado: [Compras, Dieta e Dinheiro](modules/01-compras-dieta-dinheiro.md), matriz de capacidades, IA-009 a IA-015, contratos de integração, hipóteses free/Plus e fontes oficiais (3 referências por categoria, Excel).
- IA-009, IA-012 e IA-015 exigem correção/validação antes do lançamento; IA-010/011/014 exigem dados e rotulagem confiáveis; IA-013 refina semântica de custo. Total registrado: 15 IDs independentes, incluindo extensões de achados anteriores; não contar como bugs todos os riscos e hipóteses.
- Lote 1A parcial: código de rotas e regras selecionadas, sem teste visual/funcional, sem validação iOS, sem uso de concorrentes ou dados de uso por feature. Denominador independente global ainda pendente; sem percentual. Próximo: fechar inventário e cobertura dos três módulos com rotas profundas/janelas, testes sintéticos de integração e benchmarking de fluxos/planilhas, antes de declarar conclusão. Depois lote 2 (Tarefas, Projetos, Agenda, Rotina, Casa).


## Checkpoint — lote 1B (2026-11-24)
- Publicado [01B — cobertura e integridade](modules/01B-cobertura-integridade.md). IA-016 a IA-022: 7 novos registros (IA-018 extensão de IA-014, IA-022 hipótese; IA-020 gate condicional de privacidade). Total 22 IDs, não 22 bugs distintos. Três reproduções sintéticas de lógica isolada, sem execução do app. Revisados wrappers Compras, nota, barcode, listas, estoque, conta, bolso, objetivo, divisão, FormDieta e regras selecionadas. Benchmark de fluxos AnyList, fatsecret, YNAB e Vertex42, reviews qualitativas não representativas. Pendências explícitas em 01B; cobertura independente continua parcial. Próximo: obter manifesto de árvore e testes isolados (Codex/ambiente executável), continuar lote 2 documental sem marcar lote 1 concluído.


## Checkpoint — lote 2A (2026-11-24)
- Publicado [02A — Tarefas, Projetos, Agenda, Rotina e Casa](modules/02A-tarefas-projetos-agenda-rotina-casa.md): IA-023 a IA-030, 8 registros adicionais, total 30 IDs (não 30 bugs distintos). Cobertura estática parcial, benchmark de oito apps e modelos Vertex42. IA-023/024/026/029 P1; demais P2, com validação de escopo pendente.
- Próxima passagem 2B: aprofundar Hoje, turnos/rotina/links, cômodos, mural, convites, perfis, faxina, gamificação e formulários; manter pendências dos lotes 0/1. Sem execução, sem alterações funcionais, sem percentual global.


## Checkpoint — lote 2B (2026-11-24)
- Publicado [02B — Hoje, Rotina, Notificações e Casa](modules/02B-hoje-rotina-casa.md): IA-031 a IA-038, 8 novos registros, total 38 IDs (inclui riscos/hipóteses/extensões, não 38 bugs). IA-035 P0 condicional privacidade liga; IA-038 investigação convite; demais conforme relatório. Benchmark Structured, Todoist, Sweepy, Tody, Cozi, FamilyWall. Cobertura estática parcial; sem execução ou alteração funcional.
- Próximo lote 3A: hábitos, treino, corrida, saúde, estudos e leitura; manter validação e inventário pendentes de todos os lotes. Gamificação transversal e UX visual ainda pendentes.


## Checkpoint — lote 3A (2026-11-24)
- Publicado [03A — Hábitos, Treino, Corrida, Estudos e Leitura](modules/03A-habitos-treino-corrida-estudos-leitura.md): IA-039 a IA-047, 9 novos registros, total 47 IDs (problemas, riscos, extensões e hipóteses). Biblioteca descarta livros, atualização por dia sem identidade, corrida com tempo parcial, sessões, vínculo por título, carga inválida, kcal parcial, sono estimado e limite ativo. Benchmark oficial de Hevy, Strong, Strava, Habitify, Streaks, Forest, Anki, StoryGraph, Medisafe, Apple Health e Vertex42. Sem execução, sem alteração funcional, cobertura parcial.
- Próximo lote 3B: saúde, sono, água, peso, ciclo, humor, jejum, respiração, luta, parar de e remédios, privacidade/alertas, estados profundos e estudo/leitura. Inventário global e testes nativos continuam pendentes.


## Checkpoint — lote 3B (2026-11-24)
- Publicado [03B — Saúde, Sono e Medicamentos](modules/03B-saude-sono-medicamentos.md): IA-048 a IA-057, 10 novos registros, total 57 IDs (não bugs distintos). Privacidade IA-050 P0 condicional, jejum/medicamentos/humor/sono/ciclo P1, demais P2. Benchmark Apple Saúde, Medisafe, Sleep Cycle, WaterMinder, Clue, Daylio, Mindfulness, Boxing Timer, quitSTART. Sem execução, sem alterações funcionais, cobertura parcial. Próximo 4A: carro, filmes, notas, metas e configurações; gamificação/personalização transversal depois. Inventário global, testes, validação clínica de conteúdo e RLS pendentes.


## Checkpoint — lote 4A (2026-11-24)
- Publicado [04A — Veículos, filmes, notas, metas e ajustes](modules/04A-veiculos-filmes-notas-metas-ajustes.md): IA-058 a IA-067, 10 registros adicionais, total 67 IDs (não 67 bugs). IA-061 gate condicional de privacidade, IA-058/064/065 requerem validação de semântica/fluxo, IA-059/062 riscos de histórico. Benchmark Drivvo, Fuelio, Letterboxd, Trakt (TV Time anunciado encerrado em julho de 2026), Keep, Apple Notes, Notion e Vertex42. Sem execução nem alterações funcionais; cobertura parcial.
- Próximo 4B: perfil, configuração, casas, mensagens/ajuda, gamificação e personalização; depois integrações transversais, UX/UI, retenção, monetização e adversarial. Inventário e execução continuam pendentes.


## Checkpoint — lote 4B (2026-11-24)
- Publicado [04B — Gamificação, Personalização e Conta](modules/04B-gamificacao-personalizacao-conta.md): IA-068 a IA-076, 9 novos registros, total 76 IDs (não bugs distintos). Exportação JSON existente e parcial (corrige NV anterior); cache de recompensa, retry, downgrade, fixture, divergência de progresso, histórico e preferências concorrentes; moedas flag false, gate específico de ativação. Benchmark Todoist, Finch, Habitica, Duolingo e Apple. Sem execução/alterações funcionais, cobertura parcial.
- Próximo 5A: integrações transversais, modelo de dados, fila/sync, permissões, inventário e plano de cobertura/testes; depois UX/UI, retenção, monetização e adversarial. Não declarar módulos completos.


## Checkpoint — lote 5A (2026-11-24)
- Publicado [05A — Integrações, arquitetura e sync](integrations/05A-integracoes-arquitetura-sync.md): IA-077 a IA-086 (10 registros, total 86 IDs), 32 integrações observadas/parciais/propostas/NV, 3 reproduções sintéticas isoladas (IA-078/079/080), plano de 7 grupos de testes. Cache por casa e troca de conta, perda de operações em voo, 409 incorreto, persistência, truncamento e transações separadas; RLS/servidor pendentes. Sem alteração funcional e sem acesso ao banco real. Inventário anterior confirmado 67 R/93 J, não independente nem cobertura completa.
- Próximo 5B: UX/UI, design system, acessibilidade, navegação, estados e jornadas. Depois retenção, monetização, consolidação adversarial. Todos os lotes ainda parciais; separar testes sintéticos de execução real.


## Checkpoint — lote 5B (2026-11-24)
- Publicado [05B — UX, Design System e Acessibilidade](ux-ui/05B-ux-design-system-acessibilidade.md): IA-087 a IA-097, 11 registros, total 97 IDs (inclui extensões, riscos e hipóteses). Inspeção estática de componentes compartilhados, cinco cálculos WCAG de contraste de tokens, matriz Nielsen, 3 alternativas de navegação, contrato de componentes e plano visual/nativo. Sem execução ou inspeção visual independente; nenhuma alteração funcional.
- Próximo 5C: posicionamento, ativação, retenção, psicologia comportamental, monetização e Plus. Depois lote 6 adversarial e consolidação. Inventário e cobertura/testes continuam pendentes.


## Checkpoint — lote 5C (2026-11-24)
- Publicado [05C — Posicionamento, Retenção e Monetização](monetization/05C-posicionamento-retencao-monetizacao.md): IA-098 a IA-106, 9 registros adicionais, total 106 IDs (não bugs distintos). IA-098 P0 condicional assinatura/trial, preço/CTA/entitlement, onboarding e analytics; benchmark de preços Brasil e RevenueCat 2026, plano Free/Plus, hipóteses Casa, 8 experimentos, instrumentação, unit economics ilustrativo e plano 90 dias. Sem métricas reais/ASC/RC dashboard ou execução; nenhuma alteração funcional.
- Próximo lote 6: consolidação e adversarial, cruzar auditoria Claude, dedupe, roadmap, critérios iOS, matriz de cobertura e plano de validação executável. Não declarar auditoria integral concluída sem evidência de execução, inventário e estados.


## Checkpoint — lote 6 (2026-11-24)
- Consolidação documental concluída: [FINDINGS](FINDINGS.md) (106 IA + 44 F, 150 referências, 15 frentes, sem IDs omitidos), [COVERAGE](COVERAGE.md) (160 linhas importadas, não certificadas), [ROADMAP](ROADMAP.md), [PRE-LAUNCH](PRE-LAUNCH.md) (10 gates G0–G9, todos pendentes), [FINAL-REPORT](FINAL-REPORT.md) (revisão das 12 propostas Claude e autocrítica). Comparação antes do lote confirmou main idêntica à base e 13 docs sem código. Nenhum app/backend executado, nenhuma alteração funcional. NO-GO até testes/gates. Próxima fase: validação executável independente, não declaração de auditoria integral concluída; implementar somente após aprovação separada. Não presumir acesso a Codex/iOS/ASC/staging.


## Checkpoint — validação isolada (2026-11-24)
- [VALIDATION-RESULTS.md](VALIDATION-RESULTS.md): código original extraído e executado em JS com anotações TS/imports/exports retirados e dependências simuladas. IA-078/079/080/081 e IA-039 reproduzidos, controle positivo passou; IA-098 confirmou apenas predicado de oferta, compra/elegibilidade real pendentes. Primeiro ensaio bloqueado por TextEncoder; repetido com fixture ASCII e encoder equivalente restrito. Não é Jest/RN/backend real; nenhum gate integral certificado.
- [CODEX-HANDOFF.md](CODEX-HANDOFF.md): roteiro de validação com comandos reais do package.json, precaução com build:web e envio Sentry, 12 casos V01–V12, inventário, gates e saídas exigidas. Aguardando execução em ambiente com checkout, dependências e testes; nenhuma sessão Codex iniciada por ChatGPT e nenhuma alteração funcional. Main preservada.


## Checkpoint — revisão da validação Codex (2026-11-24)
- [CODEX-REVIEW](CODEX-REVIEW.md): conferida branch audit/independent-validation (main idêntica, alterações documentais/testes isolados); 936 baseline, 10 regressões, IA-065 refutado, 67 rotas/93 janelas reconciliadas, NO-GO. Backend candidato localizado em casa-em-dia, equivalência não verificada. Recomendar primeiro hotfix IA-001/F-001 em PR pequeno após autorização, sem merge/deploy; R0/R1 backend em paralelo, depois R2. Nenhuma alteração funcional nesta revisão.
