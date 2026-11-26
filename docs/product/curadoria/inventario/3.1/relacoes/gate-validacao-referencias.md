# Gate de validação referencial — 3.1.3

Checkpoint 26/11/2026. Escopo: referências nas tabelas centrais de cruzamento das 354 frentes dos 12 lotes. Validação estrutural de existência, normalização e cobertura; não equivalência semântica individual, certificação de código ou aprovação.

## Fontes e método

- Catálogos da main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed (38), integrações b063966a2786e5558323c0e0cfe38908ad23fffd (43), problemas 177177463ea79dd8ab9c31d093179556c2930784 (150: 106 IA + 44 F).
- [Índice EVO verificado](indice-evo-verificado.csv): 525 IDs únicos em 36 YAMLs efetivamente lidos da main, com módulo do arquivo, SHA e título bruto. Os caminhos esperados widgets.yaml e ferramentas.yaml retornaram 404; ausência do arquivo não prova ausência de oportunidades relativas aos domínios. O README de evolution (blob c6879db371706cb29eb7408f72a8b1d9b13a1bee) declara 523; a coleta encontrou 525. Manter discrepância documental registrada, não alterar catálogo nem inferir origem da divergência.
- [Índice de IDs oficiais](indice-ids-oficiais.json) derivado dos catálogos e dos YAMLs efetivamente lidos, não de IDs supostos pelo padrão.
- [Auditoria lotes 01–06](auditoria-referencias-lotes-01-06.csv) e [07–12](auditoria-referencias-lotes-07-12.csv): cada linha contém lote, frente, linha 1-based e SHA do cruzamento original, quatro campos brutos, listas normalizadas de referências existentes, referências não resolvidas e estado. As tabelas de cruzamento originais permanecem intactas; esta camada normalizada prevalece para validação de chaves. Barras repetem prefixos, intervalos numéricos foram expandidos, duplicações intracampos removidas, qualificadores em parênteses preservados no bruto e retirados da lista de módulos.
- Correção explícita de CE48: a abreviação EVO-ROAD-R11/14 foi expandida inicialmente para EVO-ROAD-R11 e EVO-ROAD-14 (inexistente). A segunda referência é EVO-ROAD-R14, existente em plus.yaml e relativa ao gate futuro de receitas complementares e Casa. Corrigido na matriz normalizada; bruto preservado. Nenhuma outra referência extraída ficou sem resolução.

## Resultado confirmado por releitura

| Categoria | Ocorrências por frente (deduplicadas no campo) | IDs distintos referenciados | IDs no índice |
|---|---:|---:|---:|
| Módulos | 923 | 37 | 38 |
| Integrações | 547 | 42 | 43 |
| Achados IA/F | 690 | 139 | 150 |
| EVO | 551 | 221 | 525 |
| Total | 2711 | 439 | 756 |

354/354 frentes, 354 chaves lote:frente únicas, nenhuma ausente/extra em relação a frentes.csv. Todas as 2.711 ocorrências normalizadas conferidas novamente contra os índices; zero chaves não resolvidas. O total não equivale à quantidade de vínculos proposta→evidência, nem à quantidade de achados comprovados. Não exigir que todo ID oficial apareça nesta camada: referências podem ser aplicáveis apenas a proposta individual ou permanecer sem correspondência.

## Triagem semântica das integrações

Controle adicional: comparar origem/destino oficiais com os módulos da frente, incluindo especialização por prefixo, excluindo origem/destino transversal. Oito ocorrências não têm coincidência literal/por hierarquia; são sinais de revisão, não referências inexistentes. Conferência do nome canônico permite explicar o contexto:

| Lote/frente | ID | Interpretação e tratamento candidato |
|---|---|---|
| 04/ET06 | I14 | O nome oficial inclui corrida e luta, embora origem declarada seja habitos.treino e destino habitos.dieta. Manter como relação temática de energia; não atribuir execução comprovada à sessão. |
| 06/ED08 | I08 | Projetos com orçamento em Compras/Dinheiro, não integração direta de casa/compras. Manter como analogia de orçamento de projeto; confirmar adequação ao requisito individual. Estado oficial proposta. |
| 10/EG10 | I12 | Remédio→tarefas no Hoje, nome oficial explicita Hoje apesar do destino tarefas. Manter contextual, não presumir toda operação consolidada. |
| 12/CE04 | I01, I02, I06, I07, I20 | Diferenciação comercial transversal: exemplos reais de integração catalogada, não domínio técnico da frente nem prova de benefício comercial validado. Manter como contexto demonstrável sujeito a testes. |

Outros cuidados semânticos (não exaustivos): I18 é aviso de prazo/km, não criação automática de tarefa; I19 é sessão de filmes, não jogos; I21 é ligação de nota a estudo/livro/projeto em estado proposta, não backlink universal; I38 é leitura por widgets, não ações nativas universais; I43 pede avaliação após tarefa, não representa ASO geral; I24 é meta transversal proposta, não motor de XP; I32 é jogo da casa/moedas, não autorização para ativar moeda. Preservar nome, estado e alcance oficiais. O índice de existência não valida correção do relacionamento temático. A análise de todos os vínculos IA/F/EVO por proposta permanece aberta.

## Decisões e limites

- Fonte imutável e campos brutos preservados; não eliminar ID válido por falta de coincidência entre dois campos. As referências contextuais e por analogia serão explicitadas no cruzamento individual, sem elevar evidência a prova.
- Esta rodada valida as tabelas centrais de 354 frentes, não cada menção em prosa, anexos ou variantes. Não reavaliar achados, não criar novos IDs oficiais e não alterar estados técnicos. Não testar aplicação, RPC, RLS, plataforma ou APIs.
- Cobertura estrutural das 3.002 propostas e 7.133 relações secundárias mantém-se inalterada. Próximo passo: definir esquema de relação individual (chave fonte, tipo de evidência, ID canônico, modalidade direta/analogia/hipótese, justificativa, estado de verificação, origem, ausência explícita), cruzar propostas por lote, incluir FT01–FT16 e revisar sobreposições. Só então gate para 3.2. Nenhuma proposta aprovada.
