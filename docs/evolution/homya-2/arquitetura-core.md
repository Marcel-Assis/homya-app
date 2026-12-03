# Homya Core — ecossistema operável pela IA escolhida pelo usuário

**Direção vigente (DEC-M-015, reafirmada pelo Marcel em 02/12/2026):** Homya é a infraestrutura de organização da vida pessoal, não um chatbot com um provedor embutido obrigatório. Esta decisão explicita e prevalece sobre as interpretações anteriores de DEC-M-006, D-01/D-03, ADR 0006 e da revisão Gemini. Não autoriza produção, despesa, exposição de dados ou migração.

## Proposta de valor e modelo de produto

O usuário mantém no Homya seus dados, espaços, componentes, preferências, rotinas e indicadores. Escolhe uma IA compatível (ChatGPT, Claude, Gemini ou outra) para ajudá-lo a entender problemas, propor estratégias, montar e configurar a organização e executar ações autorizadas. A referência ao Notion é conceitual: um ambiente visual de componentes e dados que IAs também podem operar; não é cópia de suas telas, produto ou API. Trocar de IA não exige migrar registros nem reconfigurar toda a vida pessoal. É possível utilizar Homya manualmente sem IA.

**A IA é cliente/orquestradora do ecossistema; Homya é a autoridade sobre capacidades, dados, regras, permissões e execução.** A IA decide a estratégia e solicita operações tipadas. Homya oferece ferramentas, valida e aplica apenas o permitido, devolve o resultado verificável. Não limitar a IA à interpretação de texto para um planejador central. Planejamento determinístico é uma capacidade reutilizável, não o único modo de organização.

| Fronteira lógica | Responsabilidade |
|---|---|
| Homya Core | Descoberta, contrato versionado, validação, escopo, autorização, revisão, composição, execução, idempotência, recibos, conflitos e recuperação |
| Homya Components | Entidades, componentes visuais, configurações e operações canônicas reutilizáveis; mesmas regras para interface e IA |
| Homya Connect | Conexões e adaptadores independentes de fornecedor; autenticação delegada, consentimento, escopos, revogação, descoberta e transporte oficial |
| Homya Workspace | Interface visual para explorar, configurar, acompanhar e agir; contexto conversacional opcional, sem dependência de um modelo |

São responsabilidades lógicas, não quatro serviços nem quatro aplicativos. Não criar outro banco para cada componente, espaço ou fornecedor.

## Como uma IA opera o Homya

1. Usuário escolhe um cliente compatível, conecta sua conta Homya, concede escopos mínimos e pode revogar depois.
2. IA descobre catálogo permitido (versão, esquema, limites, capacidade real, efeito, revisão necessária).
3. IA consulta recortes operacionais autorizados, solicita esclarecimentos e decide como organizar a necessidade.
4. IA monta proposta declarativa de componentes/configurações e ações, com referências temporárias e dependências explícitas. Homya valida formato, compatibilidade, titularidade, versão, conflito, limites, efeitos e autorização.
5. Usuário revisa alterações que exigem aprovação; aprovação parcial não executa dependentes sem pré-requisitos. Core usa os mesmos gravadores da interface, registra recibos, mostra conflitos/falhas e permite desfazer quando suportado.
6. Workspace reflete os dados persistidos; IA recebe somente resultado e contexto permitido. Nova conversa ou novo fornecedor pode continuar a partir do estado Homya, não de uma transcrição obrigatória.

Exemplo de visão: “Quero organizar minha rotina de saúde”. A IA esclarece objetivos, propõe criar um espaço com hábitos, agenda, lista de compras e métricas, configura horários/recorrências suportados, revisa o plano e solicita a execução autorizada. O usuário acompanha e altera tudo pela interface visual. Criação/configuração de espaço por IA é objetivo da arquitetura, ainda não uma capacidade publicada.

## Entidades, capacidades, componentes e espaços

Entidade é o registro canônico (tarefa, compromisso, hábito, rotina, compra, etc.). Capacidade é o contrato de leitura/proposta/execução (ex.: tarefa.criar), com parâmetros, efeitos, permissão, revisão, reversibilidade e versão. Componente é uma apresentação/configuração reutilizável de dados e ações (lista, agenda, checklist, métrica, recorrência). Espaço é uma composição ordenada de instâncias, filtros, objetivo e preferências, não outra fonte de verdade. Alterações manuais e conversacionais convergem aos mesmos registros. Criar, configurar, reordenar, ativar e remover instâncias será exposto por capacidades específicas quando implementadas. Remover componente visual não apaga registros; exclusão real é ação distinta e autorizada.

## Conexões e custos: usuário escolhe a IA

