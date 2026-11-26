# Gate de cobertura individual — etapa 3.1.3

Checkpoint 26/11/2026. **Cobertura estrutural completa; revisão semântica global pendente. Não autoriza iniciar deduplicação definitiva 3.2.**

Após publicação do lote 12, foram relidos os 24 CSVs nominais de evidências e cobertura, confirmando contagens, unicidade das chaves e dos pares, cobertura integral das chaves e namespace de lote. Releitura adicional dos dois CSVs de variantes PM confirmou 82 chaves, 188 pares únicos e conta_nominal=0. Verificações detalhadas por lote de IDs, modalidade, primárias e contagens registradas nos checkpoints individuais; a releitura global desta passagem não repetiu integralmente a verificação dos catálogos nem a revisão semântica de todas as justificativas.

| Lote | Propostas | Pares | Somente FT candidata |
|---|---:|---:|---:|
| [01](lote-01-evidencias.csv) | 139 | 598 | 1 |
| [02](lote-02-evidencias.csv) | 209 | 770 | 3 |
| [03](lote-03-evidencias.csv) | 326 | 1261 | 10 |
| [04](lote-04-evidencias.csv) | 218 | 764 | 19 |
| [05](lote-05-evidencias.csv) | 244 | 966 | 49 |
| [06](lote-06-evidencias.csv) | 240 | 984 | 61 |
| [07](lote-07-evidencias.csv) | 96 | 429 | 20 |
| [08](lote-08-evidencias.csv) | 156 | 690 | 43 |
| [09](lote-09-evidencias.csv) | 254 | 1188 | 79 |
| [10](lote-10-evidencias.csv) | 320 | 1471 | 50 |
| [11](lote-11-evidencias.csv) | 328 | 1877 | 11 |
| [12](lote-12-evidencias.csv) | 472 | 2431 | 95 |
| Total nominal | 3002 | 13429 | 441 |

2.561 propostas com ao menos uma referência IA/F/EVO/I selecionada; 441 somente FT candidata. Isso não mede maturidade, implementação, relevância, qualidade ou ausência definitiva de evidência. 2.930 fontes originais + 72 RPR reconstruídas. Variantes patrimoniais: 82, 188 pares adicionais, fora do denominador nominal. Total de registros de pares nas duas trilhas: 13.617; não somar variantes como propostas nominais. Frentes reconstruídas EV e propostas reconstruídas RPR mantêm proveniência explícita. [Protocolo](protocolo-evidencias-individuais.md); [gate de referências](gate-validacao-referencias.md); [variantes PM](lote-06-variantes-evidencias.csv).

## Gate pendente antes de 3.2

1. Revisar modalidade direta versus analogia/hipótese, começando pelos riscos de autorização, integridade, saúde, monetização e estados técnicos refutados/bloqueados. Uma correspondência específica não é equivalência integral nem confirmação de execução.
2. Revisar granularidade de vínculos amplos (I26/27/28/30/33, FT07/08/13/14/15, EVO de posicionamento/paridade), evitando transformar restrições transversais em evidência específica de benefício. Preservar ausência explícita quando não há referência selecionada.
3. Registrar conflitos/alternativas e sobreposições interlotes, com IDs compostos, escopo, condição, origem e decisão pendente; priorizar privacidade, dinheiro, recorrência, identidade/sessão, automação, XP e regras comerciais. Não fundir automaticamente nem alterar prioridades.
4. Definir critérios de passagem e esquema de requisitos mestres rastreáveis antes de aprovar deduplicação. Manter estados históricos, fontes, 82 variantes e 72 RPR. Nenhum requisito aprovado ou teste técnico novo; não alterar main ou código.

A próxima ação é a revisão semântica e de conflitos com registro verificável por prioridade e lote. O gate estrutural não substitui esse trabalho.
