# Homya Product Intelligence — análise coletiva com privacidade

Data: 29/11/2026. Proposta de evolução do [Homya 2.0](README.md), solicitada por Marcel para identificar padrões de uso e orientar decisões de produto. Escopo autorizado: desenho e investigação; nenhuma coleta nova, migração, rastreamento ou publicação autorizada por este documento.

## Finalidades e separação

Inteligência pessoal serve ao usuário e acessa somente o contexto autorizado; inteligência de produto serve à melhoria do Homya por estatísticas coletivas. Não compartilhar memória pessoal, conversas, registros de saúde ou contexto individual com analistas, fornecedores de analytics ou modelos de produto. Não vender dados, fazer publicidade comportamental ou treinar modelos de terceiros com estes dados. Não usar análise coletiva para inferir diagnóstico, vulnerabilidade ou valor de uma pessoa. Não otimizar tempo de tela às custas de bem-estar.

LGPD arts. 5, 6, 7, 11, 12, 18 e 46: identificador aleatório ou hash não é anonimização por si só; séries de rotina e combinações raras podem reidentificar. Tratar dados intermediários vinculáveis como pessoais; validar base legal por finalidade, transparência, necessidade, retenção, direitos, segurança e risco antes da coleta. Dados sensíveis excluídos do escopo comportamental inicial, inclusive inferências e proxies. Não pressupor que o uso do app implica consentimento. Proposta inicial: participação voluntária separada, desligada por padrão, revogável, sem redução de funcionalidades. Separar telemetria operacional estritamente necessária da pesquisa opcional. Revisão jurídica e de privacidade antes de ativar.

Referências oficiais: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm ; https://www.gov.br/anpd/pt-br/acesso-a-informacao/perguntas-frequentes ; https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-debate-conceito-e-aplicacao-da-anonimizacao-durante-a-semana-dados-br-2026 .

## Base existente (verificada em código, não no banco)

src/dados/uso.ts: medir(name, props) enfileira name, props, household_id, user_id e envia a usage_events; fila volátil e global; registrarErro envia mensagem e origem de erro. src/dados/uso-regras.ts: normaliza aba, plataforma e versão; origem inclui parâmetros de campanha. docs/product/modulos/observabilidade.md: Sentry e painel existentes; achados IA-104 e IA-105 pendentes. Isto é telemetria identificável, não anônima. Antes de expansão: auditar todos os chamadores medir, esquema/RLS/grants/retencão de usage_events, painel, logs, Sentry e troca de conta, validar achados prévios; revisar props arbitrárias, strings de erro e campanhas que possam conter dados pessoais. Não colocar eventos comportamentais novos nessa trilha até concluir auditoria. Não alterar PWA antigo.

## Catálogo de hipóteses e métricas propostas

Somente enums e contagens limitadas; campos a aprovar por evento, sem texto livre. Dados em faixas e janelas amplas; métricas derivadas de conteúdo privado somente após análise de risco específica, com exclusão de domínios sensíveis e desconhecidos. O MVP de analytics pode iniciar somente com eventos de interação.

| Evento lógico / agregado candidato | Dimensão permitida a avaliar | Decisão de produto |
|---|---|---|
| fluxo de primeiro plano | etapa, sucesso/abandono, faixa de duração | reduzir passos até plano útil |
| proposta IA revisada | aceita/editada/recusada, contagem de itens alterados | corrigir sugestões |
| geração falhou | código de erro fechado, faixa de latência | melhorar confiabilidade |
| ferramenta usada | ID de ferramenta não sensível em allowlist | priorizar integrações |
| rotina configurada | padrão amplo fixo/alternado/flexível, outros agrupados | criar modelos de rotina |
| carga de rotina semanal | faixa de quantidade de ações não sensíveis | reduzir excesso de planejamento |
| ação elegível registrada | conclusão/adiamento/pular, duração em faixa | avaliar flexibilidade |
| recursos combinados | pares predefinidos de ferramentas não sensíveis | identificar integrações úteis |
| solicitação não atendida | enum amplo de capacidade faltante, sem conteúdo | descobrir lacunas |
| utilidade de plano | resposta opcional útil/não útil, sem texto | avaliar benefício percebido |
| custo IA | família de modelo, faixa de tokens/custo, tipo técnico de fluxo | sustentabilidade |

Não incluir nomes de tarefas, hábitos, metas ou planos, conteúdo de chat, notas, diagnósticos, medicamentos, humor/estresse, escores dos pilares, dados biométricos, fé, política, sexualidade, valores ou transações financeiras, coordenadas, IP no dataset, identificadores de conta/casa/aparelho, datas e horários exatos da rotina ou séries individuais exportáveis. Atributos desconhecidos ficam fora, não se usa IA para classificar texto privado para analytics. A combinação de dimensões precisa ser revisada, não apenas cada campo isolado.

