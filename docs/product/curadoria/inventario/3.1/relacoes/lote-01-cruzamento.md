# 3.1.3 — Lote 01: Dieta, Compras e Dinheiro

Checkpoint 26/11/2026. Status: **relações temáticas candidatas registradas; cruzamento documental inicial por frente; não deduplicado, não aprovado, não certificado tecnicamente**.

## Método e cobertura

- [Relações propostas → frentes](lote-01-frentes.csv), blob 3b7c33f1246e03d672e8abf1c1c300fb55742cae: 139 primárias, 87 secundárias; 139 chaves únicas, releitura após publicação.
- Fontes preservadas: [propostas](../lote-01-propostas.csv), [frentes](../frentes.csv), DOC-02 em [parte-03](../../../acervo/v0.11/parte-03.md#L1069-L1109). Chaves compostas distinguem Fxx (proposta histórica de Dinheiro) de F-xxx (achado de auditoria).
- Primária identifica função central; secundária indica interface ou sobreposição, não dependência técnica certificada. Classificação manual pelo título de origem e escopo da frente; casos ambíguos explicitados abaixo. Nenhum ID oficial novo.
- E18 não recebeu primárias: personalização permeia outras propostas; 6 secundárias a mantêm no inventário. Não é exclusão nem proposta de supressão.
- Catálogos oficiais e EVO lidos em main; nenhum teste ou inspeção nova de código/produção. Achados são históricos, não afirmações de defeitos ainda abertos. IDs relacionados abaixo indicam proximidade semântica, não equivalência ou conclusão.

## Cruzamento inicial por frente

| Frente | Primárias | Domínios oficiais candidatos | Integrações relacionadas | Achados históricos relacionados | EVO relacionados (seleção, não exaustiva) |
|---|---:|---|---|---|---|
| E01 Cadastro e identificação | 5 | habitos.dieta, compras | I01, I03 | — | EVO-01COMPRASD-004 |
| E02 Quantidades e conversões | 2 | habitos.dieta, compras | I01, I04 | IA-014, IA-018 | EVO-IA-014, EVO-IA-018 |
| E03 Diário nutricional | 5 | habitos.dieta | I14, I39 | IA-012, IA-045 | EVO-01BCOBERTU-003, EVO-IA-012, EVO-IA-045 |
| E04 Receitas e planejamento | 9 | habitos.dieta | I01, I04, I37 | IA-009, IA-012 | EVO-IA-009, EVO-01COMPRASD-010 |
| E05 Listas e experiência | 9 | compras, projetos, sync | I01, I08, I29 | F-030, F-041, IA-010 | EVO-01COMPRASD-001/002/003, EVO-F-030, EVO-IA-010 |
| E06 Preços e inteligência econômica | 13 | compras, habitos.dieta, dinheiro | I03, I04 | IA-001, IA-014, IA-018, F-001, F-022 | EVO-IA-001, EVO-IA-014, EVO-IA-018, EVO-01COMPRASD-007 |
| E07 Estoque e reposição | 13 | compras, habitos.dieta, casa | I01, I03, I04 | — | EVO-01COMPRASD-002, EVO-INT-I03, EVO-INT-I04 |
| E08 Registro e conciliação | 6 | compras, dinheiro, habitos.dieta | I01, I02, I03, I05, I35, I39, I41 | IA-011/013/016/017/019/022/083 | EVO-IA-011, EVO-IA-013, EVO-IA-016, EVO-IA-017, EVO-IA-019, EVO-IA-022, EVO-IA-083, EVO-01COMPRASD-015 |
| E09 Contas e movimentações | 12 | dinheiro | I02, I05, I35 | IA-015, F-006, F-014 | EVO-01BCOBERTU-004, EVO-IA-015, EVO-F-006, EVO-F-014 |
| E10 Cartões e faturas | 9 | dinheiro | — | IA-021 | EVO-IA-021, EVO-01BCOBERTU-004 |
| E11 Orçamento | 17 | dinheiro, compras, habitos.dieta | I04, I08, I39 | F-005, IA-010/011/013/018 | EVO-F-005, EVO-01COMPRASD-007/009/015/017 |
| E12 Objetivos, dívidas e patrimônio | 10 | dinheiro | I22 | IA-064 | EVO-04AVEICULO-005, EVO-IA-064 |
| E13 Colaboração e privacidade | 10 | dinheiro, compras, habitos.dieta, casa, privacidade | I27, I29, I35 | IA-015/017/020, F-009/013/014/022/027/032 | EVO-IA-015, EVO-IA-017, EVO-IA-020, EVO-F-014, EVO-F-032 |
| E14 Histórico e análises | 6 | dinheiro, compras, habitos.dieta | I03, I28, I39 | IA-012/013/015, F-006/021/036 | EVO-IA-012, EVO-IA-013, EVO-F-006, EVO-F-021, EVO-F-036 |
| E15 Importação e exportação | 7 | perfil, dinheiro, compras, habitos.dieta | I31 | — | EVO-01COMPRASD-008, EVO-01BCOBERTU-004/005 |
| E16 Automações e previsões | 4 | dinheiro, compras, habitos.dieta, notificacoes | I30, I33 | IA-018 | EVO-IA-018 |
| E17 Serviços externos | 2 | compras, dinheiro, operacao | I41 (nota fiscal, não Open Finance) | — | EVO-01COMPRASD-004/012, EVO-CBENCHMARK-008 |
| E18 Personalização e monetização | 0 | personalizacao, plus, transversal | I26, I28 | F-021 | EVO-INT-I28, EVO-F-021, EVO-01COMPRASD-013 |

Barras nos IDs de grupos repetem prefixos (ex.: EVO-01COMPRASD-007/009 = EVO-01COMPRASD-007 e EVO-01COMPRASD-009). Traço = não atribuído nesta passagem, não ausência de cobertura.

## Conflitos e pontos para deduplicação posterior

1. Identidade de alimento nutricional versus SKU comercial versus preço por estabelecimento: E01/E02/E06. D02/D03/D15 e C06/C13/C14/D27 não são equivalentes. Conversão precisa da dimensão, unidade de referência e quantidade; não usar conversões arbitrárias de massa para volume.
2. D09 (histórico nutricional) e F59 (comparação de períodos) compartilham E14 sem constituir o mesmo requisito. IA-012 exige preservação temporal do consumo; alterar planejamento não deve reescrever registro anterior.
3. D11, D14, C25–C34: necessidade planejada, estoque, compra e consumo são eventos distintos. D14 primária E08 por conciliação, secundárias E04/E05/E07; confirmar divisão futura entre geração de lista e conciliação de compra. I01/I03/I04 sustentam o cruzamento documental.
4. D12/D13/C37: custo atribuído ao consumo, previsão de desembolso e valor realmente pago não podem ser somados como despesas independentes. IA-011/013/018/022, I02/I39. D13 primária E08 é provisória; E06/E11 secundárias.
5. C35/C36/C44 e F09/F62: conciliar recibo, produto e movimento requer deduplicação de origem, mesmo bolso e rollback dirigido ao ID correto. IA-016/017/019/022/083. C44 fotografia não pressupõe serviço de IA; E16 é possibilidade, não contratação.
6. F46–F53, I27/I35: bolsos, grupos, participação financeira e autorização não são equivalentes. IA-015/020 e F-009/013/014/022/027/032 precisam preservar acesso pessoal e consentimento; compartilhamento de preço e de informação nutricional não deve ser confundido.
7. C23: primária econômica E06, E13 secundária obrigatória para avaliar consentimento. C43: experiência de compra E05; integração externa E17 apenas candidata. C24 e F60 continuam investigações P4; não presumir API disponível, contrato ou aprovação.
8. F63: automação E16 e serviço externo E17 candidato. Não concluir que um assistente financeiro por IA é necessário ou pode movimentar dinheiro.
9. F43–F45 e variantes Patrimônio (82): propriedade e fronteiras do domínio pendentes; não mesclar por nome. F36–F42 relacionam objetivos e dívidas, não autorizam módulo patrimonial novo.
10. E18 não tem proposta primária: discutir personalização e limites comerciais transversalmente; F-021 e I28 são evidência documental, não aprovação de paywall.

## Evidências consultadas

- main: `docs/product/catalogos/modulos.yaml` blob cd939ded5a2c1159ca97825c1e6ee3160fd925ed; `docs/product/catalogos/integracoes.yaml` blob b063966a2786e5558323c0e0cfe38908ad23fffd.
- main: `docs/audit/FINDINGS.md` blob a337c7f7009ba8e48031d521021271c2250ec596, resumo linhas 18–66.
- main: `docs/evolution/oportunidades/habitos.dieta.yaml` blob 53d5cda0f2d3569463ff43219482274656f0f71d; `compras.yaml` blob 39c5158f8a1893c29e5b772e1d85b0308393e47b; `dinheiro.yaml` blob 8e05888b537f5eb9acf146c544c25fdbc6d77bc9.
- Acervo parte-05, linhas 3527–3532 e 3929–3995; parte-06, linha 1872; IDs IA adicionais lidos nas entradas EVO correspondentes. A prioridade histórica de IA não foi recalculada.

## Continuidade

307 propostas nominais com uma relação primária registrada (168 anteriores + 139 nesta rodada); 2.695 sem relação primária. Separar as relações históricas anteriores e a nova camada sem modificar CSVs de fonte. O cruzamento por frente não substitui inventário de cada IA/F/EVO ou mapeamento individual: pendente. Próximo lote 02 (209 propostas, 22 frentes); repetir método, registrar incertezas, ampliar cruzamento por proposta antes do gate 3.2. Nenhum código alterado.
