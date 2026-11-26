# 3.1.3 — Protocolo de cruzamento individual de evidências

Checkpoint inicial 26/11/2026. Camada posterior ao mapeamento temático e ao gate de existência de IDs. Não equivale à deduplicação ou aprovação.

## Fontes e escopo

Chave composta da proposta preservada exatamente do inventário; frente primária preservada da matriz correspondente. Evidências identificadas pelo [índice oficial](indice-ids-oficiais.json), [índice EVO](indice-evo-verificado.csv) e catálogos originais da main. As fundações FT01–FT16 constam do DOC-47, [acervo parte-11 linhas 1459–1474](../../../acervo/v0.11/parte-11.md#L1459-L1474), blob 872f5f9b5fc8c48b5f8b93b20fb2eb08c65f1d43. São identificadores provisórios da curadoria, não módulos aprovados.

| ID | Fundação conforme DOC-47 |
|---|---|
| FT01 | Recorrências |
| FT02 | Disponibilidade |
| FT03 | Metas |
| FT04 | Temporizadores |
| FT05 | Modelos reutilizáveis |
| FT06 | Notificações |
| FT07 | Permissões |
| FT08 | Sincronização e Desfazer |
| FT09 | Automações |
| FT10 | Análises |
| FT11 | Captura universal |
| FT12 | Pesquisa universal |
| FT13 | Benefícios comerciais |
| FT14 | Eventos de reconhecimento |
| FT15 | Instrumentação |
| FT16 | Portabilidade |

## Esquema

lote-NN-evidencias.csv: chave_proposta, tipo_evidencia (IA/F/EVO/I/FT), id_evidencia (canônico), modalidade (direta/analogia/hipotese), justificativa, estado. Uma linha por par proposta-ID, sem duplicação. Uma evidência pode apoiar várias propostas; uma proposta pode ter várias evidências.

- direta: correspondência documental específica com função, risco ou critério de aceitação. Não certifica implementação, defeito ou equivalência total; referência competitiva continua referência competitiva.
- analogia: regra, mecanismo ou risco semelhante, sem presumir que o achado foi reproduzido neste domínio.
- hipotese: uso possível, extensão investigativa ou aplicação candidata de fundação FT. Não implica aprovação ou dependência técnica.
- estado: candidato_documental_nao_revalidado. Estados originais dos achados e EVO permanecem nos catálogos; não substituir prioridade ou status. Quando IA/F equivalentes aparecem juntos, são referências distintas, não dois defeitos independentes.

lote-NN-cobertura-evidencias.csv: uma linha por proposta, chave_frente_primaria e contagens por tipo agrupado IA/F, EVO, I e FT. Sem vínculo selecionado = sem_correspondencia_selecionada; não prova inexistência de evidência. Não propagar automaticamente referências da frente; seleção por título, escopo, resumo oficial e critérios disponíveis, agrupando apenas justificativas comuns explícitas. A fonte é recuperável pela chave e ID; o índice fixa os blobs. Vínculos candidatos sujeitos a revisão semântica, inclusive classificação direta quando só parte da proposta coincide.

## Verificações obrigatórias

Conferir conjunto das chaves da fonte com cobertura, primária imutável, unicidade dos pares, IDs canônicos por tipo, justificativa não vazia, modalidade permitida e contagens por categoria. Reabrir arquivos após gravação. Registrar totais e ausência selecionada. Não forçar todos os IDs ou fundações a aparecerem. Variantes fora da contagem tratadas em camada separada. Completar todos os lotes antes do gate 3.2.

## Lote 01 — Dieta, Compras e Dinheiro

[Matriz de evidências](lote-01-evidencias.csv), blob a6fbc6fa5b6877c6c969afef63d6adcd08b8b442; [cobertura](lote-01-cobertura-evidencias.csv), blob 1ee84141e1cf98e8e98ff8e03d9edd565aabc854. Fonte propostas blob 2ed4573206e1dc3f6132c7a83c3833b29375bbc2; cruzamento por frente blob 9bb04236c0e616d2c57126e39375525eff98fccd.

139/139 propostas, 598 pares únicos (96 IA, 19 F, 156 EVO, 70 I, 257 FT); 215 diretas, 114 analogias, 269 hipóteses. Sem correspondência selecionada: 67 propostas IA/F, 29 EVO, 78 I, zero FT. F54 (detecção de assinaturas recorrentes) tem apenas FT candidata; nenhuma IA/F/EVO/I específica selecionada. Conferência após publicação sem divergências.

Exemplos: D09→IA-012 (histórico mutável); D13→IA-011/013 (custo, previsão, desembolso); C35→IA-016/017/022/083 (nota, bolso, valor, consistência de operações); F14→IA-021 (fechamento); F46→IA-015/F-032/I35 (bolsos); F60→EVO-CBENCHMARK-008 (hipótese Open Finance). As correspondências são documentais, sem nova inspeção de código ou validação de backend, e não substituem revisão das especificações completas. Fontes originais, prioridades e mapeamento temático preservados.

Progresso: 139/3.002 propostas com cruzamento individual candidato; 2.863 pendentes. Próximo lote 02 (209 propostas). Nenhum código alterado.
