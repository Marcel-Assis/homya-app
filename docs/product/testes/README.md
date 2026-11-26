# Revisão semântica de testes — índice de referência

Complemento ao [protocolo de testes por impacto](../testes-por-impacto.md). O catálogo gerado por `npm run test:catalog` localiza suítes e declarações; esta revisão explica as asserções reais, cenários de uso e limites. Não confundir título, cobertura estática, teste executado e segurança comprovada. Carregar somente o lote pertinente à mudança. Se o blob da fonte mudar, conferir a descrição antes de utilizá-la. Não usar ausência de documentação como justificativa para dispensar testes.

## Estado da revisão

| Lote | Documento | Suítes | Casos expandidos | Estado |
|---|---|---:|---:|---|
| 01 | [Identidade, integridade e finanças](01-identidade-integridade-financas.md) | 12 | 86 | Asserções lidas |
| 02 | [Casa, reconhecimento, benefícios e pedidos](02-casa-gamificacao-comercial.md) | 16 | 95 | Asserções lidas |
| 03 | [Organização, planejamento e Hoje](03-organizacao-planejamento-hoje.md) | 9 | 111 | Asserções lidas |
| 04 | [Compras, Dinheiro e Bolsos](04-compras-dinheiro-bolsos.md) | 11 | 168 | Asserções lidas |
| 05 | [Hábitos, saúde, captura e contratos transversais](05-habitos-saude-captura.md) | 27 | 154 | Asserções lidas |
| 06 | [Interface, Casa, Veículos e plataforma](06-interface-casa-veiculos.md) | 20 | 129 | Asserções lidas |
| 07 | [Integrações, ferramentas, conteúdos e plataforma](07-integracoes-ferramentas-plataforma.md) | 21 | 243 | Asserções lidas |
| **Total** | | **116** | **986** | **Revisão nominal completa** |

Base 0d76b77: 116 suítes descobertas e 986 casos executáveis/reportados pelo Jest (985 aprovados e 1 TODO). Os sete lotes descrevem 986 casos identificados por leitura e expansão de parâmetros, dos quais 985 ativos e 1 TODO em ligacoes.test.tsx sem asserções. A soma coincide com a execução de referência, não constitui nova execução nem confirmação individual dos resultados por suíte. O denominador muda quando a suíte evoluir. Não duplicar suites em vários lotes; registrar integrações por referência. pgTAP, web, importação Python e testes node do classificador são trilhas distintas, fora do denominador Jest.

## Provas de roteamento do CI (26/11/2026)

