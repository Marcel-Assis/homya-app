# Homya 2.0: especificação oficial (Documentação mestre v0.4 — revisão de 01/12/2026)

> **Fonte oficial no repositório** desde 30/11/2026 (importada do arquivo enviado pelo Marcel, "Homya_2_Documentacao_Mestre_v0.4.md").
> **Direção vigente — DEC-M-015 (02/12/2026):** Homya é ecossistema visual e operacional que a IA escolhida pelo usuário consegue organizar e operar por capacidades autorizadas. [arquitetura-core.md](arquitetura-core.md) é a referência canônica; a seção 21.13 prevalece sobre qualquer indicação anterior de provedor obrigatório, gateway próprio como caminho crítico ou limitação da IA à interpretação. A documentação anterior é mantida como histórico, não como instrução conflitante.
> **Precedência histórica:** a seção 21 (DEC-M-006, aprovada em 01/12/2026) prevalece quanto à arquitetura e posicionamento; a seção 20 continua válida nos demais pontos e a seção 0 limita o escopo do MVP. A revisão preserva as decisões de segurança e publicação. Detalhes técnicos: [arquitetura-core.md](arquitetura-core.md).
> Estado real, lotes e evidências: [execucao.md](execucao.md). Auditoria de 30/11: [auditoria-2026-11-30.md](auditoria-2026-11-30.md).
> Escopo congelado do MVP: [mvp.md](mvp.md). Decisões de arquitetura: ADRs 0005 a 0007 em [docs/product/decisoes](../../product/decisoes/README.md).
> **Diferenças em relação ao arquivo original:** (1) a seção 7 foi generalizada: os dados do caso real do fundador ficam só na conta dele, nunca no Git
> (regra da própria seção 7 e da 17); (2) onde o texto diz "PWA HTML/CSS/JS", o app real é **Expo (React Native + web) em TypeScript**, exportado
> como SPA no Cloudflare Workers (homya.app) e publicado nas lojas pelo EAS; o PWA HTML/CSS/JS (`casa-em-dia`) está aposentado desde 01/11
> e não se mexe nele (veja a auditoria, conflito C1). Nada aqui comprova implementação: o status de cada requisito está em [mvp.md](mvp.md).

## 0. Diretriz prioritária — entrega do MVP e disciplina de escopo

Esta seção prevalece sobre qualquer interpretação expansiva das demais seções. Os requisitos posteriores representam a visão evolutiva, não uma lista de condições para lançar o MVP. O objetivo é entregar valor utilizável rapidamente, validar no cotidiano e avançar para monetização; não perseguir perfeição antes de publicar.

### Escopo inicial e critérios de saída

- Inteligência contextual com memória persistente, editável e execução autorizada de ações reais.
- Fluxo completo: pedido em linguagem natural → plano integrado → execução → Hoje → acompanhamento → replanejamento diante de imprevisto → feedback. Validar com escala alternada, pouco sono e compromisso inesperado, preservando compromissos protegidos.
- Compras: necessidade → pesquisa real em fonte permitida → comparação com preço, disponibilidade e orçamento quando verificáveis → link de compra → registro manual ou importação disponível. Checkout nativo, compras automáticas e pós-venda sofisticado não bloqueiam o MVP.
- Reaproveitar tarefas, hábitos, agenda, planos, compras, finanças e notificações existentes conforme auditoria. Não reconstruir módulos estáveis por preferência estética ou tecnológica.
- Feedback contextual simples, eventos mínimos autorizados, indicadores essenciais e acesso restrito; relatórios sofisticados, experimentos A/B e dashboards elaborados ficam para depois.
- Interface limpa, consistente, responsiva, acessível e funcional, com estados de erro, carregamento e vazio. Não exigir animações, design system abrangente ou polimento cosmético para liberar a versão.
- Persistência, isolamento de dados, autorização, privacidade, recuperação de falhas e testes de fluxos críticos são requisitos de entrega, não refinamentos opcionais. Não apresentar mocks como funções reais.

O agente deve auditar o código, mapear requisitos existentes e lacunas, propor um escopo fechado de MVP com critérios verificáveis e estimativas, e registrar no documento vivo. Se houver dependência externa indisponível, adotar alternativa funcional permitida ou retirar explicitamente a capacidade do escopo mediante decisão quando afetar a proposta central. Não simular sucesso.

### Priorização e regra contra desenvolvimento infinito

Classificar trabalho em P0 (bloqueia fluxo essencial, segurança ou integridade), P1 (necessário para aceitação do MVP), P2 (melhoria após entrega) e P3 (exploração futura). Implementar P0/P1 primeiro; registrar P2/P3 no backlog sem iniciar automaticamente. Toda nova proposta deve indicar impacto, evidência, esforço, risco e se bloqueia a entrega. Após congelar o escopo, só incluir novo requisito se resolver bloqueio real ou mediante aprovação explícita do fundador com ajuste de prazo/escopo. Evitar refatorações especulativas, ciclos repetidos de redesign e auditorias sem consequência prática.

A cada lote, entregar incremento integrado e testável; usar testes proporcionais às mudanças e executar regressão crítica antes de release. Ao concluir o escopo, interromper expansão e preparar publicação para uso real. Não exigir ausência absoluta de bugs: defeitos não críticos podem ser registrados com solução posterior, desde que não comprometam fluxos essenciais, dados, segurança ou direitos.

### Marcos de entrega e revisão

1. Auditoria curta e escopo congelado: mapa de capacidades, dependências, critérios de saída e plano de lotes.
2. MVP utilizável: fluxos essenciais completos, dados reais, testes críticos aprovados, deploy verificável e instruções de uso. Disponibilizar ao fundador assim que seguro.
3. Dogfooding: uso diário, correções de bloqueios e avaliação de utilidade. Proposta inicial: 14 dias de uso, ajustável com justificativa; não é exigência de perfeição nem prazo comercial garantido.
4. Beta comercial: avaliar evidências de valor, custo por usuário/resolução, confiabilidade, suporte, privacidade, requisitos de publicação e cobrança. Definir oferta mínima e testar disposição a pagar com usuários reais.
5. Monetização: lançar plano comercial quando critérios técnicos, jurídicos e operacionais forem atendidos; continuar evolução em ciclos curtos pós-lançamento.

Ao final de cada lote e em revisão semanal durante uso real, ChatGPT ou Claude deve avaliar: o que foi entregue e comprovado; o que falta para o próximo marco; bloqueios e dependências; progresso dos critérios de aceitação; utilidade, correções manuais, falhas, custo e feedback; decisão de lançar, corrigir ou adiar; próximo lote estritamente necessário. Não usar quantidade de commits, telas ou testes como substituto de valor. Com um único usuário, não generalizar resultados de mercado.

O agente pode recomendar mudanças e melhorias, mas deve distinguir recomendação de execução. Quando o MVP estiver apto, recomendar entrega em vez de iniciar outro ciclo de refinamento. Se não estiver apto, apontar exatamente o critério não atendido, a menor solução e a evidência necessária. Registrar decisões, responsáveis, estimativas e próximos passos em execucao.md. Não publicar comercialmente, contratar serviços pagos ou realizar mudanças irreversíveis sem autorização aplicável.

## 1. Missão e posicionamento

Transformar o Homya em um sistema operacional da vida pessoal, independente do fornecedor de inteligência artificial: um ecossistema de componentes integrados e personalizáveis que inteligências artificiais compatíveis podem descobrir, consultar, combinar e configurar sob autorização do usuário. A IA compreende a realidade, conversa, investiga e elabora estratégias; o Homya organiza o contexto operacional, valida propostas, coordena recursos e compromissos, executa ações autorizadas e acompanha resultados. A inspiração é JARVIS para a experiência integrada, não a obrigação de fornecer um modelo próprio, uma coleção de chatbots ou autonomia irrestrita. A experiência deve funcionar primeiro para o proprietário do produto, em uso cotidiano, e posteriormente ser generalizada para comercialização.

Princípio central: reduzir a carga mental sem retirar autonomia. O usuário expressa o que deseja em linguagem natural; o sistema identifica o que pode fazer, executa dentro das permissões, informa resultados e pede ajuda apenas quando necessário. Não prometer capacidades, integrações ou ações que não existam.

### Não objetivos

- Substituir profissionais de saúde, finanças ou outras áreas reguladas; diagnosticar ou prescrever.
- Automatizar compras, pagamentos, mensagens externas ou exclusões irreversíveis sem autorização específica.
- Construir um chatbot isolado que apenas responde com texto.
- Obrigar o usuário a preencher um cadastro extenso, manter dezenas de métricas ou cumprir rotinas rígidas.
- Reescrever o aplicativo ou substituir módulos existentes sem justificar a necessidade.

## 2. Experiência e requisitos funcionais

