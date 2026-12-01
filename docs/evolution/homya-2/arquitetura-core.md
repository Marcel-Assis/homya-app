# Homya Core — arquitetura independente de IA

**DEC-M-006 — aprovada por Marcel em 01/12/2026.** Evolução incremental da direção D-03 e ADR 0006. Não autoriza publicação, alteração de produção, despesa nova ou integração comercial de assinatura. Não substituir os módulos existentes nem criar um segundo aplicativo.

## Produto

Homya oferece infraestrutura de organização da vida pessoal; inteligências artificiais compatíveis conduzem conversa, investigação e estratégia. Usuário mantém seus dados e configurações ao trocar de fornecedor. A interface manual deve continuar plenamente utilizável sem IA.

| Camada lógica | Responsabilidade |
|---|---|
| Core | descoberta, validação, composição, revisão, escopo, permissões, execução, retorno, idempotência |
| Components | componentes e parâmetros reais dos módulos existentes, regras compartilhadas com UI manual |
| Connect | adaptadores de IA, credenciais sob controle apropriado, transporte e compatibilidade com MCP |
| Workspace | interfaces atuais para visualizar, editar, acompanhar e personalizar |

São fronteiras de responsabilidade, não quatro serviços, produtos ou novas telas.

## Contextos e autoridade

- Conversacional: cliente de IA ou sessão conversacional autorizada, não armazenar automaticamente transcrições no Homya. Conectar assinatura não importa histórico ou memória do ChatGPT. No fluxo local atual, cada pedido é isolado; multiturno ainda não implementada.
- Operacional: Homya é fonte de verdade de agenda, tarefas, compras, hábitos, planos, finanças, preferências operacionais e indicadores. Consultas futuras escopadas, paginadas, minimizadas, conforme titular e permissão. Não enviar banco inteiro.
- Pessoal: preferências e objetivos compartilhados somente conforme consentimento e necessidade. Separar fatos, inferências e preferências; inferência não autoriza persistência. Dados sensíveis e terceiros não entram automaticamente no contexto.
- IA decide o que propor. O usuário autoriza; Core decide se proposta é suportada, válida, atual e permitida; módulos executam. Modelo, catálogo, prompt e resultado externo nunca concedem autorização.

## Descoberta e composição

Contrato atual de propostas v1 mantido. Catálogo v1 derivado do schema em supabase/functions/assistente/ia.ts: catalogoCapacidades retorna identificador estável, módulo, descrição, limites, ferramentas, tipo, necessidade de revisão e schema de parâmetros, sem dados pessoais. instrucoesCapacidades gera descrição usada pelos dois adaptadores atuais. Testes de paridade cobrem as nove ferramentas executáveis e as três intenções informativas. Versão do catálogo é independente da versão do contrato: alterações compatíveis exigem revisão explícita de versão; incompatíveis exigem contrato novo e negociação.

Descoberta em execução (01/12): GET /capacidades na ponte ChatGPT local, restrito a loopback e pareamento; cliente compara manifesto inteiro antes de transmitir contexto, e POST /interpretar exige versão do catálogo. Sem consulta ao modelo ou cobrança. Ainda não é endpoint público, registro de componentes instaláveis nem tools/list MCP. Metadados são mantidos no código; adicionar capacidade requer schema, validação, regra de negócio, executor, teste e documentação. Disponibilidade do código não significa autorização da conta, suporte do cliente, versão alinhada em produção ou possibilidade de executar qualquer combinação.

Recorte operacional inicial: consultarRecorteOperacional seleciona agenda, compras e planos do snapshot já autorizado, com referência original e projeção explícita. Escopos são inferidos lexicalmente do pedido e títulos citados; não é autorização nova nem consulta autônoma pelo modelo. Pedidos abertos não recebem todos os títulos. Revisão de resposta remota só resolve refs compartilhadas; planejador conserva snapshot local. Consultas interativas, horários detalhados e leitura de outros módulos permanecem pendentes.

Componentes reutilizáveis: recorrência, prazo, horário, duração, checklist, lembrete, métricas e condições somente quando compatíveis. Próximas extensões: catálogo consultável em tempo de execução com capacidades por versão/conta, leitura autorizada dos módulos, propostas compostas com dependências explícitas, confirmação e retorno por operação, revisão e desfazer. Não permitir DSL arbitrária, SQL, código remoto ou ferramentas inventadas. Finanças existentes manuais preservadas; nenhuma operação financeira nova anunciada até existir contrato e executor seguro.

## Dois modos de interação

1. Workspace Homya com adaptador próprio: prova local ChatGPT já preparada; Gemini opcional, sem troca paga automática. Evoluir para conversa em múltiplos turnos sob controle do usuário; não supor acesso à memória da conta.
2. Cliente de IA externo: adaptador MCP sobre Core, catálogo descoberto e consultas/alterações autorizadas. Autenticação, escopos, revogação, isolamento, aprovação explícita e proteção de replay necessárias antes de publicar qualquer ferramenta. Começar leitura sintética/privada e proposta, não escrita direta. Compatibilidade depende da plataforma; assinatura ChatGPT em projeto local não autoriza serviço comercial hospedado.

## Caminho crítico

1. Estabilizar PR #298 e testar login real local com pedido fictício, sem API paga Gemini e sem dados pessoais. Validar depois a revisão integrada no app autorizado. Preservar fluxo atual.
2. Completar descoberta versionada consultável e consultas escopadas essenciais; conversa multiturno mínima com continuidade e controle do usuário. Proposta continua fechada, aprovação existente, sem publicação externa.
3. Validar fluxo essencial dos cenários do MVP com dados sintéticos, alinhamento v191, revisão visual e G-SEG/G-MVP. Lançar pessoal conforme autorização registrada; medir utilidade no dogfooding.
4. Adaptador MCP e integrações comerciais somente com suporte oficial e gates de segurança. Novos módulos/combinações orientados por uso real. Não bloquear MVP pessoal por integração comercial ou por infraestrutura de plugins completa.

Não implementar arquitetura distribuída, marketplace de módulos, editor visual, motor universal, multiagentes ou reescrita dos módulos antes de evidência de necessidade.
