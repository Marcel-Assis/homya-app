# Homya 2.0 — arquitetura da informação e experiência (proposta de trabalho)

01/12/2026. Marcel aprovou priorizar a definição da experiência, dos componentes, da transição e dos testes antes de aprofundar a refatoração das telas antigas. O layout, nomes e navegação abaixo são hipóteses para prototipar e aprovar; não são aprovação visual. DEC-M-010. Preservar G-DADOS, G-SEG, G-CODIGO, escopo MVP e autorização de produção.

> **DEC-M-015 (02/12):** a IA escolhida pelo usuário pode organizar e configurar os componentes do ecossistema por Connect, inclusive a partir do cliente externo. Aba de conversa interna é opção, não requisito nem gateway Gemini obrigatório. A interface deve apresentar o resultado real das operações e permitir as mesmas ações manualmente. Ver [arquitetura-core.md](arquitetura-core.md).

## 1. Objetivo e modelo mental

O Homya é o ambiente em que o usuário organiza e acompanha o que precisa resolver, com ou sem IA. A interface não espelha tabelas ou a lista de ferramentas. A IA pode conversar, esclarecer, pesquisar quando tiver fonte autorizada, propor configuração de componentes e ações; o Core valida a capacidade e autoriza a execução. Toda proposta revela o efeito, destino, limites e oportunidade de revisar. O usuário consegue agir manualmente sem ser obrigado a conversar.

Três conceitos não confundidos:
- Capacidade: contrato operacional versionado (ex.: tarefa.criar), parâmetros e regras de negócio, leitura/proposta/execução, permissões e efeitos; não é tela.
- Componente: apresentação e configuração reutilizável de registros e operações canônicas. Uma lista, agenda ou indicador pode usar o mesmo registro sem duplicá-lo.
- Espaço: conjunto ordenado de instâncias de componentes, filtros, objetivos e preferências de visualização, pessoal ou compartilhado somente se permitido. Não é novo banco nem novo dono de registros.

## 2. Hipótese de navegação principal (validar em protótipo)

| Destino | Pergunta que responde | Conteúdo primário | Não deve virar |
|---|---|---|---|
| Hoje | O que precisa da minha atenção agora? | Resumo acionável, agenda/linha do tempo, pendências, próximos passos; hoje/amanhã/semana como períodos | Uma lista de todos os módulos |
| Espaços | Como organizo uma área da minha vida? | Lista de espaços, templates, componentes configuráveis; detalhes por foco | Tela diferente para cada combinação de componente |
| Conexões / IA (hipótese) | Como conectar minha IA e organizar por conversa? | Conexões, permissões, revisão, resultados; conversa interna apenas se suportada | Chatbot próprio obrigatório, executor irrestrito ou requisito para usar o app |
| Evolução | O que mudou e o que merece atenção? | Indicadores contextualizados, histórico, metas e feedback | Nota universal, relatório inventado ou gamificação obrigatória |

Perfil/ajustes, conta, privacidade, notificações, ajuda e busca ficam acessíveis por entradas contextuais; não somem. Criar (+) mantém ação rápida manual. IA pode ser invocada a partir de qualquer espaço ou item com contexto explícito; conversar sem compartilhar o espaço inteiro. Alternativa de três destinos com IA contextual poderá ser testada, sem aumentar níveis de navegação. Não fixar quantidade final de rotas: quatro destinos não significam quatro páginas totais; detalhes, conta, rotas de recuperação, links e configurações ainda precisam funcionar.

## 3. Jornadas primárias

| Cenário | Caminho proposto | Critério |
|---|---|---|
| Organizar o dia | Hoje → ver período → concluir/reagendar → resumo atualizado | Uma ação canônica; sem duplicar tarefa ou ocorrência |
| Problema aberto | IA ou ação contextual → esclarecer → orientar/propor → revisar → executar → mostrar resultado | Sem ação antes de autorização; orientação sem fonte não finge pesquisa |
| Criar rotina específica | Espaços → escolher template ou começar vazio → configurar componente(s) manualmente ou por proposta da IA → validar → salvar | Configuração e recorrência claras, exceções preservadas |
| Comprei algo | Ação rápida/lista ou IA → identificar item → marcar/registrar → atualizar visões | Mesmo item, quantidade e histórico |
| Imprevisto | Hoje → reagendar ou IA → diferenças → aprovar seleção | Não mover compromissos protegidos, conflito visível |
| Acompanhar evolução | Evolução/indicador do espaço → período e detalhamento → interpretar | Denominador, fonte e período; sem inventar métricas |
| Necessidade não suportada | Limitação explícita → alternativa → relato voluntário | Não registrar conversa automaticamente |
| Uso sem IA/rede | Hoje/Espaços → gravadores existentes e fila → confirmação local ou pendência | Não prometer sucesso do servidor, preservar fila |
| Migrar conta existente | Abrir nova versão → reconhecer configuração/dados anteriores → visualizar/editar | Nenhum recadastro, perda de histórico ou alteração automática de recorrência |