- Prioridade do MVP pessoal: uma conexão oficialmente suportada com a IA do proprietário (ChatGPT como primeiro candidato de validação por já ser utilizado; não padrão obrigatório do produto), capaz de descobrir, consultar, propor e executar ações revisadas. Validar suporte e autenticação reais antes de anunciar disponibilidade.
- Cliente externo via protocolo de ferramentas (MCP ou integração oficial equivalente) é a direção principal. Adaptadores nativos podem existir quando necessários, sem acoplar domínio a SDK, formato ou modelo específico.
- Conta/plano do usuário paga o uso do modelo conforme regras do provedor quando a integração oficial permitir. Homya não paga tokens desse fluxo nem promete que toda assinatura inclui API ou conectores; ChatGPT Plus, Claude ou Gemini não equivalem automaticamente a uma chave API, e suporte pode variar por plano, região e cliente. Nunca pedir senha, cookie, token de sessão extraído ou automatizar interface não autorizada. BYOK/API opcional é um fluxo distinto, com credencial protegida e consentimento.
- Gateway Gemini preparado é candidato opcional/legado, desligado; não é núcleo, não é padrão, não bloqueia MVP nem deve receber novas integrações prioritárias. Teto interno de US$5/mês refere-se somente ao gateway pago controlado pelo Homya se for explicitamente autorizado no futuro. Sem fallback pago automático, não contratar API para avançar no MVP.
- Pesquisa de compras ou orientação pode ser realizada pelo cliente de IA escolhido, quando tiver acesso e termos apropriados. Homya registra somente dados verificáveis, fonte/data/lacunas e ações autorizadas; não inventar fontes, preço ou disponibilidade; não exigir Google Search.
- Sem conexão: experiência manual, regras locais, importação revisada de proposta quando suportada. Sem afirmar uso automático da memória do fornecedor.

## Contexto, segurança e LGPD

Conversação permanece no cliente escolhido salvo compartilhamento explícito. Homya é fonte de verdade operacional, consultas mínimas, escopadas e paginadas; dados sensíveis, de terceiros, memória e títulos não são transmitidos por padrão. Fatos, preferências e inferências são distintos; consentimento revogável. Credenciais delegadas com escopos mínimos e isolamento por titular; cliente externo, prompt, catálogo e resultados da pesquisa não conferem autoridade. Sem SQL, execução arbitrária, acesso genérico ao banco, ferramentas inventadas ou permissões implícitas. Preservar RLS, sessão viva, validação de servidor, revisão humana de escritas, recibo idempotente e diário de recuperação. E2EE é pilar futuro, não alegação atual; criptografia local não é E2EE. Não disponibilizar dados ou ferramentas externas antes de teste negativo, revogação, revisão e gates aplicáveis.

## Estado real (02/12/2026)

- H1: contrato v1 e catálogo estático de nove ferramentas executáveis/três intenções informativas, ponte local de descoberta/pareamento; não reutilizar credenciais, sessão ou RPCs H1 no H2. Não equivale a integração comercial de assinatura.
- H2: banco separado, três migrações autorizadas aplicadas; lote #328 candidato de organização, UI manual, operações revisadas, memória/compras/feedback locais, planejamento e gateway opcional. Propostas conversacionais manuais limitadas a ocorrência selecionada. Não há conexão externa H2 operacional, catálogo MCP publicado ou composição livre de espaços. Ver execucao.md para evidências, não confundir PR com deploy.
- O contrato de operações do H2 e seus executores são aproveitáveis; não reescrever o que funciona. Derivar catálogo de operações comprovadas, expor só capacidades implementadas; metadados de descoberta não concedem execução.

## Caminho crítico do MVP pessoal

1. Concluir validação do lote #328 sem publicação remota; separar e preparar migrações definitivas após evidência. Preservar H1, G-DADOS, G-SEG, G-CODIGO.
2. Priorizar Homya Connect H2: inventário de capacidades reais e schemas, descoberta por conta/escopo, leitura mínima e proposta tipada independente de fornecedor; escolher transporte externo suportado após verificar documentação oficial do cliente; primeiro prova local/sintética sem dados pessoais.
3. Fazer fluxo vertical com IA escolhida: autenticar, descobrir, consultar, propor, revisar, executar, observar resultado e revogar. Validar tentativa sem login/escopo, replay, perda de sessão, falha parcial, conflito e isolamento. Não usar gateway Gemini como atalho.
4. Implementar composição/configuração de instâncias de componentes e espaços com catálogo e persistência canônicos, em fatias úteis: organização diária, rotina e necessidades/compras. Não anunciar operações inexistentes.
5. Validar no Lab pessoal, UX e identidade visual conforme DEC-M-014, uso e feedback, sem exigir todos os fornecedores no primeiro MVP. Pesquisa externa pode ficar manual até fonte ou cliente compatível comprovado. Acesso público comercial, marketplace/SDK de terceiros, editor arbitrário, multiagentes, push e E2EE integral são etapas posteriores conforme decisões, não pré-requisitos desta integração.

Aprovação arquitetural não altera autorizações de banco, produção, custo, dados ou publicação.
