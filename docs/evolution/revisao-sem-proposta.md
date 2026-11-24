# Revisão dos trechos "sem proposta" (segunda passada)

Gerado por `python3 scripts/contexto/importacao/auditorias.py --revisar-sem-proposta` (fontes fixas em [importacao/fontes.lock.yaml](importacao/fontes.lock.yaml)).
Dos 1119 trechos classificados como "contexto, evidência ou método" na primeira passada (por verbo de ação),
**59** têm um marcador de proposta ou lacuna implícita (dever, falta, risco, pendente, sem teste…) e precisam de revisão humana.
Estado de cada um (decidido em docs/evolution/importacao/revisao-sem-proposta.yaml): **nova** (virou oportunidade `EVO-M-nnn`, com a fonte), **coberto** (diga qual ID), **lacuna** (registrada em docs/controle/GAPS.md), **contexto** ou **pendente**.
Os outros trechos não têm marcador; a classificação deles continua lexical (lacuna D5 em docs/controle/GAPS.md).

Revisão (Claude (thread da documentação), 24/11/2026, lendo cada trecho inteiro na fonte fixa; conferência humana pendente): 35 coberto, 21 contexto, 1 lacuna, 2 nova.

## `audit/independent-validation:docs/independent-audit/VALIDATION-RUN.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 68 | - F-039 foi confirmado na configuração do smoke. F-012 e F-023 exigem telemetria de teste e inspeção do backend fixado. A existência de código cliente ou ausência de eventos nesta execução isolada não comprova falha em produção. | coberto: F-039, F-012, F-023 |

