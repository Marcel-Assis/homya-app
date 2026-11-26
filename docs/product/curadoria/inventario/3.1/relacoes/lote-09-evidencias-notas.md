# 3.1.3 — Cruzamento individual: lote 09

Checkpoint 26/11/2026. Aplicação do [protocolo](protocolo-evidencias-individuais.md), sem aprovação ou validação técnica nova.

[Matriz de evidências](lote-09-evidencias.csv), blob df40f4a109fa6415e10a77b456e0fe06adf6a6d1; [cobertura](lote-09-cobertura-evidencias.csv), blob e925bab4ecab495426cc32b4cf156a72968994d9. Fonte [propostas](../lote-09-propostas.csv) blob 7ef00e01993af83ac28c248f4e59b3dff3ee444d; [cruzamento por frente](lote-09-cruzamento.md) blob 93d40b07029c750548d47f39cf37b9097cbe41c9. Releitura das descrições de oportunidades/notas.yaml (011c98e45cf60e2dd352f81e59c4a81308de1765), busca.yaml (5434cb40e70bf6df23b3a78835957d1d40a5c7ba) e resumos de problemas.yaml da main. Índices e FT conforme protocolo.

254/254 propostas (92 AN, 78 CU, 84 LI), 1.188 pares únicos: 123 IA, 8 F, 131 EVO, 90 I, 836 FT; 186 diretas, 153 analogias, 849 hipóteses. Sem correspondência selecionada: 158 IA/F, 147 EVO, 165 I, zero FT. 79 somente FT candidata (30 AN, 16 CU, 33 LI), principalmente formatação, anexos, canais externos e listas estruturadas. A ausência nesta passagem não prova inexistência de evidência. Não forçar vínculos.

## Conciliações específicas

| Propostas | Evidência | Critério |
|---|---|---|
| AN90/CU01 | EVO-P-05/IA-097/I33 | Sobreposição explícita da caixa de entrada universal: preservar ambas até deduplicação; Anotar do Hoje é antecedente documentado, não prova cobertura integral. |
| CU03/47 | EVO-FINALREPOR-007 | Preservar formulários especializados, captura opcional e confirmação. |
| CU15–30/47–53 | IA-097/I33 (conforme matriz) | Datas, valores, campos, interpretação ambígua e confirmação individual/lote; não gravar inferências sensíveis automaticamente. |
| AN03/63/65/85 | IA-067/I20 | ID e origem; distinguir cópia, vínculo e operação repetida. |
| AN60/85 | IA-061 | Privacidade independe do número de moradores; prévia e autorização explícita de mudança de escopo. |
| AN47–50/82/83 | IA-062/081 (conforme matriz) | Erro em lembrete/vencimento não elimina texto; rascunho em memória, persistido e remoto distintos. |
| AN53/LI67 | F-027/IA-079/I29 | Não fundir operação em envio com nova edição; tratar conflito explícito. |
| AN59/CU08 | IA-077/078/079/080/081 (conforme matriz) | Segregação por conta/sessão, envelope imutável, conflito verificável e durabilidade. |
| AN66–69 | I21 | Projeto/estudo/livro: referência estável, proposta não fluxo universal certificado. |
| AN70–76/LI42/72–75 | EVO-05AINTEGRA-006 (analogia) | Política de visibilidade, cardinalidade e propagação; não duplicar registros especialistas. |
| CU31–46 | I33 | Destinos candidatos, preservar regras próprias; existência do ID não prova que cada destino funciona. |
| CU54–56/LI69 | IA-067/085 (conforme matriz) | Dedupe e desfazer seletivo por origem/operação; retry não comprova duplicação real em RPC. |
| LI20/28–30/55 | IA-018 (analogia) | Unidade, moeda, denominador e agregação compatíveis. |
| LI57–62 | FT05/IA-024/030 (conforme matriz) | Modelo/instância e recorrência distintos; reiniciar não apaga histórico. |
| AN88/89/LI79/80 | I31/IA-068/082 (conforme matriz) | Exportação autorizada e completa, declarar perdas de formato; cache não é universo histórico. |

IA-061/077 registrados corrigidos com validação backend bloqueada; IA-062 P1 e IA-067/097 P2 pendentes; IA-068/082 P1 confirmados no seletor; IA-078–081 reproduzidos na fila, IA-085 investigação pendente; F-027 confirmado em parte. IA-097 é hipótese de produto, não afirma ausência de busca. F-039 segue evidência de cobertura de testes por frente, não defeito do editor. I38 leitura de widgets não certifica gravação; I33 não comprova cobertura dos 16 destinos; I20/I21 não autorizam vínculo universal. Listas genéricas e captura universal permanecem capacidades candidatas, sem módulo novo aprovado. Editor rico, OCR, áudio, IA, WhatsApp, e-mail e API exigem validação de demanda, custo, plataforma, licença e privacidade. Sem paridade Notion presumida. Não condicionar segurança e acesso essencial ao conteúdo próprio ao Plus. Distinguir copiar, vincular, encaminhar e mover, sem sincronização bidirecional automática.

Releitura confirmou 254 chaves, 1.188 pares únicos, IDs válidos por tipo, modalidades, justificativas, primárias e contagens coerentes. Agrupamento por função e escopo documental, não herança automática de frente. Sobreposição AN90/CU01 registrada, nenhuma deduplicação nesta passagem. Revisão semântica definitiva pendente. Nenhuma inspeção nova de código, teste de aplicação, validação de RLS, API externa ou licença; nenhum código alterado.

Acumulado nominal: 1.882/3.002 propostas com cruzamento individual candidato, 7.650 pares, 1.120 pendentes. 82 variantes PM e 188 pares continuam fora do total nominal. Próximo lote 10 — Personalização e experiência global (320 propostas).