| ID | Capacidade | Critério de aceitação |
|---|---|---|
| F01 | Conversação contextual | Entende pedidos, correções e referências a planos existentes; pergunta apenas o indispensável. |
| F02 | Captura de conhecimento | Importa texto ou conversa fornecida pelo usuário, mostra proposta estruturada e permite revisão parcial antes de salvar. |
| F03 | Memória pessoal | Reutiliza preferências, horários, restrições e objetivos; permite consultar, corrigir, revogar e excluir informações. |
| F04 | Planejamento integrado | Um plano pode criar tarefas, hábitos, compras, métricas, eventos e lembretes vinculados, sem duplicação. |
| F05 | Orquestração diária | Combina compromissos, recorrências, energia declarada, tempo disponível, dependências e prioridades em uma agenda viável. |
| F06 | Replanejamento | Diante de imprevisto, atraso, cansaço ou mudança de horário, produz diferenças claras entre plano atual e proposto; preserva compromissos protegidos. |
| F07 | Execução | Executa operações suportadas por ferramentas autorizadas, confirma somente após sucesso e informa falhas parciais. |
| F08 | Proatividade | Sugere ações relevantes em momentos apropriados, respeitando horários silenciosos, limites e preferências. |
| F09 | Compras inteligentes | Registra necessidades, especificações, quantidades, prioridades, orçamento e dependências; pesquisa, recomenda e acompanha compras; execução financeira conforme seção 14. |
| F10 | Avaliação | Compara resultados com objetivos e linha de base; distingue observações, hipóteses e recomendações. |
| F11 | Aprendizagem por feedback | Aprende com correções explícitas, rejeições e dificuldades, sem converter toda inferência em fato permanente. |
| F12 | Continuidade | Mantém estado de planos, ações pendentes e histórico entre sessões e dispositivos, conforme capacidades reais. |
| F13 | Transparência e reversão | Exibe o que mudou, por quê, origem da decisão e como desfazer mudanças internas reversíveis. |
| F14 | Personalização | Permite editar horários, nomes, frequência, prioridade, métricas, notificações e nível de autonomia. |
| F15 | Degradação segura | Sem IA ou conexão, preserva acesso a dados locais disponíveis e operações convencionais suportadas; não inventa resultados. |

## 3. Orquestração: o núcleo do produto

O planejamento deve ser um serviço independente da interface de chat. Recebe um snapshot versionado do contexto, identifica restrições, gera alternativas, valida e aplica mudanças autorizadas. A IA interpreta intenções e explica decisões; um motor determinístico garante consistência.

### 3.1 Entradas

- Data, fuso horário, escala de trabalho, agenda, compromissos fixos e deslocamentos.
- Sono e energia informados voluntariamente; disponibilidade e preferências de descanso.
- Tarefas, prazos, duração estimada, janelas, recorrência, dependências, local e recursos.
- Objetivos, orçamento, compras pendentes, notificações e decisões anteriores.
- Imprevistos, atrasos, atividades concluídas, canceladas ou rejeitadas.
- Qualidade e atualidade dos dados: desconhecido não equivale a zero; estimativa não equivale a fato.

### 3.2 Restrições e prioridades

Restrições rígidas: compromissos protegidos, horários de trabalho, indisponibilidade, permissões, limites de orçamento e dependências obrigatórias. Restrições flexíveis: preferências de horário, duração ajustável, agrupamento de atividades, conveniência. Reservar intervalos e deslocamentos; não preencher automaticamente todo o tempo livre. Priorizar segurança, necessidades básicas, compromissos e prazos reais antes de otimizações de produtividade. Permitir que o usuário altere prioridades.

### 3.3 Algoritmo inicial

1. Capturar contexto e versão; identificar evento disparador e escopo.
2. Classificar intenção e identificar informações essenciais ausentes.
3. Bloquear compromissos rígidos e reservar margens de descanso e deslocamento.
4. Ordenar ações flexíveis por urgência, impacto, dependências e esforço; usar pesos configuráveis e explicáveis.
5. Alocar em janelas válidas; oferecer versão mínima de atividades quando apropriado.
6. Identificar conflitos e itens sem encaixe; não apagar nem ocultar silenciosamente.
7. Gerar diff: manter, mover, reduzir, adiar, sugerir cancelar ou adicionar.
8. Validar permissões, conflitos, recorrências, duplicidade e versão do contexto.
9. Aplicar automaticamente apenas mudanças cobertas por política autorizada; demais aguardam aprovação.
10. Registrar execução, explicar alterações e oferecer desfazer quando possível.

Evitar otimização global desnecessária a cada evento: replanejar apenas a janela afetada e dependências relevantes. Preservar estabilidade da agenda; mudanças pequenas não devem gerar reorganizações incessantes.

### 3.4 Exemplo: sono insuficiente e imprevisto

Pedido: “Dormi quatro horas e preciso resolver algo às 14h”. O sistema verifica se é plantão ou folga, pergunta duração/deslocamento do imprevisto se indispensável, preserva compromissos fixos, oferece reduzir atividades opcionais e reagendar limpeza ou estudo. Não recomenda compensar sono com medicamentos ou esforço excessivo. Mostra a nova agenda e os itens adiados. Se houver risco imediato, como dirigir com sonolência, sinaliza a necessidade de alternativa segura. Não presume diagnóstico nem cancela compromissos externos.

### 3.5 Outros cenários obrigatórios

- “Hoje não vou conseguir fazer nada”: oferecer versão mínima e descanso, sem punição ou acúmulo automático de tarefas.
- “Vou receber uma visita”: sugerir preparação da casa e compras, considerando prazo e orçamento.
- “Comprei os lençóis”: atualizar item existente e sugerir manutenção vinculada; não duplicar tarefas.
- “Não quero mais essa rotina”: suspender plano e revisar efeitos derivados; preservar histórico conforme preferência.
- “Mudei de escala”: recalcular apenas ocorrências futuras afetadas, preservando exceções e registros anteriores.
- “Resolva isso para mim”: identificar ação concreta, capacidade disponível e autorização; se impossível, explicar e oferecer alternativa.

## 4. Interface e interação

Preservar a tela Hoje como centro operacional e respeitar as decisões existentes de navegação até revisão explícita. A agenda continua acessível, com resumo do dia e linha do tempo. Usar círculos de conclusão consistentes com o produto. Não adicionar navegação paralela desnecessária.

- Hoje: resumo contextual, atividades por janela, compromissos, sugestões relevantes e ação rápida para imprevistos.
- Conversação: entrada por texto; voz opcional em fase posterior. Respostas com ações concretas, não apenas recomendações.
- Revisão: prévia de mudanças agrupadas por módulo; aprovar tudo ou selecionar itens; mostrar impacto e justificativa.
- Planos: objetivo, ações, métricas, compras, dependências, progresso e ajustes em um único lugar.
- Memória: informações conhecidas, fonte, data, edição, exclusão e controles de uso.
- Evolução: tendências e resultados com dados suficientes; não fabricar gráficos ou inferir causalidade.
- Notificações: deduplicação, prioridade, horários silenciosos, resumo e opção de reduzir frequência.

## 5. Arquitetura proposta (validar contra código existente)

Fluxo: interface → API de orquestração → montagem de contexto → adaptador de IA → proposta estruturada → validador determinístico → autorização → executor de ferramentas → módulos existentes → auditoria e feedback.

A arquitetura conhecida do projeto inclui PWA, Supabase e Cloudflare Worker; confirmar implementação, limites e convenções atuais antes de decidir onde cada serviço ficará. Reutilizar Planos Pessoais, Hoje, tarefas, hábitos, compras e notificações sempre que possível. Não criar tabelas paralelas para dados já existentes.

### 5.1 Componentes

| Componente | Responsabilidade |
|---|---|
| Context builder | Selecionar contexto mínimo relevante e autorizado; controlar versão e atualidade. |
| Provider adapter | Interface comum para diferentes modelos; saída estruturada, limites, timeout, fallback. |
| Intent router | Classificar consulta, criação, atualização, execução ou revisão; encaminhar ao serviço correto. |
| Planner | Gerar propostas e alternativas; não escrever diretamente no banco. |
| Scheduler | Validar horários, restrições, dependências e recorrências. |
| Policy engine | Determinar se ação é permitida, requer confirmação ou é proibida. |
| Tool registry | Catálogo de operações tipadas, escopos, validação, risco e reversibilidade. |
| Executor | Aplicar ações autorizadas, idempotentes e auditáveis. |
| Event processor | Processar mudanças de contexto, compras, conclusão, atrasos e revisões. |
| Evaluation service | Calcular métricas determinísticas e solicitar interpretação de IA apenas quando útil. |

### 5.2 Contratos lógicos de dados

Mapear para entidades existentes antes de migrar. Campos abaixo são requisitos conceituais, não nomes obrigatórios de tabelas.

- MemoryFact: id, owner, categoria, valor, fonte, confiança, sensibilidade, confirmação, validade, versão.
- Goal/Plan: id, owner, objetivo, status, prioridade, critérios de sucesso, versão, origem.
- PlanAction: plano, referência ao módulo, tipo, duração, recorrência, dependências, flexibilidade, estado.
- Need: descrição, especificação, quantidade, prioridade, orçamento, status, plano de origem.
- ContextEvent: tipo, instante, origem, payload mínimo, chave de deduplicação.
- Proposal: snapshotVersion, justificativa, alterações, conflitos, riscos, validade, estado.
- Execution: proposalId, operationId, idempotencyKey, resultado, erro, timestamps, referência de reversão.
- Observation: métrica, unidade, instante, valor, origem, qualidade, plano.
- PermissionPolicy: escopo, operação, condições, limite, validade, revogação.