## Arquitetura e retenção propostas

Separar operação pessoal, diagnóstico técnico e pesquisa de produto. Coleta opcional passa por validação de esquema e consentimento no servidor, sem confiar no cliente; descartar campos extras, bloquear payload sensível e limitar contribuições por conta/janela. Quando necessário para contar usuários únicos ou deduplicar, identificador rotativo por janela/finalidade, não compartilhado com analistas, armazenado em área restrita, sem junção com casa, marketing ou memória; tratar como pseudonimizado enquanto vinculável. Preferir agregação antes de persistir, não construir histórico comportamental individual. Credenciais e chaves somente servidor. Não enviar evento cru a IA.

Agregados candidatos: semana, código de métrica, dimensão ampla aprovada, contagem de contribuintes e numerador/denominador. Limite preliminar de 30 participantes distintos por célula (não garantia de anonimato), contribuição limitada por pessoa, suprimir células pequenas e complementares, impedir filtros arbitrários e ataques por diferença temporal, arredondar quando necessário; avaliar privacidade diferencial e risco de cruzamento antes de permitir relatórios mais detalhados. Sem exportação de linhas individuais ou consulta drill-down. Em piloto pequeno, não liberar relatórios comportamentais quando limiar não atingido; usar testes sintéticos e feedback voluntário separado.

Retenção proposta para intermediários indispensáveis: máximo de 30 dias, preferindo menos; eliminar antes se possível; retenção de agregados até 12 meses inicialmente, reavaliar finalidade, risco e necessidade. Revogação impede coleta futura e aciona exclusão dos intermediários vinculáveis e derivados não anônimos; explicar limites de agregados efetivamente anonimizados e backups. Validar fluxo de exclusão e políticas efetivas de acesso. Não presumir que os prazos ou limiares garantem conformidade.

Painel interno: acesso por papel, MFA quando disponível, trilha de auditoria, consultas predefinidas, nenhuma pesquisa por usuário. Separar dataset/políticas do banco operacional; definir se schema privado ou serviço isolado após auditoria de infraestrutura. Somente agregados aprovados podem alimentar resumo de IA para sugerir hipóteses, com denominador, período, incerteza e limitações; humanos validam antes de alterar produto. Não transformar correlação em causalidade nem impor plano individual baseado em média de grupo.

## Painel e ciclo de evolução

Áreas: ativação (tempo até primeiro plano útil, taxa de aplicação); qualidade IA (edição/recusa/falha); execução (carga, adiamentos e flexibilidade); ferramentas e integrações (uso combinado); confiabilidade (latência e falhas); sustentabilidade (custo de IA). Comparar grupos suficientemente grandes, considerar viés de opt-in, abandono, dados faltantes, sazonalidade e diferenças de contexto. Não comparar pessoas por produtividade ou saúde. Cada insight deve ter pergunta, fonte, período, amostra, limitação, hipótese, ação proposta, critério de sucesso e responsável; incorporar ao catálogo de oportunidades existente sem alterar prioridade automaticamente. Experimentos opt-in quando necessário; nada de dark patterns.

Exemplo fictício: entre participantes com rotina alternada, taxa de edição das propostas é maior que em rotina fixa. Hipótese: o gerador ignora tipos de dia. Conferir tamanho e composição das amostras, reproduzir com fixtures sintéticas, testar melhor solução, comparar taxa de correção sem aumentar carga; não concluir que pessoas de turno são menos disciplinadas.

## Roadmap incremental

PI-0: inventário de telemetria existente, revisão de privacidade, catálogo e threat model, revisão jurídica; testes sintéticos antes de coleta.
PI-1: esquema de eventos mínimos e allowlist, consentimento e revogação, testes de isolamento/troca de conta, deduplicação, retenção e ausência de conteúdo; painel de agregados sintéticos; revisar disclosures das lojas.
PI-2: piloto voluntário com eventos de interação somente; avaliar qualidade e limiares antes de exibir resultados.
PI-3: expandir para agregados de rotina/hábitos não sensíveis somente após revisão específica, testes de reidentificação, aprovação e evidência de utilidade; nenhum histórico individual no painel.
PI-4: relatórios de hipóteses, revisão humana e integração ao roadmap de curadoria.

Critérios de saída: zero conteúdo privado no payload/logs/relatórios nos testes; rejeitar campos extras; revogação e exclusão verificadas; isolamento por conta e papel; supressão e ataques de diferença testados; nenhum relatório abaixo do limiar; fluxo manual funciona sem analytics; avaliar impacto de bateria, rede e custo. Toda mudança funcional exige catálogo, docs:sync, verificar e CI conforme AGENTS.md. Sem ativação em produção antes da aprovação explícita.