## `audit/operacao-ci-cd:docs/independent-audit/BACKEND-R0-R1.md` (2)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 17 | ¦ Compras e finanças ¦ Ausência de `store_prices` (v168), `pockets` (v174), `purchases.private` e `pocket` em compras, contas, gastos e entradas extras (v172). `finish_purchase` coincide nos cinco nomes de argumentos, mas o retorno atual referencia campos que faltam na tabela histórica. Reproduzir com as políticas atualizadas. ¦ | coberto: EVO-ROAD-R0 (divergência de schema; lacuna G2) |
| 22 | A lista descreve diferenças entre duas referências versionadas. Ainda faltam o histórico posterior à v165, a proveniência das alterações manuais e um inventário do schema aprovado pelo titular. A numeração citada no app não estabelece que toda versão intermediária existe ou foi implantada. [Documentação do app] (https://github.com/Marcel-Assis/homya-app/blob/35ebd247863ca21dfb2acd26e37479aede6a43ea/LEIA-ME.md) | coberto: EVO-ROAD-R0 (histórico depois da v165 e proveniência; lacuna G2) |

## `audit/operacao-ci-cd:docs/independent-audit/CODEX-HANDOFF.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 35 | Ao concluir a bateria viável, registrar checkpoint verificável e próximos testes, não declare auditoria integral concluída. Aguardar autorização separada para alterar código funcional. Não pedir confirmação entre testes seguros do mesmo escopo; parar apenas para ação que exige acesso/autorizações ou risco de produção. | contexto (instrução de processo para o Codex) |

## `audit/operacao-ci-cd:docs/independent-audit/CODEX-REVIEW.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 4 | 111 suítes baseline, 936 passaram, 1 TODO; tipos/lint/export web OK. 75 endereços em 2 temas (150 visitas), 61/67 templates, sem assert de conteúdo de toda rota. 67 rotas e 93 janelas reconciliadas, mais candidatas JX001–011. 19 testes explícitos de auditoria: 10 falhas (IA-001/019/022/039/049/051/078/079/080/081), 9 controles/caracterizações passam; IA-001 também reproduzido no Chromium. IA-065 refutado no fluxo atual por ctxDe, retirar correção. IA-009/083 caracterização parcial, IA-098 predicado, IA-048 UI explicita estimativa; IA-087 duplicação sem crash medido; IA-072 deep link redirecionado na fixture web, gate nativo/servidor ainda pendente. Nenhuma exposição real, incidência em produção ou exclusão no banco demonstrada. NO-GO; G1/G3/G4/G5 FAIL, G0/G2/G6/G7/G8/G9 BLOCKED. Evidências em https://github.com/Marcel-Assis/homya-app/tree/audit/independent-validation/docs/independent-audit. | coberto: IA-001, IA-019, IA-022, IA-039, IA-049, IA-051, IA-078, IA-079, IA-080, IA-081 (resultado de testes dos IDs) |

## `audit/operacao-ci-cd:docs/independent-audit/COVERAGE.md` (5)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 16 | Legenda: completo/parcial/bloqueado é status original Claude, não endosso. Todas as linhas têm status independente "não certificado": testes web, visual, iOS e RLS aplicável PENDENTES. Código independente: consultar referência e trechos; não contar mera menção como inspeção. | contexto (legenda de método) |
| 104 | ¦ J019 ¦ JanelaCodigo ¦ `src/components/compras/CodigoDeBarras.tsx:16` ¦ código ¦ Bloqueado ¦ [01] (modules/01-compras-dieta-dinheiro.md), [01B] (modules/01B-cobertura-integridade.md) ¦ Não certificado ¦ | coberto: EVO-ROAD-R8 (teste no aparelho; lacuna G4) |
| 135 | ¦ J050 ¦ JanelaNota ¦ `src/components/compras/NotaFiscal.tsx:26` ¦ código ¦ Bloqueado ¦ [01] (modules/01-compras-dieta-dinheiro.md), [01B] (modules/01B-cobertura-integridade.md) ¦ Não certificado ¦ | coberto: EVO-ROAD-R8 (teste no aparelho; lacuna G4) |
| 142 | ¦ J057 ¦ JanelaPlanos ¦ `src/components/eu/Planos.tsx:22` ¦ código ¦ Bloqueado ¦ — ¦ Não certificado ¦ | coberto: EVO-ROAD-R8 (compra real nas lojas; lacuna G4) |
| 185 | 5. Só calcular percentuais por método a partir do manifesto reconciliado e denominador de estados aplicáveis; só certificar um item quando todos os estados e métodos exigidos passam ou N/A justificado. Falta de acesso não é aprovação. | contexto (regra de certificação da auditoria) |

## `audit/operacao-ci-cd:docs/independent-audit/FINDINGS.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 610 | Para cada ID: reproduzido/refutado/mitigado por flag/corrigido/aceito com justificativa; evidência na base e no commit corrigido, teste positivo/negativo, riscos restantes, responsável. Sem exceção de privacidade, perda de dado, cobrança enganosa ou falha crítica de saúde confirmada. Nenhuma frente equivale a cobertura integral. | contexto (critério para fechar cada ID) |

## `audit/operacao-ci-cd:docs/independent-audit/MASTER-SPEC.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 17 | Este ambiente lê GitHub e pesquisa web; não executa o app nativo, não tem App Store Connect/TestFlight verificados e não valida diretamente deploy do backend. Codex/ambiente de testes pode produzir evidências em branch, sem dados reais. Não declarar auditoria completa por produzir relatório. | contexto (limite do ambiente da auditoria) |

## `audit/operacao-ci-cd:docs/independent-audit/PRE-LAUNCH.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 17 | - IA-001/002 P0 estáticos e IA-003/005/020/035/050/061/077/098 condicionais (10 IDs originalmente P0 ou condicionais). Condicional não é prova de vazamento/rejeição/compra errada. Confirmar ou refutar em ambiente adequado. IA-007/069/078/086 podem subir de gravidade se exposição ou sessão cruzada confirmada. P1 com perda de registros, erros financeiros, saúde, acesso ou cobrança não pode ser relegado automaticamente. | coberto: IA-001, IA-002, IA-003, IA-005, IA-020, IA-035, IA-050, IA-061, IA-077, IA-098 |

## `audit/operacao-ci-cd:docs/independent-audit/PROGRESS.md` (4)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 30 | Auditoria anterior reportou 67 rotas, 93 janelas, 53 rotas completas web, 37 janelas completas web, 67 itens parciais, 3 bloqueados e zero teste nativo. Referência: docs/audit/COVERAGE.md na branch claude/project-thread-jxnte6. Estes números NÃO são cobertura independente. Denominador independente pendente de reconciliação da árvore; não atribuir percentual. Neste lote: revisão estática de autenticação, exclusão, compras (um componente), configuração de lojas, anúncios e IAP. Nenhum teste executado. Próximo lote: inventário reconciliado, matrizes por estado e benchmark compras/dieta/dinheiro. Pendentes: ambiente executável e acesso à release candidate (não requer produção). | contexto (registro de progresso) |
| 36 | - Lote 1A parcial: código de rotas e regras selecionadas, sem teste visual/funcional, sem validação iOS, sem uso de concorrentes ou dados de uso por feature. Denominador independente global ainda pendente; sem percentual. Próximo: fechar inventário e cobertura dos três módulos com rotas profundas/janelas, testes sintéticos de integração e benchmarking de fluxos/planilhas, antes de declarar conclusão. Depois lote 2 (Tarefas, Projetos, Agenda, Rotina, Casa). | contexto (registro de progresso) |
| 44 | - Publicado [02A — Tarefas, Projetos, Agenda, Rotina e Casa] (modules/02A-tarefas-projetos-agenda-rotina-casa.md): IA-023 a IA-030, 8 registros adicionais, total 30 IDs (não 30 bugs distintos). Cobertura estática parcial, benchmark de oito apps e modelos Vertex42. IA-023/024/026/029 P1; demais P2, com validação de escopo pendente. | contexto (registro de progresso (IA-023 a IA-030 catalogados)) |
| 92 | - [VALIDATION-RESULTS.md] (VALIDATION-RESULTS.md): código original extraído e executado em JS com anotações TS/imports/exports retirados e dependências simuladas. IA-078/079/080/081 e IA-039 reproduzidos, controle positivo passou; IA-098 confirmou apenas predicado de oferta, compra/elegibilidade real pendentes. Primeiro ensaio bloqueado por TextEncoder; repetido com fixture ASCII e encoder equivalente restrito. Não é Jest/RN/backend real; nenhum gate integral certificado. | coberto: IA-078, IA-079, IA-080, IA-081, IA-039, IA-098 |

## `audit/operacao-ci-cd:docs/independent-audit/integrations/05A-integracoes-arquitetura-sync.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 20 | - IA-080: status 409, code 23503; condição classifica ok, esperado recusada. Documentação oficial confirma mapeamento. Testes existentes __tests__/fila.test.ts 7–42 cobrem compactação antes de envio e barreira RPC, não demonstram concorrência em voo no trecho; __tests__/ligacoes.test.tsx tem testes simulados de compras, tarefas, hábitos, notas; não executados. Não afirmar ausência de outros testes. | coberto: IA-080 |

## `audit/operacao-ci-cd:docs/independent-audit/modules/01-compras-dieta-dinheiro.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 10 | Legenda: C = capacidade observada no código; P = parcial/limitação identificada; NV = não verificada, não significa ausente. Mercado = referências públicas, não teste de app. | contexto (legenda) |

## `audit/operacao-ci-cd:docs/independent-audit/modules/01B-cobertura-integridade.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 30 | - Suíte existente __tests__/compras.test.ts 375–393 cobre gasto e usuários diferentes, mas não o caso de dois lançamentos indistinguíveis do mesmo usuário no trecho lido; __tests__/ligacoes.test.tsx 197–239 contém ligação compras/dieta/dinheiro com banco de teste simulado. Não executadas. Não afirmar ausência de outros testes. | contexto (evidência de teste existente; o achado está nos IA do 01B) |

## `audit/operacao-ci-cd:docs/independent-audit/modules/02B-hoje-rotina-casa.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 10 | - Notificações: dados/pomodoro.ts 23–84, dados/diaDois.ts 1–21; busca de scheduleNotificationAsync identifica cronometro.ts (pendente), push servidor e demais regras não rastreadas. Não inferir ausência de lembretes remotos. Nenhum item declarado completo. IDs provisórios do inventário anterior; denominador independente pendente. | contexto (o que foi rastreado nas notificações) |

## `audit/operacao-ci-cd:docs/independent-audit/modules/03B-saude-sono-medicamentos.md` (3)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 19 | C = observado no código, P = parcial/risco, NV = não verificado. | contexto (legenda) |
| 23 | ¦ Sono ¦ C metas, hora deitar/acordar, dias, dívida, variação, histórico; P janela fixa/estimativa ¦ episódios, cochilos, qualidade subjetiva, turno/escala, importação Saúde, tendência por meta versionada, ausência de dados explícita ¦ | nova: EVO-M-001 |
| 29 | ¦ Luta ¦ C presets rounds/trabalho/descanso, contador e meta semanal; NV timer bloqueado ¦ templates, pausa, tempo efetivo/sessão, alertas visuais/sonoros/hápticos, treino parcial, integração com sessão esportiva ¦ | nova: EVO-M-002 |

## `audit/operacao-ci-cd:docs/independent-audit/modules/04A-veiculos-filmes-notas-metas-ajustes.md` (2)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 7 | - R028, J011/J027/J053: Guardar.tsx, regras/guardar.ts, dados/dinheiro.ts (trechos). Meta, prazo, vínculo com conta, depósitos/retiradas, exclusão. J048 Meta ampla (casa) pendente, metas legadas kind meta fora das telas conforme inventário; não inferir migração concluída. | contexto (lote de leitura; a meta ampla pendente não foi verificada) |
| 8 | - R032–R035, R042–R044, J028/J075/J089/J093: wrappers de ajustes/avisos/pausa e trechos Ajustes.tsx/Perfil.tsx. R030/R031/R036–R041/R045–R050/R067 e J045/J075/J089/J093 restantes, troca de casa, ajuda, mensagens, novidades, aparência, permissões, personalização, gamificação, assinatura e conta em lotes seguintes. IDs do inventário anterior provisórios. Nenhum certificado completo, denominador independente pendente. | contexto (lote de leitura) |

## `main:docs/audit/BENCHMARK.md` (4)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 24 | ¦ S14 ¦ App Store, Finch (id1528595748) ¦ cuidar de si faz o bichinho crescer; relato de usuário: não pune quem falta; Plus com vários preços ¦ | coberto: F-040 (rede de proteção da sequência) |
| 66 | - **Como resolvem**: sequência com congelamento (Duolingo); bichinho que cresce sem punir quem falta (Finch). | coberto: F-040 |
| 67 | - **Por que funciona**: aversão à perda com rede de proteção; progresso visível; recompensa emocional. | coberto: F-040 |
| 68 | - **O que aprender**: proteger a sequência aumenta ativos (S1); não envergonhar quem falta. | coberto: F-040 |

## `main:docs/audit/COVERAGE.md` (7)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 21 | - **Parcialmente analisado**: falta um estado (vazio, Grátis) ou a tela só foi vista sem dados de exemplo, ou só pelo código. | contexto (legenda) |
| 46 | ¦ Câmera (código de barras) e nota fiscal com Sefaz ¦ aparelho e rede da Sefaz ¦ TestFlight (memória: #146 ainda sem teste) ¦ | coberto: EVO-ROAD-R8 (#146 sem teste no aparelho; lacuna G4) |
| 59 | ¦ Conexão lenta ¦ só código (`esperaDaFila`) ¦ Bloqueado ¦ | lacuna (conexão lenta só no código; registrada como G8 em docs/controle/GAPS.md) |
| 72 | ¦ Teclado aberto, gestos, safe areas, texto ampliado ¦ Bloqueado (aparelho) ¦ ver limitações ¦ | coberto: F-010 (texto ampliado; gestos e teclado no aparelho) |
| 170 | ¦ J019 ¦ JanelaCodigo ¦ `src/components/compras/CodigoDeBarras.tsx:16` ¦ código ¦ câmera e Sefaz ¦ Bloqueado ¦ | coberto: EVO-ROAD-R8 (lacuna G4) |
| 201 | ¦ J050 ¦ JanelaNota ¦ `src/components/compras/NotaFiscal.tsx:26` ¦ código ¦ câmera e Sefaz ¦ Bloqueado ¦ | coberto: EVO-ROAD-R8 (lacuna G4) |
| 208 | ¦ J057 ¦ JanelaPlanos ¦ `src/components/eu/Planos.tsx:22` ¦ código ¦ compra real nas lojas ¦ Bloqueado ¦ | coberto: EVO-ROAD-R8 (lacuna G4) |

## `main:docs/audit/DESIGN-SYSTEM.md` (2)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 15 | ¦ Papel de acessibilidade em tudo que se toca ¦ 224 `Pressable`, 223 com `accessibilityRole` (falta 1 em `LinhaItem.tsx`, que é a linha toda e já tem o círculo com papel) ¦ bom ¦ | contexto (avaliado como bom; a exceção é justificada no próprio trecho) |
| 48 | ¦ Leitor de tela real (VoiceOver, TalkBack) ¦ não testado ¦ BLOQUEADO (aparelho) ¦ | coberto: EVO-ROAD-R8 (leitor de tela real; lacuna G4) |

## `main:docs/audit/FINAL-REPORT.md` (5)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 10 | O Homya está maduro no desenho e na engenharia, mas **não está pronto para as lojas hoje**: há uma quebra em Compras que já acontece em produção, a recuperação de senha não termina e a ficha das lojas diz o contrário do que o app faz. Os três são pequenos e podem ser resolvidos em poucos dias. | coberto: F-001, F-002, F-003 |
| 26 | ¦ Confiabilidade e operação ¦ 3 ¦ CI forte (936 testes, todas as telas), mas uma quebra passou 3 semanas e o Sentry não mostra erros reais ¦ | coberto: F-012 |
| 31 | - **Venda do Plus**: preço de R$ 119,90/ano fica entre o Mobills (R$ 99,90) e o Organizze (R$ 359,90), acima de apps de lista (AnyList US$ 14,99/ano por casa). O valor só se sustenta vendendo a integração. Falta decidir a web (F-008). | coberto: F-008 |
| 46 | 1. Confiabilidade percebida: uma quebra no fluxo mais usado de Compras (F-001) e números de Dinheiro que mudam entre páginas (F-006). | coberto: F-001, F-006 |
| 48 | 3. Monetização sem validação e com textos que prometem o que não existe (F-007, F-008). | coberto: F-007, F-008 |

## `main:docs/audit/FINDINGS.md` (3)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 9 | - **Hipótese**: o código ou o comportamento sugere o problema, mas falta um teste com pessoas ou num aparelho. | contexto (legenda) |
| 584 | ¦ M-001 ¦ Fila de gravação offline com Desfazer, selo "Sem internet" e "Entre de novo para enviar" ¦ Nada se perde sem sinal; espera crescente evita sobrecarga; 401 espera a pessoa entrar ¦ `fila.ts`, `SeloRede.tsx` ¦ | contexto (ponto forte (M-001)) |
| 590 | ¦ M-007 ¦ CI que abre todas as telas da web ¦ Nenhuma rota quebra sem dados; 182 prints sem erro e sem rolagem lateral ¦ PDF 01 a 06 ¦ | contexto (ponto forte (M-007)) |

## `main:docs/audit/INVENTORY.md` (1)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 250 | ¦ Google e Apple (entrar) ¦ `src/dados/entrar.ts` ¦ ligados ¦ Google no TestFlight pendente (memória do projeto) ¦ | coberto: EVO-ROAD-R8 (Google no TestFlight; lacuna G4) |

## `main:docs/audit/PRE-LAUNCH.md` (2)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 43 | P2 (primeiras semanas): F-013 a F-028 (dependente, sair com fila, Ajuda e Novidades, + sobre valores, Tarefas mais simples, "Em dia", Análises no Grátis, compartilhar preços, avisos de segurança do banco, posição do anúncio, moedas no Grátis, funil e convite, conflito entre moradores, item que não existe). P3 e P4: F-029 a F-044. A ordem sugerida está em `ROADMAP.md`. | coberto: F-013, F-014, F-015, F-016, F-017, F-018, F-019, F-020, F-021, F-022, F-023, F-024, F-025, F-026, F-027, F-028 |
| 51 | - Roteiro de teste no aparelho passado sem quebra. | coberto: EVO-ROAD-R8 (lacuna G4) |

## `main:docs/audit/PROGRESS.md` (2)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 28 | ¦ Funcional nativo (aparelho) ¦ 0% ¦ bloqueado; roteiro pronto em `PRE-LAUNCH.md` ¦ | coberto: EVO-ROAD-R8 (lacuna G4) |
| 40 | - `evidencias/evidencias-04-compras.pdf` (Compras, Mercado, Histórico, a quebra F-001) | contexto (evidência (PDF)) |

## `main:docs/audit/ROADMAP.md` (2)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 7 | 1. F-001 quebra em Compras (correção + teste) e F-039 dados de exemplo no CI para que quebras assim apareçam. | coberto: F-001, F-039 |
| 22 | - F-017 espaço do +; F-018 Tarefas mais simples (print); F-019 "Em dia" único; F-021 Análises do mês no Grátis; F-022 compartilhar preços por escolha; F-025 moedas no Grátis; F-028 item que não existe. | coberto: F-017, F-018, F-019, F-021, F-022, F-025, F-028 |

## `main:docs/audit/USER-JOURNEYS.md` (5)

| Linha | Trecho (inteiro) | Estado |
|---|---|---|
| 3 | Método: as jornadas foram percorridas na web com os dados de exemplo (cenários cheio, novo, Grátis, sem casa, deslogado) e pelos 20 roteiros de toque. Onde a jornada depende do aparelho, está marcado BLOQUEADO. Os números de uso vêm do banco de produção (leitura, 24/11/2026): 40 cadastros, 28 casas, 10 casas com 2 ou mais moradores, 15 pessoas ativas em 30 dias, 4 em 7 dias, nenhum dependente, nenhuma assinatura. | contexto (método) |
| 68 | - **Fogg (motivação × capacidade × gatilho)**: capacidade alta (um toque para concluir, + com 4 opções); gatilho depende de push, que no Android ainda não está pronto (memória do projeto) e foi BLOQUEADO para teste. | coberto: EVO-ROAD-R8 (push no Android; lacuna G5) |
| 69 | - **SDT**: autonomia (Personalizar, Só eu), competência (anéis, Dia fechado), vínculo (casa, mural). Risco à autonomia: mudar o acesso do outro em um toque (F-009). | coberto: F-009 |
| 70 | - **Aversão à perda e progresso dotado**: anéis e sequência funcionam; falta a rede de proteção (F-040). | coberto: F-040 |
| 73 | - **Padrões escuros**: nenhum encontrado na venda (o Plus não tem contagem regressiva falsa nem caminho escondido de cancelar no app); o texto "Avisamos 2 dias antes" sem o aviso é o único risco (F-007). | coberto: F-007 |
