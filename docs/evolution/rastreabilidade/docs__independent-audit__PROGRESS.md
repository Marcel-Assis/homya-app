# Rastro de `audit/operacao-ci-cd:docs/independent-audit/PROGRESS.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data: 2026-11-24. Base app: 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática; não houve build, execução, alteração de app ou… | sem proposta: cabeçalho (data/base do documento) |
| 6 | tabela | ¦ IA-001 ¦ P0 ¦ Confirmado no código; F-001 ¦ src/components/compras/Item.tsx: grupo renderiza quando lojas.length OU dados.idas.length e… | EVO-IA-001 |
| 7 | tabela | ¦ IA-002 ¦ P0 ¦ Confirmada lacuna estática; F-002 ¦ src/dados/entrar.ts: resetPasswordForEmail aponta à raiz; src/dados/sessao.tsx não… | EVO-IA-002 |
| 8 | tabela | ¦ IA-003 ¦ P0 condicional ¦ Confirmada inconsistência documental; F-003 ¦ lojas/ficha.md anuncia ausência de SDK e Anotar, embora app.json… | EVO-IA-003 |
| 9 | tabela | ¦ IA-004 ¦ P1 ¦ Confirmado texto; F-007 ¦ src/dados/regras/planos.ts promete aviso 2 dias antes, cancelamento web, trial universal; validar… | EVO-IA-004 |
| 10 | tabela | ¦ IA-005 ¦ P0 se ausência confirmada ¦ Novo: risco de revogação Sign in with Apple ¦ src/dados/entrar.ts usa identityToken;… | EVO-IA-005 |
| 11 | tabela | ¦ IA-006 ¦ P1 ¦ Novo: exclusão parcial possível ¦ Mesmo endpoint sai de cada casa sequencialmente, retorna 500 após falha, e não verifica… | EVO-IA-006 |
| 12 | tabela | ¦ IA-007 ¦ P1 (P0 se não conforme) ¦ Novo: privacidade dos SDKs / publicidade ¦ src/components/AnuncioNativo.tsx usa… | EVO-IA-007 |
| 13 | tabela | ¦ IA-008 ¦ P1 ¦ Novo: mensagem de compra pode ser falsa em erro ambíguo ¦ src/dados/loja.ts captura erro não cancelado com 'Nada foi… | EVO-IA-008 |
| 15 | item | - https://github.com/Marcel-Assis/homya-app/tree/35ebd247863ca21dfb2acd26e37479aede6a43ea | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 16 | item | - https://github.com/Marcel-Assis/casa-em-dia/blob/main/supabase/functions/account/index.ts | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 17 | item | - https://developer.apple.com/app-store/review/guidelines/ (2.1, 2.3, 3.1.2, 4.8, 5.1.1, 5.1.2, 5.1.3) | EVO-PROGRESS-001 |
| 18 | item | - https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple | EVO-PROGRESS-002 |
| 19 | item | - https://developer.apple.com/support/third-party-SDK-requirements/ | EVO-PROGRESS-003 |
| 20 | item | - https://developer.apple.com/app-store/app-privacy-details/ | EVO-PROGRESS-004 |
| 21 | item | - https://developer.apple.com/app-store/user-privacy-and-data-use/ | EVO-PROGRESS-005 |
| 22 | item | - https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/ | EVO-PROGRESS-006 |
| 24 | item | - Validar release candidate iOS em TestFlight, não só Expo web. Conta teste autorizada; autenticação Apple/Google/email, reset, reentrada,… | EVO-PROGRESS-007 |
| 25 | item | - StoreKit/RevenueCat sandbox: oferta/eligibilidade real, compra, pending, cancelar, restore, expirar, troca de conta, entitlement backend… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 26 | item | - Conferir App Privacy, política, suporte, privacidade saúde/finanças, exclusão/retencão, manifesto e SDKs no build. Se anúncios não forem… | EVO-PROGRESS-008 |
| 27 | item | - Conta demo com dados sintéticos, acesso a todos os fluxos para revisão, nota de IAP, links funcionais e QR de exemplo se necessário. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 28 | item | - Android separado; não trava submissão iOS por si só. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | paragrafo | Auditoria anterior reportou 67 rotas, 93 janelas, 53 rotas completas web, 37 janelas completas web, 67 itens parciais, 3 bloqueados e zero… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 34 | item | - Publicado: [Compras, Dieta e Dinheiro](modules/01-compras-dieta-dinheiro.md), matriz de capacidades, IA-009 a IA-015, contratos de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 35 | item | - IA-009, IA-012 e IA-015 exigem correção/validação antes do lançamento; IA-010/011/014 exigem dados e rotulagem confiáveis; IA-013 refina… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 36 | item | - Lote 1A parcial: código de rotas e regras selecionadas, sem teste visual/funcional, sem validação iOS, sem uso de concorrentes ou dados… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 40 | item | - Publicado [01B — cobertura e integridade](modules/01B-cobertura-integridade.md). IA-016 a IA-022: 7 novos registros (IA-018 extensão de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 44 | item | - Publicado [02A — Tarefas, Projetos, Agenda, Rotina e Casa](modules/02A-tarefas-projetos-agenda-rotina-casa.md): IA-023 a IA-030, 8… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 45 | item | - Próxima passagem 2B: aprofundar Hoje, turnos/rotina/links, cômodos, mural, convites, perfis, faxina, gamificação e formulários; manter… | EVO-PROGRESS-009 |
| 49 | item | - Publicado [02B — Hoje, Rotina, Notificações e Casa](modules/02B-hoje-rotina-casa.md): IA-031 a IA-038, 8 novos registros, total 38 IDs… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 50 | item | - Próximo lote 3A: hábitos, treino, corrida, saúde, estudos e leitura; manter validação e inventário pendentes de todos os lotes.… | EVO-PROGRESS-010 |
| 54 | item | - Publicado [03A — Hábitos, Treino, Corrida, Estudos e Leitura](modules/03A-habitos-treino-corrida-estudos-leitura.md): IA-039 a IA-047, 9… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 55 | item | - Próximo lote 3B: saúde, sono, água, peso, ciclo, humor, jejum, respiração, luta, parar de e remédios, privacidade/alertas, estados… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 59 | item | - Publicado [03B — Saúde, Sono e Medicamentos](modules/03B-saude-sono-medicamentos.md): IA-048 a IA-057, 10 novos registros, total 57 IDs… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 63 | item | - Publicado [04A — Veículos, filmes, notas, metas e ajustes](modules/04A-veiculos-filmes-notas-metas-ajustes.md): IA-058 a IA-067, 10… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 64 | item | - Próximo 4B: perfil, configuração, casas, mensagens/ajuda, gamificação e personalização; depois integrações transversais, UX/UI, retenção,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 68 | item | - Publicado [04B — Gamificação, Personalização e Conta](modules/04B-gamificacao-personalizacao-conta.md): IA-068 a IA-076, 9 novos… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 69 | item | - Próximo 5A: integrações transversais, modelo de dados, fila/sync, permissões, inventário e plano de cobertura/testes; depois UX/UI,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 73 | item | - Publicado [05A — Integrações, arquitetura e sync](integrations/05A-integracoes-arquitetura-sync.md): IA-077 a IA-086 (10 registros, total… | EVO-PROGRESS-011 |
| 74 | item | - Próximo 5B: UX/UI, design system, acessibilidade, navegação, estados e jornadas. Depois retenção, monetização, consolidação adversarial.… | EVO-PROGRESS-012 |
| 78 | item | - Publicado [05B — UX, Design System e Acessibilidade](ux-ui/05B-ux-design-system-acessibilidade.md): IA-087 a IA-097, 11 registros, total… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 79 | item | - Próximo 5C: posicionamento, ativação, retenção, psicologia comportamental, monetização e Plus. Depois lote 6 adversarial e consolidação.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 83 | item | - Publicado [05C — Posicionamento, Retenção e Monetização](monetization/05C-posicionamento-retencao-monetizacao.md): IA-098 a IA-106, 9… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 84 | item | - Próximo lote 6: consolidação e adversarial, cruzar auditoria Claude, dedupe, roadmap, critérios iOS, matriz de cobertura e plano de… | EVO-PROGRESS-013 |
| 88 | item | - Consolidação documental concluída: [FINDINGS](FINDINGS.md) (106 IA + 44 F, 150 referências, 15 frentes, sem IDs omitidos),… | EVO-PROGRESS-014 |
| 92 | item | - [VALIDATION-RESULTS.md](VALIDATION-RESULTS.md): código original extraído e executado em JS com anotações TS/imports/exports retirados e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 93 | item | - [CODEX-HANDOFF.md](CODEX-HANDOFF.md): roteiro de validação com comandos reais do package.json, precaução com build:web e envio Sentry, 12… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 97 | item | - [CODEX-REVIEW](CODEX-REVIEW.md): conferida branch audit/independent-validation (main idêntica, alterações documentais/testes isolados);… | EVO-PROGRESS-015 |
