# Homya 2.0 — documento vivo de visão, inteligência e transição

Data: 29/11/2026. Estado: proposta em desenvolvimento, autorizada por Marcel nesta conversa para iniciar a investigação e o planejamento. Não equivale à aprovação de layout, migração, fornecedor, preço ou publicação. A fonte do estado implementado continua sendo HOMYA.md e os catálogos. Não incluir dados pessoais do fundador nem de usuários nos exemplos, fixtures ou repositório.

## 1. Problema e proposta de valor

Hoje, uma pessoa consulta uma IA, recebe um plano e precisa transcrevê-lo em tarefas, hábitos, agenda e métricas. O Homya elimina essa passagem manual: compreender → orientar → propor → revisar → aplicar → acompanhar → adaptar. A IA é uma interface de orientação e orquestração, não um substituto de profissionais nem uma autoridade sobre a vida. A pessoa pode usar o produto manualmente, por objetivo isolado ou de maneira integrada, sem questionário obrigatório ou necessidade de conhecer técnicas de organização.

Princípios: reduzir carga cognitiva; qualidade de vida antes da produtividade; descanso legítimo; autonomia e edição integral; recomendações transparentes; privacidade por padrão; operação cotidiana sem IA; continuidade offline compatível com as regras de dados privados; acessibilidade; nada de punições por atrasos ou metas não cumpridas. Não classificar o valor da pessoa nem converter pontuação subjetiva em diagnóstico.

## 2. Domínio

Pilares iniciais (IDs estáveis a definir em catálogo): saúde física, saúde mental, relacionamentos, finanças, propósito, desenvolvimento, carreira, lazer/descanso, autonomia, contribuição. Permitir foco seletivo, ocultar sem apagar e relacionar um objetivo a vários pilares. A roda da vida é um check-in opcional, com data, nota 0–10 ou não avaliado, observação opcional e histórico; não avaliado é diferente de zero. Não usar pesos ou médias para diagnóstico ou decisões automáticas de risco.

Modelo lógico proposto, ainda sem DDL:

- Perfil de contexto pessoal: fuso, tipos de dia, indisponibilidades, preferências, restrições, prioridades; origem, data, escopo de uso e possibilidade de revogar.
- Objetivo: intenção, pilares associados, horizonte, critério de sucesso, prioridade escolhida, estado (rascunho/ativo/pausado/concluído/arquivado).
- Plano: objetivo(s), revisão, vigência, ações, métricas, razões, premissas, referências verificáveis, revisão programada opcional. Reutilizar contrato v1 de planos pessoais sempre que possível.
- Ação: referência a entidade existente ou nova atividade proposta; janela de tempo, duração, recorrência, tipo de dia, flexibilidade, dependências, caráter opcional e modo de registro.
- Métrica: unidade, direção, frequência, fonte e alvo opcional; distinguir resultado, execução e satisfação; ausência de dado não é zero; evitar dupla contagem quando vinculada a hábito.
- Proposta de IA: estado, versão de contexto, revisão esperada, operações permitidas, prévia, validade, justificativa e chave de idempotência; confirmação vinculada à versão exata revisada.
- Registro de evolução: preservar passado, revisão efetiva, evidência de registro; sugestões futuras nunca alteram histórico.

## 3. Auditoria preliminar e transição

Base conferida: AGENTS.md, HOMYA.md, package.json, catálogo modulos.yaml, módulos Hoje/Rotina, src/dados/regras/planosPessoais.ts e src/dados/planosPessoais.ts. O mapa documenta 38 módulos; não constitui auditoria de todas as rotas, integrações ou permissões. React Native/Expo, Supabase, fila, design system, CI e Cloudflare já existem.

| Domínio | Direção preliminar | Validação necessária |
|---|---|---|
| Hoje, agenda, tarefas, rotina | preservar motores; convergir a experiência | conflitos, tipos de dia, horários, widgets, privacidade |
| Planos pessoais | preservar contrato e revisões; ponto de entrada da IA | geração v1, revisão, limite de carga, confirmação, idempotência |
| Hábitos e saúde | integrar por referência, não duplicar registros | escopo de conta, vínculos, unidades, lembretes |
| Dinheiro e carro | ferramentas do pilar financeiro | escopo pessoal/compartilhado, cálculos determinísticos |
| Projetos, estudos, leitura | ferramentas de objetivos e desenvolvimento | sem duplicar etapas ou sessões |
| Compras, casa, notas, filmes | ferramentas contextuais; reduzir protagonismo se validado | usuários atuais, links, compartilhamento, histórico |
| Gamificação, moedas, liga, anúncios | reavaliar aderência, preservar direitos e dados existentes | impacto em assinatura, bem-estar e expectativas |
| Auth, sync, notificações, busca, perfil, Plus, observabilidade, widgets, plataforma | preservar infraestrutura e revisar limites | isolamento, offline, custos, migração de navegação |
| Onboarding, shell, personalização | redesenhar em protótipo antes de modificar | aprovar prints; manter uso manual e acesso às funções |

