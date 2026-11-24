# Rastro de `audit/independent-validation:docs/independent-audit/RELEASE-GATES.md`

Autor: Codex (validação executável). Branches que têm o arquivo: audit/independent-validation.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | Base `35ebd247863ca21dfb2acd26e37479aede6a43ea`. **Parecer NO-GO.** Há regressões reproduzidas e lacunas nos gates de autorização,… | sem proposta: cabeçalho (data/base do documento) |
| 7 | tabela | ¦ G0 · Reprodutibilidade ¦ BLOCKED ¦ Tipos, lint, Jest e build web passaram. Faltam build iOS fixado e backend equivalente com migrations,… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 8 | tabela | ¦ G1 · Estabilidade e auth ¦ FAIL ¦ V07 reproduziu IA-001/F-001. V08 registrou lacuna IA-002/F-002. Reexecutar caso de compra e recovery… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 9 | tabela | ¦ G2 · Isolamento ¦ BLOCKED ¦ V02 falha no cliente e não atende o teste de privacidade. Falta backend isolado para matriz por papel,… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 10 | tabela | ¦ G3 · Sincronização ¦ FAIL ¦ V01–V04 demonstraram perda, contaminação de estado entre sessões, recusa silenciosa e falha de armazenamento… | EVO-VRELEASEGAT-001 |
| 11 | tabela | ¦ G4 · Finanças e domínio ¦ FAIL ¦ IA-019 e IA-022 falharam com entradas sintéticas, e IA-009 teve desvio no consumidor. Faltam NFC-e de… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 12 | tabela | ¦ G5 · Saúde e histórico ¦ FAIL ¦ V05, V11 e controles confirmam descarte de metadados, troca de ID de horário e dia fora da repetição.… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 13 | tabela | ¦ G6 · Exclusão de conta ¦ BLOCKED ¦ Versão auditável do endpoint, Apple revoke, conta descartável, último responsável e comportamento após… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 14 | tabela | ¦ G7 · Compra e assinatura ¦ BLOCKED ¦ V06 confirma risco no texto de oferta; StoreKit/RevenueCat sandbox, storefront, preço elegível,… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 15 | tabela | ¦ G8 · UX e acessibilidade ¦ BLOCKED ¦ Smoke web, amostra visual e rolagem passaram no recorte. Fluxos críticos iOS com VoiceOver, texto… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 16 | tabela | ¦ G9 · Distribuição e operação ¦ BLOCKED ¦ Ficha versionada diverge da configuração do SDK. Faltam metadados do build submetível, tráfego e… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 18 | paragrafo | [Comandos e evidências](VALIDATION-RUN.md) · [Matriz de cobertura](COVERAGE-RESULTS.md) · [Resultados IA/F](FINDING-RESULTS.md). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 24 | tabela | ¦ R0 ¦ Fixtures, build identificado, backend descartável e CI ¦ Lacunas F-039, F-012 e G0. Acrescentar cenários sem rede, versão de banco e… | EVO-VRELEASEGAT-002 |
| 25 | tabela | ¦ R1, após R0 ¦ Identidade de sessão/cache e papéis ¦ IA-020/050/061/069/077/086 e F-023 seguem condicionais. Validar matriz A/B/C,… | EVO-VRELEASEGAT-003 |
| 26 | tabela | ¦ R2, após R1 ¦ Fila e persistência por operação/conta ¦ IA-078–081 reproduzidos. Fazer V01–V04 passarem, depois testar perda de resposta,… | EVO-VRELEASEGAT-004 |
| 27 | tabela | ¦ R3, após R0/R1 ¦ Recuperação e exclusão ¦ IA-002/F-002 parcial; IA-005/006 bloqueados. Casos de link, revogação Apple e exclusão… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 28 | tabela | ¦ R4, após R1/R2 ¦ Compras e finanças em PRs pequenos ¦ Primeiro IA-001/F-001, depois IA-009/019/022/083. Obter regressões que passem,… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 29 | tabela | ¦ R5, após R1/R2 ¦ Histórico e segurança de saúde ¦ IA-039/049/051 reproduzidos. Separar migração histórica, identidade do horário e… | EVO-VRELEASEGAT-005 |
| 30 | tabela | ¦ R6, após R0–R2 ¦ Oferta, ciclo de assinatura e ficha ¦ IA-003/004/098/099/101 e F-003/007. Separar promessa do paywall, lógica de… | EVO-VRELEASEGAT-006 |
| 31 | tabela | ¦ R7, após os casos relevantes de R0–R6 ¦ Acessibilidade, estados e navegação ¦ Duplicação IA-087/F-034 confirmada, crash web não… | EVO-VRELEASEGAT-007 |
| 32 | tabela | ¦ R8, após R1–R7 ¦ Revalidação no candidato de release ¦ Rodar G0–G9 com evidência por build, e decidir publicação por processo separado. ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 33 | tabela | ¦ R9–R14, conforme ROADMAP ¦ Evolução e ativação futura ¦ Benchmark, export completo, retenção, paridade e anúncios/moedas continuam… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 35 | paragrafo | Nenhuma correção funcional foi incluída nesta entrega. Uma regressão isolada sustenta o próximo caso de teste; cada gate exige evidência na… | sem proposta: contexto, evidência ou método (sem ação proposta) |