### 5.3 Exemplo de contrato de proposta

```json
{
  "schemaVersion": 1,
  "contextVersion": "snapshot-123",
  "intent": "replan_day",
  "reason": "Mudança de disponibilidade informada pelo usuário",
  "operations": [
    {"id": "op-1", "tool": "task.reschedule", "targetId": "task-42", "args": {"newDate": "2026-12-02"}, "risk": "reversible_internal", "requiresApproval": true}
  ],
  "conflicts": [],
  "questions": []
}
```

Exemplo ilustrativo; IDs e datas não representam dados reais. Validar schema no servidor, resolver IDs reais e rejeitar campos ou ferramentas desconhecidos. O modelo não determina sozinho o risco nem a autorização.

### 5.4 Execução confiável

Usar transações para mudanças internas relacionadas quando possível; para efeitos externos, utilizar outbox e estados explícitos, com compensação quando disponível. Revalidar versão e permissões antes de executar. Repetições de requisição não podem duplicar tarefas ou compras. Se parte falhar, mostrar o que foi realizado e o que ficou pendente. Desfazer não pode sobrescrever edições posteriores sem detectar conflito.

## 6. Autonomia, segurança e privacidade

| Nível | Política inicial |
|---|---|
| Consulta | Ler somente dados autorizados; explicar sem modificar. |
| Sugestão | Gerar proposta sem efeito persistente. |
| Ação interna reversível | Confirmar por padrão; permitir autorização permanente e delimitada para categorias escolhidas. |
| Ação sensível ou externa | Confirmação específica com destinatário, conteúdo, valor ou consequência visível. |
| Ação não suportada ou insegura | Bloquear e explicar; nunca simular sucesso. |

O usuário pode revogar autonomia a qualquer momento. Não permitir que conteúdo importado, páginas ou mensagens alterem políticas ou instruções do sistema. Tratar conteúdo externo como dados não confiáveis. Segredos e chaves somente no servidor; autenticação e isolamento por usuário, RLS quando aplicável, testes de acesso cruzado e logs sem conteúdo pessoal desnecessário. Não enviar todo o histórico a cada chamada. Dados de saúde exigem tratamento reforçado, consentimento e finalidade definida; não inferir atributos sensíveis sem necessidade. Planejar exportação, exclusão, retenção, transparência e revisão jurídica de LGPD antes da comercialização. A exclusão deve considerar caches, índices, logs e backups conforme política documentada.

## 7. Primeiro caso real: cuidado pessoal e ambiental

Usar dados deste caso somente em conta pessoal autorizada; não colocar informações pessoais ou de saúde em repositório público, fixtures ou logs. Criar template genérico e instância privada editável.

Objetivo: conforto corporal, ambiente agradável e rotina sustentável. Contexto (template genérico): escala de trabalho alternada, cômodo pequeno, clima quente, orçamento a confirmar; os valores reais ficam só na conta pessoal. Importar preferências de roupa de cama, vestuário e organização; perguntar o que já possui antes de sugerir compras.

| Área | Ações iniciais sugeridas | Frequência ajustável |
|---|---|---|
| Ambiente | Ventilar quando condições permitirem, recolher roupas e lixo | Diária, 5–10 min |
| Limpeza | Limpar chão e superfícies conforme necessidade | Semanal ou conforme uso |
| Roupa de cama | Trocar lençóis; trocar fronhas antes se necessário | Semanal; fronhas conforme suor |
| Higiene | Cuidados corporais e bucais usuais, roupas limpas | Rotina diária simples |
| Vestuário | Separar roupas usadas, secar calçados e lavar tecidos adequadamente | Conforme uso |
| Compras | Priorizar itens faltantes e compatíveis com orçamento | Revisão quando necessário |
| Avaliação | Registrar conforto e satisfação, opcionalmente | Breve revisão semanal |

Compras candidatas: dois jogos de lençóis de algodão compatíveis com as medidas do colchão (informadas pelo usuário); fronhas; protetor respirável; coberta leve de algodão; toalhas; cesto ventilado; produtos suaves de higiene conforme necessidade; termohigrômetro opcional; roupas leves conforme inventário. Não atribuir preços sem fonte atual. Não criar pontuação de limpeza corporal nem incentivar higiene repetitiva. Em caso de desconforto persistente, orientar avaliação profissional, sem diagnóstico.

Ações mais demoradas podem ser propostas nas folgas; plantões recebem versão breve. Se usuário dormir mal ou tiver imprevisto, reduzir tarefas opcionais. Compra concluída pode habilitar manutenção correspondente após revisão. Métricas: conforto, satisfação ambiental, carga percebida e utilidade do plano, sem obrigação de registrar diariamente.

## 8. Custos, desempenho e confiabilidade

IA para interpretação, geração de propostas e análises complexas; código convencional para recorrências, cálculo, validação, notificações e operações CRUD. Contexto seletivo, cache apenas quando seguro, resumos versionados, limites por usuário e telemetria de tokens/latência sem conteúdo sensível. Modelos configuráveis por capacidade, custo e privacidade; sem dependência de um fornecedor. Evitar chamadas periódicas sem mudança relevante. Se orçamento ou serviço falhar, manter funções convencionais e indicar indisponibilidade. Definir SLOs após medir baseline real, não inventar desempenho.

## 9. Roadmap incremental e gates

| Lote | Entrega | Gate de conclusão |
|---|---|---|
| 0 | Auditoria do Homya Lab, branch, PRs, banco, testes e documento vivo | Mapa de reutilização, lacunas, riscos e decisões registrados. |
| 1 | Contrato de plano integrado e importação estruturada | Caso pessoal gera proposta revisável e ações vinculadas sem duplicação. |
| 2 | Contexto e memória editável | Preferências reutilizadas, isolamento e exclusão testados. |
| 3 | Motor de orquestração e replanejamento | Cenários de plantão, sono insuficiente e imprevisto passam sem conflitos. |
| 4 | Ferramentas e executor com políticas | Aprovação, idempotência, auditoria, falha parcial e reversão testadas. |
| 5 | Assistente integrado ao Hoje e feedback | Usuário realiza fluxo completo sem administrar módulos manualmente. |
| 6 | Proatividade e avaliação | Notificações úteis, limites respeitados, revisão de plano baseada em dados. |
| 7 | Dogfooding e refinamento | Uso real, atritos registrados e corrigidos; evidência de utilidade. |
| 8 | Preparação comercial | Segurança, privacidade, custos, onboarding, acessibilidade e suporte validados. |

Lotes podem ser paralelos quando não disputam contratos ou arquivos. Não iniciar migrações destrutivas ou publicação de dados pessoais sem autorização. Preservar fluxo de CI existente e adaptar testes somente com justificativa. Testes rápidos por área durante desenvolvimento, integração nos pontos de convergência e verificação de release antes de produção.

## 10. Estratégia de testes e validação pessoal

Testes unitários: recorrência, fuso, escala, dependências, restrições, prioridade, schema e política. Integração: importação → proposta → aprovação → módulos → Hoje; repetição de requisição; concorrência; falhas; isolamento de contas; exclusão de memória. E2E: replanejar dia, desfazer, editar plano, marcar compra, cancelar rotina, uso móvel e acessibilidade. Avaliações de IA com fixtures sintéticas: pedidos ambíguos, contexto contraditório, injeção de prompt, ferramentas inexistentes e solicitações de risco. Testar modelos diferentes com o mesmo contrato. Nunca usar dados pessoais reais em testes públicos.

Dogfooding inicial sugerido: quatro semanas, sem tornar o período um requisito rígido. Registrar tempo gasto administrando rotina, ações manuais evitadas, sugestões aceitas/rejeitadas, conflitos, duplicações, falhas, custo por usuário e percepção de utilidade. Baseline na primeira semana; metas quantitativas só após observação. Gate mínimo: nenhum conflito crítico conhecido, nenhuma ação não autorizada, nenhum vazamento entre usuários e nenhuma duplicação nos cenários testados. Revisar semanalmente o que ajudou, atrapalhou e precisa mudar.

## 11. Instruções permanentes para agentes de desenvolvimento

1. Ler AGENTS.md, documentação existente, `docs/evolution/homya-2/execucao.md`, branch ativa e PRs antes de modificar código. A branch `homya-2/lote-hospedeiro` é referência histórica a verificar, não garantia de estado atual.
2. Identificar capacidades existentes e reutilizá-las. Registrar diferenças entre esta visão e implementação atual; não presumir que propostas já estão em produção.
3. Atualizar documento vivo com decisões, arquivos, migrações, testes, PRs, bloqueios, próximos passos e critérios de aceitação.
4. Trabalhar em lotes abrangentes, paralelizando partes independentes, evitando testes completos repetitivos sem necessidade. Não reduzir cobertura para mascarar falhas.
5. Fazer mudanças pequenas o suficiente para revisão e rollback, mesmo dentro de lotes amplos. Preservar dados e compatibilidade.
6. Não alterar navegação, identidade visual, monetização ou permissões sem justificativa e validação quando houver impacto relevante.
7. Solicitar intervenção humana apenas quando indispensável: credenciais, decisão de produto material, ação irreversível ou autorização ausente.
8. Não declarar teste, merge, deploy ou execução bem-sucedidos sem evidência. Registrar limitações e trabalho pendente.
9. Manter especificação independente de fornecedor de IA e permitir evolução dos contratos por versão.
10. Ao terminar cada lote, relatar o que mudou, evidências, riscos, próximos passos e o que precisa ser testado pelo usuário.