## 4. Inventário de destino e retenção (primeira classificação, não remoção)

Conferir cada ID no catálogo atual, mapear consumidor, leitura, gravação, detalhe, configuração, histórico, permissão, link e teste. Os destinos abaixo são propostas de apresentação; dados e regras permanecem. Na primeira versão conservar entradas legadas por compatibilidade/flag quando ainda não houver paridade.

| Famílias existentes | Destino/componente candidato | Preservar explicitamente |
|---|---|---|
| Hoje, Agenda, Tarefas, Rotina, Projetos | Linha do tempo, lista acionável, calendário, projeto, escala | Instâncias, recorrência, subtarefas, vínculos, escala, datas, conclusão, responsáveis |
| Hábitos, Dieta, Treino/luta, Corrida, Leitura, Estudo/pomodoro, Saúde, Remédios | Rotina, hábito, formulário contextual, registro e indicador | Configuração específica, unidades, séries, medicamentos, histórico, métricas; não generalizar campos clínicos |
| Compras | Lista, carrinho, item, histórico | Preço/quantidade, listas, finalizações, categorias |
| Dinheiro, Carro | Resumo, orçamento, contas/gastos, registro e histórico | Vencimentos, parcelas, pagamentos, vínculos, categorias, privacidade |
| Casa, Anotações, Filmes/séries | Espaço compartilhado, lista/nota, detalhe de item | Moradores, convites, permissões, conteúdo, histórico; não compartilhar itens privados |
| Pontos, liga, prêmios, moedas | Evolução/contexto Casa ou entrada legada | Saldos, conquistas, regras e recompensas, sem forçar gamificação |
| Plus, anúncios, personalização e aparência | Perfil, ajustes, contexto da capacidade | Direitos, assinaturas, limites, preferências de interface; não perder dados por plano |
| Boas-vindas, prévias, avisos, notificações, suporte | Perfil, mensagens contextuais e central de ajuda | Acessibilidade, lembretes, feedback, opt-outs e consentimentos |
| Entrar, escolher casa, criar/busca, widgets | Portões e entradas transversais | Login/recuperação, links, isolamento, rotas e ações manuais |
| Sync, erros, medição, testes, plataforma, privacidade | Infraestrutura/Core | Fila offline, segurança, regras server-side, dados privados e métricas sem conteúdo |

Todo módulo terá ficha de paridade antes de retirar suas telas. Se um módulo não couber num componente genérico sem perder semântica, manter editor/detalhe especializado. Não reduzir funcionalidades para atingir meta arbitrária de páginas.

## 5. Componentes e personalização

Primeiras famílias candidatas: lista de registros; linha do tempo/calendário; hábito/atividade recorrente; formulário de registro; cartão/resumo/indicador; coleção/projeto; editor de configuração; proposta/revisão/resultado. Começar pelos componentes reais de Hoje/Tarefas/Agenda e seus gravadores. Não criar engine universal ou DSL executável.

Instância de componente (modelo lógico, ainda sem schema de banco): id, tipo/versão, nome opcional, referência de espaço, filtros autorizados, configuração validada, posição, visibilidade e revisão. Referências canônicas usam IDs existentes internamente; IA recebe referências efêmeras, não IDs privados. Campos como recorrência, duração, horário, prazo, prioridade, checklist, condições e métricas só aparecem onde compatíveis; sem parâmetros arbitrários. Distinguir templates de instâncias: editar template não sobrescreve silenciosamente uma configuração já usada. Espaços podem ser criados e ordenados manualmente; IA propõe as mesmas configurações, com validação, preview e confirmação. Remover um componente/espaço não apaga automaticamente os registros que ele apresenta.

## 6. Design e estados

Reutilizar tokens, tipografia, componentes UI, acessibilidade AA, toque mínimo 44 px. Prototipar primeiro em viewport móvel (claro/escuro), depois adaptar desktop/PWA. Prioridade visual = próxima ação, estado atual e contexto; não esconder ações essenciais em menus profundos. Estados obrigatórios: vazio, carregamento, offline/pendente, erro recuperável, sem permissão, capacidade ausente, confirmação, desfazer. Explicações curtas e progressivas. Uma ação = feedback de estado, não duplicação de botões. Revisar heurísticas Nielsen e fluxo manual/IA antes de aprovar. Prints e aprovação de Marcel antes de substituir navegação.

## 6.1. Referências de UI/UX e direção visual H2 (02/12/2026)

