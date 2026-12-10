# Roadmap

> Nada aqui está aprovado só por estar listado. O que o Gus aprovou vira `planejada` (com a fonte) em [docs/evolution](../evolution/README.md).
> A ordem de produto, UX e crescimento depois das lojas (iniciativas EST-nn, matriz e fases a partir do "dia L") está em [estrategia.md](estrategia.md#11-roadmap-integrado).

## Estabilização antes das lojas (proposta da auditoria independente, R0–R14)
| Pacote | Tipo | Assunto | Depende de |
|---|---|---|---|
| R0 | preparação | baseline real dos testes, fixtures, CI, ambiente backend descartável, logs | — |
| R1 | gate | isolamento de sessão, cache e autorização | R0 |
| R2 | gate | fila: in-flight, troca de conta, 409, retries (IA-078–081/085) | R0, R1 |
| R3 | gate | login, recuperação, exclusão, revogação da Apple | R0, R1 |
| R4 | gate | Compras e transações críticas (IA-001, 009, 010, 014–019, 022, 083, 084…) | R1, R2 |
| R5 | gate seletivo | saúde e histórico | R1, R2 |
| R6 | gate | assinatura e ficha das lojas (webhook do RevenueCat) | R0–R2 |
| R7 | gate seletivo | usabilidade crítica, avisos, acessibilidade | conforme caso |
| R8 | gate de release | suíte real, privacidade, testes iOS e backend, rollback | R1–R7 |
| R9–R10 | primeiras versões | histórico, exportar, rotina, agenda, notificações, veículos e filmes | R1–R7 |
| R11 | ativação e receita | métricas mínimas antes de lançar, limites do Grátis, ASO | R1, R2, R6 |
| R12–R13 | evolução | paridade com especialistas, navegação personalizável, captura universal | R9–R11 |
| R14 | gate futuro | anúncios, vídeo premiado e moedas: só com custo, consentimento e contratos | R6, R11 |

Fonte: `audit/independent-validation:docs/independent-audit/ROADMAP.md` (rastro em [docs/evolution/rastreabilidade](../evolution/rastreabilidade/README.md)).
O plano de modularização encaixa os passos M0–M7 nesses pacotes ([arquitetura/plano-modularizacao.md](arquitetura/plano-modularizacao.md)).

## Oportunidades por módulo
**523 oportunidades** em [docs/evolution/oportunidades/](../evolution/oportunidades/): 505 em análise, 15 planejadas, 2 em implementação, 1 rejeitada.
Ver por módulo: `npm run context -- dieta` (blocos 6 a 10: lacunas competitivas, melhorias, novas integrações, decisões e roadmap).