## 12. Prompt inicial para qualquer IA de desenvolvimento

> Leia esta especificação e o documento vivo do Homya 2.0. Verifique o repositório, branch, PRs, arquitetura, módulos e testes atuais. Incorpore a visão de agente de inteligência pessoal ao roadmap existente, sem descartar decisões anteriores. Comece pelo lote 0 e avance para a integração do primeiro caso de uso quando houver condições. Reutilize os módulos existentes, mantenha a interface simples e implemente contratos independentes de fornecedor. Priorize orquestração diária, memória editável, execução autorizada e adaptação a imprevistos. Trabalhe em lotes abrangentes e paralelos quando seguro, mantenha documentação atualizada e apresente evidências reais. Não publique dados pessoais nem faça ações irreversíveis sem autorização. O produto deve funcionar primeiro para uso pessoal e evoluir com feedback real antes da comercialização.

## 13. Registro vivo de decisões e questões abertas

Decisões de visão: inteligência como núcleo; Hoje como centro operacional; uso pessoal primeiro; planos integrados; autonomia controlável; IA híbrida com regras determinísticas. Propostas a validar: modelo de dados, contratos, ordem de lotes, frequência de revisões e políticas iniciais de confirmação.

Questões abertas: estado atual do Homya Lab e PRs; quais módulos já possuem APIs internas; fornecedor inicial e orçamento de IA; limites de autonomia desejados; suporte offline real; política de retenção; integração futura de calendários e dispositivos; disponibilidade de notificações iOS; critérios comerciais após dogfooding.

Modelo de atualização por lote: data | responsável | objetivo | decisões | arquivos/PRs | migrações | testes e evidências | riscos/bloqueios | próximos passos. Manter histórico de decisões substituídas, com motivo, sem apagar rastreabilidade.

## 14. Homya Shopping — especificação ampliada

Esta seção amplia F09 e substitui qualquer interpretação de que compras devem permanecer apenas como listas. O objetivo final é aquisição integral e acompanhamento dentro do Homya quando houver integração autorizada; não é requisito de disponibilidade universal nem de lançamento inicial.

| ID | Requisito | Aceitação |
|---|---|---|
| S01 | Necessidades vinculadas a objetivos | Criar, editar, deduplicar e priorizar itens a partir de conversas e planos; considerar inventário e orçamento. |
| S02 | Pesquisa real | Consultar fontes permitidas; retornar URL, vendedor, variante, composição, preço, disponibilidade, data de consulta e lacunas. Nunca inventar ofertas. |
| S03 | Recomendação | Filtrar restrições rígidas e classificar custo total, qualidade verificável, conforto, durabilidade, entrega e confiabilidade; explicar escolhas e incertezas. |
| S04 | Planejamento financeiro | Considerar frete, descontos válidos, orçamento e compromissos; não presumir saldo disponível. |
| S05 | Monitoramento | Acompanhar preço e estoque com frequência limitada, validade e notificações configuráveis. |
| S06 | Carrinho e checkout | Selecionar integração compatível; preparar carrinho, exibir total final, vendedor, variante, endereço e condições; solicitar autorização específica. |
| S07 | Pedidos | Centralizar confirmação, pagamento, despacho, entrega, cancelamento, troca e reembolso conforme dados disponíveis. |
| S08 | Pós-compra | Vincular aquisição a inventário, vestuário, manutenção, reposição e avaliação de utilidade, mediante regras autorizadas. |
| S09 | Independência comercial | Identificar afiliados; comissão não altera ranking; incluir alternativas não remuneradas quando acessíveis. |

### Integrações e execução

Criar registro de capacidades por conector: pesquisa, estoque, cotação, carrinho, checkout, pedidos, rastreio, devolução. Priorizar APIs oficiais, catálogos autorizados, pesquisa web e links de compra. Shopify Storefront e VTEX são candidatos a investigar, não permissões confirmadas. Avaliar marketplaces e varejistas brasileiros individualmente. Automação de navegador apenas quando permitida, sem contornar CAPTCHA, autenticação ou controles antifraude. Importação de confirmação por e-mail somente com autorização e escopo mínimo. Se não houver checkout integrado, abrir loja oficial e permitir importar pedido; não fingir execução integral.

Separar cotação, intenção de compra, autorização, execução e reconciliação. Estados mínimos: necessidade, pesquisa, oferta selecionada, cotação, aguardando aprovação, enviada, confirmação pendente, confirmada, em transporte, entregue, cancelada, devolução/reembolso pendente, encerrada. Estado desconhecido deve ser explícito. Validar cotação novamente antes de executar; alteração material exige nova aprovação. Usar idempotência, reconciliação com fornecedor, webhooks autenticados, deduplicação e retries limitados; nunca repetir pagamento incerto sem verificar. Não armazenar cartão completo ou CVV; usar provedor autorizado e tokenização. Não receber dinheiro nem assumir papel de marketplace sem decisão estratégica e revisão jurídica. Compras delegadas recorrentes são fase futura, com autorização delimitada, revogável, limites e fornecedores permitidos, sujeita a validação comercial e jurídica. Por padrão, confirmação específica para toda compra.

Modelo conceitual (reutilizar entidades existentes): necessidade, oferta, cotação, carrinho, autorização, pedido, evento de pedido, aquisição, avaliação, conector. Isolar dados por usuário; não enviar endereço ou dados financeiros ao modelo sem necessidade. Páginas externas são dados não confiáveis. Testar alteração de preço, variante errada, falta de estoque, frete acima do limite, timeout, pagamento incerto, duplicação, webhook repetido, entrega parcial, devolução e indisponibilidade de conector.

UX: lista de necessidades, recomendações curtas com justificativa, comparação expandível, orçamento, revisão de compra e linha do tempo de pedidos. Não obrigar inventário completo; permitir informar peças e medidas progressivamente. Exemplo: camisa social fresca, barata e de qualidade; pesquisar composição e tabela de medidas, explicar compromissos, incluir frete, oferecer opções reais e permitir compra autorizada. Nenhum produto ou preço ilustrativo deve aparecer como oferta real.

## 15. Homya Insights — inteligência de produto e LGPD

Separar aprendizagem pessoal (contexto privado) de aprendizagem de produto (telemetria minimizada). Medir valor entregue, não maximizar tempo de tela. Instrumentar desde o dogfooding, antes de comercializar.

| ID | Requisito | Aceitação |
|---|---|---|
| I01 | Feedback contextual | Após ações relevantes, perguntar se resolveu, parcialmente ou não; motivo opcional; limitar frequência e permitir dispensar. |
| I02 | Feedback periódico | Avaliar carga mental, repetição de contexto, confiança, tempo economizado, organização e utilidade; respostas voluntárias. |
| I03 | Telemetria | Catálogo versionado de eventos permitidos; validação no servidor, minimização, deduplicação e controles de finalidade. |
| I04 | Indicadores | Definições, denominadores, cobertura, período e tamanho amostral explícitos; não confundir aceitação com resultado. |
| I05 | Painel administrativo | Tendências, funis, erros, feedback, custos e oportunidades agregadas; acesso restrito e auditado. |
| I06 | Aprendizagem de produto | Relatório periódico com evidência, hipótese, impacto, confiança, esforço, proposta e critério de validação. |
| I07 | Experimentos | Feature flags e comparação controlada quando houver amostra adequada; não testar redução de segurança ou direitos. |
| I08 | Direitos e governança | Preferências, histórico de consentimento quando aplicável, acesso, exportação, correção, revogação e exclusão conforme lei. |

Métrica norte proposta: proporção de necessidades avaliadas como resolvidas de forma útil, com taxa de resposta e volume apresentados separadamente. Medir também taxa de execução confirmada, ajustes/desfazimentos, repetição de pedidos, conflitos, tempo de resolução, tempo economizado autodeclarado, redução percebida da carga mental e custo por resolução. Não imputar sucesso a usuários que não responderam. Eventos candidatos: proposta criada, aprovada, rejeitada, ação concluída, falha, ajuste manual, desfazer, feedback enviado, pesquisa de produto concluída, pedido reconciliado. Não registrar conteúdo da tarefa, conversa, diagnóstico, valores financeiros pessoais, endereço, credenciais ou texto livre em eventos. Não gravar tela ou digitação. Identificadores pseudônimos continuam dados pessoais quando reidentificáveis; agregação com limiar de coorte e controle de acesso. Separar diagnóstico essencial de analytics opcional; definir base legal por finalidade, retenção e fornecedores antes de ativar. Consentimento opcional desligado por padrão como proposta inicial; recusa não impede uso normal. Legítimo interesse não é base para dados sensíveis. Avaliar RIPD, transferências internacionais, contratos, segurança, direitos e política de privacidade com revisão jurídica. Não afirmar conformidade apenas por implementar controles.