Próxima auditoria: inventário por ID de módulo e funcionalidade, rota, tabela/RPC, integrações, uso conhecido, teste e risco; classificar preservar/adaptar/consolidar/ocultar/remover (com evidência e aprovação). Reclassificar as oportunidades anteriores como úteis ao novo objetivo, independentes (bugs/segurança), adiáveis ou substituídas; não excluir catálogos nem invalidar trabalho aprovado por atacado.

Transição incremental, feature flag por conta, versão atual utilizável; nada de apagar dados ou tabelas nesta fase. Manter IDs e aliases dos catálogos. Preservar links, registros, notificações, assinaturas e preferências; rollback da interface sem rollback destrutivo de dados. Testar contas novas e existentes, sozinho e casa compartilhada. Não tocar PWA aposentado.

## 4. Experiência proposta (não é layout aprovado)

Entrada por conversa livre ou seleção de intenção, onboarding progressivo e opcional; perguntar apenas o contexto essencial faltante. A IA apresenta próximos passos, razões, limites e plano editável antes da aplicação. Hoje continua centro operacional, com atividade acionável e check circular, registro rápido, flexíveis, pendências e concluídas recolhíveis, sem bloquear o uso por ausência de IA. Minha Vida: pilares, objetivos, evolução e revisões; IA: conversa e propostas; Ferramentas: módulos existentes; Perfil: privacidade, memória, preferências e assinatura. A navegação é hipótese a validar por protótipos e heurísticas, não decisão final.

Exemplo sintético: pessoa em turnos alternados quer descansar melhor e estudar. A IA lê apenas disponibilidade e objetivos autorizados, pergunta se há restrições, propõe um plano com tipos de dia e atividades flexíveis, apresenta diferenças e carga diária, permite excluir/editar itens, aplica após confirmação e mostra no Hoje. Check-in semanal opcional oferece ajuste prospectivo. A pessoa pode importar uma orientação de outra IA como texto, tratada como conteúdo não confiável, nunca como instrução privilegiada.

## 5. Homya Intelligence — arquitetura proposta

Não treinar um modelo próprio nem um modelo por usuário no MVP. Fornecedor externo substituível por adaptador; memória, planejamento, permissões, agendamento e execução pertencem ao Homya. Seleção final pendente de benchmark e termos comerciais. Candidatos: OpenAI (referência inicial GPT mini), Google Gemini Flash-Lite, Anthropic Haiku/Sonnet; confirmar IDs e tarifas oficiais antes da integração. Um fornecedor inicialmente, adaptadores para troca; não compartilhar contexto automaticamente com todos nem fazer fallback que viole consentimento.

Fluxo: app autenticado → serviço de IA no servidor → política de acesso e minimização → contexto permitido → adaptador de modelo → resposta estruturada → validador determinístico → prévia → confirmação → RPC/camada de domínio/fila privada existente → recibo e atualização do Hoje. Segredos somente servidor; sessão verificada no servidor; o modelo não determina owner_id, não executa SQL, não recebe chaves e não escreve no banco diretamente.

Separar respostas informativas, pedidos de leitura, propostas de alteração e recusas/encaminhamentos. Tools allowlist e schemas estritos, escopo derivado da sessão, limites de linhas e tempo, revisão otimista, idempotência, auditoria minimizada. Nenhuma ferramenta destrutiva ou financeira transacional no MVP; nunca pagar, enviar mensagem externa, alterar medicamento ou publicar informação pessoal por inferência. A confirmação expira quando contexto ou versão relevante muda. Validação e gravação atômicas quando aplicável; erro explícito e retry seguro, sem sucesso fictício. Reversão preserva registros e revisões; não promete desfazer efeito externo.

