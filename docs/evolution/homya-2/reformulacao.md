# Reformulação incremental do Homya — 01/12/2026

Marcel aprovou iniciar a reformulação: código conciso, responsabilidades separadas, preservação integral dos dados dos usuários do Homya 1 e retorno voluntário de necessidades não atendidas. Não é aprovação de layout específico, migração destrutiva ou publicação. DEC-M-007. A direção arquitetural permanece DEC-M-006.

## Auditoria inicial dirigida (não auditoria integral do repositório)

| Fronteira observada | Reutilizar | Problema / ação |
|---|---|---|
| Core: regras/assistente/{dia,planejador,operacoes,revisao} | regras puras e contrato | controle de revisão separado em controleRevisao.ts; refs órfãs não viram compra; detecção de todos os pares de compromissos corrigida; próximos: testes de conflitos/dependências, validação no momento da execução |
| Connect: supabase/functions/assistente/{contrato,ia,index}, ponte local | contrato fechado, catálogo e adaptadores | ia.ts ainda reúne schema, catálogo, instruções, custo e Gemini; separar sem quebrar importação Expo/Deno/Node; preservar compatibilidade de contrato; não duplicar validação |
| Executor: src/dados/assistente.ts | hooks de módulos, fila e RLS | hook concentra interpretação, contexto, revisão, execução, desfazer, memória e consumo; separar fronteiras por etapas testáveis, sem duplicar gravadores |
| Workspace: src/app/(abas)/hoje/assistente.tsx | componentes UI e tela atual | tela concentra estados de pedido/revisão/resultado/consumo; extrair componentes e estado conforme fluxo, manter tema/acessibilidade; prints e aprovação antes de navegação/layout definitivo |
| Suporte: src/dados/equipe.ts, feedback e JanelaFale | canal de sugestões existente | JanelaLacuna e formatarRelatoLacuna reaproveitam gravação de feedback; sem tabela paralela |
| Personalização e demais domínios | módulos e personalizações já catalogados | próxima auditoria de leitura/gravadores, identidades, recorrências, opções existentes, dependências e UI; não afirmar que estão livres de dívida técnica |

Princípios: arquivos coesos, dependências unidirecionais, domínio puro sem UI/rede, adaptadores sem regras de negócio duplicadas, UI chama casos de uso; um gravador canônico por efeito; contrato com tipos e validação de fronteira; nenhum código abandonado após migração confirmada; não inventar abstrações sem consumidores. Remover duplicações e caminhos mortos somente após análise de referências e testes. Não diminuir cobertura nem desligar lint para passar CI.

**Padrão obrigatório (DEC-M-008):** [engenharia.md](../../product/padroes/engenharia.md) define fronteiras, tipagem, dependências, erros, documentação e G-CODIGO. Aplicar desde já às mudanças; dívida anterior é tratada por evidência e risco, sem reescrita estética.

## Invariante de preservação dos dados (gate G-DADOS)

1. Espaço é configuração de visualização/composição, não cópia de registros. Identidades, donos, casas, referências, históricos, recorrências, conclusões, lembretes, configurações e relações existentes preservados. Não transformar abrir a interface nova em operação de migração ou alteração automática de dados. Não exigir recadastro.
2. A experiência antiga permanece disponível durante validação; flag por conta, deny by default. Sem renomear, truncar, excluir ou recriar tabelas existentes neste lote. Eventual mudança de schema aditiva e compatível com cliente anterior, aprovação de banco e produção específicas; sem db push/repair histórico. Não criar segundo banco de produção como solução.
3. Antes de release: inventário de tabelas/colunas/constraints/RLS, sincronização e filas offline afetadas; teste com fixtures sintéticas representativas de Homya 1 (dia/semana/mês, recorrências, tarefas feitas/pendentes, planos e exceções, compras e histórico, finanças e vínculos, espaços compartilhados e privados). Comparar antes/depois IDs, conteúdo canônico, contagens, relacionamentos, permissões, recorrências e apresentação; testar leitura e gravação nas duas versões, reconexão, atualização com fila pendente, desfazer e rollback de flag. Qualquer perda/duplicação/acesso indevido bloqueia lançamento.
4. Backup verificável e exercício de restauração em ambiente isolado, sem dados pessoais reais em Git/CI; acesso e restauração de produção somente com autorização. Validar recuperação, inclusive filas de cliente, antes de habilitar. Não afirmar backup restaurável sem evidência.
5. Novos espaços/configurações opcionais e reversíveis, não alterar defaults dos usuários atuais silenciosamente. Layout e navegação definitivos dependem de protótipos e aprovação; não confundir aprovação de arquitetura com aprovação visual.