A referência atual do produto deve ser interpretada em três dimensões, não como uma reprodução de interfaces de terceiros.

| Referência | O que aproveitar | O que não pressupor |
|---|---|---|
| Notion | Espaços personalizáveis, componentes/blocos reutilizáveis, múltiplas apresentações dos mesmos registros, organização manual e por IA externa, edição contextual | Copiar aparência, editor de documentos, barra lateral ou modelo de banco; o Homya precisa atender a organização cotidiana e o uso móvel |
| Scratch (referência de composição registrada na revisão de 30/11) | Componentes e parâmetros combináveis, compatibilidade explícita, composição compreensível para IA e usuário | Editor de programação visual obrigatório, DSL arbitrária ou blocos de código para o usuário |
| JARVIS (referência conceitual da especificação) | Continuidade entre compreensão de uma necessidade, organização, ação autorizada e acompanhamento; redução de carga mental | Chatbot obrigatório, agente autônomo irrestrito, estética futurista ou interface de filme |

**Preferência vigente:** interface moderna, clean, personalizável e consistente. Como direção de exploração de design, usar hierarquia tipográfica clara, respiro, contraste adequado, poucos elementos decorativos, densidade ajustável quando útil e componentes discretos. Prever tema escuro e claro; paleta, tipografia, tokens, ícones, dimensões e layout definitivos dependem de prototipação e aprovação. Não herdar a identidade do protótipo como obrigação; padrões H1 continuam válidos para H1 e para a construção funcional provisória, sem determinar o design final H2. As referências acima são conceituais, não layouts aprovados. Não retomar propostas de UX/UI anteriores descartadas pelo proprietário.

**Critérios de experiência para a próxima fase (orientações de projeto, não aprovação visual):**
- Hoje: prioridade, próxima ação e contexto visíveis; detalhes em divulgação progressiva. Uma atividade não deve parecer múltiplas entidades em visões diferentes.
- Espaços: criar a partir de necessidade/objetivo, escolher ou combinar componentes, configurar propriedades compatíveis, fixar/reordenar/ocultar/restaurar. Mesmo dado canônico em diferentes visões; ocultar/remover instância não exclui registros.
- IA externa: mostrar conexão, escopos, revogação, propostas com prévia das mudanças, aprovação e resultado real. Alterações por IA devem refletir-se no Workspace e poder ser editadas manualmente; não exigir chat interno para usar o produto.
- Navegação estável: adaptar conteúdo, não deslocar controles ou impor nova organização; ações frequentes fáceis de encontrar, recuperação de erros e desfazer quando suportado.
- Acessibilidade e responsividade: revisão móvel/desktop, claro/escuro, teclado/foco, leitores de tela, contraste AA e alvos de toque; aplicar heurísticas de Nielsen com cenários reais e evitar decisões somente cosméticas.
- Validar protótipos de jornadas completas (criar espaço, registrar hábito, reorganizar agenda, conectar IA, revisar alteração, recuperar falha), com prints reais e feedback antes de aprovar navegação/identidade definitiva. A etapa atual continua funcional, conforme DEC-M-014.

Nenhum outro aplicativo foi confirmado como referência estética obrigatória nesta direção; referências adicionais de benchmarking podem ser propostas e avaliadas posteriormente, sem confundir pesquisa, inspiração e decisão aprovada.

## 7. Primeira entrega vertical

Hoje + Agenda + Tarefas: inventariar origens, filtros, conclusão, recorrência e edição. Protótipo com fixture sintética que use os mesmos conceitos e ações, ainda não conectado à produção; validar em fluxo diário/semanal/mensal e imprevisto, incluindo estado offline. Em seguida adicionar Espaço com componentes dos mesmos registros, sem cópia. Depois IA, propostas e continuidade, hábitos/planos, compras e demais módulos conforme paridade. Nenhuma publicação nem substituição do shell antes da aprovação visual. Testes e dados seguem documentos irmãos. Preservar prova pessoal da IA em paralelo, sem bloquear por redesign total.

## 8. Sequência de desenvolvimento aprovada (DEC-M-014)

Marcel aprovou separar quatro fases: (1) estrutura funcional, banco, Core, componentes, integrações; (2) UX aprofundada, navegação e jornadas; (3) identidade visual e layouts definitivos; (4) uso pessoal e refinamento. O protótipo atual é funcional, não identidade final. Na fase 1, manter padrões atuais, acessibilidade, clareza, estados honestos e testes; não bloquear contratos, código isolado e componentes funcionais pela aprovação estética definitiva. Aprovação visual específica continua obrigatória antes de substituir navegação/rotas em uso ou publicar novo shell. Não altera escopo, autorizações de banco/produção, segurança, paridade ou migração.
