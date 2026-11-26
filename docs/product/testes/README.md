# Revisão semântica de testes — índice de trabalho

Complemento ao [protocolo de testes por impacto](../testes-por-impacto.md). O catálogo gerado por `npm run test:catalog` localiza suítes e declarações; esta revisão explica as asserções reais, cenários de uso e limites. Não confundir título, cobertura estática, teste executado e segurança comprovada. Carregar somente o lote pertinente à mudança. Se o blob da fonte mudar, conferir a descrição antes de utilizá-la. Não usar ausência de documentação como justificativa para dispensar testes.

## Estado da revisão

| Lote | Documento | Suítes | Casos expandidos | Estado |
|---|---|---:|---:|---|
| 01 | [Identidade, integridade e finanças](01-identidade-integridade-financas.md) | 12 | 86 | Asserções lidas |
| Demais | Pendente (por risco e módulo) | 104 | — | Não revisado |

Base 0d76b77: 116 suítes descobertas e 986 casos executáveis/reportados pelo Jest (985 aprovados e 1 TODO). 86 casos descritos neste lote; os 900 restantes são diferença nominal da base, incluindo TODO, não contagem estática de declarações. O denominador muda quando a suíte evoluir. Não duplicar suites em vários lotes; registrar integrações por referência. pgTAP, web, importação Python e testes node do classificador são trilhas distintas, fora do denominador Jest.

## Provas de roteamento do CI (26/11/2026)

| PR | SHA | Modo | Resultado |
|---|---|---|---|
| [234](https://github.com/Marcel-Assis/homya-app/pull/234) | 0d76b77 | Completo | Documentação e Testes verdes; 116/116 suítes; 985 aprovados, 1 TODO, zero falhas. Jest 69,746 s. |
| [235](https://github.com/Marcel-Assis/homya-app/pull/235) | 6a91a505 | Documental | Documentação e gate Testes verdes; regressão e seletivos dispensados. |
| [236](https://github.com/Marcel-Assis/homya-app/pull/236) | d9708d7 | Seletivo | Documentação, job seletivo e gate verdes; regressão dispensada; tipos 15,1 s, lint 5,8 s, Jest 6/6 em 3,6 s, docs:check 2,6 s. |

Prova #236 altera apenas teste de data inválida, não fonte do app. Redução de tempo de Jest ~94,84% neste caso; não equivale à redução de minutos de todo o pipeline. PRs de prova não integram o produto. O resultado da regressão refere-se ao SHA de referência; novos commits precisam de nova validação. A proteção efetiva da main ainda não foi conferida pelo conector. Não reduzir gates finais nesta fase.

## Regras para continuar

Priorizar segurança, direitos, fila, finanças, integrações e navegação; ler fonte integral e fixtures necessárias, registrar caso a caso e blob. Se o nome contradiz a asserção, explicar. Manter riscos sem cobertura e testes necessários por contrato, sem afirmar implementação inexistente. Para parametrizados, distinguir matriz estática e casos expandidos. Registrar alterações reais da fonte antes de reusar o documento. Não inventar contagem de testes executados. Nenhuma decisão de merge, reclassificação automática ou mudança de comportamento nesta revisão.