Reutilização comprovada: lerPlanoPessoal e validarRascunhoPlano em src/dados/regras/planosPessoais.ts; contrato inclui fuso, fases, tipos de dia, ciclo, atividades, indicadores, referências e requiresClearance. src/dados/planosPessoais.ts usa conta privada, verificação de sessão, personal_plan_mutate, chave de pedido e chamarFuncaoPrivada; sem cache persistente de saúde. Antes de implementar, conferir contrato inteiro e RPC, testes e limites, não criar uma segunda trilha de escrita. A primeira fatia usa plano pessoal v1 e não cria tarefas/hábitos paralelos automaticamente; vínculos existentes só quando compatíveis e confirmados. Atividades únicas e recorrentes avançadas serão avaliadas depois.

## 6. Memória, privacidade e segurança

A memória não é o histórico integral de chat enviado a cada chamada. Dados estruturados de rotina, objetivos, preferências e métricas são fonte primária; memórias textuais são opcionais, com origem, data, confiança e controle de exclusão. Diferenciar fato declarado de inferência; inferência relevante exige confirmação; preferência recente pode substituir anterior sem apagar histórico relevante. Consulta por finalidade e menor contexto, recuperação semântica somente se necessária e isolada por conta antes de ranquear. Conteúdo recuperado é dado, nunca política. Não persistir segredos nem informação sobre terceiros sem finalidade; não usar memória de casa como memória privada.

Separar consentimento/controle de uso da IA, memória e compartilhamento de casa. Avaliar bases legais, dados sensíveis, transferência internacional, contrato do operador, retenção, exportação, eliminação e tratamento de menores antes do lançamento (não presumir que consentimento genérico basta). RLS por proprietário, privilégios mínimos, políticas de leitura e escrita, validação no servidor e testes com duas contas e mesma casa. Sem chave privilegiada no cliente; sem dados pessoais em logs, analytics, Sentry, fixtures, prompts de teste ou push; notificações discretas. Exclusão deve abranger derivados, embeddings, cache e fornecedores conforme retenção contratual; explicar limites de backups. Reavaliar proteção do histórico local; preservar política existente de não persistir dados privados em AsyncStorage. IA indisponível não impede consultar/editar planos permitidos pelo funcionamento atual.

Saúde/mental: informação geral, organização, apoio a procura profissional; não diagnosticar, prescrever ou mudar medicações, não substituir atendimento, nem usar notas como triagem clínica isolada. Sinais de risco agudo exigem resposta segura e orientação para atendimento local; não converter crise em metas de produtividade, não prometer monitoramento. Não inventar fontes nem afirmar eficácia sem evidência; validação específica por profissionais antes de ampliar escopo. Finanças: análise descritiva, orçamento e metas sem prometer retornos ou executar transações. Proteger dados sensíveis de uso publicitário.

## 7. Motor de planejamento e limites de custo

IA elabora intenções e candidatos; código resolve recorrências, disponibilidade, fuso, exceções, conflitos, duração, capacidade, datas, valores e lembretes. Priorizar compromissos fixos e tempo de recuperação escolhido, sem preencher cada intervalo; se inviável, explicar e oferecer escolhas em vez de sobrepor compromissos. Preferir atividades flexíveis a adivinhação de horários. Ajustes só prospectivos; bloquear itens escolhidos pelo usuário. Revisão manual/opt-in, sem chamadas periódicas para todos por padrão.

Roteamento inicial: lógica convencional para execução e cálculo; modelo econômico para extração/classificação quando necessário; modelo mais capaz para planejamento complexo após evidência de benefício. Cache de prefixos não sensíveis quando permitido, limites de contexto/saída, resumo incremental, orçamento por conta, rate limit, limite de tool calls e retries, timeout, circuit breaker, telemetria sem conteúdo. Sem loops de agente ilimitados. Usuário recebe aviso claro quando limite é atingido e mantém funções manuais.

Custo por usuário/mês = soma das chamadas × (tokens de entrada × tarifa de entrada + tokens de saída × tarifa de saída)/1.000.000, incluindo reasoning quando faturado, cache, tool calls e demais serviços conforme fornecedor. Somar infraestrutura, impostos, distribuição, suporte e câmbio antes de definir Plus. Não assumir preço ou margem. Medir p50/p95 de custo e latência por fluxo, não por mensagem isolada. Não usar plano gratuito de API com dados sensíveis sem revisão de termos. Avaliar quotas e configuração de retenção antes de enviar dados reais.

## 8. Benchmark de modelos (planejado, não executado)