| PR | SHA | Modo | Resultado |
|---|---|---|---|
| [234](https://github.com/Marcel-Assis/homya-app/pull/234) | 0d76b77 | Completo | Documentação e Testes verdes; 116/116 suítes; 985 aprovados, 1 TODO, zero falhas. Jest 69,746 s. |
| [235](https://github.com/Marcel-Assis/homya-app/pull/235) | 6a91a505 | Documental | Documentação e gate Testes verdes; regressão e seletivos dispensados. |
| [236](https://github.com/Marcel-Assis/homya-app/pull/236) | d9708d7 | Seletivo | Documentação, job seletivo e gate verdes; regressão dispensada; tipos 15,1 s, lint 5,8 s, Jest 6/6 em 3,6 s, docs:check 2,6 s. |

Prova #236 altera apenas teste de data inválida, não fonte do app. Redução de tempo de Jest ~94,84% neste caso; não equivale à redução de minutos de todo o pipeline. PRs de prova não integram o produto. O resultado da regressão refere-se ao SHA de referência; novos commits precisam de nova validação. A proteção efetiva da main ainda não foi conferida pelo conector. Não reduzir gates finais nesta fase.

## Correções de interpretação que afetam a seleção

- `em-dia.test.ts`: ritmo de hábitos pessoais; `casa.test.ts` e `pontos-pwa.test.ts`: indicadores domésticos. Não selecionar apenas por texto semelhante.
- `loja.test.ts`: oferta, fallback de preço e interpretação de entitlement no cliente; `revenuecat.test.ts`: regras puras de webhook. Mudança no contrato comercial exige ambas, mais regressão e validação do backend/lojas conforme aplicável.
- `moedas.test.ts`, `beneficios.test.ts`, `premios.test.ts`: regras/fixtures de apresentação. Não substituem testes de saldo real, autorização administrativa, estoque, resgate ou rewarded.
- `pedidos.test.ts` agrega módulos distintos e lê regras cuja mudança pode ter efeito indireto no sino e Hoje. Incluir ao mudar origem, visibilidade, ordenação ou contagem de pedidos; o seletor atual não certifica esses efeitos dinâmicos.
- `pontos-pwa.test.ts` expande 13 casos, incluindo cinco por laços; não usar a contagem estática de oito como total executável. A revisão registra a diferença sem alterar fixtures.

- `tarefas.test.ts`, `hoje.test.ts`, `amanha.test.ts`, `agenda-habito.test.ts`, `projetos.test.ts` e `dia-escolhido.test.ts`: contratos de recorrência, vínculo, projeção e contagem interdependentes. Títulos normalizados em fixtures não comprovam identidade estável; projeção não cria ocorrência nem comprova execução. Para alterar recorrência, conclusão, autorização ou identidade, manter regressão completa e verificar RPC/banco quando aplicável.
- `rotina.test.ts`: antes da vigência da escala retorna null, apesar do título sugerir extrapolação; troca de dia local não comprova acordo entre moradores. `rotinaFoco.test.ts` cobre passo a passo e modo mínimo, não conclusão histórica nem cronômetro em segundo plano.
- `dia-escolhido.test.ts` inclui regras de orçamento e data de gasto; não limitar a seleção a calendário. `hoje.test.ts` e `resumo-hoje.test.ts` agregam múltiplas origens, portanto testar também quando alterar contratos dessas origens, sem inferir autorização de backend.

- `compras.test.ts`: 44 declarações reais versus 50 no índice; investigar função auxiliar local it que pode ser confundida com teste. `dinheiro-pwa.test.ts` 36 casos, `dinheiro-gasto.test.ts` 31 e `paginas-dinheiro.test.ts` 12 pela expansão; não usar contagem de declarações para medir cobertura executada.
- Preço visto, último preço pago, estimativa, obrigação e pagamento efetivo são estados distintos. Alterar compra/gasto exige considerar bolsos, totais, plano, extrato, Hoje e dieta quando afetados; consentimento `share_prices` requer precos-perguntar e banco aplicável. Ausência de cotação não significa obrigação zero; conciliação manual não é integração bancária.
- `paginas-dinheiro.test.ts`: há caso que pode retornar sem asserções se a fixture perder categorias; candidato a fortalecer no refinamento. Vínculos de gasto por atributos e IDs determinísticos de nota não provam idempotência concorrente.

- `leitura.test.ts` é sincronização (partes, eco e revisões), `estante.test.ts` é leitura de livros, `revisao.test.ts` é revisão financeira, `pausa.test.ts` é pausa doméstica e `passo.test.ts` é onboarding. Selecionar pelo contrato real, não pelo nome.
- `habitos-pwa.test.ts`: 22 casos expandidos (11 progresso, 10 desempenho, um perfil); `cor-do-habito.test.ts`: 4 incluindo claro/escuro. A fixture clínica/financeira ou o teste de contraste não constitui orientação médica, regra comercial nova ou certificação de acessibilidade.
- Captura de texto e integração hábitos/tarefas são regras candidatas em memória; mudança no contrato deve cobrir destinos, confirmação, privacidade, limites, fila e banco quando aplicável. `remedios.test.ts` protege agenda e dose digitada, não prescrição, administração ou entrega real de alarmes.

- `analises-real.test.ts` protege saídas registradas versus previsão; `curadoria-hoje.test.ts` testa aviso de boas-vindas, não os CSVs da curadoria; `paginaDaNota.test.ts` é NFC-e, não anotação pessoal. `ligacoes.test.tsx` cobre integrações de cliente com banco simulado (19 ativos e 1 TODO), não RLS ou transações PostgreSQL. Manter regressão e banco quando aplicável.
- Matrizes confirmadas: casa-pwa 16, criar-secao 20, contexto 29, paginaDaNota 5, tokens 93, widgets 11. O catálogo estático não deve atribuir contagem executável às declarações; distinguir testes, describe, helpers, expansões e TODO.
- Testes de máscara, navegação, tokens, widgets e preferências não substituem verificação em dispositivo/navegador, autorização ou conformidade integral. Telemetria e exportação exigem atenção à privacidade.

## Trilhas complementares

Consulte [Trilhas de verificação fora do Jest](fora-do-jest.md) para comandos, limites, critérios de uso e grupos de dependências indiretas. O catálogo semântico automatizado consulta os lotes Markdown e compara hashes e relatório Jest; a execução do novo fluxo ainda deve ser validada no SHA final.

## Próximas etapas da infraestrutura

Revisão semântica nominal Jest concluída. Ainda pendentes: comprovar reconciliação e hashes no CI, validar os complementos conservadores e fallback por arquivo, provar alterações localizadas em fonte, implementar validador da curadoria, inventariar individualmente os testes SQL/Python e conferir gates e proteção da main. Não reduzir regressão final nesta fase. O TODO permanece explicitamente pendente; não convertê-lo em aprovação nem presumir ausência do recurso sem conferir código atual.

## Regras para continuar

Priorizar segurança, direitos, fila, finanças, integrações e navegação; ler fonte integral e fixtures necessárias, registrar caso a caso e blob. Se o nome contradiz a asserção, explicar. Manter riscos sem cobertura e testes necessários por contrato, sem afirmar implementação inexistente. Para parametrizados, distinguir matriz estática e casos expandidos. Registrar alterações reais da fonte antes de reusar o documento. Não inventar contagem de testes executados. Nenhuma decisão de merge, reclassificação automática ou mudança de comportamento nesta revisão.