Arquitetura conceitual: catálogo de eventos, preferências, histórico de consentimento, eventos minimizados, feedback, resultados de ações, agregados diários, experimentos, insights e auditoria. Validar estruturas atuais antes de criar tabelas. Agregar via SQL/jobs; IA recebe agregados e feedback sanitizado, não acesso irrestrito a contas. Testar opt-out, revogação, acesso cruzado, exclusão, retenção, payload inesperado e ausência de conteúdo sensível em logs. Relatórios alimentam roadmap, mas não autorizam alterações autônomas em produção. Com um único usuário, usar evidência qualitativa e séries individuais privadas; não inferir resultados populacionais ou significância estatística.

## 16. Mandato do agente de desenvolvimento e design

O agente (Claude, Codex ou outro) deve atuar como parceiro técnico e de produto, não mero executor. Pode revisar requisitos, identificar contradições, propor melhorias, escolher implementação reversível e questionar decisões com evidências. Não presumir acesso a ferramentas, credenciais, ambiente ou autorização. A visão de produto é aprovada pelo fundador; soluções técnicas e de UX são delegadas dentro dos limites abaixo.

| Decisão | Autonomia |
|---|---|
| Correções, refatoração localizada, testes, acessibilidade, espaçamentos, estados vazios e erros | Decidir, implementar, testar e registrar. |
| Contratos internos, arquitetura incremental, componentes visuais e fluxos reversíveis | Decidir com justificativa, preservar compatibilidade e registrar ADR quando relevante. |
| Alteração de navegação principal, estratégia comercial, custos recorrentes, fornecedor com lock-in | Propor alternativas, recomendar e pedir decisão se impacto material. |
| Migração destrutiva, exposição de dados, pagamento, mudança de permissões, publicação externa sem autorização | Bloquear até aprovação específica. |

Quando precisar do fundador: explicar problema em linguagem simples, impacto, alternativas, recomendação, custo/risco, decisão necessária e passos exatos de interface se houver intervenção manual. Continuar lotes independentes enquanto aguarda. Não perguntar sobre detalhes que podem ser resolvidos por inspeção ou decisão técnica reversível. Não prometer trabalho em segundo plano sem mecanismo real.

### Design e experiência

Auditar interface atual e Homya Lab antes de redesenhar. Preservar Hoje como centro, Agenda como padrão e menu inferior existente até revisão fundamentada; usar resumo + linha do tempo e círculos de conclusão. Validar hierarquia, contraste, tipografia, espaçamento, áreas de toque, acessibilidade, responsividade, estados loading/erro/vazio/offline, prevenção de erros, desfazer e linguagem PT-BR simples. Usar design tokens e componentes reutilizáveis; não criar telas isoladas que não integrem ao produto. Testar fluxos completos em viewport móvel e desktop; priorizar experiência iOS conforme estratégia histórica, verificar estado atual das lojas. Entregar screenshots reais quando ambiente permitir, não confundir mockups com implementação. O usuário não precisa entender agentes, APIs, pesos ou contratos para utilizar o produto.

## 17. Continuidade, auditoria e plano de execução consolidado

Contexto histórico a verificar: PWA HTML/CSS/JS, Supabase, Cloudflare Worker, Homya Lab, Planos Pessoais, Hoje, tarefas, hábitos, compras, finanças, mural, notas, gamificação e notificações. Branch histórica `homya-2/lote-hospedeiro`, PR #277 e comando `npm run verificar` são referências, não estado confirmado. Consultar AGENTS.md, documentação de curadorias, execucao.md, branches, PRs, migrations, CI e deploys. Não assumir que módulos ou testes citados continuam iguais.

Lote A: auditoria e mapa de capacidades, contratos, UX, dados, segurança e custos. Lote B: integração de planos e necessidades, catálogo mínimo de eventos e privacidade. Lote C: memória, orquestração, políticas, executor e Hoje. Lote D: pesquisa real e recomendações de compras, orçamento, links e pedidos importados. Lote E: feedback contextual, painel agregado, proatividade e avaliação. Lote F: dogfooding contínuo, correções, desempenho, acessibilidade e preparação comercial. Lote G: checkout autorizado, pós-venda e automações comerciais conforme viabilidade. Paralelizar trilhas independentes após contratos comuns; não aguardar todas as fases para entregar valor. Cada lote deve ter critérios de aceitação, testes proporcionais, rollback e evidência de funcionamento.

Manter uma fonte oficial no repositório: integrar esta especificação à documentação existente, atualizar índice e AGENTS.md com instrução de leitura, manter execucao.md como estado operacional e ADRs para decisões relevantes. Não duplicar fontes concorrentes. Registrar requisitos por ID, status (proposto/aprovado/em execução/validado/bloqueado), responsável, evidência, dependências e próximo passo. Em cada sessão, verificar estado real antes de continuar. Ao encerrar, atualizar documento vivo e fornecer resumo de alterações, testes executados, falhas, decisões, PRs/deploys comprovados e instruções para o fundador. Não incluir dados privados do fundador no Git; usar fixtures sintéticas e instâncias privadas.

## 18. Prompt de transferência para o Claude ou qualquer agente

Leia integralmente esta documentação mestre e as instruções existentes no repositório. Você é responsável pela arquitetura, implementação, UX/UI, testes e evolução técnica do Homya, com liberdade para avaliar criticamente as propostas e sugerir melhorias. Primeiro confronte os requisitos com o estado real do código, banco, Homya Lab, PRs, CI e documentação viva. Não reinicie o projeto nem descarte decisões anteriores sem justificativa. Identifique lacunas e conflitos, registre decisões e avance em lotes abrangentes e paralelos quando seguro. Implemente primeiro o que permite ao fundador utilizar o Homya como agente pessoal real, com orquestração adaptativa, memória, execução autorizada, compras e feedback. Não se limite a um chatbot ou a protótipos desconectados. Preserve dados, segurança, privacidade e autonomia. Quando uma decisão importante ou intervenção manual for indispensável, explique alternativas e recomende uma solução com instruções claras. Continue tarefas independentes enquanto aguarda. Mantenha documentação viva suficiente para qualquer outra IA assumir o projeto. Não declare resultados sem evidência. O objetivo é validar valor real no uso cotidiano antes de comercializar. A seção 0 é prioritária: congele o escopo do MVP, entregue fluxos reais de ponta a ponta, adie melhorias não bloqueantes e revise a prontidão de lançamento a cada lote. Não transforme o roadmap futuro em pré-requisito de entrega.

**Limitações desta versão:** consolidação das conversas e especificação anterior; não é inventário auditado do repositório, não confirma APIs comerciais, não constitui parecer jurídico. Nomes internos e ordem de lotes são propostas revisáveis. A visão e os requisitos devem ser confrontados com o código antes de implementação.


## 19. Registro consolidado aprovado — complemento normativo

# Homya 2.0 — Registro consolidado de decisões

Data: 30/11/2026. Status: diretrizes de produto aprovadas nesta conversa; implementação e aderência do repositório ainda não auditadas. Este registro complementa, não substitui, os documentos vivos existentes.

## 1. Constituição do produto
O Homya é um ecossistema de inteligência pessoal (Personal Life OS), com experiências visual e conversacional complementares: visualizar, analisar, decidir, executar, acompanhar e adaptar. O produto se adapta à pessoa, não o contrário. Pilares: LGPD, privacidade, criptografia, segurança, baixo custo operacional e preço inicial acessível, personalização contextual, integração e evolução contínua. Não comercializar dados pessoais. O usuário mantém autonomia e controle. Propostas anteriores não rejeitadas são aceitas como direção de produto, não como autorização irrestrita para gastos, tratamentos de dados ou operações irreversíveis.

## 2. Experiência e contexto
- Hoje: agenda padrão, resumo e linha do tempo híbrida, checks circulares; preservar navegação inferior até decisão fundamentada. Visão geral da vida com indicadores objetivos, sem nota universal de vida. Planejamento e inteligência acessíveis sem conhecer o módulo de origem.
- Conversação natural, respostas estruturadas, fontes e atualidade, ações reais com confirmação proporcional ao risco. Texto primeiro; voz posteriormente. Não inventar dados ausentes.
- Contexto individual persistente, editável e isolado: objetivos, preferências, recursos, restrições, rotina, estado situacional, histórico, valores e permissões. Distinguir fatos, preferências e inferências; registrar origem, validade, confiança, confirmação e classificação. Expirar contexto temporário; resolver contradições; não inferir causas como fatos.
- Onboarding progressivo, sem questionário extenso. Aprendizado comportamental opcional. Personalização de conteúdo e prioridades sem deslocar continuamente navegação; permitir fixar elementos. Autonomia por área: consultiva, assistiva, proativa, execução aprovada, delegação limitada. Alto risco exige controles independentes.
- Ciclo compreender, planejar, integrar, executar, medir resultados, adaptar. Replanejar diante de imprevistos e disponibilidade. Não punir nem confundir conclusão de tarefas com benefício real.
- Áreas extensíveis: rotina, finanças, saúde/bem-estar, alimentação, vestuário, casa, compras/patrimônio, relações, lazer/viagens, carreira, educação, documentos/administração. Não criar doze menus obrigatórios. Saúde não substitui profissionais. Simulações de decisões multidimensionais posteriores.
- Memória pesquisável e captura progressiva por texto, áudio, documentos e fotos; extração validada antes de alterações relevantes. Arquivos e conteúdo externo não são instruções confiáveis.

