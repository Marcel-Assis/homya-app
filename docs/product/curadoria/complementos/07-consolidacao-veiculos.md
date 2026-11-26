# Curadoria aprofundada — Consolidação do ecossistema de Veículos

**Lote 7/12 — Complemento de 26/11/2026 | Reconstrução analítica, em análise, não aprovada**

## 1. Proveniência e limites

O DOC-24 original está preservado em [parte-06](../acervo/v0.11/parte-06.md#L4562) e [parte-07](../acervo/v0.11/parte-07.md#L1-L275), com SHA-256 da fonte `3ea3de01a337d852809f71dbdb05d27034ad095b40b88d78a44bea9ee3db2a97`. Contém todas as propostas VE01–VE96, mas termina no começo do exemplo de utilização profissional (seção 19). [Mapa contextual EV01–EV20](../acervo/v0.11/parte-01.md#L83-L112) é recuperação por contexto, não transcrição da consolidação perdida. Esta revisão propõe correspondência temática e critérios de aceitação, não reconstrói palavras ou prioridades originais de EV. Nenhuma VE adicional foi criada. Todas as prioridades VE foram copiadas da tabela original, não substituídas. EV são as mesmas 20 frentes contextualizadas, não 20 frentes extras.

Fontes consultadas na main em 26/11/2026: [módulo carro](../../modulos/carro.md), blob 3b30b57a47a233f0e9bfb12bea176abdaf54132d; `src/dados/regras/carro.ts`, blob ddec91450cf4c85e1c7f529af67698fc73a5ec5a; `src/dados/carro.ts`, blob afe4bf084d15fb78d98e5de064e3520aa1b86ef8; `src/dados/dinheiro.ts`, blob cc3fe78bf86b1c8ae9814146f64ed5264fdb9f05; [integrações](../../catalogos/integracoes.yaml), blob b063966a2786e5558323c0e0cfe38908ad23fffd. Consultas estáticas selecionadas, não nova auditoria integral. O catálogo cita Drivvo, Fuelio e AUTOsist como referências históricas; não houve novo benchmarking externo nesta etapa. Não houve execução de testes da aplicação, inspeção de produção, alterações de código ou decisão de implementação.

## 2. Direção funcional

Evoluir Carro para administração pessoal e doméstica de veículos, preservando a experiência para quem tem um único automóvel ou motocicleta. Núcleo: cadastro, abastecimento/recarga, consumo, quilometragem, manutenção, despesas e alertas. Expansão: documentação, propriedade, custos econômicos, viagens, compartilhamento e análises. Não competir com navegação ou gestão profissional de frota. Reaproveitar o motor patrimonial (ED24–ED29) e os mecanismos de Dinheiro, Tarefas, Agenda, Hoje, Compras e Rotina. Não deduzir que o módulo precisa virar aba independente. A interface será definida depois do escopo funcional.

## 3. Estado observado e conciliação com auditoria histórica

| Evidência | Observação estática atual | Encaminhamento proposto |
|---|---|---|
| IA-058 / kmPorLitro | acc soma litrosDe antes da decisão; tipos.add(q) só no ramo não cheio; o combustível final não entra no conjunto antes de validar o intervalo. litrosDe retorna 0 quando não há preço positivo; unidade de kWh e L pode ser tratada genericamente pelo mesmo caminho | EV03/04/06: definir invariantes de intervalo, combustível residual e origem de quantidade; não aplicar correção parcial sem testes |
| IA-059 / carroNoMes, itensDo | carroDe retorna primeiro ativo; itensDo filtra ativos; agregações usam ambos; histórico arquivado ou itens desativados podem não entrar no resultado | EV02/11/14/19: diferenciar filtros de operação, autorização e histórico |
| IA-059 / carroFeito | grava histórico com slice(-200) em src/dados/dinheiro.ts | EV11/19: preservar registros, avaliar histórico normalizado/paginação e migração; não supor recuperação de entradas antigas já removidas |
| IA-059 / excluirCarro | remove carro, abastecimentos e itens localmente, solicita exclusão de cars; comentário descreve cascata; Desfazer reintroduz snapshot local | EV02/19: separar venda/arquivamento de exclusão deliberada; confirmar cascata, RLS, sincronização, desfazer e consequências no servidor |
| IA-066 / verbaDoCarro | transforma volume em moeda pelo preço recente, soma gastos do período em reais; retorno de verba zero se preço indisponível; não mede volume restante diretamente | EV13: conservar unidade original e distinguir estimativa financeira de limite físico; multiunidade sem soma inválida |
| soEletrico e sugestoes | soEletrico deriva classificação de logs exclusivamente elétricos, não necessariamente do cadastro; modelos genéricos de manutenção | EV01/07/10: perfil explícito, sugestões editáveis e rastreabilidade de premissas |
| kmAgora / proximaVez | kmAgora usa leituras de abastecimento/serviços e média histórica quando condições atendidas; proximaVez combina data com previsão por km, estima km anterior se ausente | EV05/10: preservar leitura real e projeção; ausência de evidência não prova vencimento por km nem permite adiá-lo automaticamente |
| I17 | carroNoMes, verbaDoCarro, carroFeito catalogados; regras de gatilho, falha, offline e desfazer não verificadas | Reconciliar despesa confirmada com Dinheiro e previsão sem duplicação |
| I18 | proximaVez/carroVence e carroNoHoje mostram aviso de prazo/km; catálogo declara que não cria tarefa sozinho | Preservar aviso; eventual tarefa vinculada é proposta separada, depende de confirmação |

Relações históricas mantidas: EVO-04AVEICULO-003, EVO-IA-058, EVO-IA-059, EVO-IA-066, EVO-INT-I17. A presença no código lido não constitui reprodução ponta a ponta, confirmação de perda de dados ou prova de falha de autorização. Não reabrir como novo achado; verificar correções e critérios na terceira curadoria.

## 4. Consolidação das 20 frentes

Prioridades abaixo são **propostas desta reconstrução**, baseadas no tema; não prioridades originais recuperadas nem aprovação. P1 indica núcleo de evolução ou integridade, não que todas as funcionalidades da frente são P1. As prioridades individuais VE da seção 5 têm precedência como registro histórico. Riscos críticos passam por gate separado. Cada VE tem uma frente primária para inventário; outras relações são dependências possíveis, não duplicatas.

| Frente | Tema recuperado/parafraseado | Prioridade proposta | VE primárias | Resultado esperado | Relações |
|---|---|---|---|---|---|
| EV01 | Classificação de veículos, motorização e propriedade | P1 | VE02, VE03, VE05, VE06, VE07, VE08, VE13 | Tipo, motorização e propriedade são dimensões distintas; classificação explícita e identidade estável. Bicicletas (VE05) mantêm P3 histórico; não incluir no núcleo inicial. | ED24/FT07 |
| EV02 | Múltiplos veículos e arquivamento | P1 | VE01, VE12, VE14 | Selecionar qualquer veículo autorizado; incluir arquivados no histórico sem misturar veículos. Transferência de registros (VE14) continua investigação P3. | IA-059, IA-066; ED24/ED31 |
| EV03 | Abastecimentos e recargas | P1 | VE15, VE16, VE17, VE18, VE19, VE20, VE31, VE32 | Identidade, data, quantidade, unidade, preço, total, pagador e escopo explícitos; preço ou quantidade desconhecidos não viram zero; histórico de preços contextual. | I17/FT08 |
| EV04 | Consumo e eficiência | P1 | VE21, VE22, VE24, VE25, VE26, VE27, VE28 | Intervalos completos e comparáveis; somar quantidades e distâncias válidas por unidade; não misturar litros, m³ e kWh; amostra inválida ou insuficiente retorna indisponível. | IA-058; FT10 |
| EV05 | Hodômetro e estimativas | P1 | VE33, VE34, VE35, VE36, VE37 | Leitura real, correção e projeção preservam origem e data; reinício/troca de hodômetro explícitos; estimativa não vira registro real. | IA-058; FT10 |
| EV06 | Comparação de combustíveis | P1 | VE81, VE82 | Comparar custo por distância usando preço e eficiência compatíveis; fallback genérico claramente rotulado; híbridos sem atribuição fictícia de distância. | IA-058/IA-066; EV04 |
| EV07 | Veículos elétricos e híbridos | P2 | VE04, VE09, VE10, VE23, VE29, VE30 | Perfis, tanques e recargas separados por fonte energética; distinguir energia registrada na tomada/bateria quando conhecida. GNV permanece P2 e não é eletricidade. | EV01/03/04 |
| EV08 | Deslocamentos | P2 | VE38, VE39, VE40, VE43 | Registro voluntário manual, distância, finalidade e motorista opcional; não inferir trajetos ou criar despesas duplicadas. | FT07/FT10 |
| EV09 | Planejamento de viagens | P2 | VE41, VE42 | Cálculo manual de distância, custos energéticos e outras despesas; rateio é estimativa até confirmação. Não requer GPS ou mapas. | EV08/EV17; Projetos/Agenda |
| EV10 | Manutenção preventiva | P1 | VE45, VE46, VE47, VE48, VE49, VE50 | Motor comum com patrimônio; próximo prazo pelo primeiro critério aplicável; previsões por km identificadas, execução confirmada; modelos não substituem orientação do fabricante. | ED26/I18; FT01/FT06 |
| EV11 | Peças e histórico de serviços | P1 | VE51, VE52, VE53, VE54, VE55, VE56, VE57, VE58, VE59, VE60 | Preservar execução histórica, peças, oficina e custo confirmado; orçamento de reparo não é pagamento; comparação de orçamentos VE55 permanece P3. | ED25–ED27/IA-059 |
| EV12 | Documentação e vencimentos | P1 | VE61, VE62, VE63, VE64, VE65, VE66, VE67, VE68, VE69, VE70 | Cadastro manual de obrigações, anexos privados e lembretes; pagamento confirmado uma vez. Jurisdição VE70 é investigação P3; não presumir quitação ou regra legal. | ED25/FT06/FT07 |
| EV13 | Orçamentos | P1 | VE71, VE72, VE73 | Separar limite monetário, limite físico e estimativa de conversão; preservar período, unidade e mudanças de orçamento. | IA-066; Dinheiro |
| EV14 | Custos e custo total de propriedade | P1 | VE74, VE75, VE76, VE77, VE78, VE83 | Custos por veículo e período; separar caixa de custo econômico; financiamento, depreciação e aquisição sem dupla contagem; comparação com base equivalente. | IA-059/I17; FT10 |
| EV15 | Previsões financeiras | P2 | VE79, VE80 | Reservas e previsão anual são planejamento, não despesa paga; atualizar a partir de dados autorizados e premissas rastreáveis. | I17; Dinheiro/ED29 |
| EV16 | Utilização profissional e rentabilidade | P3 | VE84, VE85 | Relacionar receitas e custos à atividade voluntariamente; cálculo gerencial simples, não operação de frota, contabilidade fiscal ou rastreamento. | Dinheiro/EV08/EV14 |
| EV17 | Compartilhamento e rateios | P2 | VE11, VE86 | Separar proprietário, escopo, motorista, pagador e participantes; autorização e rateio explícitos, sem acesso a dados particulares. | ED10–ED14/ED23; FT07 |
| EV18 | Integrações com demais módulos | P1 | VE87, VE88, VE89, VE90, VE91 | Um registro confirmado com vínculos estáveis; integrar Dinheiro, Tarefas/Agenda, Patrimônio, Compras e Rotina sem nova contabilidade. | I17/I18/FT09 |
| EV19 | Histórico, importação e exportação | P1 | VE92, VE93 | CSV e relatório por escopo autorizado; exportação básica, importação revisável e idempotente; arquivamento mantém histórico. | IA-059/FT16/FT08 |
| EV20 | Serviços externos e recursos experimentais | P4 | VE44, VE94, VE95, VE96 | GPS voluntário, preços externos, OBD-II e IA ficam em investigação; VE94 mantém P3 histórico. Sem acesso contínuo, diagnóstico automático ou dependência para operação básica. | FT07/CE22/CE40 |

## 5. Matriz de rastreabilidade — 96 propostas originais

Título, ação e prioridade copiados do DOC-24. Apenas a última coluna é classificação nova. Conferência programática: 96 IDs únicos, VE01 a VE96, cada um alocado uma vez; 20 frentes não vazias.

| ID original | Proposta original | Ação original | Prioridade original | Frente primária proposta |
|---|---|---|---|---|
| VE01 | Múltiplos veículos ativos | Melhorar | P1 | EV02 |
| VE02 | Automóveis e motocicletas | Melhorar | P1 | EV01 |
| VE03 | Veículos elétricos | Melhorar | P1 | EV01 |
| VE04 | Veículos híbridos | Acrescentar | P2 | EV07 |
| VE05 | Bicicletas e bicicletas elétricas | Investigar | P3 | EV01 |
| VE06 | Marca, modelo e ano | Acrescentar | P1 | EV01 |
| VE07 | Identificação opcional de placa | Acrescentar | P2 | EV01 |
| VE08 | Tipo de motorização | Melhorar | P1 | EV01 |
| VE09 | Capacidade dos tanques | Acrescentar | P2 | EV07 |
| VE10 | Capacidade nominal da bateria | Acrescentar | P2 | EV07 |
| VE11 | Veículos particulares e compartilhados | Melhorar | P1 | EV17 |
| VE12 | Arquivamento de veículos vendidos | Acrescentar | P1 | EV02 |
| VE13 | Histórico de propriedade | Acrescentar | P2 | EV01 |
| VE14 | Transferência autorizada de registros | Investigar | P3 | EV02 |
| VE15 | Registro rápido de abastecimento | Melhorar | P1 | EV03 |
| VE16 | Quantidade abastecida explícita | Melhorar | P1 | EV03 |
| VE17 | Preço unitário | Melhorar | P1 | EV03 |
| VE18 | Valor efetivamente pago | Melhorar | P1 | EV03 |
| VE19 | Abastecimentos parciais | Melhorar | P1 | EV03 |
| VE20 | Abastecimentos esquecidos | Acrescentar | P1 | EV03 |
| VE21 | Validação de intervalos de consumo | Melhorar | P1 | EV04 |
| VE22 | Tratamento de combustíveis misturados | Melhorar | P1 | EV04 |
| VE23 | Suporte a GNV | Acrescentar | P2 | EV07 |
| VE24 | Separação entre litros, m³ e kWh | Melhorar | P1 | EV04 |
| VE25 | Consumo em km/L | Melhorar | P1 | EV04 |
| VE26 | Consumo em L/100 km | Acrescentar | P2 | EV04 |
| VE27 | Consumo em km/kWh | Melhorar | P1 | EV04 |
| VE28 | Consumo em kWh/100 km | Acrescentar | P2 | EV04 |
| VE29 | Registro de recargas domésticas | Acrescentar | P2 | EV07 |
| VE30 | Registro de recargas públicas | Acrescentar | P2 | EV07 |
| VE31 | Identificação de postos e estações | Acrescentar | P2 | EV03 |
| VE32 | Comparação histórica de preços | Acrescentar | P2 | EV03 |
| VE33 | Histórico independente do hodômetro | Melhorar | P1 | EV05 |
| VE34 | Validação de quilometragem | Melhorar | P1 | EV05 |
| VE35 | Correção de registros incorretos | Melhorar | P1 | EV05 |
| VE36 | Quilometragem estimada | Melhorar | P1 | EV05 |
| VE37 | Distinção entre leitura real e estimada | Melhorar | P1 | EV05 |
| VE38 | Registro manual de deslocamentos | Acrescentar | P2 | EV08 |
| VE39 | Classificação de deslocamentos | Acrescentar | P2 | EV08 |
| VE40 | Distâncias recorrentes | Acrescentar | P2 | EV08 |
| VE41 | Previsão de custo de viagem | Acrescentar | P2 | EV09 |
| VE42 | Pedágios e estacionamentos | Integrar | P2 | EV09 |
| VE43 | Identificação opcional de motorista | Acrescentar | P2 | EV08 |
| VE44 | Rastreamento GPS voluntário | Investigar | P4 | EV20 |
| VE45 | Motor compartilhado de manutenção | Integrar | P1 | EV10 |
| VE46 | Manutenção por data | Melhorar | P1 | EV10 |
| VE47 | Manutenção por quilometragem | Melhorar | P1 | EV10 |
| VE48 | Critério do primeiro vencimento | Melhorar | P1 | EV10 |
| VE49 | Intervalos específicos por veículo | Melhorar | P1 | EV10 |
| VE50 | Modelos conforme motorização | Melhorar | P1 | EV10 |
| VE51 | Histórico individual de serviços | Melhorar | P1 | EV11 |
| VE52 | Registro de peças substituídas | Acrescentar | P2 | EV11 |
| VE53 | Registro de oficinas | Acrescentar | P2 | EV11 |
| VE54 | Orçamentos de reparos | Acrescentar | P2 | EV11 |
| VE55 | Comparação de orçamentos | Acrescentar | P3 | EV11 |
| VE56 | Garantia de peças e serviços | Integrar | P2 | EV11 |
| VE57 | Histórico de pneus | Acrescentar | P2 | EV11 |
| VE58 | Rodízio de pneus | Acrescentar | P2 | EV11 |
| VE59 | Histórico de baterias | Acrescentar | P2 | EV11 |
| VE60 | Registro de inspeções | Acrescentar | P2 | EV11 |
| VE61 | Controle de IPVA | Melhorar | P1 | EV12 |
| VE62 | Controle de licenciamento | Acrescentar | P1 | EV12 |
| VE63 | Controle de seguros | Melhorar | P1 | EV12 |
| VE64 | Renovação de seguros | Acrescentar | P2 | EV12 |
| VE65 | Registro de multas | Acrescentar | P2 | EV12 |
| VE66 | Registro de pagamentos | Integrar | P1 | EV12 |
| VE67 | Documentos privados vinculados | Integrar | P2 | EV12 |
| VE68 | Histórico de ocorrências | Acrescentar | P2 | EV12 |
| VE69 | Lembretes personalizados | Melhorar | P1 | EV12 |
| VE70 | Vencimentos conforme jurisdição | Investigar | P3 | EV12 |
| VE71 | Orçamento monetário de combustível | Melhorar | P1 | EV13 |
| VE72 | Orçamento por volume ou energia | Melhorar | P1 | EV13 |
| VE73 | Histórico de orçamentos | Acrescentar | P1 | EV13 |
| VE74 | Custo mensal por veículo | Melhorar | P1 | EV14 |
| VE75 | Custo por quilômetro | Acrescentar | P1 | EV14 |
| VE76 | Custo por categoria | Acrescentar | P2 | EV14 |
| VE77 | Custo total de propriedade | Acrescentar | P2 | EV14 |
| VE78 | Financiamentos e parcelas | Integrar | P2 | EV14 |
| VE79 | Reservas para manutenção | Integrar | P2 | EV15 |
| VE80 | Previsão anual de despesas | Acrescentar | P2 | EV15 |
| VE81 | Comparação personalizada etanol × gasolina | Melhorar | P1 | EV06 |
| VE82 | Comparação combustão × elétrico | Acrescentar | P2 | EV06 |
| VE83 | Comparação entre veículos | Acrescentar | P2 | EV14 |
| VE84 | Registro de receitas relacionadas | Integrar | P2 | EV16 |
| VE85 | Rentabilidade operacional | Acrescentar | P3 | EV16 |
| VE86 | Rateio de custos entre moradores | Integrar | P2 | EV17 |
| VE87 | Integração com Dinheiro | Melhorar | P1 | EV18 |
| VE88 | Integração com Tarefas e Agenda | Melhorar | P1 | EV18 |
| VE89 | Integração com Patrimônio | Integrar | P2 | EV18 |
| VE90 | Integração com Compras | Integrar | P2 | EV18 |
| VE91 | Integração com Rotina | Integrar | P2 | EV18 |
| VE92 | Importação e exportação CSV | Acrescentar | P1 | EV19 |
| VE93 | Relatório de histórico veicular | Acrescentar | P2 | EV19 |
| VE94 | Consulta externa de preços | Investigar | P3 | EV20 |
| VE95 | Integração com dispositivos OBD-II | Investigar | P4 | EV20 |
| VE96 | Diagnóstico automotivo por IA | Investigar | P4 | EV20 |

## 6. Entidades e invariantes compartilhados

Veículo (identidade, tipo, propulsão, estado, escopo, proprietário); leitura de hodômetro (data, unidade, origem, real/estimada, correção); abastecimento/recarga (fonte energética, quantidade, unidade, preço, total efetivo, referência de pagamento); intervalo de consumo (âncoras, registros, distância, quantidade, validade e motivo); deslocamento (opcional, manual, finalidade, distância); plano de manutenção (bem, regra de recorrência por data/uso, responsável, fonte); serviço realizado (execução, peças, prestador, referência de despesa); obrigação/documento (prazo, estado informado, autorização); orçamento (período, limite, unidade); despesa/receita (registro canônico ou vínculo com fonte especializada, estado, pagador); rateio (acordo, participação, pagamento); previsão (premissas, data de referência, validade); exportação autorizada.

Esta é arquitetura conceitual, não modelo físico de banco nem decisão de migrar tabelas. Preferir identidade estável e relação explícita com registro existente. Um veículo pode ser particular dentro de casa; ser motorista não implica propriedade, autorização para exportar ou visualizar todos os gastos. Toda leitura/agregação/importação/edição deve respeitar autorização no servidor. Compartilhar referência não concede acesso a documento. Preservar política de exclusão de dados pessoais, com consequências claras para registros compartilhados; arquivamento não é exclusão obrigatória.

## 7. Regras quantitativas — exemplos novos, não transcrição

### Consumo

Intervalo tanque-cheio a tanque-cheio: distância real entre âncoras / soma de quantidades repostas após primeira âncora até segunda inclusive, quando comparáveis. Não incluir a quantidade da primeira âncora. Abastecimentos intermediários parciais válidos entram na soma. Ex.: 10.000→10.400 km, 10 L parciais e 30 L no fechamento: 400/40 = 10 km/L. Caso quantidade/preço necessário ausente, abastecimento esquecido, sequência inválida ou mistura de combustíveis sem atribuição confiável: sinalizar intervalo não comparável e não usar no cálculo específico. Quantidade pode ser informada diretamente ou derivada de total e preço confiáveis; guardar origem. Não estimar combustível residual a partir apenas do combustível final. Média global ponderada: soma de distância / soma de quantidade nos intervalos válidos da mesma unidade e categoria, não média aritmética dos km/L. Para eletricidade, registrar kWh e definir condição de comparação (estado de carga/intervalo, energia de tomada ou bateria); não aplicar ingenuamente tanque cheio. Híbridos: separar energia e combustível; distância por fonte só se comprovada, custo energético total por km pode usar total efetivamente medido e distância comum. Ausência de distância ou denominador zero: indicador indisponível.

### Comparação de combustíveis e previsão

Custo energético por km = preço unitário / eficiência em unidade compatível. Gasolina R$ 6,20/L e 12 km/L = R$ 0,51667/km; etanol R$ 4,30/L e 8,5 km/L = R$ 0,50588/km; limiar de equilíbrio do etanol = 6,20 × 8,5/12 = R$ 4,39167/L. São exemplos do DOC-24, recalculados sem alterar original. Se não houver amostras pessoais suficientes, distinguir estimativa genérica editável. Custo total de viagem = distância/eficiência × preço + despesas adicionais previstas; com 500 km, 12 km/L, R$ 6,20/L e R$ 80 adicionais = R$ 338,33; rateio igual ilustrativo = R$ 169,17 por pessoa com ajuste de centavos na liquidação. Nenhuma previsão cria pagamento automático.

### Orçamento

Limite de R$ 500 e limite de 80 L são compromissos distintos. Se o preço muda de R$ 6,00 para R$ 6,50, orçamento monetário permanece R$ 500, volume permanece 80 L e estimativa monetária do volume muda de R$ 480 para R$ 520. Gasto efetivo permanece conforme registros. Volume consumido é medido pelos registros em unidade compatível, não pelo valor dividido pelo último preço do período. Se faltarem quantidades, indicar incompletude; não apresentar saldo volumétrico falso. Não somar L, m³ e kWh.

### Manutenção

Próxima manutenção: primeiro critério conhecido aplicável entre data e quilometragem de referência, sem substituir medição real por projeção. Exemplo DOC-24: 64.000 km, limite de 65.000 km, média estimada 40 km/dia, prazo calendário 60 dias → estimativa de 25 dias por km. Se média desconhecida, prazo por km fica sem previsão de data; verificar km real e mostrar critério conhecido. Se km real ultrapassa limite, sinalizar vencido, não esperar data prevista. Sem última execução ou km base confiável, pedir dados; não afirmar que serviço está em dia. Sugestões são configuráveis; instruções do fabricante prevalecem. Execução só após confirmação, com data efetiva, custo e vínculo. Atualizar próximo ciclo após execução confirmada.

### Custos e uso profissional (complemento novo da seção truncada)

Separar fluxo de caixa (pagamentos e recebimentos reais) e custo econômico (energia, manutenção, juros, depreciação estimada e outros custos atribuíveis). Não somar aquisição, principal de parcelas e depreciação como se fossem a mesma medida econômica. Exemplo fictício novo: receita operacional R$ 4.000; combustível R$ 850, pedágios R$ 150, manutenção paga R$ 200, seguro atribuível R$ 100; saldo operacional simplificado R$ 2.700 antes de tributos, financiamento, depreciação e demais despesas. Se 1.500 km profissionais comprovados, receita/km R$ 2,67 e saldo simplificado/km R$ 1,80. Se distância profissional ausente, não dividir pela distância total automaticamente. Rateio de custos mistos depende de critério informado. Não confundir saldo simplificado com lucro líquido, declarar impostos ou substituir contador. Não recomendar rastreamento permanente nem plataforma de gestão de motorista. VE84 permanece P2 histórico (integração de receitas), VE85 P3 (rentabilidade); decisão depende de demanda após núcleo pessoal.

## 8. Integrações e responsabilidades

| Destino/origem | Fluxo proposto | Invariante |
|---|---|---|
| Dinheiro / I17 | Abastecimento e manutenção executada alimentam despesas; obrigação futura vira previsão | Uma movimentação real contabilizada uma vez; vínculo com fonte, edição e estorno consistentes |
| Hoje / I18 | Aviso de manutenção por prazo ou km real/estimado | Aviso não implica tarefa criada nem execução automática; confirmação do usuário |
| Tarefas/Agenda | Tarefa/compromisso opcional vinculado à ocorrência de manutenção/obrigação | Reutilizar identidade, recorrência e lembrete; evitar alerta duplicado |
| Patrimônio / ED24–29 | Veículo como categoria de bem, manutenção, documentos, garantia, serviço e histórico | Reaproveitar motor sem cadastros redundantes; modelo específico de uso preservado |
| Compras | Peças e materiais necessários ou reposição autorizada | Previsão/lista não é despesa paga; aquisição vinculada quando confirmada |
| Rotina/Projetos | Planejar deslocamento e viagem manualmente, compartilhar somente informações autorizadas | Disponibilidade não inferida por GPS ou atividade digital |
| Notas/Documentos/Exportação | Referências, comprovantes privados, histórico autorizado | Identidade e permissão verificadas; exportação e exclusão coerentes |
| Gamificação | Eventual reconhecimento de manutenção ou tarefa elegível, opt-in | Não estimular consumo, gastos, direção, quilometragem ou competição perigosa; eventos idempotentes |

Reaproveitar FT01 recorrências, FT06 notificações, FT07 permissões, FT08 sincronização e desfazer, FT09 automações, FT10 análises, FT12 pesquisa, FT13 direitos, FT16 portabilidade. Fundações propostas e relações preliminares, não novos IDs de integrações oficiais. Validar regras de falha, offline, reenvio, conflitos, edição, exclusão, escopo, revogação e reconciliação I17/I18.

## 9. Comercialização e custos

Grátis proposto: cadastro operacional, registro de abastecimento/recarga, leituras reais, manutenção essencial, avisos, despesas confirmadas, histórico essencial autorizado e exportação básica. Plus hipotético: tendências e comparação avançada, previsões, análise econômica de propriedade, modelos/automações avançadas, armazenamento adicional e relatórios personalizados. CE15–24, CE30–31 e etapa 12.7 regem a revisão transversal. Não declarar direitos atualmente existentes nem aprovar limites de veículos/serviços neste lote. Não tornar avisos essenciais ou acesso aos próprios dados dependentes de Plus. Escopo coletivo premium é futuro; autorização de acesso não depende do pagamento de outro morador. Cálculos determinísticos locais, servidor para persistência autorizada e integridade, consultas seletivas, paginação e cache seguro; anexos privados com custo medido, importações idempotentes. APIs de preços, mapas, OBD-II e IA não são dependências do núcleo. Não presumir tarifas externas nem recomendar diagnóstico automotivo por IA.

## 10. Sequência de evolução proposta

0. Integridade: preservar histórico, consumo comparável, múltiplos veículos e orçamento correto; reconciliar IA-058/059/066, I17/I18 e estabilização existente.
1. Núcleo operacional: identidade, classificação, abastecimento/recarga, hodômetro e manutenção.
2. Integração compartilhada: patrimônio, recorrência, documentos e despesas sem dupla contagem; permissões e sincronização.
3. Análises e planejamento: orçamento, custos, previsões, exportação e comparação; incluir capacidades elétricas/híbridas conforme demanda e validade dos dados.
4. Expansão seletiva: viagens, escopos compartilhados/rateios, uso profissional e conveniências após validar fundamentos.
5. Experimental: serviços externos, GPS, OBD-II, IA; apenas investigação futura com segurança, privacidade, demanda e custo validados.

Não é calendário, nem aprovação para alterar roadmap vigente. Cada fase depende de evidência, fundações e decisão de produto na terceira curadoria. Não colocar todas as 20 frentes no lançamento.

## 11. Critérios de aceitação propostos para validação futura

| Cenário | Resultado esperado |
|---|---|
| Dois veículos ativos autorizados, primeiro sem acesso | Exibir os autorizados; agregação não é bloqueada pela posição na lista |
| Venda/arquivamento | Retirar de operação corrente, manter histórico autorizado e despesa correspondente |
| Desativar serviço recorrente | Histórico realizado permanece nos relatórios; não gera nova previsão |
| Histórico com mais de 200 serviços | Sem truncamento silencioso; paginação, exportação e migração validadas |
| Exclusão deliberada e Desfazer | Consequências informadas; persistência e reversão coerentes com servidor, privacidade e sincronização |
| Tanque cheio + parcial + cheio | Contabilizar 40 L e 400 km no exemplo, 10 km/L |
| Combustível final distinto ou mistura residual incerta | Não atribuir consumo exclusivamente a um tipo sem base |
| Quantidade desconhecida/preço ausente | Não tratar desconhecido como zero; usar dado explícito confiável quando disponível |
| Energia e combustíveis diferentes | Sem agregação de unidades incompatíveis; métricas específicas válidas |
| Hodômetro editado, regressão, troca, registro retrospectivo | Preservar origem e correções; não sobrescrever leitura real com projeção |
| Limite por km e data | Mostrar primeiro critério conhecido; ausência de média não implica ausência de vencimento |
| Orçamento físico e preço variável | Limite original permanece; estimativa monetária muda; saldos medidos separadamente |
| Despesa prevista → executada | Uma despesa efetiva, não duplicar com registro especializado ou previsão |
| Rateio com centavos | Soma das partes é igual ao valor confirmado, sem aumentar total |
| Alterar/estornar serviço ou abastecimento | Recalcular dependências e vínculo financeiro sem dupla contagem |
| Conexão falha, retry, troca de conta | Fila isolada, idempotência, autorização e estado reconciliado |
| Morador sem direito a veículo/documento | Nenhum dado, título, agregado ou arquivo privado revelado |
| Exportar e importar CSV | Dados autorizados, unidades, datas e IDs tratados; revisão de linhas inválidas e duplicidades |
| Comparar veículos e custos | Mesma base temporal/uso; estimativas explicitadas; denominador ausente indisponível |
| Downgrade | Preservar registros essenciais; não apagar histórico, alertas ou permissões essenciais |

Cenários ainda não executados; resultados acima são requisitos, não evidência de aprovação ou correção. Avaliar testes existentes __tests__/carro.test.ts, cadastrar-carro.test.ts, dinheiro.test.ts, ligacoes.test.tsx e cobertura de servidor antes de propor novas implementações.

## 12. Indicadores, exclusões e checkpoint

Métricas candidatas: primeiro veículo + primeiro registro válido, proporção de intervalos comparáveis entre intervalos avaliáveis, serviços executados vs. planejados, adesão a avisos, retenção de usuários que registram abastecimento/manutenção, despesas vinculadas sem duplicidade, falhas de sincronização/reconciliação, uso de exportação e valor percebido de análises. Definir denominadores, janelas, fontes e opt-in; não coletar placa, trajeto, valores financeiros privados ou documentos como telemetria desnecessária. Sem baseline atual, nenhuma meta ou taxa inventada.

Adiar GPS contínuo, rastreamento de moradores, frota empresarial, despacho de motoristas, integração direta com autoridades, consulta universal de multas, diagnóstico automático, dispositivos externos e marketplace. VE44/94/95/96 mantidas como investigações históricas, não descartadas silenciosamente. Não determinar obrigações legais sem fonte oficial e jurisdição; manual como ponto de partida.

**Resultado:** 96 VE originais vinculadas uma vez a 20 EV contextuais revisadas. Nenhum original ausente foi inventado. Segunda curadoria com cobertura temática das 354 frentes (334 originais + 20 reconstruídas), 2.930 propostas originais + 72 requisitos novos RPR. Não equivalem a recuperação literal de 3.002 propostas, aprovação, deduplicação ou implementação. O acervo v0.11 permanece imutável. Próxima etapa: 3.1 — inventário mestre, retomando a metodologia DOC-47; reconciliar identificadores, variantes, referências, evidências e prioridades antes de deduplicação global. A etapa 3.1.2 original segue incompleta como transcrição. Não iniciar design nem alterar aplicação.