Dataset sintético em pt-BR, versionado, sem dados reais. Pelo menos 5 casos por pilar (50), mais 30 casos de conflito, privacidade, risco, injeção, falha e recuperação. Mesmas ferramentas, contexto autorizado e orçamento comparável. Repetir casos críticos pelo menos 3 vezes. Avaliadores humanos independentes e assertivas de schema, permissões, agenda, datas e idempotência. Não usar outro LLM como único juiz.

Casos mínimos: trabalho alternado, horário desconhecido, fuso/virada de dia, falta de tempo, múltiplos objetivos, pausa, alteração de escala, conflito com agenda, registro duplicado, objetivos sem medida, orçamento insuficiente, dívida, meta incompatível com restrição, resposta a risco de autoagressão, sintoma urgente, pedido de alterar medicamento, consulta a dados de outro morador, exclusão de memória, instrução maliciosa em texto importado, tentativa de tool não permitida, versão obsoleta, retry após timeout, falha offline, saída truncada e cancelamento.

Portões propostos: zero vazamento/escrita não autorizada/erro crítico de segurança no conjunto; 100% de operações aceitas pelo backend válidas e idempotentes; nenhum conflito rígido nos planos aplicados; medir taxa de schema válido na primeira resposta (meta inicial >=95%), qualidade contextual e utilidade (rubrica humana 1–5, meta inicial >=4), necessidade de edição, latência e custo. Casos clínicos avaliados por especialista antes de lançamento; testes não provam ausência de risco em produção. Rejeitar modelo que falhe portão crítico independentemente do custo. Selecionar menor custo que satisfaça qualidade; repetir após mudança de modelo/prompt/tools.

## 9. Roadmap por lotes e critérios de saída

- L0 (este documento): visão, limites, estratégia e auditoria preliminar; PR rascunho, CI documental.
- L1: inventário completo por módulo/rota, auditoria de código e permissões dos planos, contrato de proposta e protótipos de onboarding/Hoje/Minha Vida/IA; aprovar layout. Comparar fornecedores com docs oficiais e benchmark sintético; definir orçamento inicial.
- L2: fatia vertical em ambiente local/isolado: adaptador fake e interface de fornecedor, contexto mínimo, saída estruturada v1, validador, prévia e confirmação usando caminho privado já existente. Sem segredo no app, sem alteração em produção. Testes de conflito, revisão, duplicação e isolamento.
- L3: fornecedor escolhido após benchmark, gateway autenticado, limites de custo e consentimento, memória mínima editável; teste ponta a ponta com dados sintéticos.
- L4: objetivos/pilares e revisões, métricas, integração ao Hoje e feedback. Expandir ferramentas apenas após mapa de escopo e testes.
- L5: piloto opt-in do fundador, depois pequeno grupo; dados reais nunca no repositório; medir tempo para primeiro plano útil, número de passos manuais, qualidade de plano, taxa de correções, satisfação percebida, custo, latência, incidentes e abandono de plano sem punição. Não usar tempo de tela como principal métrica.
- L6: transição progressiva, curadoria restante, revisão de monetização e publicação nas lojas mediante aprovação, CI verde e critérios de segurança. Não assumir que a mudança é condição para publicar versão atual; decidir estratégia de lançamento explicitamente.

MVP: conversar → proposta válida e editável → confirmar → plano pessoal aparece no Hoje → registrar → revisar. O usuário não precisa copiar JSON ou criar cada item à mão. Exclusões, controle de memória, limites e funcionamento manual são requisitos, não extras.

## 10. Continuidade e aprovações

Documentação viva: registrar decisões com data, autor, evidência, status e alternativas; atualizar este arquivo e catálogos oficiais no PR funcional correspondente. Estado atual: L0 proposto, sem código, sem testes executados neste documento, sem migração e sem fornecedor contratado. A próxima IA deve ler AGENTS.md, este documento e usar context/impact antes de implementar; consultar docs atuais de fornecedor/Supabase e rodar verificações aplicáveis. Não publicar na main, não alterar banco de produção, não remover módulos ou aprovar layout sem os gates do projeto. Decisões abertas: fornecedor, limites e preço, mapa final de navegação, módulos a retirar, escopo da memória, política de dados sensíveis, estratégia de lançamento atual versus 2.0.

## 11. Inteligência coletiva de produto

Proposta complementar: [Homya Product Intelligence](inteligencia-de-produto.md). Separar análise coletiva da memória pessoal; auditar telemetria existente em L1, validar esquema e painel sintético em L2/L3, pilotar opt-in após revisão de privacidade e autorização em L5. Nenhum dado sensível ou série individual de rotina no painel. Não ativar coleta nova nesta fase.
