# Gates de liberação iOS

Base `35ebd247863ca21dfb2acd26e37479aede6a43ea`. **Parecer NO-GO.** Há regressões reproduzidas e lacunas nos gates de autorização, dispositivos e serviços. O checklist [PRE-LAUNCH](PRE-LAUNCH.md) define a aceitação. A coluna de resultado indica o estado do gate completo.

| Gate | Resultado | Motivo e requisito de fechamento |
|---|---|---|
| G0 · Reprodutibilidade | BLOCKED | Tipos, lint, Jest e build web passaram. Faltam build iOS fixado e backend equivalente com migrations, versão e fixtures. F-039 retém seis templates fora do smoke. |
| G1 · Estabilidade e auth | FAIL | V07 reproduziu IA-001/F-001. V08 registrou lacuna IA-002/F-002. Reexecutar caso de compra e recovery completo, inclusive links expirados/reutilizados e deep links em iOS. |
| G2 · Isolamento | BLOCKED | V02 falha no cliente e não atende o teste de privacidade. Falta backend isolado para matriz por papel, conta/casa, cache, requisição atrasada e autorização em CRUD, RPC, Storage e Realtime. |
| G3 · Sincronização | FAIL | V01–V04 demonstraram perda, contaminação de estado entre sessões, recusa silenciosa e falha de armazenamento mascarada. IA-083 tem duas operações separadas. Validar retries e idempotência com commit real descartável. |
| G4 · Finanças e domínio | FAIL | IA-019 e IA-022 falharam com entradas sintéticas, e IA-009 teve desvio no consumidor. Faltam NFC-e de teste, undo, duas contas, valores e alertas por bolso e falhas persistentes. |
| G5 · Saúde e histórico | FAIL | V05, V11 e controles confirmam descarte de metadados, troca de ID de horário e dia fora da repetição. Revisão clínica, histórico durável, alertas e estados de privacidade pendentes. |
| G6 · Exclusão de conta | BLOCKED | Versão auditável do endpoint, Apple revoke, conta descartável, último responsável e comportamento após falhas ausentes. |
| G7 · Compra e assinatura | BLOCKED | V06 confirma risco no texto de oferta; StoreKit/RevenueCat sandbox, storefront, preço elegível, restore, atraso de webhook e troca de conta pendentes. |
| G8 · UX e acessibilidade | BLOCKED | Smoke web, amostra visual e rolagem passaram no recorte. Fluxos críticos iOS com VoiceOver, texto máximo, teclado, safe area, Reduce Motion e alertas pendentes. |
| G9 · Distribuição e operação | BLOCKED | Ficha versionada diverge da configuração do SDK. Faltam metadados do build submetível, tráfego e telemetria em ambiente de teste, App Privacy, ficha real, suporte/rollback e conta de review. |

[Comandos e evidências](VALIDATION-RUN.md) · [Matriz de cobertura](COVERAGE-RESULTS.md) · [Resultados IA/F](FINDING-RESULTS.md).

## PRs sugeridos, na ordem das dependências

| Ordem | Proposta | Evidência de partida e aceite |
|---|---|---|
| R0 | Fixtures, build identificado, backend descartável e CI | Lacunas F-039, F-012 e G0. Acrescentar cenários sem rede, versão de banco e logs sanitizados. |
| R1, após R0 | Identidade de sessão/cache e papéis | IA-020/050/061/069/077/086 e F-023 seguem condicionais. Validar matriz A/B/C, dependente e revogado antes de concluir impacto. |
| R2, após R1 | Fila e persistência por operação/conta | IA-078–081 reproduzidos. Fazer V01–V04 passarem, depois testar perda de resposta, recuperação, reentrada, conflito e idempotência. |
| R3, após R0/R1 | Recuperação e exclusão | IA-002/F-002 parcial; IA-005/006 bloqueados. Casos de link, revogação Apple e exclusão idempotente em conta de teste. |
| R4, após R1/R2 | Compras e finanças em PRs pequenos | Primeiro IA-001/F-001, depois IA-009/019/022/083. Obter regressões que passem, confirmação com origem/total corretos e atomicidade documentada. |
| R5, após R1/R2 | Histórico e segurança de saúde | IA-039/049/051 reproduzidos. Separar migração histórica, identidade do horário e validade da regra. Revisar IA-048 com responsável clínico. |
| R6, após R0–R2 | Oferta, ciclo de assinatura e ficha | IA-003/004/098/099/101 e F-003/007. Separar promessa do paywall, lógica de entitlements e ficha, com sandbox e sem cobrança real. |
| R7, após os casos relevantes de R0–R6 | Acessibilidade, estados e navegação | Duplicação IA-087/F-034 confirmada, crash web não reproduzido. Priorizar comportamento medido e evidência iOS. Não incluir IA-065 como correção confirmada. |
| R8, após R1–R7 | Revalidação no candidato de release | Rodar G0–G9 com evidência por build, e decidir publicação por processo separado. |
| R9–R14, conforme ROADMAP | Evolução e ativação futura | Benchmark, export completo, retenção, paridade e anúncios/moedas continuam hipóteses ou trabalho futuro. IA-072 não está isolado só porque a entrada de perfil está oculta. |

Nenhuma correção funcional foi incluída nesta entrega. Uma regressão isolada sustenta o próximo caso de teste; cada gate exige evidência na versão candidata e nos serviços de teste correspondentes.