## 3. Arquitetura atual e evolução
Manter PWA HTML/CSS/JS, Supabase/PostgreSQL/Auth/RLS e Cloudflare Worker como ponto de partida para validação pessoal. Auditar código, infraestrutura, custos e proteções existentes antes de mudanças. Não reescrever preventivamente.
- Separar interface, domínio, casos de uso, persistência, integrações, autorização e gateway de IA por contratos claros e versionados. Monólito modular inicialmente; extrair serviços apenas por necessidade comprovada.
- Registro de capacidades: consultas, ações, schemas, permissões, eventos, indicadores e relações entre domínios. Backend valida identidade, escopo e argumentos; modelo não acessa banco diretamente nem concede privilégios.
- Adaptadores para modelos de IA, armazenamento, canais, provedores financeiros e notificações; evitar dependência de SDKs no domínio. Contratos e testes de integração, migrações compatíveis, exportação e restauração verificadas, feature flags e rollback. Evitar abstrações especulativas.
- Dados canônicos: dinheiro em unidades mínimas inteiras com moeda, timestamps e fuso IANA para recorrência local, UUID, unidades explícitas, origem e atualização. PostgreSQL relacional para fatos, JSONB quando necessário, storage para arquivos, pgvector somente para busca semântica autorizada, agregações SQL e cache isolado com invalidação. Não vetorizar indiscriminadamente. Eventos de domínio quando úteis.
- SQL/backend calculam; IA interpreta e explica. Recuperar apenas contexto necessário. Gateway central de IA: roteamento por capacidade/custo, limites, minimização, validação de saída, métricas e políticas de fornecedor. Não treinar um modelo por usuário. Contratos de não treinamento e retenção mínima verificáveis por endpoint.
- Futuro: permitir migração incremental de frontend nativo/híbrido, banco, provedores de IA e serviços; não prometer portabilidade absoluta. Critérios: custo, latência, segurança, capacidade e manutenção medidos.

## 4. Segurança, criptografia e LGPD
- Security/Privacy by Design, menor privilégio, isolamento por usuário e por espaço compartilhado. RLS e testes negativos de autorização, inclusive storage, funções, cache, busca vetorial e canais. Não confiar apenas no frontend ou na IA.
- Classificar público, pessoal, confidencial, altamente restrito e segredos (classificação técnica distinta da LGPD). Minimizar coleta, separar identidade de dados operacionais quando viável, pseudonimizar sem alegar anonimato.
- TLS, criptografia em repouso e backups, criptografia autenticada por campo conforme risco (AES-256-GCM com nonces únicos e bibliotecas auditadas), envelope encryption e KMS segregado quando necessário; rotação e revogação, cofre de segredos, nenhum segredo privilegiado no cliente. MFA/passkeys conforme viabilidade, sessões revogáveis, reautenticação de alto risco.
- E2EE é diferencial comercial desejado, não alegação atual. Cofre privado com chaves nos dispositivos autorizados, servidor sem capacidade de descriptografar; avaliar recuperação, múltiplos dispositivos, compartilhamento, perda de chaves, integridade e metadados. Processamento local ou liberação seletiva explícita de contexto; dados enviados em claro à IA remota não têm garantia E2EE perante esse processador. Não anunciar E2EE global. Avaliar arquitetura e ameaças antes de implementar; não criar criptografia própria. Proteção de código cliente PWA e cadeia de fornecimento é essencial.
- Defesa contra prompt injection, exfiltração, SQL injection, XSS, abuso de API, roubo de sessão, dependências comprometidas e acesso administrativo. Ferramentas allowlisted, validação independente, confirmação, idempotência, auditoria redigida, rate limits, CSP, testes de restauração e resposta a incidentes. Dados externos não podem ampliar permissões.
- Central de privacidade: permissões por domínio/finalidade, fontes utilizadas, integrações, memória, exportação, correção, exclusão, revogação. Inventário, base legal por finalidade, retenção/descarte, subprocessadores, transferências internacionais, direitos, incidentes e avaliação de RIPD. Validar juridicamente; referências OWASP ASVS/API/LLM e NIST, sem alegar certificação.
- Open Finance posterior: parceiro habilitado e enquadramento verificado, leitura inicialmente, escopos mínimos, serviço financeiro isolado, tokens em cofre nunca enviados à IA, nenhuma senha bancária, revogação e retenção, sem publicidade financeira ou transferências autônomas no MVP. Agregações antes de enviar contexto. E2EE não é automaticamente compatível com sincronização financeira no servidor.

## 5. Compras e canais
- Compras: necessidade, pesquisa real, comparação por qualidade/preço/adequação, orçamento, lista, aquisição, recebimento, cuidados/reposição, resultado. Considerar preferências e recursos. APIs oficiais e fontes autorizadas; ranking independente de comissão, transparência de afiliados. MVP pesquisa e links; depois pedidos, garantias, devoluções e checkout autorizado, revalidar preço, idempotência, confirmação, sem armazenar cartão/CVV nem contornar MFA. Delegação limitada posterior; avaliar CDC/LGPD/PCI.
- Chat nativo é P1. WhatsApp premium opcional P2, API oficial, mesma inteligência/contexto, vinculação segura de identidade, opt-in, notificações configuráveis, ações sensíveis autenticadas no app. Validar termos, tarifas e enquadramento atuais antes de investir. Franquia e preço por economia real, não pressupor tarifa definitiva. Telegram/voz outros canais possíveis.
- Widgets P2: acesso rápido à IA, Hoje e insights proativos; depois finanças, hábitos, compras, escala, objetivos e captura. PWA não fornece widgets nativos completos; avaliar WidgetKit/Glance e extensões híbridas. Ocultar informações privadas por padrão em telas expostas.

## 6. Insights e economia
Separar insights pessoais de analytics do produto. North Star proposta: taxa de resolução útil, complementada por carga cognitiva percebida e tempo poupado. Feedback contextual, reformulações, erros, correções e ações desfeitas são sinais, não conclusões. Agregar métricas; não coletar conversas privadas, valores financeiros, teclas ou gravações de tela para analytics por padrão. Opt-out de analytics opcionais, base legal e retenção por finalidade. Ciclo evidência, hipótese, teste, resultado. Monitorar tokens, custo por solicitação resolvida, latência, custos externos e margem por assinante. Free/Plus/Premium são hipóteses comerciais; WhatsApp premium aprovado como direção, preços e franquias indefinidos. Evitar monetização prematura e venda de dados.

## 7. MVP e critérios de liberação
P0 segurança/dados/bloqueadores; P1 fluxo essencial; P2 evolução; P3 backlog. MVP completo ponta a ponta: conversa nativa, contexto persistente editável, consulta e ação real em módulos essenciais, rotina adaptativa, tarefas/hábitos, finanças básicas, casa, compras com pesquisa real, visão geral simples, feedback, persistência, UX responsiva e deploy pessoal. Reutilizar recursos existentes estáveis. Congelar escopo após auditoria, sem esperar widgets, WhatsApp, Open Finance, cofre E2EE avançado ou polimento robusto. Validar pessoalmente (14 dias como hipótese ajustável), corrigir bloqueadores, beta, monetização e evolução. Segurança obrigatória antes de dados reais: isolamento testado, autorização independente, criptografia proporcional, segredos, minimização, logs redigidos, ambientes separados, backups/restauração, controles LGPD e resposta a incidentes. Nenhuma promessa comercial de E2EE antes de implementação e verificação. Dados sintéticos até gates mínimos.

## 8. Instruções ao Claude
Ler AGENTS.md, curadorias, Lab, docs/evolution/homya-2/execucao.md, branches/PRs/testes e infraestrutura; confirmar estado real, reconciliar este registro com decisões anteriores e atualizar documento vivo. Preservar dados e funcionalidades. Propor melhorias e criticar decisões com evidência; decidir detalhes reversíveis, consultar usuário sobre estratégia, gastos, riscos relevantes, dados sensíveis e mudanças irreversíveis. Trabalhar em lotes abrangentes e paralelos quando independentes; testes direcionados e gates finais, sem sacrificar segurança. Continuar trabalho independente diante de bloqueios; explicar operações manuais. Registrar decisão, justificativa, status, evidência, dependências, riscos e próximos passos. Manter documentação neutra de fornecedor e instruções leves em CLAUDE.md. Não declarar testes, deploys ou merges sem evidência.