## Aprendizado sobre capacidades ausentes

Quando a proposta não satisfizer a necessidade, informar a limitação e alternativas honestas. Diferenciar capacidade inexistente/combinação não suportada, contexto insuficiente, restrição de segurança ou permissão, falha técnica, indisponibilidade do fornecedor e erro de interpretação. Não promover restrição de segurança a feature automaticamente.

Primeira implementação: botão opcional “Faltou uma funcionalidade?” na revisão (branch, flag existente, aprovação visual pendente). Formulário vazio com área escolhida e descrição escrita pelo usuário. Etiqueta fixa [Capacidade solicitada | área], limite 1.000 caracteres, sugestão pelo canal feedback existente, sem enviar texto original, resposta da IA, referências, memória, agenda ou outros registros automaticamente. O canal não é anônimo: dados de contato, conta e metadados de versão/aparelho existentes; aviso claro e envio explícito. Usar fila já existente, não declarar recebimento confirmado. Sem envio automático ou criação de issue. O texto livre pode conter dados pessoais se o usuário os inserir; orientar a não incluir, proteger acesso e respeitar retenção/direitos. A equipe poderá identificar e agrupar relatos pela etiqueta/área, revisar manualmente, verificar se é lacuna real e priorizar por frequência, impacto e esforço. Painel agregado/triagem automatizada não implementados. Antes de ampliar, validar permissões e entrega do feedback, acesso da equipe, limites/abuso e política de retenção; não coletar transcrições para analytics.

## Ordem de trabalho

**DEC-M-010 (01/12/2026):** a ordem abaixo passa a ser guiada pela [experiência](experiencia.md), [transição](transicao-dados.md) e [testes](testes-transicao.md). Primeiro definição e protótipo de jornadas, depois refatoração/implementação por fatia vertical com paridade. Não aprofundar otimização específica do H1 sem valor para H2. Lotes estruturais/CI já iniciados seguem validação independente.

A. Refatoração dirigida e testes de regressão: fronteiras Core/Connect/Workspace, corrigir lacunas comprovadas; preservar APIs durante extrações.
B. Inventário de componentes e migração de interface: começar com Hoje/Agenda/Tarefas e visualizações dos mesmos registros, depois hábitos/planos e demais módulos; proposta visual antes de alteração definitiva; mapear todos os caminhos antigos.
C. Conversa com IA, descoberta e composição em fatias verticais; teste local ChatGPT em paralelo ao trabalho que não depende do login.
D. G-DADOS + G-SEG/G-MVP, CI, prova visual e autorização antes de publicar. Release incremental por conta; não bloquear uso pessoal por reformulação integral nem lançar mudança que perde dados.


## Lote paralelo de qualidade estrutural (01/12/2026)

Base validada 8bca933 (seis workflows verdes). Branch homya-2/qualidade-estrutural, integrada somente à branch de desenvolvimento após seus checks. Auditoria dirigida, não certificação integral.

- Confirmado ciclo real: Instalar.tsx importava AvisoLigarNotificacoes/usePedidoDeAvisos de LigarAvisos.tsx, que importava JanelaInstalar de Instalar.tsx. JanelaInstalar.tsx agora contém a janela e seus passos; ambos os avisos usam a mesma implementação, sem alterar conteúdo, props, dados ou permissões. Reexportação preserva consumidores anteriores; catálogo atualizado para definição canônica.
- Confirmados registros JSX duplicados de rotina e metas no layout de abas (69 declarações, dois nomes repetidos). Removidas apenas as cópias, preservadas as rotas, títulos e dados. Teste estático de nomes literais e teste AST das dependências do trio de arquivos em contexto.test.ts.
- Conferidas as três fronteiras históricas: planos.ts e montarMes.ts importam tipos de hooks (sem acoplamento em runtime, mas ainda dependência estrutural); form.ts importa corDoHabito dos tokens de tema (dependência real). Não mover tipos, cores ou contratos de persistência sem revisar consumidores e paridade. Próximo passo: inventário atual por diagnóstico.js --mortos --duplicados, separar dependências de tipo das de runtime e validar candidatos com imports/configuração/rotas antes de excluir.
- Nenhum registro de usuário, tabela, migração, biblioteca ou comportamento visual intencionalmente alterado. Sem exclusão de funcionalidade; CI e regressão ainda pendentes.
