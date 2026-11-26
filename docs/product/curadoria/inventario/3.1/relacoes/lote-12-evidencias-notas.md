# 3.1.3 — Cruzamento individual: lote 12

Checkpoint 26/11/2026. [Protocolo](protocolo-evidencias-individuais.md). [Matriz](lote-12-evidencias.csv), blob 8564a2a794bd0e3542d5d6a0f79c19619313c223; [cobertura](lote-12-cobertura-evidencias.csv), blob e5ed8a91cf9011d936cce458a004ee918b3f2044. [Fonte](../lote-12-propostas.csv) blob 863a7a0c2744eabd3ce6ebc0ea3619d3ecb63bf7; [cruzamento temático](lote-12-cruzamento.md) blob 9d1b8570d901e7f7e56e8019f7b10135ab3bb189. Releitura dos títulos em oportunidades/auth.yaml, onboarding.yaml, plus.yaml e observabilidade.yaml e resumos específicos de problemas.yaml na main; fontes e estados históricos registrados no cruzamento temático. Complementos [12.4](../../../complementos/12.4-precificacao-assinaturas.md) e [12.7](../../../complementos/12.7-consolidacao-comercial-revisada.md) são referências históricas, não pesquisa comercial atual.

472/472 propostas: 64 PV, 80 ON, 84 PL, 84 CM, 88 AC e 72 RPR. 2.431 pares únicos: 378 IA, 39 F, 288 EVO, 84 I, 1.642 FT; 520 diretas, 174 analogias, 1.737 hipóteses. Ausência de correspondência selecionada: 218 IA/F, 218 EVO, 392 I, zero FT. Somente FT: 95 (20 PV, 1 ON, 7 PL, 7 CM, 44 AC, 16 RPR). Ausência de vínculo selecionado não prova ausência de evidência. Preservadas as 72 primárias RPR conforme fonte; reconstrução analítica, não transcrição dos PR históricos perdidos.

## Critérios específicos

| Propostas | Referências (conforme matriz) | Critério |
|---|---|---|
| PV12/AC01/04–06/10/14/34/44 | IA-003/F-003 | Ficha, screenshots e política refletem o build real; não prometer superioridade ou conformidade não verificadas. |
| PV25/ON25–28/56/57/74–77 | IA-102 | Primeiro valor individual não é existência de dados da casa. |
| ON05 | IA-002/F-002 | Recuperação completa de senha; P0 se lacuna persistir. |
| ON37–42/PL27/RPR07 | IA-103/106 | Preset editável e explícito; não impedir ativação por consumir cota. |
| PL05–07/17/29–30/57–60 | IA-047/106/068/082 | Limite técnico, comercial, histórico e análise distintos. Não prometer ilimitado. |
| RPR11–15 | IA-099 | Preço real na mesma moeda, total anual destacado, fallback não contratável. |
| RPR19–25/PL70 | IA-098/004/F-007 | Oferta não prova elegibilidade nem duração; sem promessa universal de trial, cancelamento ou aviso. |
| RPR28–32/PL76 | IA-008/101 | Cancelado, indeterminado, pendente, confirmado e direito sincronizado são estados distintos; não afirmar nada cobrado. |
| RPR37–45/PL71–75/80 | IA-101/077/085/F-008 | Identidade, autoridade de autorização no servidor, reconciliação, autenticação de webhook e ambiente, ordenação, dedupe. Atraso real não comprovado. |
| PL77–79/RPR34–36 | IA-071/068/082 e FT | Preservar dados e direito válido; suspensão de automação não apaga regra ou histórico. |
| RPR46–63 | EVO-ROAD-R14/I27 | Casa posterior e piloto separado; pagador, administrador, beneficiário, residência e titular distintos. Direito não concede acesso privado. |
| RPR64–72 | FT08/10/15 e IA-104/105 | Razão externa, MRR normalizado diferente de caixa; MTR efetiva não MRR, margem incremental e reconciliação. |
| CM01/13/14/27/71–77 | IA-003/007/072/F-003/004/038 | Desativação inicial candidata; código/flag não prova gate servidor ou conformidade. |
| CM15–25 | IA-100/070 | Rewarded voluntário somente após gate e entrega testada; não ativar CTA sem ação. |
| CM28–42 | IA-069–071/076 | Regras, obrigação, saldo, extrato e resgate identificáveis; nenhum débito duplo demonstrado. |
| CM43–58 | EVO-ROAD-R14 | Afiliados/parceiros/clube dependem de contrato, licença, custo e valor; não presumir receita. |
| CM59–70/AC45–58 | F-026/IA-038 (conforme matriz) | Convite residencial não é indicação comercial; medir atribuição e resultado real. |
| AC12 | I43 | Solicitação contextual de avaliação, sem incentivo à nota positiva. |
| AC75–88 | IA-104/105 e FT | CAC por assinante, LTV de margem com coorte madura, payback e critérios de interrupção; sem metas inventadas. |

Referências históricas individual R$14,90/mês e R$119,90/ano, Casa R$24,90/mês e R$199,90/ano: hipóteses, não preço vigente nem aprovado. Não alterar contrato, ativar compra, anúncio, moedas, campanha ou parceria. R6/R8 para vendas individuais e R14 comercial complementar permanecem gates históricos não aprovados. F-008 é decisão temporária e não defeito automaticamente resolvido. Preservar estados de evidência: IA-003/F-003 e IA-004/F-007 confirmados em parte; IA-098/099/100 confirmados no consumidor com condicionantes; IA-008 pendente, IA-101 risco condicional, IA-102–105 pendentes, IA-106 decisão de produto confirmada no plano efetivo; IA-007 limitado ao código. Não presumir atraso, violação jurídica ou disponibilidade de API.

## Validação e limites

Conflitos de modalidade RPR07/IA-106 e RPR71/IA-104/105 detectados antes da gravação, resolvidos como diretos. Releitura: 472 chaves, 2.431 pares únicos, IDs por tipo, modalidade, justificativa, contagens e primárias conferidos; RPR 72/72 preservadas. Agrupamentos manuais por título/escopo, sem herança automática das frentes. Relações amplas de FT13/15, I28 e IA-104/105 exigem revisão de granularidade, e relação direta não equivale a implementação nem validação de benefício. PL70/RPR19–23, PL71–74/RPR32/38–45, CM59–70/AC45–58 e ON25–28/PV25 são sobreposições candidatas para revisão, não deduplicação aprovada. Nenhuma inspeção de código, compra, teste de backend, verificação atual de mercado, regras de lojas, custo, API ou validação jurídica nesta passagem. Nenhuma alteração funcional.

Acumulado nominal: 3.002/3.002, 13.429 pares. 82 variantes PM e 188 pares fora do denominador. Fechamento estrutural não equivale a revisão semântica global concluída; consultar gate de cobertura individual.