## 9. Pendências verificáveis
Auditoria real do repositório e produção; reconciliação com documento mestre e PRs; modelo de ameaças e desenho E2EE; custos e contratos de fornecedores; enquadramento LGPD/Open Finance; definição de orçamento e métricas de validação; implementação e testes. Este arquivo não altera o repositório nem comprova que as proteções propostas existem.


## 20. Decisões adicionais e precedência (30/11/2026)

As diretrizes aprovadas mais recentes prevalecem sobre propostas anteriores incompatíveis. Aprovação de produto não comprova implementação nem autoriza despesas, migrações destrutivas ou exposição de dados. A estratégia de transição abaixo é recomendada, sujeita à auditoria do Claude.

### UX adaptativa
Navegação principal, menu inferior, controles e identidade visual previsíveis. Adaptar conteúdo, prioridades, indicadores e recomendações, não deslocar controles automaticamente. Permitir fixar, ocultar, reorganizar, restaurar e desfazer; explicar mudanças relevantes. Frequência de uso não equivale a importância. Onboarding progressivo e personalização opcional sem configuração excessiva. Testar estabilidade de navegação e acessibilidade.

### Finance premium
Organização financeira manual, orçamento e lembretes existentes permanecem no MVP, com contexto autorizado e minimizado. Open Finance, sincronização bancária e análises avançadas são capacidade premium opcional pós-MVP, com preço baseado em custos reais. WhatsApp premium também opcional. Nomes, pacotes e preços ainda indefinidos. Segurança, LGPD e proteção de dados não são benefícios pagos. Separar entitlement comercial, autorização por finalidade e consentimento quando aplicável. Sem ativação automática após pagamento; sem coleta, tokens, sincronização ou jobs financeiros avançados para não habilitados. Revogação interrompe processamento, com retenção e exclusão conforme finalidade e lei. Isolamento lógico inicial por schema, papéis, serviços e políticas; avaliar isolamento físico e chaves dedicadas antes de escalar. Validar parceiro habilitado, enquadramento jurídico, custos, ameaças e controles antes de dados bancários reais. Nenhuma transferência autônoma. Assinatura não reduz obrigações legais.

### Transição do PWA: estratégia recomendada
Congelar expansão não essencial da experiência legada, não desligar produção. Manter correções críticas, segurança, compatibilidade e acesso aos dados. Homya Lab é candidato a hospedeiro da experiência 2.0, não tela experimental permanente. Auditar se já possui shell, roteamento, componentes e contratos adequados; se não, evoluir o hospedeiro existente com menor retrabalho. Não criar segundo produto, segundo conjunto de regras ou banco de produção duplicado. Compartilhar domínio, APIs e persistência com autorização independente; testes em ambiente segregado e dados sintéticos. Usar flags por usuário/ambiente, migrações aditivas compatíveis, rollback e validação de dados. Evitar dual-write; se indispensável, definir reconciliação, idempotência e fonte de verdade. Migrar fluxos completos verticalmente, não apenas telas. Manter acesso às funções ainda não migradas por navegação consistente, sem duplicar lógica. Não remover legado até paridade dos fluxos essenciais, segurança, validação pessoal, restauração e rollback comprovados. Se auditoria mostrar que Lab é mais caro que evolução direta do shell atual, apresentar evidências e alternativa antes de mudar estratégia.

### Sequência operacional e gates
0. Inspecionar AGENTS.md, docs, branch histórica homya-2/lote-hospedeiro, PR #277, estado real de CI/deploy, banco, RLS, segredos, custos e Lab; mapear reutilizar/adaptar/substituir/adiar. Registrar baseline e riscos, sem alterar produção.
1. Consolidar documentação no repositório, congelar MVP e estabelecer contratos mínimos, flags, isolamento, testes negativos e estratégia de migração. Paralelizar UX e segurança quando independentes.
2. Entregar fatia vertical: pergunta natural -> contexto autorizado -> plano adaptativo -> ação confirmada -> Hoje -> persistência -> feedback -> replanejamento. Demonstrar com dados sintéticos e depois conta pessoal autorizada.
3. Integrar módulos essenciais existentes, compras com pesquisa real, visão geral simples, indicadores e custos. Testar regressões, permissões cruzadas, falhas e recuperação. Não esperar integrações premium.
4. Deploy de validação pessoal somente após gates de segurança e autorização; medir resolução útil, latência, custo, carga cognitiva e erros. Período inicial de 14 dias é hipótese, não prazo rígido.
5. Promover 2.0 após aceitação e plano de rollback; retirar legado gradualmente. Beta e comercialização depois de evidência de valor. E2EE real é diferencial estratégico: validar desenho e implementar proteção verificável nas funções anunciadas antes de alegação comercial; não bloquear dogfooding seguro por cofre avançado. Finance, WhatsApp e widgets têm gates próprios pós-MVP.

### Critérios de trabalho
Não reescrever por preferência tecnológica; modularizar apenas fronteiras úteis. Medir custo por resolução e limites de consumo; nenhuma redução de segurança para economizar. Documentar ADRs, evidências, decisões substituídas, riscos e próximos passos. A cada lote perguntar se o MVP já está pronto, não expandir escopo por perfeccionismo. Não exigir aprovação para detalhes reversíveis; pedir autorização específica para custos materiais, produção não autorizada, dados sensíveis e operações irreversíveis. Continuar tarefas independentes quando bloqueado. Não inserir informações privadas do fundador no Git.


## 21. Revisão aprovada — ecossistema independente de IA (01/12/2026)

**DEC-M-006, aprovada por Marcel.** Complementa e, quando houver conflito de arquitetura ou posicionamento, substitui as diretrizes anteriores. Não altera as autorizações de produção, publicação, custos, privacidade ou segurança. Não exige reconstruir o aplicativo nem antecipar o escopo comercial.

### 21.1. Divisão de responsabilidades

- **Homya Core:** descoberta de capacidades, consultas escopadas, orquestração, validação, revisão, autorização, execução, idempotência, reversão e resultados. Fonte de verdade operacional no Homya, não na IA.
- **Homya Components:** funcionalidades existentes e novas, com parâmetros configuráveis, regras de negócio compartilhadas com a interface manual, compatibilidades, restrições e versões.
- **Homya Connect:** adaptadores independentes de fornecedor para IA própria do usuário, IA oferecida pelo Homya ou clientes externos compatíveis. MCP é um adaptador planejado, não requisito de autoridade nem dependência do domínio.
- **Homya Workspace:** aplicativo atual para visualizar, editar, personalizar, executar manualmente e acompanhar dados, agendas, tarefas, hábitos, compras, rotinas, planos, finanças e indicadores. Preservar funcionamento sem IA conforme recursos disponíveis.

Essas são fronteiras lógicas de um monólito modular, não quatro produtos ou serviços separados. A IA conduz conversa, investigação e estratégia, propõe ações e interpreta resultados. O usuário autoriza; o Core valida e os módulos executam. Uma sugestão textual não é uma ação confirmada.

### 21.2. Contexto e independência de fornecedor

Separar contexto conversacional da IA (ou da sessão explicitamente autorizada), dados operacionais estruturados mantidos no Homya e preferências pessoais compartilhadas conforme finalidade e consentimento. Conectar assinatura não implica importar memória, conversas anteriores ou permissões do fornecedor. Consultas operacionais devem ser limitadas à necessidade, ao titular e ao escopo autorizado; sem envio indiscriminado do banco, dados sensíveis ou informações de terceiros. A troca de IA não deve apagar os dados ou configurações do Homya.

### 21.3. Descoberta, composição e evolução

Cada capacidade expõe identificador estável, versão, finalidade, parâmetros tipados, limites, compatibilidade, permissões e efeitos de leitura/proposta/execução. A IA descobre o catálogo atualizado em vez de depender de uma descrição estática de todas as funções. Novas capacidades só são anunciadas quando houver contrato, validação, executor e testes correspondentes; negociar versões e falhar de forma segura em incompatibilidade. Componentes como recorrência, horário, duração, prazo, notificações, checklist, metas e métricas são combináveis apenas quando as regras dos módulos permitem. Dependências e revisão parcial devem ser explícitas. Não permitir execução arbitrária de SQL, código, ferramentas inventadas ou acesso irrestrito ao banco. Permitir personalização manual equivalente às capacidades anunciadas.

### 21.4. Integrações e financiamento

Dois caminhos de interação: conversa no Homya com um adaptador autorizado ou conversa no cliente de IA externo com integração compatível. Priorizar a prova pessoal local da assinatura ChatGPT, com login oficial e credenciais sob controle do titular; manter Gemini opcional com teto interno de reservas de US$ 5/mês, ativação paga explícita e benchmark. Não trocar automaticamente para fornecedor pago. Assinatura de consumidor não equivale a API paga: validar elegibilidade, termos, aprovação comercial, faturamento e limites por plataforma. Não presumir acesso comercial ao login ChatGPT, franquia ilimitada ou acesso à memória do fornecedor. Para futuro produto, avaliar modo manual, conta/API própria quando permitida e oferta de IA pelo Homya; preços e planos comerciais não aprovados por esta revisão.

### 21.5. Sequência de entrega

