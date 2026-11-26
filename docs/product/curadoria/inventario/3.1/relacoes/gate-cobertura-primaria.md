# Gate de cobertura primária — 3.1.3

Checkpoint 26/11/2026. Verificação estrutural dos 12 lotes após publicação do lote 12. Não é aprovação de requisitos nem conclusão integral da etapa 3.1.3.

## Resultados

| Lote | Propostas fonte | Primárias | Frentes com primária | Secundárias | Blob da matriz (lote 07: fonte) |
|---|---:|---:|---:|---:|---|
| 01 | 139 | 139 | 17 | 87 | 3b7c33f1246e03d672e8abf1c1c300fb55742cae |
| 02 | 209 | 209 | 22 | 192 | 57be16f352eea9759cdf788f5cf748a3212abf80 |
| 03 | 326 | 326 | 28 | 539 | eded3c2896b5fdc7cd40cc7a1765bbbcf7f1cb36 |
| 04 | 218 | 218 | 24 | 381 | dd1ee13e6836dec54e1721e686583efc94e8aa79 |
| 05 | 244 | 244 | 26 | 412 | 64c5c63f343efff39c70cccdf8c07975b815230c |
| 06 | 240 | 240 | 32 | 544 | d716a407b4f64be69f9813090a7888089a12e6b5 |
| 07 | 96 | 96 | 20 | 0 | 00c15a2d65f5b89fe471b0fae0f30be86f05ce76 |
| 08 | 156 | 156 | 24 | 420 | 2f107580992065757e8049bcf71a4124a9ba488f |
| 09 | 254 | 254 | 36 | 653 | 40f8d0312fdcd733c222dd1c82c9aa8a43a62fb1 |
| 10 | 320 | 320 | 40 | 820 | d539351f39f9a04f034ce67292717868b4bf4fa5 |
| 11 | 328 | 328 | 36 | 993 | 0aa2d45abc571f597816a3cddb2f11cf8769f34f |
| 12 | 472 | 472 | 48 | 1643 | 0e3bd89a0a2d268c49c3afa7c5bcd736bc889f0d |
| Total | 3002 | 3002 | 353 | 6684 | — |

Catálogo de frentes: 354 chaves (blob f9060eebe56522b89a744f7aa60268645fdf980c). Em cada lote, as chaves de proposta da fonte e matriz coincidem exatamente, sem duplicatas; primárias existentes no catálogo e pertencentes ao lote; secundárias existentes, sem repetição por proposta nem coincidência com primária. Prefixos de lote conferidos. Zero erros nesses controles. Lote 07 usa campo frente_primaria_mapeada da própria fonte, expandido com prefixo L07:REV07:; não tem secundárias nesta convenção. Lote 12 preserva as 72 primárias RPR da fonte. 2930 originais + 72 reconstruídas; 82 PM alternativas não entram no denominador.

## Frente transversal sem primária

L01:DOC-02:E18 — Personalização e monetização — tem seis relações secundárias (D10, D25, C04, F06, F07, F57, com chaves completas na matriz). As outras 353 frentes recebem primária. Logo, 354/354 frentes têm pelo menos uma relação. Não forçar reclassificação para preencher contagem; revisão semântica posterior deve avaliar adequação. Nenhum vínculo novo criado para mascarar cobertura.

## Pendências antes da deduplicação 3.2

1. Uniformizar lote 07 em matriz individual e cruzamento por frente, preservando 96 relações primárias e 20 EV contextuais.
2. Verificar sistematicamente IDs IA/F/EVO/I e módulos nas matrizes de cruzamento; identificar referências inexistentes, abreviações ambíguas e vínculos apenas temáticos. Corrigir sem alterar fontes históricas.
3. Completar cruzamento individual das 3002 propostas com evidências aplicáveis, inclusive ausência explícita de correspondência; registrar relações com fundamentos FT e oportunidades oficiais, distinguindo evidência direta, analogia e hipótese.
4. Revisar sobreposições e fronteiras de classificação (incluindo variantes PM) sem aprovar deduplicação prematura; preservar proveniência e conflitos.
5. Registrar critérios de entrada em 3.2, não considerar mapeamento como aceite funcional ou certificação de código.

Nenhum código alterado; nenhuma venda, teste de aplicação ou validação técnica executada. Cobertura estrutural ≠ qualidade semântica.

## Adendo — uniformização do lote 07 (26/11/2026)

[Matriz VE](lote-07-frentes.csv), blob cbced6eefcbfb2711de0671a80b0ecb318de7c0e, e [cruzamento EV](lote-07-cruzamento.md) publicados. As 96 primárias coincidem exatamente com o campo original de relação; 449 secundárias novas, nenhuma duplicada, inválida ou igual à primária. 20/20 frentes EV com primárias. O quadro anterior registra o estado histórico antes da uniformização; após o adendo, as 12 matrizes seguem a mesma convenção e o total secundário é **7.133**, mantendo **3.002 primárias, 353 frentes com primária, 354 com relação**. Pendência 1 concluída; pendências 2–5 permanecem abertas. Sem nova validação técnica ou aprovação de requisitos.
