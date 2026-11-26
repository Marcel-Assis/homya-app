# 3.1.3 — Cruzamento individual: lote 06

Checkpoint 26/11/2026. Aplicação do [protocolo](protocolo-evidencias-individuais.md), sem aprovação ou nova validação técnica.

## Propostas nominais

[Matriz de evidências](lote-06-evidencias.csv), blob a52372106397b39b4bb8e69b22a9dbf500dc60d0; [cobertura](lote-06-cobertura-evidencias.csv), blob 4526e66d18cfc1ae282a06c196b91b66ceee8b4c. Fonte [propostas](../lote-06-propostas.csv) blob e2416149354e50d61d9e7212132ae58dfb1af73b; [cruzamento por frente](lote-06-cruzamento.md) blob db5b3f485df553a052ea33266943712fa1318032. Releitura de problemas.yaml, oportunidades/casa.yaml e privacidade.yaml na main. IDs e FT conforme protocolo.

240/240 propostas (72 CA, 84 MO, 84 PA), 984 pares únicos: 105 IA, 22 F, 97 EVO, 103 I, 657 FT; 200 diretas, 124 analogias, 660 hipóteses. Sem correspondência selecionada: 136 IA/F, 165 EVO, 151 I, zero FT. 61 somente com FT candidata, sobretudo inventário patrimonial, acordos, comunicados e registros especializados. Ausência nesta passagem não prova inexistência de evidência. Não forçar vínculos.

## Conciliações específicas

| Propostas | Evidência | Critério |
|---|---|---|
| CA04/10–12/22 | IA-037/EVO-IA-037 | Cômodo com ID estável; arquivar/reatribuir e preservar referências, histórico e tarefas multiambiente. |
| CA34–36 | F-019/EVO-F-019 | Metodologia única de Em dia, cobertura e denominador; dado insuficiente não equivale a zero. |
| CA17/18/44, MO33/34/46–48 | IA-027 | Esforço e tempo estimado não são contagem de tarefas; igualdade não comprova justiça. |
| CA48/65, MO73–78 | IA-029 | Excluir registros privados e manter escopo autorizado nas análises. Backend não certificado. |
| CA49/52 | IA-043 (analogia) | Execução parcial de faxina não conclui automaticamente pendências. |
| CA53–56 | I03 | Estoque e reposição de consumíveis com origem e confirmação; não duplicar compra. |
| MO07/09/11/15/18/19 | IA-036/F-009 | Alterar papel com confirmação, rollback, estado pendente e proteção do último administrador. |
| MO20–22 | IA-038 | Validade/revogação/papel do convite: investigação, não exploração confirmada. |
| MO18/24 | EVO-BACKENDR0R-006 | Testar usuário revogado, dependente e residências distintas no gate de autorização. |
| MO39–43 | I10/EVO-INT-I10 | Disponibilidade compartilhada autorizada, não conteúdo privado ou remarcação automática. |
| MO49–51 | F-027 (analogia) | Trocas e substituições aceitas com resolução de concorrência. |
| MO64/69 | I25 | Vínculo explícito entre mural e tarefa, não cópia ou autorização automática. |
| MO80 | IA-035 | Consentimento e escopo de liga externa; não equiparar ranking doméstico a exposição pública. |
| MO82/83 | I35/I27 | Separar bolso, titular, despesa, obrigação, rateio e pagamento; autorização financeira independente. |
| PA33/36/37/46/47 | I18 (analogia) | Manutenção por data/uso e alertas veiculares são precedente; não afirmar motor de patrimônio existente. |
| PA59/71/74 | I02/I17 (analogia) | Custo efetivo referencia registro financeiro único; não duplicar lançamento. |
| PA76/77 | IA-064/I22 (analogia) | Reserva, despesa e pagamento distintos; evitar contabilização dupla. |

IA-027/037 e F-009/019 pendentes; IA-029/036/038 e F-013/014 bloqueados no backend; IA-035/077 correção registrada com backend bloqueado; F-027 confirmado em parte. Estados não reavaliados. IA-006 refere exclusão parcial de conta, não saída de casa comprovadamente falha. I18 não certifica manutenção de bens; I35 não comprova rateio. Patrimônio permanece domínio candidato, não módulo oficial aprovado. Acordo, voto e autorização individual distintos; não atribuir validade jurídica. Não confundir estimativa de condição e diagnóstico. Segurança e integridade não são paywall aprovado.

## Variantes patrimoniais — trilha independente

[Matriz PM de evidências](lote-06-variantes-evidencias.csv), blob 71e11cae914693febb3cc9c37cc249118223a8a0; [cobertura PM](lote-06-variantes-cobertura-evidencias.csv), blob 05cce7f7eafe3562ea60976ae8a69066972df4d8. Fonte [variantes](../variantes-patrimonio.csv) blob b1522be68561dfd1502828b9e4f32ce11bcfefbb; [conciliação PM/PA anterior](lote-06-variantes-patrimonio.csv) blob bb1f6458b350b16f3b115211f60d6715020eb027.

82/82 variantes, 188 pares únicos (14 IA, 0 F, 1 EVO, 38 I, 135 FT; 3 diretas, 49 analogias, 136 hipóteses). 40 somente FT candidata; 4 sem FT selecionada, com outra referência. As 82 continuam conta_nominal=0. Preservadas ações e prioridades PM próprias, inclusive divergências com PA. Mantidas 45 correspondências candidatas diretas, 26 sobreposições parciais e 11 detalhes sem correspondência direta. Não herdar evidências PA automaticamente; seleção manual independente pela função da variante. Relação PM→PA não certifica equivalência.

Detalhes sem correspondência direta mantidos: PM09 quantidade agregada; PM19 estabelecimento de aquisição; PM29 peças/acessórios; PM36 horas/ciclos de uso; PM37 gatilho por condição informada; PM44 duração efetiva; PM59 perda/dano; PM68 melhorias residenciais; PM77 código de barras de produto; PM80 busca de manuais; PM81 dispositivos inteligentes (cruzamento CA72 candidato). PM30 seguro, PM39 antecedência, PM49 checklist, PM57/58 doação/descarte e PM66/67 orçamento/material por etapa também preservam granularidade própria. Não criar requisitos mestres nem alterar prioridades nesta camada.

## Validação e continuidade

Releitura confirmou 240 chaves nominais e 984 pares, mais 82 chaves de variantes e 188 pares em camada separada. IDs, modalidades, justificativas, unicidade, contagens, primárias nominais, relação PM/PA, ação/prioridade PM e conta_nominal=0 conferidos. Nenhum código alterado, teste de aplicação, RPC/RLS, licença/API externa, validação jurídica ou aprovação. Revisão semântica definitiva pendente.

Acumulado nominal: 1.376/3.002 propostas com cruzamento individual candidato, 5.343 pares, 1.626 pendentes. Variantes: 82/82, 188 pares adicionais fora do total nominal. Próximo lote 07 — Veículos (96).