1. Preservar app, banco, módulos, validações, planejador e executor atuais. Validar a prova local ChatGPT com solicitação fictícia, depois integração na conta autorizada.
2. Evoluir catálogo versionado e descoberta, contexto operacional seletivo, consultas autorizadas, continuidade conversacional e composição dos componentes essenciais. Manter autorização e revisão independentes do fornecedor.
3. Entregar fluxo pessoal utilizável, validar critérios do MVP e gates de segurança/publicação. Pesquisa externa, finanças automatizadas e outras capacidades só podem ser anunciadas conforme implementação e evidência; requisitos pendentes seguem o MVP e suas decisões explícitas.
4. Evoluir MCP e integrações comerciais após validação, com escopos, revogação, isolamento, proteção contra replay e conformidade. Não bloquear primeiro uso pessoal por marketplace, infraestrutura distribuída ou integração comercial completa.

**Referências internas:** [arquitetura-core.md](arquitetura-core.md) (detalhes da decisão), [mvp.md](mvp.md) (escopo e critérios), [execucao.md](execucao.md) (evidência e próximo lote), [chatgpt-local.md](chatgpt-local.md) (prova local). A especificação define direção, não comprova implementação; manter o status real separado.


### 21.6. Reformulação incremental, preservação e necessidades não atendidas (DEC-M-007, 01/12/2026)

Marcel aprovou a reformulação estrutural e visual incremental; não uma reescrita total nem um layout específico. Código conciso, fronteiras coesas, regras de domínio independentes de UI/fornecedor, gravadores canônicos e remoção comprovada de duplicações. Espaços personalizáveis serão configurações sobre registros existentes, não duplicações. Preservar dados, identificadores, relações, recorrências, histórico, permissões, notificações e configurações do Homya 1. Gate G-DADOS: compatibilidade entre versões, comparação de fixtures representativas, filas offline, backup/restauração testada e rollback antes de publicar. Sem migração destrutiva ou recadastro obrigatório; autorizações vigentes preservadas.

Quando uma necessidade não puder ser atendida, informar limitação e alternativa honesta. Distinguir lacuna funcional de restrição de segurança, permissão, contexto insuficiente, falha técnica ou erro do modelo. Oferecer relato voluntário com área e descrição revisada pelo usuário, reaproveitando o canal de sugestões existente; não enviar conversas, dados de módulos ou memória automaticamente. Triagem de necessidades reais para evolução do catálogo, sem implementação automática nem promessa de entrega. A primeira interface ainda requer validação visual e testes. Ver [reformulacao.md](reformulacao.md) para auditoria dirigida, G-DADOS e critérios.

### 21.7. Padrão técnico obrigatório (DEC-M-008, 01/12/2026)

Marcel autorizou adoção pragmática de Clean Code, SOLID, arquitetura modular e bibliotecas necessárias. O [padrão de engenharia](../../product/padroes/engenharia.md) é normativo para código novo ou alterado: fronteiras coesas, dependências unidirecionais, regras e gravadores canônicos, tipos e validação de fronteira, estados e falhas explícitos, documentação rastreável, testes proporcionais e G-CODIGO. Proteger G-DADOS/G-SEG; não relaxar verificação, introduzir dependência sem motivo ou reescrever por estética. Aprovação técnica não altera controles de despesas, banco, produção, layout ou publicação.

### 21.8. Estratégia de testes eficiente (DEC-M-009, 01/12/2026)

Marcel aprovou otimização por risco e tempo medido, preservando regressão e dados existentes. [Padrão web](../../product/padroes/testes-web.md) normativo: Quick/Integration para investigação com seleção explícita, Full antes de publicar, paralelismo, prontidão observável e verificação de casos efetivamente exercitados. Não reduzir Jest por contagem, remover gate ou afirmar ganho sem medir. G-CODIGO, G-DADOS, G-SEG e G-MVP permanecem.

### 21.9. Experiência primeiro, transição preservada e acesso restrito (DEC-M-010, 01/12/2026)

Marcel aprovou definir experiência, componentes, jornadas, migração e testes antes de aprofundar refatoração de telas antigas. [experiencia.md](experiencia.md) é a base de projeto; navegação e layouts específicos continuam propostas até aprovação visual. [transicao-dados.md](transicao-dados.md) estabelece preservação de todos os dados do protótipo/PWA, inclusive de contas temporariamente bloqueadas, e plano de acesso online exclusivo à conta indicada pelo proprietário, sem novos cadastros/logins dos demais. Bloqueio de produção autorizado pelo proprietário Marcel (DEC-M-011), ainda depende de validação server-side e proteção de filas; não está aplicado. [testes-transicao.md](testes-transicao.md) define ficha de paridade, critérios de retirada e testes de coexistência. Esta decisão permite projetar nova navegação, não revoga ADR 0005 quanto à implementação hospedada por flag até aprovação e migração; não altera controles de produção, custos ou escopo funcional congelado. Não excluir contas, dados, filas ou testes para acelerar. Priorizar fatias verticais com interface e testes juntos.

### 21.10. Manutenção pública temporária (DEC-M-012, 01/12/2026)

Marcel aprovou exibir página de manutenção no domínio público, preservando o aplicativo atual em acesso privado e os dados de todos. Em vez de bloquear Auth em massa neste momento, preparar Worker independente, canal de atendimento de dados e reversão de rota; [runbook](../../../ops/manutencao/README.md) e [transição](transicao-dados.md). Não afirmar bloqueio de API, sessões antigas ou cache offline. Não alterar Supabase, excluir dados ou publicar shell novo por esta decisão. Ativação manual no Cloudflare e validação de acesso privado/links legais pendentes.

### 21.11. Banco separado do MVP pessoal (DEC-M-013, 01/12/2026)

Marcel autorizou separar H2 em projeto Supabase homya-2, Free, São Paulo, inicialmente vazio e exclusivamente pessoal após configuração de Auth. H1 homya-app preservado, legado casa-em-dia autorizado para pausa sem exclusão. Esta decisão prevalece sobre o uso de um único projeto durante o MVP. Ao finalizar MVP, migração controlada de contas, registros, relações, configurações e Storage; conciliar dados pessoais criados durante MVP, validar credenciais compatíveis, não prometer portabilidade de sessões nem exigir recadastro. G-DADOS/G-SEG permanecem obrigatórios. [Contrato de transição §5](transicao-dados.md). Não conectar H2 ao Lab antes de schema e segurança validados; não alterar H1.

**Complemento confirmado por Marcel em 01/12/2026:** o schema de negócio H2 começa novo, não será uma cópia do H1. Criar tabelas, funções e políticas somente conforme cada capacidade for implementada, com histórico de migrações separado, testes e mapeamento de dados legado. Até concluir o MVP, apenas a conta do proprietário poderá existir em Auth H2; desativar cadastro público e sign-in anônimo antes de expor o cliente. A futura migração preserva registros e semântica mesmo quando o modelo físico mudar. Consulte transicao-dados.md §5 (Construção incremental do schema H2).

### 21.12. Desenvolvimento funcional antes da reformulação visual (DEC-M-014, 01/12/2026)

Marcel aprovou separar quatro fases: (1) estrutura funcional, banco, Core, componentes, integrações; (2) UX aprofundada, navegação e jornadas; (3) identidade visual e layouts definitivos; (4) uso pessoal e refinamento. O protótipo atual é funcional, não identidade final. Na fase 1, manter padrões atuais, acessibilidade, clareza, estados honestos e testes; não bloquear contratos, código isolado e componentes funcionais pela aprovação estética definitiva. Aprovação visual específica continua obrigatória antes de substituir navegação/rotas em uso ou publicar novo shell. Não altera escopo, autorizações de banco/produção, segurança, paridade ou migração. Ver [experiencia.md](experiencia.md) §8.


### 21.13. Ecossistema operável pela IA escolhida (DEC-M-015, 02/12/2026)

Marcel reafirmou: usuário escolhe sua IA; Homya é ecossistema de componentes e espaços que a IA pode organizar, configurar e operar mediante contratos e autorização, como referência conceitual ao Notion. A IA externa conduz estratégia e conversa, descobre capacidades e consulta dados mínimos; Core valida e coordena execução, o Workspace reflete as mesmas entidades usadas manualmente. O cliente compatível usa a conta/plano do usuário quando permitido; não confundir assinatura com API, nem prometer conectividade universal. Gemini deixa de ser caminho crítico, gateway candidato permanece desativado/opcional. Teto US$5 apenas para eventual gateway pago autorizado, sem fallback pago. A primeira conexão real, catálogo escopado, proposta/execução revisada e composição de componentes passam a orientar MVP. Implementação existente H2 não prova que Connect esteja funcional. Detalhe e ordem vigentes: [arquitetura-core.md](arquitetura-core.md), [mvp.md](mvp.md). Referências de UI/UX e limites da inspiração: [experiencia.md §6.1](experiencia.md#61-referências-de-uiux-e-direção-visual-h2-02122026). Identidade moderna e clean, personalizável, sem obrigação de manter o visual do protótipo; nenhum layout definitivo aprovado. Preservar LGPD, E2EE como objetivo não implementado, isolamento H1/H2, paridade, autorização, testes e fases de UX. Não publicar nem criar despesa por esta decisão.
