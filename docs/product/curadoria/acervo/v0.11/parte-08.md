Central de personalização	Existente
Personalização por seção	Existente
Tema automático, claro e escuro	Existente
Paletas de destaque	Existente
Cores para daltonismo	Catalogada
Ícone personalizado do aplicativo	Existente
Atalhos editáveis	Existente
Reordenação de elementos	Existente
Blocos configuráveis em Hoje	Existente
Blocos configuráveis em Compras	Existente
Priorização de informações pessoais	Existente
Ocultação de Dinheiro	Existente
Ocultação de Hábitos	Existente
Ocultação de Pontos e ranking	Existente
Sincronização de preferências funcionais	Existente
Perfis iniciais de utilização	Proposta anterior
Ativação granular de funcionalidades	Limitada
Modos simples e avançado	Proposta anterior
Configurações diferentes por contexto	Não identificadas
Prévia de configurações	Proposta anterior

O Homya já possui uma base de personalização consideravelmente mais desenvolvida do que seria necessário construir do zero.
Onde as preferências são armazenadas
Preferência	Escopo atual
Tema	Aparelho
Cor de destaque	Aparelho
Ícone do aplicativo	Aparelho
Blocos de Hoje	Pessoa
Blocos de Compras	Pessoa
Atalhos	Pessoa
Ordem dos elementos	Pessoa
Módulos ocultados	Pessoa

A distinção entre preferências do aparelho e preferências da conta é positiva e deverá ser preservada.

Por exemplo, uma pessoa poderá preferir tema escuro no celular e tema claro no computador, mantendo as mesmas funcionalidades ativadas em ambos.
3. Problemas e limitações identificados
Registro	Assunto	Evolução recomendada
F-031	Duplicação da lista de elementos nas configurações de ordem e visibilidade	Unificar a configuração funcional
F-033	Prioridade inicial da casa inteira divergente do princípio de priorizar a pessoa	Definir e documentar o comportamento padrão
IA-019	Efeitos transversais da ocultação de funcionalidades, conforme catálogo anterior	Separar apresentação e regras de negócio
IA-033	Efeitos de ocultação a rastrear	Verificar dependências entre módulos

Limitação adicional observada
A configuração atual «O que você usa» permite ocultar três grandes grupos:
- Dinheiro.
- Hábitos.
- Pontos e ranking.
Entretanto, o mecanismo useMostrar, em Criar.tsx, utiliza o estado de Hábitos também para filtrar determinadas funções classificadas como goals.

No índice de busca, Projetos aparece associado a essa classificação.

Isso merece uma verificação específica: desativar Hábitos não deveria ocultar Projetos involuntariamente caso o usuário queira continuar utilizando esse módulo.

Também existe uma distinção importante entre ocultar uma funcionalidade e impedir que determinada pessoa a utilize por falta de permissão.

A ocultação é uma preferência. A autorização é uma regra de segurança.
4. Benchmarking competitivo
Referência	O que devemos aproveitar
TickTick	Ativação individual de funcionalidades como calendário, hábitos e Pomodoro, além da personalização da navegação.  Productivity & Positivity+2
Todoist	Configuração da navegação, favoritos, filtros e acesso rápido às funcionalidades relevantes.  todoist.com+2
Notion	Personalização de painéis, organização contextual e apresentação de propriedades conforme a necessidade.  Notion Help+1
Nielsen Norman Group	Divulgação progressiva de funcionalidades e equilíbrio entre adaptação automática e controle explícito pelo usuário.  NN/G+2

O TickTick é provavelmente a referência funcional mais próxima do que precisamos desenvolver nessa área.

Ele demonstra como funcionalidades relativamente distintas podem coexistir sem necessariamente aparecer para todos os usuários.
5. Os cinco níveis de personalização
O catálogo anterior propõe quatro níveis de personalização. Recomendo aprofundar essa estrutura, separando preferências operacionais das demais configurações.

1. Funcionalidades
Quais capacidades o usuário deseja utilizar.



2. Navegação
Como acessar as funcionalidades selecionadas.



3. Painéis e informações
Quais informações aparecem e em que ordem.



4. Comportamento
Preferências, padrões, notificações e automações.



5. Aparência e acessibilidade
Como o aplicativo apresenta seus elementos.



Essa separação evitará que uma configuração de apresentação altere involuntariamente o comportamento operacional de determinado módulo.
6. Curadoria aprofundada — propostas para Personalização
Ativação e organização de funcionalidades
ID	Proposta	Ação	Prioridade
PM01	Catálogo universal de funcionalidades	Acrescentar	P1
PM02	Identificadores permanentes de módulos	Melhorar	P1
PM03	Ativação individual de módulos	Melhorar	P1
PM04	Ativação de funcionalidades especializadas	Acrescentar	P1
PM05	Agrupamento por finalidade	Acrescentar	P1
PM06	Descrição objetiva de funcionalidades	Melhorar	P1
PM07	Pesquisa no catálogo	Integrar	P1
PM08	Funcionalidades recentemente ativadas	Acrescentar	P2
PM09	Identificação de dependências	Acrescentar	P1
PM10	Reativação simplificada	Melhorar	P1
PM11	Preservação de dados ao ocultar	Validar	P1
PM12	Distinção entre ocultar e pausar	Acrescentar	P1
PM13	Configuração individual por residência	Investigar	P2
PM14	Separação entre acesso e visibilidade	Melhorar	P1
PM15	Estado explícito das funcionalidades	Acrescentar	P1
PM16	Migração segura de configurações antigas	Acrescentar	P1

Perfis e configurações iniciais
ID	Proposta	Ação	Prioridade
PM17	Perfil de organização pessoal	Acrescentar	P1
PM18	Perfil de organização doméstica	Acrescentar	P1
PM19	Perfil para casais	Acrescentar	P1
PM20	Perfil familiar	Acrescentar	P1
PM21	Perfil de estudos	Acrescentar	P1
PM22	Perfil financeiro	Acrescentar	P1
PM23	Perfil de saúde e hábitos	Acrescentar	P1
PM24	Perfil esportivo	Acrescentar	P1
PM25	Perfil de trabalho por turnos	Acrescentar	P2
PM26	Perfil de produtividade	Acrescentar	P1
PM27	Perfil de organização completa	Acrescentar	P2
PM28	Combinação de interesses	Acrescentar	P1
PM29	Configuração inteiramente manual	Acrescentar	P1
PM30	Alteração posterior de perfil	Acrescentar	P1

Navegação e descoberta
ID	Proposta	Ação	Prioridade
PM31	Acesso rápido a módulos favoritos	Melhorar	P1
PM32	Reordenação de acessos	Melhorar	P1
PM33	Personalização da navegação principal	Investigar	P2
PM34	Acesso às funcionalidades secundárias	Melhorar	P1
PM35	Catálogo de recursos disponíveis	Acrescentar	P1
PM36	Busca de funcionalidades	Reaproveitar	P1
PM37	Atalhos contextuais	Melhorar	P1
PM38	Atalhos universais configuráveis	Acrescentar	P2
PM39	Acesso a registros recentes	Acrescentar	P2
PM40	Página inicial preferencial	Investigar	P2
PM41	Continuidade da última atividade	Investigar	P2
PM42	Navegação adaptada ao tamanho da tela	Melhorar	P1

Controle da complexidade
ID	Proposta	Ação	Prioridade
PM43	Divulgação progressiva	Melhorar	P1
PM44	Modo essencial por módulo	Acrescentar	P1
PM45	Modo avançado por módulo	Acrescentar	P2
PM46	Campos opcionais recolhidos	Melhorar	P1
PM47	Preferências de densidade de informações	Investigar	P2
PM48	Configurações padrão contextualizadas	Melhorar	P1
PM49	Redução de configurações redundantes	Melhorar	P1
PM50	Descoberta voluntária de recursos	Acrescentar	P1
PM51	Explicação de funcionalidades avançadas	Melhorar	P1
PM52	Sugestões de recursos relacionados	Acrescentar	P2
PM53	Desativação de sugestões	Acrescentar	P1
PM54	Preservação de preferências explícitas	Acrescentar	P1

Gerenciamento e integridade das preferências
ID	Proposta	Ação	Prioridade
PM55	Central unificada de personalização	Melhorar	P1
PM56	Configuração contextual por seção	Melhorar	P1
PM57	Prévia de alterações	Acrescentar	P2
PM58	Restaurar padrões por seção	Acrescentar	P1
PM59	Restaurar padrões globais	Acrescentar	P1
PM60	Desfazer alterações de configuração	Integrar	P1
PM61	Configurações distintas por aparelho	Melhorar	P2
PM62	Sincronização por conta	Melhorar	P1
PM63	Isolamento das preferências individuais	Validar	P1
PM64	Tratamento de alterações concorrentes	Melhorar	P1
PM65	Versionamento de preferências	Acrescentar	P1
PM66	Compatibilidade com novas funcionalidades	Acrescentar	P1
PM67	Exportação de configurações	Investigar	P3
PM68	Importação de configurações	Investigar	P3
PM69	Sugestões baseadas em utilização local	Acrescentar	P2
PM70	Recomendações automáticas explicáveis	Investigar	P2
PM71	Perfis temporários de utilização	Investigar	P3
PM72	Personalização adaptativa por IA	Investigar	P4

Total: 72 propostas provisórias para Personalização de módulos e funcionalidades.
7. Diferencial estratégico — Homya modular
Imagine que todas as capacidades identificadas até agora estejam disponíveis no aplicativo.

Não seria adequado apresentar todas elas permanentemente para todos os usuários.

A solução poderá ser um catálogo modular, no qual cada pessoa seleciona as capacidades de que necessita.
Simulador conceitual de funcionalidades
Simulador de personalização
Experimente aplicar uma configuração inicial e modificar suas funcionalidades.Organização pessoalCasaFinançasEstudosTreinamentoCompleto

[ ] Tarefas



[ ] Agenda



[x] Rotina



[x] Compras



[ ] Dinheiro



[x] Casa



[ ] Anotações



[ ] Listas



[x] Hábitos



[x] Dieta



[x] Musculação



[x] Corrida



[ ] Estudos



[ ] Leitura



[ ] Veículos



[ ] Patrimônio



[ ] Entretenimento



[ ] Gamificação





Funcionalidades selecionadas7

Funcionalidades ocultadas11




Demonstração conceitual. As capacidades listadas incluem propostas futuras, não apenas funcionalidades implementadas. Não representa o menu definitivo.
Dessa maneira, uma pessoa poderá utilizar apenas quatro funcionalidades enquanto outra utiliza dezoito.

Ambas estarão utilizando o mesmo Homya.
8. Perfis iniciais de utilização
Os perfis deverão ser sugestões editáveis, não classificações permanentes dos usuários.
Perfil	Funcionalidades sugeridas
Organização pessoal	Tarefas, Agenda, Rotina, Notas e Listas
Organização financeira	Dinheiro, Compras e planejamento
Casal	Casa, Compras, Tarefas e finanças compartilhadas
Família	Casa, Agenda, responsabilidades e Compras
Estudante	Estudos, Concentração, Leitura e Agenda
Esportista	Treino, Corrida, Dieta, Hidratação e Hábitos
Trabalhador por turnos	Escalas, Rotina, Agenda e Hábitos
Proprietário de veículo	Veículos, Dinheiro e manutenção
Organização completa	Acesso amplo e configuração individual

O usuário poderá combinar diferentes perfis.

Não deverá existir uma exigência de escolher entre ser estudante, trabalhador ou esportista, por exemplo.

A escolha também não deverá determinar preços diferentes ou limitar permanentemente o acesso a outras funcionalidades.
9. Estados de uma funcionalidade
Uma funcionalidade não deverá possuir somente os estados «ligada» e «desligada».
Estado	Significado
Visível	Apresentada nos acessos escolhidos
Oculta	Disponível, mas fora da navegação habitual
Pausada	Atividades recorrentes temporariamente suspensas
Não configurada	Disponível, sem registros iniciais
Restrita	Indisponível por falta de autorização
Premium	Possui capacidade dependente do Plus
Indisponível	Não suportada no aparelho ou plataforma
Em manutenção	Temporariamente indisponível por motivo técnico

Esses estados podem coexistir.

Por exemplo, um módulo poderá estar ocultado, continuar disponível gratuitamente e possuir registros históricos.

A ocultação não deverá apagar dados ou interromper automaticamente atividades.
10. Ocultar versus pausar
Considero essa distinção especialmente importante.
Consequência	Ocultar	Pausar
Remover acesso da navegação habitual	Sim	Opcional
Preservar histórico	Sim	Sim
Interromper recorrências	Não	Conforme configuração
Alterar notificações	Não automaticamente	Conforme configuração
Alterar metas	Não	Conforme regra
Alterar permissões	Não	Não
Permitir reativação	Sim	Sim

Exemplo: um usuário pode ocultar Dinheiro porque não deseja visualizar constantemente suas finanças.

Isso não significa que suas contas deixaram de vencer.

Da mesma forma, ocultar Hábitos não deverá interromper automaticamente lembretes de medicamentos ou compromissos relevantes.

As notificações e recorrências possuem configurações próprias.
11. Dependências entre módulos
A modularidade não deverá comprometer as integrações que representam o principal diferencial do Homya.
As funcionalidades visíveis podem mudar sem desativar automaticamente os mecanismos compartilhados necessários.
Exemplos
Configuração	Comportamento desejado
Dieta ativa e Compras oculta	Dieta continua funcionando
Projetos ativos e Hábitos ocultos	Projetos permanecem acessíveis
Veículos ativos e Dinheiro oculto	Gastos automotivos permanecem registrados
Casa ativa e Gamificação oculta	Tarefas domésticas continuam funcionando
Estudos ativos e Leitura oculta	Sessões acadêmicas continuam disponíveis
Patrimônio ativo e Agenda oculta	Prazos e manutenções permanecem preservados

Quando uma integração depender de uma funcionalidade oculta, o sistema poderá oferecer acesso contextual ou sugerir sua reativação.

Não deverá reativá-la silenciosamente.
12. Catálogo universal de funcionalidades
Recomendo utilizar um registro central de funcionalidades para reduzir inconsistências entre navegação, pesquisa, criação e preferências.
Propriedade	Finalidade
Identificador	Identidade permanente
Nome	Apresentação
Categoria	Organização
Descrição	Explicação da finalidade
Destino	Acesso à funcionalidade
Dependências	Capacidades necessárias
Permissões	Restrições de acesso
Disponibilidade	Compatibilidade com plataforma
Plano	Benefícios comerciais aplicáveis
Estado	Ativação e visibilidade
Palavras-chave	Descoberta pela pesquisa
Ações rápidas	Integração com criação universal

Esse catálogo poderá reaproveitar parte da estrutura já existente em busca.ts.

Não recomendo utilizar múltiplas listas independentes de funcionalidades, uma para cada área do aplicativo.

Isso aumentaria o risco de determinado módulo aparecer em um contexto mesmo quando deveria estar oculto ou indisponível.
13. Modo essencial versus modo avançado
O Homya poderá oferecer diferentes níveis de profundidade dentro de uma mesma funcionalidade.
Exemplo funcional — Dinheiro

EssencialAvançado

Capacidades apresentadas prioritariamenteSaldo e movimentações
Despesas
Contas a pagar
Receitas
As capacidades adicionais permanecem disponíveis mediante acesso voluntário.Exemplo conceitual, independente da divisão comercial entre Grátis e Plus.
O modo essencial deverá controlar a apresentação, não eliminar funcionalidades adquiridas ou restringir artificialmente o usuário.

Também não deverá existir a necessidade de aplicar o mesmo nível de complexidade para todos os módulos.

Uma pessoa poderá utilizar Dinheiro em modo avançado e Tarefas em modo essencial.
14. Personalização manual versus automática
Mecanismo	Recomendação
Escolher funcionalidades	Controle manual
Reordenar atalhos	Controle manual
Selecionar interesses	Controle manual
Sugerir recursos relacionados	Assistido
Recomendar atalhos frequentes	Assistido
Identificar funcionalidades pouco utilizadas	Assistido
Ocultar automaticamente funcionalidades	Não recomendar
Alterar navegação sem confirmação	Não recomendar
Inferir perfil pessoal sensível	Não recomendar

O sistema poderá identificar que determinado usuário utiliza frequentemente o registro de gastos e oferecer a opção de fixar essa ação.

Entretanto, não deverá reorganizar permanentemente sua navegação sem autorização.

A familiaridade com a posição dos elementos também possui valor para a eficiência de utilização.
15. Personalização individual em residências compartilhadas
Cada morador poderá utilizar uma configuração diferente.
Exemplo fictício — mesma residência, três experiênciasPessoa A
Organização financeira

Dinheiro

Compras

Casa

Tarefas




Pessoa B
Organização acadêmica

Estudos

Leitura

Agenda

Anotações




Pessoa C
Organização pessoal

Hábitos

Treino

Rotina

Tarefas




A personalização de um morador não modifica automaticamente a experiência dos demais.
Esse princípio já está parcialmente presente no Homya, por meio das preferências de atalhos e ordem armazenadas por pessoa.

Devemos preservá-lo e ampliá-lo.
16. Configuração inicial versus evolução de interesses
As necessidades dos usuários poderão mudar ao longo do tempo.
1. Primeiro acesso
   
   Utiliza apenas Tarefas e Compras.
2. Primeiro mês
   
   Ativa Dinheiro para acompanhar despesas.
3. Terceiro mês
   
   Começa a utilizar Dieta e Treino.
4. Sexto mês
   
   Passa a compartilhar a organização da residência.
Jornada hipotética de expansão voluntária da utilização.
O Homya poderá crescer junto com as necessidades da pessoa.

Isso constitui uma oportunidade de retenção: o usuário não precisa experimentar todas as funcionalidades para começar a perceber valor.
17. Descoberta de funcionalidades relacionadas
As sugestões poderão surgir em contextos relevantes.
Contexto	Sugestão possível
Registro frequente de combustível	Conhecer Veículos
Compras recorrentes	Organizar estoque
Registro de estudos	Conhecer Concentração
Muitas tarefas relacionadas	Organizar um Projeto
Compra de eletrodoméstico	Cadastrar patrimônio
Muitas despesas recorrentes	Consultar planejamento financeiro
Lista utilizada repetidamente	Salvar como modelo
Registro de treinos	Acompanhar evolução esportiva

O sistema deverá permitir ignorar, dispensar ou desativar essas sugestões.

Não recomendo apresentar a mesma recomendação repetidamente após uma recusa explícita.
18. Aplicação de princípios de UX
Princípio	Aplicação funcional
Lei de Hick	Reduzir escolhas simultâneas desnecessárias
Lei de Fitts	Garantir acesso confortável às ações frequentes
Lei de Jakob	Preservar convenções familiares
Lei de Tesler	Absorver complexidade técnica no sistema
Reconhecimento em vez de memorização	Pesquisa e identificação clara de funcionalidades
Controle e liberdade	Alterações reversíveis
Consistência	Configuração semelhante entre módulos
Prevenção de erros	Validar dependências antes de alterações
Flexibilidade	Oferecer experiências essenciais e avançadas
Design minimalista	Priorizar informações relevantes

Esses princípios também estão presentes na oportunidade permanente EVO-05BUXDESIG-004.

Não devemos interpretá-los como garantia de melhorias quantitativas sem testes com usuários.
19. Estratégia de monetização
A personalização essencial deverá permanecer gratuita.
Grátis	Plus — hipótese
Ativar funcionalidades gratuitas	Automações avançadas
Ocultar funcionalidades	Configurações contextuais avançadas
Organizar acessos	Conjuntos adicionais de preferências
Personalizar atalhos essenciais	Atalhos automatizados
Escolher interesses	Planejamento adaptativo
Restaurar padrões	Modelos avançados de configuração
Tema claro e escuro	Aparências adicionais
Acessibilidade	Conveniências adicionais
Preservação das preferências	Personalização avançada

Não recomendo obrigar um usuário gratuito a visualizar funcionalidades que não utiliza como forma de incentivá-lo a assinar o Plus.

Isso prejudicaria diretamente a proposta de simplicidade.

A divisão definitiva dos benefícios ficará para o lote 12.
20. Complexidade e custos operacionais
Funcionalidade	Complexidade	Custo operacional
Catálogo de funcionalidades	Média	Muito baixo
Ativação granular	Média/alta	Muito baixo
Perfis iniciais	Baixa/média	Muito baixo
Preferências por módulo	Média	Muito baixo
Reordenação	Média	Muito baixo
Modos essencial e avançado	Média/alta	Muito baixo
Restauração de configurações	Média	Muito baixo
Sugestões locais	Média	Muito baixo
Sincronização de preferências	Média	Baixo
Preferências contextuais	Média/alta	Baixo
Personalização por IA	Alta	Variável

A principal dificuldade estará na consistência da arquitetura, e não no custo de infraestrutura.

Uma configuração precisa produzir o mesmo resultado em todos os pontos pertinentes do aplicativo.
21. Conciliação com a curadoria anterior
Propostas	Referência permanente
PM01–PM16	EVO-04BGAMIFIC-005
PM09–PM14	EVO-IA-019 e rastreamento de IA-033
PM17–PM30	EVO-04BGAMIFIC-005
PM31–PM42	EVO-04BGAMIFIC-001
PM36	EI18 e busca.ts
PM43–PM54	EVO-05BUXDESIG-004
PM49	EVO-F-031
PM48	EVO-F-033
PM55–PM66	I26
PM63	EVO-CBENCHMARK-010

O catálogo permanente já contém grande parte dos fundamentos dessa proposta.

As 72 propostas aprofundam essas oportunidades, mas não correspondem a 72 funcionalidades inteiramente novas.
22. Critérios de aceitação
Checklist de validação futura

0/20


[ ] Ocultar um módulo não exclui seus registros.
[ ] Reativar módulo recupera suas informações.
[ ] Ocultar não modifica permissões.
[ ] Pausar possui comportamento distinto de ocultar.
[ ] Projetos podem funcionar sem Hábitos visíveis.
[ ] Gamificação pode ser desativada sem prejudicar tarefas.
[ ] Preferências de um morador não alteram as de outro.
[ ] Perfis iniciais podem ser combinados.
[ ] Nenhum perfil é obrigatório.
[ ] Funcionalidades ocultadas podem ser redescobertas.
[ ] Pesquisa respeita autorização.
[ ] Criação universal respeita preferências pertinentes.
[ ] Atalhos não apontam para destinos inválidos.
[ ] Preferências explícitas prevalecem sobre sugestões.
[ ] Alterações de configuração são reversíveis.
[ ] Restaurar padrões não exclui dados pessoais.
[ ] Novas funcionalidades não são ativadas indiscriminadamente.
[ ] Configurações sobrevivem a atualizações.
[ ] Sincronização não sobrescreve preferências silenciosamente.
[ ] Acessibilidade não depende do Plus.
Requisitos preliminares, não resultados de testes executados.
23. Indicadores de sucesso
Indicador	Finalidade
Tempo até primeira atividade	Avaliar simplicidade inicial
Funcionalidades utilizadas por pessoa	Avaliar adoção modular
Ativação de funcionalidades adicionais	Avaliar expansão
Reativação de módulos	Avaliar reversibilidade
Tempo para encontrar uma funcionalidade	Avaliar descoberta
Utilização de atalhos	Avaliar eficiência
Taxa de aceitação de sugestões	Avaliar relevância
Restauração de padrões	Identificar configurações problemáticas
Erros associados à personalização	Avaliar integridade
Retenção por conjunto de funcionalidades	Avaliar continuidade

Uma métrica especialmente importante será identificar se usuários que utilizam poucas funcionalidades conseguem obter valor suficiente para permanecer no Homya.

Não devemos considerar a utilização de todos os módulos como objetivo obrigatório.
24. Sequência de implementação futura
0

Fase 0 — Estabilização
Validar os efeitos atuais de ocultação, permissões e preferências.

1

Fase 1 — Catálogo central
Identidade, disponibilidade e dependências das funcionalidades.

2

Fase 2 — Modularidade
Ativação granular, ocultação, pausa e reativação.

3

Fase 3 — Configurações iniciais
Perfis editáveis e combinações de interesses.

4

Fase 4 — Controle de complexidade
Divulgação progressiva e modos por módulo.

5

Fase 5 — Navegação configurável
Favoritos, acessos rápidos e preferências de navegação.

6

Fase 6 — Personalização assistida
Sugestões locais e descoberta contextual.

7

Fase 7 — Expansão
Configurações avançadas, importação e experiências contextuais.


Essa sequência é uma proposta de dependências funcionais. Não constitui um roadmap aprovado.
25. O que recomendo não desenvolver
Funcionalidade	Motivo
Navegação reorganizada automaticamente	Perda de previsibilidade
Perfis obrigatórios	Limitação da autonomia
Aplicativos separados por perfil	Fragmentação técnica
Ocultação automática de registros	Risco de perda de contexto
Ativação automática indiscriminada	Complexidade
Personalização baseada em dados sensíveis	Privacidade
Configurações independentes e redundantes	Manutenção
Editor irrestrito de interfaces	Complexidade excessiva
IA obrigatória para personalização	Custo desnecessário
Acessibilidade exclusiva do Plus	Restrição inadequada

26. Avaliação estratégica
Critério	Avaliação preliminar
Impacto na facilidade de utilização	Muito alto
Impacto na ativação	Muito alto
Impacto na retenção	Muito alto
Valor transversal	Muito alto
Potencial comercial indireto	Muito alto
Dependência de serviços externos	Muito baixa
Reaproveitamento técnico	Alto
Complexidade de implementação	Média/alta
Prioridade estratégica	Muito alta

Considero a modularidade uma condição importante para viabilizar a expansão funcional proposta durante os nove primeiros lotes.

Sem ela, cada nova funcionalidade poderá aumentar a dificuldade de utilização do aplicativo.

Progresso da segunda curadoria
Propostas anteriores1.882

Personalização de módulos+72

Total bruto acumulado1.954

Frentes consolidadas anteriores230




090180270360Recursos pessoaisProdutividadeSaúde e hábitosEsportesAprendizagemCasaVeículosEntretenimentoAnotações e ListasPersonalização (par…
















Andamento do lote 10
10.1 — Personalização de módulos
Analisado
10.2 — Hoje, painéis e organização contextual
Próximo
10.3 — Preferências, atalhos e automações
Pendente
10.4 — Acessibilidade e notificações
Pendente
10.5 — Consolidação da experiência global
Pendente
9 dos 12 lotes concluídos. Contagem preliminar anterior à deduplicação e aprovação.
Conclusão
Recomendo fundamentar a personalização do Homya em cinco capacidades:
- Ativação granular de funcionalidades.
- Perfis iniciais combináveis e editáveis.
- Separação entre visibilidade, comportamento e autorização.
- Controle individual da complexidade.
- Descoberta progressiva de funcionalidades.
As 72 propostas permanecem preliminares. Consultei documentação e componentes do repositório, além de referências públicas dos concorrentes. Parte da leitura do código foi truncada, e não executei testes de regressão ou rastreamento integral dos efeitos da ocultação.

Os cinco níveis de personalização, os perfis iniciais e os modos essencial e avançado são recomendações minhas, ainda não aprovadas.

Nenhum código, design ou documento do GitHub foi alterado.

Próxima etapa: 10.2 — Hoje, painéis e organização contextual.

Aprofundaremos a função de Hoje como possível centro operacional do Homya, incluindo:
- Resumo diário integrado.
- Prioridades pessoais e domésticas.
- Linha do tempo.
- Painéis configuráveis.
- Indicadores selecionáveis.
- Contexto de trabalho, folga e disponibilidade.
- Informações relevantes conforme horário.
- Pendências financeiras.
- Atividades e hábitos programados.
- Próximos compromissos.
- Revisões semanais e mensais.
- Sugestões de próximos passos.
- Prevenção de sobrecarga informacional.
Essa próxima etapa será fundamental para definir como o Homya poderá apresentar informações de todos os ecossistemas sem transformar sua página inicial em um painel excessivamente carregado.

---


<a id="doc-32"></a>

## DOC-32 — Curadoria aprofundada — Hoje, painéis e organização contextual

Fonte: `Texto colado (10)(2).txt` · SHA-256: `ac6c87cfd4831a7b5776651cf068c4f48de6b6aaba38dee7b8cfd69ab0849ad3`

Curadoria aprofundada — Hoje, painéis e organização contextual
Lote 10 de 12 — Personalização e experiência global | Etapa 10.2

Depois de definir como o usuário poderá selecionar as funcionalidades que deseja utilizar, precisamos estabelecer como as informações desses módulos serão apresentadas de maneira integrada.

Considero Hoje o principal candidato a centro operacional do Homya.

A finalidade dessa seção não deverá ser simplesmente apresentar resumos de todos os módulos. Ela deverá ajudar o usuário a responder cinco perguntas:
- O que preciso fazer hoje?
- O que exige minha atenção?
- Quais são meus próximos compromissos?
- Como está meu planejamento?
- O que posso fazer agora, considerando minhas circunstâncias?
O maior risco seria transformar Hoje em uma coleção interminável de gráficos, indicadores, lembretes e atalhos.

Precisamos diferenciar informações disponíveis de informações relevantes naquele momento.
1. Responsabilidades funcionais
Componente	Responsabilidade
Hoje	Visão operacional do momento
Agenda	Compromissos e distribuição temporal
Rotina	Planejamento habitual
Tarefas	Execução de atividades
Painéis	Acompanhamento de indicadores
Relatórios	Análises retrospectivas
Inbox	Informações ainda não organizadas
Notificações	Comunicação de eventos relevantes
Captura Universal	Entrada rápida de informações

Hoje deverá consultar os registros dos demais módulos, sem se transformar em uma nova fonte independente de tarefas, despesas ou hábitos.

Continuaremos sem definir o design visual definitivo.
2. Inventário atual do Homya
Consultei diretamente a documentação de Hoje, o catálogo de oportunidades, as regras de Hoje e as regras de personalização de telas.

O módulo possui oito funcionalidades catalogadas, incluindo uma rota legada, três mecanismos de personalização e uma infraestrutura de agregação de informações de diferentes módulos.
Capacidade	Situação atual
Linha do tempo diária	Existente
Capa com próxima atividade	Existente
Indicador do horário atual	Existente
Atividades com horário	Existente
Atividades sem horário	Existente
Tarefas vencidas	Existente
Tarefas agrupadas	Existente
Compromissos	Existente
Hábitos programados	Existente
Refeições da dieta	Existente
Contas a vencer	Existente
Contas atrasadas	Existente
Etapas de projetos	Existente
Sessões de filmes	Existente
Manutenção de veículos	Existente
Blocos da rotina	Existente
Atividades concluídas	Existente
Visualização de outros dias	Existente
Resumo por seção	Existente
Personalização do resumo	Existente
Prévia do dia seguinte	Existente, após as 20h por padrão
Próximo passo	Existente
Planejamento por capacidade	Proposta anterior
Identificação de conflitos de horários	A aprofundar
Revisão semanal integrada	Nova proposta
Painéis multidimensionais	Nova proposta

A base atual é bastante abrangente. Não considero necessária uma reconstrução integral de Hoje.
Decisões vigentes que precisamos respeitar
A documentação registra duas decisões importantes do produto:

16/11/2026 — Hoje como linha do tempo: a próxima atividade recebe destaque, enquanto as demais informações são organizadas cronologicamente. Atividades sem horário e vencidas aparecem em relação ao momento atual.

02/11/2026 — Resumo por seção: os cartões de resumo são configuráveis, possuem ordenação personalizada e ficam no final de Hoje por padrão. Novas informações devem aproveitar os mecanismos existentes, evitando a criação indiscriminada de blocos.

Essas decisões continuam sendo nossa referência funcional. Qualquer alteração estrutural deverá ser justificada e aprovada posteriormente.
3. Problemas e limitações identificados
Registro	Assunto	Evolução recomendada
IA-033	Ocultação interferindo nos indicadores de conclusão	Separar registros efetivos de apresentação
IA-102	Ativação individual confundida com dados existentes da casa	Medir ações reais do usuário
F-041	Integração de Dieta e Compras em Hoje	Investigar resumo contextual de materiais faltantes
F-043	Sombra com cor fixa	Encaminhar para acessibilidade e design system
P-06	Linha do tempo potencialmente excessiva para usuários sem horários	Investigar adaptação conforme existência de planejamento temporal

IA-033 — Um problema de integridade, não apenas de apresentação
O catálogo anterior descreve um comportamento particularmente relevante: hábitos ocultados podem desaparecer da relação de pendências e, posteriormente, serem interpretados como concluídos em determinados cálculos.

Precisamos estabelecer a seguinte regra:

Uma atividade não realizada não poderá ser considerada realizada apenas porque deixou de aparecer na interface.
Estado real	Visibilidade	Resultado correto
Hábito realizado	Visível	Realizado
Hábito realizado	Oculto	Realizado
Hábito pendente	Visível	Pendente
Hábito pendente	Oculto	Pendente
Hábito suspenso	Oculto ou visível	Suspenso, conforme regra

Esse problema já está catalogado. Seu estado atual ainda precisa ser revalidado no trabalho paralelo de estabilização.
4. Benchmarking competitivo
Referência	O que devemos aproveitar
Todoist	Visões de hoje e próximos dias, reagendamento de tarefas e integração com calendário.  todoist.com+2
Sunsama	Planejamento diário orientado, distribuição de atividades em horários e identificação de sobrecarga.  The daily planner for busy professionals+1
Amazing Marvin	Estimativas de duração, capacidade diária, agrupamentos personalizados e planejamento flexível.  help.amazingmarvin.com+1

O Sunsama e o Amazing Marvin representam referências especialmente interessantes para evoluir o planejamento diário do Homya.

Contudo, ambos estão fortemente orientados à produtividade. O Homya poderá diferenciar-se ao integrar também responsabilidades domésticas, saúde, lazer, alimentação e recursos financeiros.
5. Curadoria aprofundada — propostas para Hoje
Organização diária
ID	Proposta	Ação	Prioridade
HJ01	Resumo operacional diário	Melhorar	P1
HJ02	Linha do tempo integrada	Melhorar	P1
HJ03	Modo de lista para dias sem horários	Investigar	P1
HJ04	Identificação da próxima atividade	Melhorar	P1
HJ05	Indicador de horário atual	Preservar	P1
HJ06	Atividades sem horário definido	Melhorar	P1
HJ07	Agrupamento de pendências vencidas	Melhorar	P1
HJ08	Atividades em andamento	Acrescentar	P1
HJ09	Atividades concluídas	Melhorar	P1
HJ10	Navegação entre dias	Melhorar	P1
HJ11	Próximos dias configuráveis	Melhorar	P1
HJ12	Planejamento do dia seguinte	Melhorar	P1
HJ13	Compromissos de dia inteiro	Melhorar	P1
HJ14	Atividades que atravessam a meia-noite	Melhorar	P1
HJ15	Agrupamento por períodos do dia	Acrescentar	P2
HJ16	Filtros por contexto	Acrescentar	P1

Prioridades e relevância
ID	Proposta	Ação	Prioridade
HJ17	Prioridades definidas pelo usuário	Integrar	P1
HJ18	Identificação de urgência temporal	Melhorar	P1
HJ19	Importância independente do vencimento	Acrescentar	P1
HJ20	Atividades bloqueadas	Integrar	P1
HJ21	Próximos passos executáveis	Melhorar	P1
HJ22	Dependências entre atividades	Integrar	P1
HJ23	Sugestões por tempo disponível	Acrescentar	P2
HJ24	Sugestões por contexto informado	Acrescentar	P2
HJ25	Priorização de responsabilidades pessoais	Melhorar	P1
HJ26	Prioridades domésticas compartilhadas	Melhorar	P1
HJ27	Adiamento de informações não urgentes	Acrescentar	P2
HJ28	Dispensa de sugestões	Acrescentar	P1
HJ29	Explicação das recomendações	Acrescentar	P1
HJ30	Preservação das prioridades manuais	Acrescentar	P1

Capacidade e planejamento temporal
ID	Proposta	Ação	Prioridade
HJ31	Disponibilidade diária	Integrar	P1
HJ32	Contexto de trabalho e folga	Integrar	P1
HJ33	Tipos de dia personalizados	Integrar	P1
HJ34	Estimativas de duração	Integrar	P1
HJ35	Identificação de sobrecarga	Acrescentar	P1
HJ36	Detecção de conflitos de horários	Acrescentar	P1
HJ37	Janelas livres	Acrescentar	P2
HJ38	Intervalos e margens de segurança	Acrescentar	P2
HJ39	Tempo de deslocamento informado	Integrar	P2
HJ40	Planejamento por blocos	Integrar	P1
HJ41	Replanejamento assistido	Acrescentar	P2
HJ42	Recuperação de atividades adiadas	Acrescentar	P1
HJ43	Comparação entre planejado e realizado	Acrescentar	P2
HJ44	Preservação de descanso e lazer	Acrescentar	P1

Painéis e indicadores
ID	Proposta	Ação	Prioridade
HJ45	Resumo configurável por módulo	Melhorar	P1
HJ46	Indicadores selecionáveis	Acrescentar	P1
HJ47	Reordenação de indicadores	Melhorar	P1
HJ48	Indicadores condicionados à relevância	Acrescentar	P2
HJ49	Acesso ao registro de origem	Melhorar	P1
HJ50	Painéis pessoais e domésticos	Acrescentar	P2
HJ51	Painéis por objetivo	Acrescentar	P2
HJ52	Painéis por contexto	Acrescentar	P2
HJ53	Comparações por período	Integrar	P2
HJ54	Identificação de informações estimadas	Melhorar	P1
HJ55	Indicadores com dados insuficientes	Melhorar	P1
HJ56	Atualização e sincronização visíveis	Melhorar	P1
HJ57	Limites configuráveis de informações	Acrescentar	P2
HJ58	Resumos sem duplicação de registros	Melhorar	P1

Integrações e revisões
ID	Proposta	Ação	Prioridade
HJ59	Pendências financeiras relevantes	Melhorar	P1
HJ60	Necessidades de compras	Melhorar	P1
HJ61	Materiais faltantes para atividades	Integrar	P2
HJ62	Refeições e planejamento alimentar	Melhorar	P1
HJ63	Sessões esportivas planejadas	Integrar	P1
HJ64	Sessões de estudo planejadas	Integrar	P1
HJ65	Responsabilidades domésticas	Melhorar	P1
HJ66	Manutenções e garantias	Integrar	P2
HJ67	Capturas pendentes da Inbox	Integrar	P1
HJ68	Eventos de entretenimento	Melhorar	P2
HJ69	Revisão diária voluntária	Acrescentar	P2
HJ70	Revisão semanal integrada	Acrescentar	P2
HJ71	Revisão mensal integrada	Acrescentar	P2
HJ72	Encerramento voluntário do dia	Acrescentar	P2
HJ73	Recuperação após ausências	Acrescentar	P1
HJ74	Painéis compartilhados autorizados	Acrescentar	P2
HJ75	Resumos automatizados por regras	Acrescentar	P2
HJ76	Planejamento adaptativo por IA	Investigar	P4

Total: 76 propostas provisórias para Hoje, painéis e organização contextual.
6. Diferencial estratégico — Hoje não é um relatório
Precisamos distinguir quatro tipos de apresentação.
Tipo	Pergunta respondida
Operacional	O que preciso fazer agora?
Planejamento	O que pretendo fazer posteriormente?
Acompanhamento	Como estou progredindo?
Análise	O que aconteceu durante determinado período?

Hoje deverá priorizar os dois primeiros tipos.

Indicadores de acompanhamento poderão aparecer de forma contextual, enquanto análises mais profundas deverão permanecer nos módulos especializados ou em painéis específicos.
Separação conceitual de responsabilidades, não uma proposta de layout.
Uma pessoa que abre o Homya para consultar seu próximo compromisso não deveria precisar passar por gráficos financeiros, estatísticas esportivas e relatórios mensais antes de encontrar essa informação.
7. Linha do tempo adaptada ao comportamento do usuário
A linha do tempo constitui uma característica importante do Hoje atual.

Entretanto, pessoas que não organizam suas atividades por horário poderão encontrar pouco valor em uma representação cronológica permanente.

Proponho investigar duas modalidades.
Dia com horários
07hCafé da manhã


08hTrabalho


12hAlmoço


18hTreino


20hEstudos


Linha do tempo

Dia sem horários
Pagar internet


Comprar alimentos


Limpar a cozinha


Estudar inglês


Organizar documentos


Lista operacional


As duas modalidades poderão utilizar os mesmos registros.

A configuração deverá ser previsível e preferencialmente escolhida pelo usuário, evitando mudanças constantes de apresentação sem autorização.
8. Contexto de trabalho e folga
Um dos diferenciais mais interessantes do Homya será utilizar a escala de trabalho para contextualizar o planejamento.

Aplicativos tradicionais frequentemente tratam todos os dias como se possuíssem a mesma disponibilidade.

O Homya poderá reconhecer diferentes tipos de dia.
Tipo de dia	Contexto de planejamento
Trabalho convencional	Disponibilidade antes e depois do expediente
Plantão diurno	Menor disponibilidade durante o dia
Plantão noturno	Necessidade de considerar horários atravessando a meia-noite
Pós-plantão	Recuperação e descanso
Folga	Maior flexibilidade
Férias	Rotina temporariamente diferente
Dia de prova	Prioridade acadêmica específica
Dia de viagem	Deslocamentos e compromissos
Dia personalizado	Critérios definidos pelo usuário

Simulação de planejamento contextual
Simulador — disponibilidade por tipo de dia

Dia de trabalho

Plantão de 12h

Dia de folga


Plantão e deslocamento

14h

Sono

7h

Necessidades pessoais

2h






Disponibilidade restante neste exemplo1h
Dados fictícios e configuráveis. Disponibilidade restante não significa que todo esse tempo precisa ser ocupado com tarefas.
A escala deverá fornecer contexto ao motor de planejamento, não determinar unilateralmente o que o usuário deve fazer.
9. Planejamento por capacidade
Esta capacidade já foi identificada em Produtividade, Estudos, Esportes e Casa.

Hoje poderá reunir todas essas demandas em uma visão global.
Simulador — capacidade diária
Tempo disponível para atividades
3h 0min




[x] Organizar a casa

40 min
[x] Estudar

60 min
[x] Treinar

50 min
[x] Fazer compras

45 min
[x] Resolver pendências

30 min

Tempo planejado
225 min



Excesso de 45 minutos
Considere adiar, delegar ou reorganizar alguma atividade.Simulação com durações fictícias. Não considera conflitos entre horários específicos nem atividades sem duração informada.
A capacidade diária deverá considerar atividades obrigatórias, compromissos, deslocamentos, descanso, lazer reservado e margens para imprevistos.

Também deverá sinalizar quando existem atividades cuja duração não foi informada, evitando transmitir uma falsa precisão sobre a disponibilidade restante.
10. Motor de relevância contextual
Nem toda atividade precisa receber o mesmo destaque.

Recomendo um mecanismo determinístico de priorização, que considere diferentes fatores.
Fator	Finalidade
Horário programado	Identificar proximidade
Prazo	Identificar urgência
Prioridade manual	Respeitar intenção do usuário
Dependências	Evitar sugerir atividades bloqueadas
Responsável	Identificar pertinência individual
Duração	Avaliar possibilidade de execução
Disponibilidade	Identificar compatibilidade temporal
Contexto	Considerar circunstâncias informadas
Estado	Diferenciar pendências e conclusões

O sistema deverá explicar por que determinada atividade recebeu destaque.
Exemplo
Atividade	Motivo do destaque
Consulta médica	Começa em 30 minutos
Conta de energia	Vence hoje
Comprar ingredientes	Necessários para refeição planejada
Revisar matéria	Prova próxima
Organizar documentos	Cabe no intervalo disponível

A relevância não deverá depender simplesmente do módulo ao qual a informação pertence.

Uma conta com vencimento distante não precisa necessariamente receber mais destaque do que uma responsabilidade doméstica urgente.
11. Sugestão de próximo passo
O recurso Próximo passo já existe no Homya.

Podemos aprofundá-lo para considerar atividades efetivamente executáveis.
Simulador — o que cabe no tempo disponível
Janela disponível
30 min




Revisar anotações
15 min · Compatível

Organizar documentos
20 min · Compatível

Estudar inglês
30 min · Compatível

Fazer compras
50 min · Não cabe no intervalo

Realizar manutenção
20 min · Dependência pendente

Treinar
60 min · Não cabe no intervalo


Sugestão baseada na prioridade e duração informadasEstudar inglês
Exemplo determinístico. O usuário pode ignorar a sugestão e preservar seu tempo livre.
Não recomendo introduzir IA generativa para realizar essa seleção inicialmente.

Filtros e regras locais poderão atender grande parte da necessidade.
12. Diferenciar urgência de importância
Uma atividade vencida não é necessariamente mais importante do que todas as demais.
	Urgente	Não urgente
Importante	Resolver ou executar	Planejar e reservar tempo
Menos importante	Avaliar, simplificar ou delegar	Adiar ou reconsiderar

Esse princípio pode ser utilizado internamente pelo motor de organização sem exigir que o usuário configure uma matriz completa de prioridades diariamente.

A classificação manual deverá prevalecer sobre sugestões automatizadas.
13. Atividades bloqueadas e dependências
Uma atividade pode estar pendente e, ainda assim, não estar disponível para execução.
#chatgpt-mermaid-_r_aa7_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-_r_aa7_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_aa7_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_aa7_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-_r_aa7_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-_r_aa7_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-_r_aa7_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-_r_aa7_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-_r_aa7_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-_r_aa7_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-_r_aa7_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-_r_aa7_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-_r_aa7_ p{margin:0;}#chatgpt-mermaid-_r_aa7_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-_r_aa7_ .label text,#chatgpt-mermaid-_r_aa7_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ .node rect,#chatgpt-mermaid-_r_aa7_ .node circle,#chatgpt-mermaid-_r_aa7_ .node ellipse,#chatgpt-mermaid-_r_aa7_ .node polygon,#chatgpt-mermaid-_r_aa7_ .node path{fill:rgb(19, 33, 54);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ .rough-node .label text,#chatgpt-mermaid-_r_aa7_ .node .label text,#chatgpt-mermaid-_r_aa7_ .image-shape .label,#chatgpt-mermaid-_r_aa7_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-_r_aa7_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ .rough-node .label,#chatgpt-mermaid-_r_aa7_ .node .label,#chatgpt-mermaid-_r_aa7_ .image-shape .label,#chatgpt-mermaid-_r_aa7_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-_r_aa7_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-_r_aa7_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-_r_aa7_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-_r_aa7_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-_r_aa7_ .edgeLabel{background-color:rgb(14, 14, 14);text-align:center;}#chatgpt-mermaid-_r_aa7_ .edgeLabel p{background-color:rgb(14, 14, 14);}#chatgpt-mermaid-_r_aa7_ .edgeLabel rect{opacity:0.5;background-color:rgb(14, 14, 14);fill:rgb(14, 14, 14);}#chatgpt-mermaid-_r_aa7_ .labelBkg{background-color:rgba(14, 14, 14, 0.5);}#chatgpt-mermaid-_r_aa7_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-_r_aa7_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-_r_aa7_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-_r_aa7_ .icon-shape,#chatgpt-mermaid-_r_aa7_ .image-shape{background-color:rgb(14, 14, 14);text-align:center;}#chatgpt-mermaid-_r_aa7_ .icon-shape p,#chatgpt-mermaid-_r_aa7_ .image-shape p{background-color:rgb(14, 14, 14);padding:2px;}#chatgpt-mermaid-_r_aa7_ .icon-shape .label rect,#chatgpt-mermaid-_r_aa7_ .image-shape .label rect{opacity:0.5;background-color:rgb(14, 14, 14);fill:rgb(14, 14, 14);}#chatgpt-mermaid-_r_aa7_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-_r_aa7_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-_r_aa7_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].node rect,#chatgpt-mermaid-_r_aa7_ [data-look="neo"].cluster rect,#chatgpt-mermaid-_r_aa7_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-_r_aa7_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-_r_aa7_-gradient);stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-_r_aa7_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-_r_aa7_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_aa7_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-_r_aa7_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_aa7_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-_r_aa7_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-_r_aa7_ .node tspan[font-weight="normal"],#chatgpt-mermaid-_r_aa7_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-_r_aa7_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ .node rect,#chatgpt-mermaid-_r_aa7_ .node circle,#chatgpt-mermaid-_r_aa7_ .node ellipse,#chatgpt-mermaid-_r_aa7_ .node polygon,#chatgpt-mermaid-_r_aa7_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-_r_aa7_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-_r_aa7_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-_r_aa7_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-_r_aa7_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-_r_aa7_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Preparar refeiçãoIngredientes disponíveis?Atividade executávelCompra necessáriaConferir estoqueConfirmar aquisiçãoSimNãoDesconhecido





Outros exemplos incluem reparos aguardando peças, tarefas aguardando autorização ou projetos dependentes de etapas anteriores.

Hoje deverá apresentar essas situações de maneira distinta das atividades imediatamente executáveis.

Não recomendo classificar uma tarefa bloqueada como negligenciada apenas porque ainda não foi concluída.
14. Detecção de conflitos de horários
Exemplo fictício — conflito de planejamentoSobreposição de 30 minutos.
O sistema poderá sugerir reagendamento, sem modificar compromissos automaticamente.
A detecção deverá considerar:
Situação	Tratamento
Dois compromissos simultâneos	Informar conflito
Tarefa flexível sobreposta	Sugerir reorganização
Atividades compatíveis simultâneas	Permitir coexistência
Duração desconhecida	Informar limitação
Deslocamento necessário	Considerar margem informada
Evento atravessando meia-noite	Preservar intervalo completo

Nem toda sobreposição será necessariamente um erro. Uma pessoa pode, por exemplo, ouvir um audiolivro enquanto realiza determinada atividade doméstica.
15. Painéis personalizados
Considero importante separar a configuração de Hoje da possibilidade de possuir painéis especializados.
Painel	Indicadores pertinentes
Financeiro	Despesas, orçamento e vencimentos
Saúde e hábitos	Registros e objetivos pessoais
Acadêmico	Estudos, revisões e provas
Esportivo	Sessões, volume e evolução
Doméstico	Atividades, estoque e responsabilidades
Patrimonial	Garantias e manutenção
Produtividade	Projetos, tarefas e capacidade
Personalizado	Indicadores selecionados pelo usuário

Esses painéis poderão utilizar uma infraestrutura compartilhada de indicadores.
Simulação de painel configurável
Indicadores selecionáveis
[x] Tarefas de hoje


[x] Hidratação


[x] Estudos


[x] Orçamento mensal


[x] Atividades domésticas


[x] Treinos na semana




Tarefas de hoje4 de 6




Hidratação1,5 de 2,5 L




Estudos45 de 60 min




Orçamento mensalR$ 850 de R$ 1.500




Atividades domésticas3 de 5




Treinos na semana2 de 4






Dados fictícios. A demonstração representa seleção de informações, não uma proposta visual definitiva.
Os indicadores deverão possuir origem identificável, período, unidade, metodologia e escopo de privacidade.

Não devemos desenvolver um cálculo diferente para cada lugar onde a mesma informação aparece.
16. Catálogo universal de indicadores
Cada indicador poderá ser definido através de uma estrutura padronizada.
Propriedade	Finalidade
Identificador	Identidade estável
Fonte	Módulo responsável
Métrica	Informação calculada
Período	Intervalo analisado
Unidade	Reais, minutos, litros etc.
População	Registros considerados
Método	Regra de cálculo
Atualização	Momento da última atualização
Confiabilidade	Informação real, estimada ou insuficiente
Privacidade	Pessoas autorizadas
Destino	Acesso ao detalhamento

Isso será especialmente importante para evitar divergências como os problemas já identificados nos indicadores domésticos, financeiros e de hábitos.

Por exemplo, se o módulo Hábitos informa quatro atividades concluídas, Hoje não deverá apresentar cinco utilizando uma regra incompatível.
17. Evitar uma pontuação global da vida
Não recomendo criar um indicador universal que combine desempenho financeiro, exercícios, alimentação, produtividade, organização doméstica e lazer em uma única porcentagem.

Essas dimensões possuem finalidades e unidades diferentes.
Exemplo fictício — acompanhamento multidimensionalTarefas concluídas

4 de 5



Objetivo financeiro

R$ 450 de R$ 1.000



Treinos planejados

2 de 3



Meta de leitura

12 de 20 páginas



Indicadores independentes. Não devem ser combinados arbitrariamente em uma nota de desempenho pessoal.
O objetivo do Homya deverá ser auxiliar a organização, não julgar a qualidade da vida do usuário.
18. Revisão diária voluntária
A revisão diária poderá ajudar usuários interessados em planejamento mais aprofundado.
Informação	Possível ação
Atividades concluídas	Consultar histórico
Atividades pendentes	Reavaliar
Atividades adiadas	Reprogramar
Compromissos futuros	Preparar
Compras necessárias	Organizar
Informações da Inbox	Classificar
Observações	Registrar reflexão
Planejamento de amanhã	Confirmar prioridades

Não recomendo obrigar o usuário a realizar um ritual diário de encerramento.

Também não devemos reagendar todas as tarefas pendentes automaticamente, pois isso pode produzir uma acumulação indefinida de atividades.
19. Revisão semanal integrada
Esta poderá constituir uma funcionalidade importante para retenção e valor comercial.
Exemplo fictício — revisão semanalTarefas concluídas18 de 24


Despesas registradasR$ 420


Atividades esportivas3 sessões


Estudos registrados5h 30min


Atividades domésticas8 concluídas


Sessões de lazer2 realizadas




Atividades que ainda exigem decisãoReavaliar 6 tarefas pendentes

Consultar contas da próxima semana

Conferir materiais domésticos

Revisar compromissos futuros

As informações seriam calculadas a partir dos registros autorizados e disponíveis.
A revisão poderá permitir que o usuário compare o planejamento com o que efetivamente aconteceu.

Seu propósito deverá ser facilitar decisões futuras, e não gerar culpa por atividades que não foram realizadas.
20. Revisão mensal integrada
O resumo mensal poderá apresentar uma perspectiva mais ampla.
Exemplo fictício — distribuição das despesas mensais

Orçamento

Realizado


R$ 0R$ 450R$ 900R$ 1,4 milR$ 1,8 milAgoSetOutNov
















Exemplo fictício — atividades registradas
Tarefas concluídasSessões de estudoTreinos

020406080AgoSetOutNov















As séries representam contagens de atividades distintas, não uma medida comparável de esforço ou importância.
Os relatórios poderão identificar alterações de comportamento e evolução histórica sem estabelecer conclusões automáticas sobre a qualidade de vida do usuário.
21. Recuperação após períodos de ausência
Esse mecanismo poderá beneficiar significativamente a retenção.

Imagine que uma pessoa permaneça duas semanas sem utilizar o Homya.

Ao retornar, ela poderá encontrar dezenas de atividades pendentes, contas, hábitos e lembretes acumulados.

Em vez de exigir que resolva tudo imediatamente, o aplicativo poderá oferecer uma recuperação assistida.
Tipo de pendência	Tratamento possível
Tarefas vencidas	Reagendar, concluir retrospectivamente ou cancelar
Hábitos não registrados	Preservar ausência de registro
Contas	Verificar situação efetiva
Compras antigas	Confirmar relevância atual
Compromissos passados	Revisar quando necessário
Rotina	Retomar a programação
Capturas pendentes	Manter na Inbox
Projetos	Reavaliar próximas etapas

Não recomendo marcar hábitos como concluídos automaticamente para preservar sequências.

Também não devemos interpretar ausência de registros como comprovação de que a pessoa deixou de realizar todas as suas atividades.
22. Prevenção de sobrecarga informacional
Proponho adotar uma política de relevância para cada tipo de informação apresentada em Hoje.
Informação	Comportamento recomendado
Próximo compromisso	Destaque contextual
Atividade vencida relevante	Apresentação operacional
Informação futura distante	Resumo ou consulta
Estatística histórica	Painel especializado
Sugestão descartada	Não repetir indiscriminadamente
Indicador sem alterações	Atualização discreta
Múltiplas pendências semelhantes	Agrupamento
Módulo ocultado	Respeitar configuração
Informação privada	Restringir exposição
Notificação já tratada	Atualizar estado correspondente

Esse mecanismo deverá evitar que cada nova funcionalidade acrescente permanentemente mais um elemento à página inicial.
23. Hoje pessoal versus contexto doméstico
A organização da residência não deverá substituir a organização individual.
Contexto	Informações
Pessoal	Compromissos, hábitos e responsabilidades próprias
Compartilhado	Atividades atribuídas, acordos e compras coletivas
Residencial	Situação geral autorizada da casa

Uma pessoa poderá alternar entre essas perspectivas ou selecionar sua preferência.

Minha recomendação é preservar o foco individual como hipótese de configuração inicial, mantendo acesso simples às informações domésticas.

Essa decisão deverá ser testada, especialmente porque o catálogo atual registra divergência entre o princípio de priorizar a pessoa e a configuração padrão de determinados filtros.
24. Integrações com os ecossistemas anteriores
Ecossistema	Aplicação em Hoje
Dieta	Refeições e ingredientes necessários
Compras	Aquisições e reposições relevantes
Dinheiro	Contas, orçamento e vencimentos
Tarefas	Atividades executáveis
Projetos	Próximas etapas
Agenda	Compromissos
Rotina	Blocos e disponibilidade
Saúde e hábitos	Registros planejados
Esportes	Sessões programadas
Estudos	Sessões e revisões
Leitura	Metas voluntárias
Casa	Responsabilidades domésticas
Patrimônio	Manutenções e garantias
Veículos	Vencimentos e serviços
Entretenimento	Sessões e eventos
Anotações	Lembretes e referências
Listas	Itens que exigem atenção
Captura Universal	Informações aguardando decisão

Hoje deverá funcionar como uma projeção integrada dos módulos, e não como outro sistema de armazenamento de suas informações.
25. Conciliação com a curadoria anterior
Propostas	Referência
HJ01–HJ16	Funcionalidades atuais de Hoje e EVO-P-06
HJ17–HJ30	Próximo passo e planejamento de Produtividade
HJ31–HJ44	Planejamento por capacidade dos lotes anteriores
HJ45–HJ58	I26 — Personalização
HJ54–HJ58	EVO-IA-033
HJ60–HJ62	EVO-F-041
HJ65	Ecossistema doméstico
HJ66	ED26 e EV10
HJ67	EI02 — Caixa de entrada
HJ69–HJ75	Revisões, retenção e planejamento
Arquitetura de projeções	EVO-05AINTEGRA-004
Ativação individual	EVO-IA-102

Essas relações constituem uma conciliação temática preliminar.

As oportunidades permanentes deverão ser enriquecidas posteriormente, evitando cadastrar novamente problemas e propostas já existentes.
26. Estratégia de infraestrutura
Processamento	Estratégia recomendada
Organização cronológica	Local
Cálculo de relevância	Local
Verificação de conflitos	Local
Capacidade diária	Local
Preferências de apresentação	Local e sincronizada
Indicadores especializados	Reaproveitar cálculos de origem
Agregações históricas extensas	Consultas seletivas ou projeções
Alterações compartilhadas	Validação no servidor
Relatórios	Processamento sob demanda
Notificações	Infraestrutura compartilhada

A recomendação arquitetural continua sendo aproveitar Supabase, React Native e os mecanismos offline-first existentes.

Não considero necessário introduzir microserviços ou uma infraestrutura separada exclusivamente para Hoje.

Também será importante evitar novas consultas ao servidor a cada atualização do relógio apresentado na linha do tempo.
27. Monetização proposta
Grátis	Plus — hipótese
Linha do tempo	Painéis avançados
Próxima atividade	Planejamento adaptativo
Tarefas e compromissos	Revisões multidimensionais
Pendências essenciais	Comparações históricas
Resumo por módulo	Indicadores personalizados avançados
Personalização básica	Múltiplos painéis especializados
Detecção básica de conflitos	Sugestões avançadas de reorganização
Capacidade diária essencial	Planejamento integrado entre períodos
Acesso ao histórico essencial	Automações adicionais

Não recomendo limitar a quantidade de informações essenciais que uma pessoa consegue consultar em Hoje.

O valor comercial deverá resultar de profundidade analítica, planejamento e conveniência, não de ocultar pendências importantes de usuários gratuitos.
28. Critérios de aceitação
Checklist de validação futura

0/20


[ ] Hoje consulta os registros originais dos módulos.
[ ] Uma atividade não aparece duplicada involuntariamente.
[ ] Ocultar atividade não altera seu estado de conclusão.
[ ] Indicadores iguais utilizam a mesma metodologia.
[ ] Valores previstos permanecem distintos dos realizados.
[ ] Atividades sem horário continuam utilizáveis.
[ ] Atividades atravessando meia-noite são representadas corretamente.
[ ] Conflitos são identificados sem reagendamento automático.
[ ] Disponibilidade desconhecida não é tratada como disponibilidade ilimitada.
[ ] Estimativas de duração são identificadas.
[ ] Atividades bloqueadas não são sugeridas como imediatamente executáveis.
[ ] Descanso e lazer podem permanecer reservados.
[ ] Prioridades manuais são preservadas.
[ ] Sugestões podem ser dispensadas.
[ ] Informações privadas não aparecem em resumos compartilhados.
[ ] A revisão diária permanece opcional.
[ ] Ausência de registro não é interpretada como conclusão.
[ ] Recuperação após ausência não apaga histórico.
[ ] Hoje continua utilizável offline com dados disponíveis.
[ ] Cancelar Plus não remove pendências ou informações essenciais.
Requisitos preliminares, não resultados de testes executados.
29. Indicadores de sucesso
Indicador	Finalidade
Tempo até encontrar próxima atividade	Avaliar eficiência
Conclusões realizadas diretamente em Hoje	Avaliar utilidade operacional
Acessos aos módulos de origem	Avaliar integração
Utilização dos filtros	Avaliar relevância
Conflitos identificados e resolvidos	Avaliar planejamento
Sugestões aceitas	Avaliar pertinência
Sugestões dispensadas	Identificar excesso
Painéis personalizados	Avaliar demanda
Revisões semanais realizadas	Avaliar valor recorrente
Retorno após ausência	Avaliar recuperação
Divergências de indicadores	Avaliar confiabilidade
Tempo de carregamento	Avaliar desempenho
Retenção D7/D30/D90	Avaliar continuidade

A métrica mais importante não deverá ser quanto tempo o usuário permanece em Hoje, mas quão eficientemente consegue compreender sua situação e realizar a próxima ação.
30. Sequência de implementação futura
0

Fase 0 — Integridade
Validar agregações, privacidade, filtros e estados de conclusão.

1

Fase 1 — Organização operacional
Linha do tempo, lista adaptada, atividades concluídas e pendências.

2

Fase 2 — Relevância
Prioridades, próximos passos e dependências.

3

Fase 3 — Planejamento contextual
Escalas, tipos de dia, capacidade e conflitos.

4

Fase 4 — Indicadores compartilhados
Metodologia única, identificação de fontes e configuração.

5

Fase 5 — Painéis
Visões especializadas, pessoais e domésticas.

6

Fase 6 — Revisões
Planejamento diário, revisão semanal e mensal.

7

Fase 7 — Recuperação e automações
Retorno após ausências e sugestões avançadas.


Essa sequência representa dependências funcionais, não um roadmap aprovado.
31. O que recomendo não desenvolver
Funcionalidade	Motivo
Pontuação global da vida	Combinação arbitrária de métricas
Dashboard obrigatório com todos os módulos	Sobrecarga
Reagendamento automático indiscriminado	Perda de controle
Ocupação de todo o tempo disponível	Planejamento insustentável
Sugestões impossíveis de dispensar	Fricção
Monitoramento contínuo de comportamento	Privacidade
Ranking público de produtividade pessoal	Incentivos inadequados
IA obrigatória para planejamento	Custo e dependência
Editor irrestrito de dashboards	Complexidade
Indicadores sem metodologia definida	Falta de confiabilidade

32. Avaliação estratégica
Critério	Avaliação preliminar
Frequência potencial de utilização	Muito alta
Impacto na retenção	Muito alto
Impacto na ativação	Muito alto
Diferenciação pelas integrações	Muito alta
Valor transversal	Muito alto
Potencial comercial	Alto
Reaproveitamento técnico	Muito alto
Dependência de APIs pagas	Muito baixa
Complexidade de integração	Alta
Prioridade estratégica	Muito alta

Minha recomendação é posicionar Hoje como o principal ponto de convergência operacional do Homya, mantendo as análises aprofundadas acessíveis sob demanda.

Progresso da segunda curadoria
Personalização de módulos72
Propostas
Hoje e painéis76
Propostas
Subtotal do lote 10148
Propostas
Total bruto acumulado2.030




090180270360Recursos pessoaisProdutividadeSaúde e hábitosEsportesAprendizagemCasaVeículosEntretenimentoAnotações e ListasPersonalização (par…
















Andamento do lote 10
10.1 — Personalização de módulos

Analisado
10.2 — Hoje, painéis e organização contextual

Analisado
10.3 — Preferências, atalhos e automações

Próximo
10.4 — Acessibilidade e notificações

Pendente
10.5 — Consolidação da experiência global

Pendente
230 frentes consolidadas nos nove lotes anteriores. As 2.030 propostas brutas ainda incluem redundâncias e hipóteses.
Conclusão
Recomendo fundamentar a evolução de Hoje em cinco capacidades:
- Organização operacional integrada.
- Planejamento por disponibilidade real.
- Priorização contextual e próximos passos executáveis.
- Painéis e indicadores configuráveis.
- Revisões periódicas e recuperação após ausências.
As 76 propostas permanecem preliminares. Consultei quatro arquivos do repositório e documentação pública de três concorrentes. Parte da leitura do código foi truncada, não executei testes de regressão e não confirmei o estado atualizado das correções realizadas em paralelo.

A modalidade de lista para dias sem horários, os painéis especializados e o motor de relevância são recomendações minhas, ainda não aprovadas.

Nenhum código, design ou documento do GitHub foi alterado.

Próxima etapa: 10.3 — Preferências, atalhos e automações pessoais.

Aprofundaremos:
- Preferências globais e por módulo.
- Valores padrão inteligentes.
- Ações rápidas personalizadas.
- Widgets do celular.
- Atalhos internos e externos.
- Automações condicionais.
- Regras de ação e consequência.
- Modelos de automações reutilizáveis.
- Integrações com o sistema operacional.
- Processamento local e controle de custos.
- Prevenção de conflitos entre automações.
Essa etapa deverá ajudar a reduzir a quantidade de operações manuais necessárias para manter toda a organização pessoal e doméstica atualizada no Homya.

---


<a id="doc-33"></a>

## DOC-33 — Curadoria aprofundada — Preferências, atalhos e automações pessoais

Fonte: `Texto colado (11)(2).txt` · SHA-256: `a251d083dc0c41e95586ed5a8e3b5ffd7c5d0ee11eff111203dee5b4452b43d3`

Curadoria aprofundada — Preferências, atalhos e automações pessoais
Lote 10 de 12 — Personalização e experiência global | Etapa 10.3

Nesta etapa, vamos trabalhar em uma dimensão fundamental para a retenção do Homya: reduzir o esforço necessário para manter a organização pessoal e doméstica atualizada.

Um aplicativo de organização perde parte de sua utilidade quando o próprio aplicativo exige organização constante.

Precisamos permitir que atividades frequentes sejam realizadas com menos interações, que preferências sejam reaproveitadas e que operações previsíveis possam ser automatizadas.

A proposta será fundamentada em quatro capacidades:
- Preferências: evitar configurações repetitivas.
- Atalhos: reduzir o caminho até uma ação.
- Modelos: reaproveitar estruturas frequentemente utilizadas.
- Automações: executar operações autorizadas quando determinadas condições forem atendidas.
A automação deverá servir ao usuário sem retirar seu controle sobre informações, decisões e responsabilidades.
1. Diferentes níveis de redução de esforço
Nível	Exemplo
Manual	Preencher todos os campos de uma despesa
Preferência	Utilizar a categoria habitual
Atalho	Abrir diretamente o registro de despesa
Modelo	Reutilizar uma despesa recorrente
Sugestão	Identificar uma possível despesa a registrar
Automação	Executar uma operação previamente autorizada

Não será necessário utilizar inteligência artificial para implementar grande parte dessas capacidades.
2. Inventário atual do Homya
Consultei diretamente cinco arquivos do repositório:
- Documentação de Personalização.
- Regras de atalhos.
- Regras de personalização de telas.
- Catálogo de integrações.
- Catálogo de oportunidades.
Capacidade	Situação atual
Atalhos personalizados por pessoa	Existente
Atalhos de Dinheiro	Existente
Atalhos de Pessoal	Existente
Atalhos de Casa	Existente
Ordenação personalizada	Existente
Atalhos condicionados ao contexto	Existente
Atalhos condicionados às permissões	Existente na apresentação
Configurações sincronizadas entre aparelhos	Existente
Preferências locais do aparelho	Existente
Configuração de blocos	Existente
Sugestões contextuais	Parcial
Fundações de recorrência	Existente em módulos especializados
Motor universal de automações	Não identificado nos arquivos consultados
Atalhos com parâmetros personalizados	Não identificado
Histórico centralizado de automações	Não identificado
Regras condicionais criadas pelo usuário	Não identificado

A infraestrutura existente oferece uma boa base para aprofundamento, mas ainda apresenta limitações de escalabilidade.
3. Limitações estruturais identificadas
3.1. Limite compartilhado de configurações
Atualmente, os atalhos de Pessoal, Dinheiro e os cartões de resumo de Hoje utilizam a mesma configuração de tela, diferenciada por prefixos.
Prefixo	Contexto
d_	Atalhos de Dinheiro
p_	Atalhos de Pessoal
r_	Cartões de resumo de Hoje
a_	Atalhos de Casa, em configuração separada

Essa solução reaproveitou a infraestrutura existente sem exigir uma migração do banco.

Entretanto, a função comOrdemNaSecao limita a lista resultante aos primeiros 30 elementos.

Os três primeiros contextos já possuem 26 definições de atalhos e cartões, sem considerar outras possíveis chaves da tela.

À medida que novas funcionalidades forem incorporadas, poderá ocorrer truncamento de preferências.

Recomendo migrar progressivamente para configurações independentes por contexto, preservando todas as escolhas realizadas pelos usuários.

Trata-se de um risco estrutural identificado por leitura do código, não de uma perda de dados comprovadamente reproduzida.
3.2. Preferências explícitas versus padrões do aplicativo
A função mudarNa armazena somente as configurações diferentes do padrão.

Isso economiza armazenamento, mas significa que uma escolha coincidente com o padrão pode não ficar registrada como preferência explícita.

Caso uma atualização altere o padrão, o comportamento poderá mudar para uma pessoa que havia escolhido conscientemente a configuração anterior.

Precisamos distinguir:
Estado	Significado
Padrão	Segue a configuração do produto
Escolha explícita	Preferência definida pelo usuário
Sugestão	Alteração ainda não aceita
Configuração temporária	Preferência válida durante determinado período

Essa distinção será importante para preservar a previsibilidade do Homya durante sua evolução.
4. Benchmarking competitivo
Referência	O que devemos aproveitar
Apple Shortcuts	Atalhos personalizados, gatilhos temporais, execução manual ou automática e integração com o sistema operacional.  Apple Support+1
Todoist	Atalhos de teclado, criação rápida com parâmetros e integração com atalhos do iOS.  todoist.com+1
Home Assistant	Arquitetura de gatilhos, condições, ações, testes e rastreamento da execução de automações.  Home Assistant+2

O Home Assistant representa uma referência arquitetural particularmente interessante, mesmo pertencendo a outro segmento.

Sua separação entre gatilhos, condições e ações poderá ser adaptada à organização pessoal e doméstica do Homya, sem incorporar toda a complexidade de uma plataforma de automação residencial.
5. Curadoria aprofundada — propostas para Preferências, Atalhos e Automações
Preferências operacionais
ID	Proposta	Ação	Prioridade
PAU01	Preferências globais da conta	Melhorar	P1
PAU02	Preferências por módulo	Melhorar	P1
PAU03	Preferências por contexto	Acrescentar	P2
PAU04	Preferências por residência	Acrescentar	P2
PAU05	Preferências por aparelho	Melhorar	P1
PAU06	Valores padrão personalizados	Acrescentar	P1
PAU07	Distinção entre padrão e escolha explícita	Melhorar	P1
PAU08	Categorias padrão	Acrescentar	P1
PAU09	Unidades de medida preferenciais	Acrescentar	P1
PAU10	Durações habituais	Acrescentar	P2
PAU11	Destinos preferenciais de captura	Integrar	P2
PAU12	Escopo de privacidade padrão	Melhorar	P1
PAU13	Preferências temporárias	Acrescentar	P2
PAU14	Sugestões baseadas em registros anteriores	Melhorar	P2
PAU15	Migração de preferências	Melhorar	P1
PAU16	Restauração independente de configurações	Melhorar	P1

Atalhos e ações rápidas
ID	Proposta	Ação	Prioridade
PAU17	Catálogo central de ações rápidas	Acrescentar	P1
PAU18	Atalhos de navegação	Melhorar	P1
PAU19	Atalhos de criação	Melhorar	P1
PAU20	Atalhos com parâmetros	Acrescentar	P1
PAU21	Atalhos para registros existentes	Acrescentar	P1
PAU22	Atalhos para modelos reutilizáveis	Integrar	P1
PAU23	Atalhos para filtros salvos	Acrescentar	P2
PAU24	Atalhos para painéis personalizados	Integrar	P2
PAU25	Favoritos universais	Integrar	P1
PAU26	Ações recentemente utilizadas	Acrescentar	P2
PAU27	Sugestões de atalhos frequentes	Melhorar	P2
PAU28	Reordenação independente por contexto	Melhorar	P1
PAU29	Atalhos globais configuráveis	Acrescentar	P2
PAU30	Validação de destinos e permissões	Melhorar	P1
PAU31	Tratamento de atalhos obsoletos	Acrescentar	P1
PAU32	Sequências manuais de ações	Acrescentar	P2

Integrações com dispositivos
ID	Proposta	Ação	Prioridade
PAU33	Widgets de consulta	Melhorar/investigar	P2
PAU34	Widgets de registro rápido	Investigar	P2
PAU35	Widgets de tarefas	Investigar	P2
PAU36	Widgets de hábitos	Investigar	P2
PAU37	Widgets financeiros com privacidade	Investigar	P2
PAU38	Atalhos do ícone do aplicativo	Investigar	P2
PAU39	Integração com Apple Shortcuts	Investigar	P2
PAU40	Atalhos nativos do Android	Investigar	P2
PAU41	Atalhos de teclado na web	Acrescentar	P2
PAU42	Links internos com destino específico	Melhorar	P1
PAU43	Ações a partir de notificações	Investigar	P2
PAU44	Integração com modos de foco	Investigar	P3

Motor de automações
ID	Proposta	Ação	Prioridade
PAU45	Motor universal de automações	Acrescentar	P2
PAU46	Gatilhos temporais	Integrar	P2
PAU47	Gatilhos por eventos internos	Acrescentar	P2
PAU48	Condições baseadas em valores	Acrescentar	P2
PAU49	Condições baseadas em estados	Acrescentar	P2
PAU50	Condições por tipo de dia	Integrar	P2
PAU51	Condições por contexto residencial	Acrescentar	P2
PAU52	Operadores lógicos simples	Acrescentar	P2
PAU53	Ações de criação de registros	Integrar	P2
PAU54	Ações de atualização autorizada	Integrar	P2
PAU55	Ações de lembrete	Integrar	P2
PAU56	Ações de encaminhamento	Integrar	P2
PAU57	Automações com confirmação	Acrescentar	P2
PAU58	Automações sem confirmação recorrente	Acrescentar	P2
PAU59	Modelos de automações	Acrescentar	P2
PAU60	Agendamento de automações	Integrar	P2
PAU61	Pausa e reativação	Acrescentar	P2
PAU62	Validade e expiração de regras	Acrescentar	P2

Integridade e controle
ID	Proposta	Ação	Prioridade
PAU63	Histórico de execuções	Acrescentar	P1
PAU64	Simulação antes da ativação	Acrescentar	P1
PAU65	Explicação das ações executadas	Acrescentar	P1
PAU66	Identificação de conflitos	Acrescentar	P1
PAU67	Prevenção de ciclos infinitos	Acrescentar	P1
PAU68	Idempotência de execuções	Integrar	P1
PAU69	Limites de frequência	Acrescentar	P1
PAU70	Validação de autorização na execução	Integrar	P1
PAU71	Tratamento de falhas parciais	Integrar	P1
PAU72	Desfazer ações compatíveis	Integrar	P1
PAU73	Suspensão após falhas repetidas	Acrescentar	P1
PAU74	Controle de execução offline	Integrar	P1
PAU75	Versionamento de regras	Acrescentar	P1
PAU76	Controle de custos operacionais	Acrescentar	P1

Expansão experimental
ID	Proposta	Ação	Prioridade
PAU77	Webhooks autorizados	Investigar	P3
PAU78	Integração com plataformas de automação	Investigar	P3
PAU79	Importação e exportação de automações	Investigar	P3
PAU80	Criação de automações por linguagem natural	Investigar	P4
PAU81	Sugestões de automação por padrões de uso	Investigar	P3
PAU82	Automações envolvendo serviços externos	Investigar	P4
PAU83	Assistente de configuração por IA	Investigar	P4
PAU84	Biblioteca pública de automações	Investigar	P4

Total: 84 propostas provisórias.

As prioridades P1 relacionadas à integridade das automações representam requisitos indispensáveis caso o motor seja desenvolvido, não exigências adicionais para o lançamento inicial.
6. Preferências que eliminam preenchimentos repetitivos
Antes de desenvolver automações complexas, podemos reduzir significativamente o esforço de utilização por meio de configurações simples.
Módulo	Preferências possíveis
Dinheiro	Categoria, bolso e forma de pagamento habitual
Compras	Lista, unidade e categoria
Tarefas	Responsável, prioridade e duração estimada
Hidratação	Volume do copo ou garrafa
Musculação	Intervalo entre séries
Corrida	Modalidade e unidade de distância
Estudos	Duração habitual das sessões
Concentração	Intervalos de foco e descanso
Veículos	Veículo selecionado
Anotações	Pasta padrão
Listas	Coleção de destino
Agenda	Duração habitual de compromissos
Entretenimento	Escopo pessoal ou compartilhado

O usuário não deverá precisar cadastrar todas essas preferências antecipadamente.

Elas poderão ser definidas conforme a utilização dos módulos.
Hierarquia recomendada
Hierarquia conceitual de aplicação das preferências. Permissões, validações e requisitos de segurança prevalecem sobre todas elas.
Um valor padrão é uma conveniência, não uma obrigação.

O usuário sempre deverá poder alterá-lo antes de confirmar a operação.
7. Atalhos com parâmetros personalizados
Os atalhos atuais concentram-se principalmente no acesso a funcionalidades.

Podemos ampliar esse conceito para ações previamente configuradas.
Exemplos fictícios de ações personalizadas
Beber uma garrafa
Registrar 500 ml de água



Estudar inglês
Iniciar sessão de 40 minutos



Transporte
Abrir despesa na categoria Transporte



Treino de pernas
Abrir ficha previamente cadastrada



Compras da semana
Criar lista a partir de modelo



Sessão de foco
Iniciar cronômetro de 25 minutos


Inventário funcional, não proposta definitiva de interface.
Essa capacidade será especialmente interessante para ações executadas várias vezes por semana.

Precisaremos diferenciar atalhos que abrem formulários daqueles que registram efetivamente informações.
8. Diferentes tipos de atalhos
Tipo	Comportamento
Navegação	Abre determinada funcionalidade
Registro	Abre formulário com campos predefinidos
Execução	Realiza uma ação explicitamente autorizada
Consulta	Abre filtro ou relatório específico
Modelo	Cria uma instância reutilizável
Sessão	Inicia cronômetro ou acompanhamento
Sequência	Executa um conjunto de ações autorizadas

Essa classificação evitará tratar todos os atalhos como simples links de navegação.

Por exemplo, registrar 500 ml de água poderá ser uma operação de execução imediata e reversível. Já registrar uma despesa deverá oferecer revisão adequada quando houver informações financeiras incertas.
9. Simulação de redução de esforço
O valor dos atalhos poderá ser medido pela redução de interações repetitivas.
Simulador — economia de tempo
Registros realizados diariamente
5




Tempo por registro convencional
25 s




Tempo utilizando atalho
5 s





Registro convencional
62,5 min/mês




Com atalho
12,5 min/mês





Tempo economizado mensalmente50,0 minutos
Simulação hipotética de 30 dias. Os tempos não foram medidos no Homya.
Além do tempo economizado, existe um benefício importante: reduzir a quantidade de decisões necessárias para registrar uma informação.

Isso poderá contribuir para a formação de um comportamento recorrente de utilização.
10. Widgets do celular
Os widgets poderão aproximar o Homya da rotina cotidiana sem exigir que o usuário abra o aplicativo para todas as consultas.
Widget	Capacidade proposta
Hoje	Próximas atividades
Tarefas	Pendências selecionadas
Hábitos	Registros rápidos
Hidratação	Acompanhamento e registro
Concentração	Acesso ao cronômetro
Compras	Consulta da lista selecionada
Agenda	Próximos compromissos
Dinheiro	Pendências financeiras
Estudos	Próxima sessão
Captura Universal	Entrada rápida de informações

Exemplos funcionais
Hidratação1,5 L


250 ml



Próxima atividade18h30
Treinamento
Consultar planejamento

Tarefas3/5
Atividades concluídas




Captura rápida
Nova informação



Representações conceituais de capacidades, não designs aprovados. A execução interativa dependerá das limitações de cada plataforma.Widgets financeiros e de saúde deverão possuir controles adicionais de privacidade, especialmente quando informações puderem ser consultadas na tela bloqueada.

A implementação nativa ainda deverá ser investigada no contexto do Expo.
11. Arquitetura do motor de automações
Minha recomendação é utilizar uma estrutura composta por três elementos fundamentais:

Quando acontecer X, se Y for verdadeiro, realizar Z.
Modelo funcional inspirado em mecanismos consolidados de automação condicional.
Essa arquitetura é semelhante à utilizada pelo Home Assistant, que diferencia os eventos que iniciam uma automação, as condições verificadas e as operações executadas. 

Home Assistant+1

Não precisamos desenvolver uma linguagem de programação própria para oferecer esse comportamento.
12. Gatilhos disponíveis
Gatilho	Exemplo
Horário	Todos os dias às 20h
Data	Primeiro dia do mês
Recorrência	A cada 15 dias
Conclusão	Quando uma tarefa for concluída
Criação	Quando uma compra for registrada
Alteração de estado	Quando um projeto avançar
Estoque	Quando um produto atingir o mínimo
Valor	Quando uma categoria atingir determinado orçamento
Vencimento	Quando uma garantia estiver próxima do fim
Tipo de dia	Quando começar um dia de folga
Sessão	Quando um treino for finalizado
Inatividade de registro	Quando não houver atualização durante período configurado

A ausência de registro deverá ser interpretada apenas como ausência de registro, e não como comprovação de que determinada atividade deixou de acontecer.
13. Condições disponíveis
Condição	Exemplo
Comparação numérica	Estoque menor que duas unidades
Estado	Tarefa ainda aberta
Período	Entre segunda e sexta-feira
Tipo de dia	Folga
Contexto	Residência selecionada
Existência	Item ainda não está na lista
Preferência	Notificações autorizadas
Disponibilidade	Intervalo suficiente
Permissão	Pessoa autorizada a executar
Frequência	Regra ainda não executada neste período

Inicialmente, recomendo oferecer apenas operadores lógicos simples: todas as condições atendidas ou pelo menos uma delas atendida.

Expressões arbitrárias e condições excessivamente complexas poderão ser investigadas posteriormente.
14. Ações disponíveis
Ação	Exemplo
Criar tarefa	Solicitar manutenção
Criar item de compra	Repor produto
Criar lembrete	Revisar orçamento
Criar instância de modelo	Preparar checklist semanal
Criar captura na Inbox	Guardar informação pendente
Sugerir compromisso	Agendar revisão
Atualizar propriedade autorizada	Alterar estado de item
Gerar resumo	Apresentar revisão semanal
Solicitar confirmação	Aprovar encaminhamento
Notificar participante	Comunicar responsabilidade autorizada

As ações deverão utilizar as regras de negócio dos módulos especializados.

Uma automação não poderá ignorar validações financeiras, permissões domésticas ou restrições de privacidade.
15. Simulador de automação
Automação — reposição de produto
Produto fictício: leiteEstoque atual
1 unidades



Estoque mínimo configurado
2 unidades



[ ] Produto já está na lista de compras
Modo de execução
Solicitar confirmação

Adicionar automaticamente


Avaliação das condições
Estoque atingiu o mínimo

Produto ainda não está na lista


Resultado simuladoSugerir reposição do produto
Esta demonstração não executa ações no Homya. Na implementação, estoque e existência do item deverão ser revalidados antes da gravação.
Essa é uma automação relativamente simples, mas representa bem o diferencial do Homya: conectar informações de módulos diferentes sem exigir operações manuais redundantes.
16. Biblioteca de automações recomendadas
O usuário não deverá precisar construir todas as regras manualmente.

Podemos oferecer modelos previamente configurados e editáveis.
ID	Modelo	Comportamento
AUT01	Reposição de estoque	Adicionar ou sugerir produto ao atingir o mínimo
AUT02	Ingredientes faltantes	Sugerir compras conforme cardápio
AUT03	Revisão financeira	Lembrar de revisar o orçamento
AUT04	Orçamento próximo do limite	Informar percentual utilizado
AUT05	Renovação de assinatura	Avisar antes do vencimento
AUT06	Garantia próxima do fim	Criar lembrete de revisão
AUT07	Manutenção preventiva	Sugerir tarefa quando atingir o limite
AUT08	Preparação para viagem	Criar checklist a partir de modelo
AUT09	Organização da folga	Sugerir atividades compatíveis
AUT10	Revisão acadêmica	Agendar revisão conforme regra de estudos
AUT11	Organização semanal	Preparar resumo dos próximos dias
AUT12	Recuperação de pendências	Sugerir revisão após período de ausência
AUT13	Preparação para treino	Disponibilizar ficha planejada
AUT14	Preparação doméstica	Sugerir plano de limpeza
AUT15	Revisão de projetos	Identificar próximas etapas
AUT16	Organização da Inbox	Lembrar sobre capturas pendentes

Esses 16 modelos são exemplos de aplicação das 84 propostas, não propostas adicionais contabilizadas separadamente.
17. Automações pessoais versus domésticas
Precisamos distinguir o escopo de cada regra.
Tipo	Comportamento
Pessoal	Atua sobre registros particulares
Doméstica	Atua sobre registros compartilhados autorizados
Colaborativa	Pode solicitar participação de moradores
Temporária	Funciona durante um período determinado
Global da conta	Aplica-se a contextos explicitamente selecionados

Uma automação criada por um morador não deverá alterar registros particulares de outro.

Também não deverá atribuir unilateralmente novas responsabilidades a outros participantes quando a operação exigir aceitação.

Quando a automação afetar a residência como um todo, deverá existir autoria, autorização e possibilidade de revisão.
18. Níveis de autonomia
Nem toda operação deverá possuir o mesmo grau de liberdade.
Nível	Comportamento	Exemplo
1 — Informativo	Apenas apresenta informação	Orçamento próximo do limite
2 — Sugestão	Propõe uma ação	Adicionar produto à lista
3 — Confirmação	Prepara operação para aprovação	Criar compromisso
4 — Automático	Executa regra previamente autorizada	Criar checklist semanal
5 — Restrito	Não permite execução autônoma	Efetuar pagamento externo

Minha recomendação é começar pelos três primeiros níveis.

A execução automática deverá ser introduzida progressivamente para ações previsíveis, autorizadas e de baixo risco.
Classificação de operações
Operação	Autonomia recomendada
Criar checklist	Automática
Criar lembrete	Automática
Adicionar item a lista	Automática, mediante configuração
Registrar consumo efetivo	Exigir evidência ou confirmação
Registrar despesa realizada	Exigir confirmação ou fonte confiável autorizada
Reagendar compromisso	Confirmação
Atribuir tarefa a outro morador	Conforme acordo e permissões
Excluir registros	Confirmação
Alterar tratamento médico	Não automatizar
Efetuar pagamento externo	Fora do escopo inicial

Uma automação poderá criar a previsão de uma conta recorrente, mas não deverá marcá-la como efetivamente paga sem confirmação.
19. Automações por contexto de trabalho
Esta capacidade poderá diferenciar significativamente o Homya perante organizadores convencionais.
Exemplo fictício — rotina com escala alternadaSegTrab.



TerFolga



QuaTrab.



QuiFolga



SexTrab.



SábFolga



DomTrab.





Regras para dias de trabalho

Sugerir atividades curtas, respeitar o expediente e preservar períodos de descanso.

Regras para dias de folga

Disponibilizar planejamento doméstico, estudos, exercícios e atividades selecionadas.
O tipo de dia funciona como contexto. Não determina automaticamente a capacidade física ou mental da pessoa.
O motor deverá utilizar a escala cadastrada como fonte de informação, evitando configurar separadamente todos os dias de trabalho e folga.

A integração I10 já prevê o uso da escala para disponibilidade, faxina e estudos. Podemos aprofundar essa proposta sem criar mecanismos concorrentes.
20. Tratamento de conflitos entre automações
Imagine duas regras:
- Regra A adiciona leite à lista quando o estoque está baixo.
- Regra B remove leite da lista quando determinada compra é concluída.
Se ambas forem executadas continuamente sem uma política adequada, poderão produzir duplicidades ou ciclos.
Mecanismos necessários
Problema	Proteção
Duas regras criam o mesmo item	Verificação de identidade e existência
Regra dispara a si mesma	Prevenção de reentrada
Regras disparam umas às outras	Detecção de ciclos e limite de profundidade
Operações chegam simultaneamente	Validação transacional
Aplicativo repete envio após falha	Idempotência
Regra utiliza dados desatualizados	Revalidar condições
Permissão foi revogada	Bloquear execução
Destino foi arquivado	Suspender ou solicitar revisão
Falhas repetidas	Pausar e informar

Não recomendo permitir cadeias ilimitadas de automações.

A primeira versão deverá possuir limites explícitos de frequência, quantidade de ações e encadeamento.
21. Histórico e rastreabilidade
Uma pessoa deverá conseguir compreender por que determinado registro foi criado automaticamente.
Exemplo fictício — histórico de automações
07:00 · ExecutadaPreparar checklist diário
Checklist criado a partir do modelo


09:15 · IgnoradaReposição de leite
Produto já estava na lista


12:30 · PendenteRevisão de orçamento
Aguardando autorização


18:00 · FalhouManutenção preventiva
Referência indisponível



O Home Assistant oferece mecanismos de rastreamento e testes de automações, permitindo investigar os passos de execução. Essa é uma referência adequada para a confiabilidade que devemos buscar. 

Home Assistant+1

O histórico do Homya deverá ser compreensível para pessoas sem conhecimento técnico.
22. Simulação antes da ativação
Antes de ativar uma regra, o usuário poderá verificar o que aconteceria nas condições atuais.
Informação apresentada	Finalidade
Gatilho configurado	Confirmar quando será iniciada
Condições	Confirmar critérios
Registros afetados	Identificar consequências
Ações previstas	Compreender resultado
Permissões necessárias	Validar autorização
Frequência máxima	Evitar execuções excessivas
Possibilidade de desfazer	Avaliar reversibilidade
Resultado simulado	Validar comportamento

A simulação não deverá criar registros reais, disparar notificações ou alterar informações.

Uma operação somente poderá ser executada após a ativação correspondente.
23. Entidades fundamentais
Entidade	Responsabilidade
Preferência	Configuração individual
Contexto	Circunstância em que se aplica
Atalho	Acesso ou ação reutilizável
Parâmetro	Informação previamente configurada
Automação	Definição da regra
Gatilho	Evento de início
Condição	Critério de execução
Ação	Operação autorizada
Execução	Ocorrência individual da regra
Resultado	Estado e consequência
Referência	Registro relacionado
Versão	Configuração vigente no momento da execução

Essas entidades são propostas conceituais. A modelagem definitiva deverá ser estabelecida posteriormente.
24. Processamento local versus servidor
Essa distinção será fundamental para controlar custos e garantir confiabilidade.
Operação	Local	Servidor
Aplicar preferência	Sim	Sincronização
Abrir atalho	Sim	Quando necessário
Simular automação	Sim	Conforme dados necessários
Avaliar registros locais	Sim	Revalidar quando compartilhados
Criar rascunho offline	Sim	Sincronizar posteriormente
Executar regra compartilhada	Preparação	Autoridade final
Executar regra com app fechado	Limitado	Quando necessário
Validar permissões	Parcial	Obrigatório
Prevenir duplicidade global	Parcial	Obrigatório
Enviar notificações remotas	Não	Sim

Não devemos depender do aplicativo estar aberto para executar uma regra cuja finalidade seja funcionar independentemente dele.

Ao mesmo tempo, não recomendo transferir todas as preferências, filtros e cálculos locais para funções executadas no servidor.

A arquitetura deverá ser híbrida.
25. Controle de custos das automações
O volume de execuções poderá crescer significativamente conforme a base de usuários aumenta.
Simulador — volume operacional mensal
Usuários que utilizam automações
5.000




Automações por usuário
5




Execuções diárias por regra
2




Execuções elegíveis a processamento local
70%





Total de execuções mensais1.500.000



Elegíveis a processamento local1.050.000

Processamento remoto estimado450.000


Modelo hipotético de 30 dias. Não inclui consultas, sincronização, gravações, novas tentativas ou custos reais do provedor.
Minha recomendação é utilizar mecanismos orientados a eventos, evitando verificar continuamente todas as condições de todas as automações de todos os usuários.

Por exemplo, a regra de reposição de leite poderá ser avaliada quando o estoque for alterado, em vez de consultá-lo a cada minuto.
26. Integração com inteligência artificial
A inteligência artificial poderá futuramente facilitar a configuração das regras.

Exemplo:

Quando estiver de folga e houver menos de duas unidades de leite, coloque leite na lista de mercado, desde que ainda não esteja nela.

O sistema poderia transformar essa instrução em:
Componente	Interpretação sugerida
Gatilho	Início da folga ou alteração de estoque
Condição 1	Tipo de dia: folga
Condição 2	Estoque de leite abaixo de duas unidades
Condição 3	Produto ausente da lista
Ação	Adicionar leite à lista selecionada

Entretanto, essa interpretação deverá ser revisada antes da ativação.

A IA poderá ajudar a configurar a automação, mas sua execução deverá depender de regras determinísticas e verificáveis.

Dessa forma, não será necessário consultar um modelo generativo todas as vezes que a automação for executada.
27. Integrações com os ecossistemas anteriores
Ecossistema	Aplicações
Dieta	Planejamento alimentar e ingredientes
Compras	Reposição e listas recorrentes
Dinheiro	Orçamentos e lembretes
Tarefas	Criação e recorrências
Projetos	Próximas etapas
Agenda	Preparação de compromissos
Rotina	Contextos e tipos de dia
Hábitos	Registros rápidos e lembretes
Esportes	Fichas e sessões
Estudos	Revisões e planejamento
Leitura	Sessões e objetivos
Casa	Faxinas e responsabilidades
Patrimônio	Garantias e manutenção
Veículos	Serviços e vencimentos
Entretenimento	Planejamento coletivo
Anotações	Classificação e modelos
Listas	Instâncias reutilizáveis
Captura Universal	Encaminhamentos
Hoje	Resumos e ações pertinentes

A automação deverá representar uma capacidade transversal, não um módulo operacional independente para cada ecossistema.
28. Conciliação com a curadoria anterior
Propostas	Referência
PAU01–PAU16	I26 e etapa 10.1
PAU15	Risco de truncamento observado em atalhos.ts
PAU17–PAU31	EVO-04BGAMIFIC-001
PAU28	comOrdemNaSecao
PAU30	I27 — permissões transversais
PAU42	EI15 — referências estáveis
PAU45–PAU62	EI35 — regras de automação
PAU50	I10 — escala e disponibilidade
PAU63–PAU76	I29 — integridade e sincronização
PAU66	Planejamento e dependências de Hoje
PAU80	CU75–CU78 — interpretação avançada

A integração I26 estabelece expressamente que esconder uma funcionalidade não deverá alterar dados ou conclusões.

As automações precisarão respeitar essa mesma separação entre preferências de apresentação e comportamento operacional.
29. Estratégia comercial
Considero as automações uma das oportunidades mais interessantes para diferenciação do Plus.
Grátis	Plus — hipótese
Preferências essenciais	Preferências contextuais avançadas
Atalhos de navegação	Sequências de ações personalizadas
Ações rápidas essenciais	Automações condicionais avançadas
Valores padrão	Regras com múltiplas condições
Recorrências básicas	Modelos avançados de automação
Widgets essenciais	Widgets especializados
Lembretes essenciais	Automações entre módulos
Histórico das operações realizadas	Relatórios avançados de execução
Segurança e possibilidade de desfazer	Integrações externas adicionais

Não recomendo transformar todas as recorrências, lembretes e ações rápidas existentes em funcionalidades exclusivas do Plus.

A assinatura deverá oferecer profundidade adicional.

O usuário também deverá conseguir consultar as consequências de automações anteriormente executadas mesmo após cancelar sua assinatura.
30. Complexidade técnica e custos
Capacidade	Complexidade	Custo operacional
Valores padrão	Baixa/média	Muito baixo
Atalhos parametrizados	Média	Muito baixo
Favoritos universais	Média	Muito baixo
Atalhos nativos	Média/alta	Baixo
Widgets	Média/alta	Baixo
Modelos reutilizáveis	Média	Baixo
Automações temporais	Média/alta	Variável
Automações por eventos	Alta	Variável
Execução compartilhada	Alta	Variável
Histórico de execução	Média	Baixo/variável
Prevenção de conflitos	Alta	Baixo/variável
Integrações externas	Alta	Variável
IA para configuração	Média/alta	Variável

O motor de automações possui complexidade consideravelmente superior à de preferências e atalhos.

Por isso, recomendo implementar primeiro os mecanismos mais simples de redução de esforço, que poderão entregar valor antes da existência de um motor universal.
31. Critérios de aceitação
Checklist de validação futura

0/24


[ ] Preferências explícitas sobrevivem a alterações dos padrões.
[ ] Configurações de diferentes módulos não são truncadas silenciosamente.
[ ] Preferências individuais não alteram as de outros moradores.
[ ] Atalhos preservam identidade após atualizações.
[ ] Atalhos com destinos indisponíveis apresentam tratamento adequado.
[ ] Valores padrão permanecem editáveis.
[ ] Operações respeitam permissões atuais.
[ ] Automações podem ser testadas sem alterar registros.
[ ] Regras podem ser pausadas e reativadas.
[ ] Datas e horários respeitam o contexto configurado.
[ ] Execuções repetidas não criam duplicidades técnicas.
[ ] Automações não entram em ciclos infinitos.
[ ] Condições são revalidadas antes de operações relevantes.
[ ] Falhas parciais preservam estados consistentes.
[ ] Alterações concorrentes são tratadas adequadamente.
[ ] Despesas previstas não são consideradas pagas.
[ ] Ausência de registro não é interpretada como ausência de atividade.
[ ] Informações sensíveis permanecem protegidas em widgets.
[ ] Execuções possuem origem identificável.
[ ] Falhas repetidas podem suspender regras.
[ ] O usuário pode consultar os efeitos de automações anteriores.
[ ] O funcionamento essencial não depende de IA.
[ ] Cancelar Plus não elimina registros criados anteriormente.
[ ] Automações pagas suspensas possuem estado explicitamente informado.
Requisitos preliminares. Não representam testes executados.
32. Sequência de implementação futura
0

Fase 0 — Integridade das preferências
Resolver limitações estruturais, migrações e preservação de escolhas explícitas.

1

Fase 1 — Preferências operacionais
Valores padrão, configurações por módulo e redução de preenchimentos.

2

Fase 2 — Atalhos universais
Ações parametrizadas, favoritos, modelos e referências.

3

Fase 3 — Integração com dispositivos
Widgets, atalhos nativos e mecanismos de entrada rápida.

4

Fase 4 — Automações assistidas
Gatilhos simples, sugestões, confirmação e simulação.

5

Fase 5 — Motor condicional
Eventos, condições, ações autorizadas e execução controlada.

6

Fase 6 — Integridade operacional
Rastreamento, prevenção de ciclos, falhas e limites de execução, com as garantias essenciais presentes desde a fase 4.

7

Fase 7 — Expansão avançada
Integrações externas e configuração assistida por IA, mediante validação.


Essa sequência representa dependências funcionais, não um roadmap aprovado.
33. Indicadores de sucesso
Indicador	Finalidade
Tempo médio de registro	Avaliar redução de esforço
Interações necessárias por registro	Avaliar eficiência
Preferências reutilizadas	Avaliar conveniência
Atalhos utilizados	Avaliar relevância
Modelos reutilizados	Avaliar continuidade
Automações ativadas	Avaliar demanda
Execuções bem-sucedidas	Avaliar confiabilidade
Execuções ignoradas corretamente	Avaliar condições
Falhas por automação	Avaliar estabilidade
Duplicidades involuntárias	Avaliar integridade
Automações desativadas	Identificar problemas de utilidade
Custo por execução	Avaliar sustentabilidade
Retenção de usuários com automações	Avaliar valor recorrente
Conversão ao Plus	Validar potencial comercial

A métrica principal deverá ser a quantidade de esforço efetivamente eliminado.

Não devemos considerar uma automação bem-sucedida apenas porque foi executada muitas vezes.
34. O que recomendo não desenvolver agora
Funcionalidade	Motivo
Linguagem própria de programação	Complexidade excessiva
Concorrente completo do Zapier	Desvio de escopo
Execução de scripts arbitrários	Segurança
Automações ilimitadas	Sustentabilidade
Integração bancária autônoma	Risco financeiro
Monitoramento contínuo de localização	Privacidade
Acesso irrestrito a mensagens	Intrusão
Regras que alteram tratamentos médicos	Segurança
Automação compulsória de moradores	Autonomia
Marketplace de automações	Operação e moderação
Agente autônomo irrestrito	Integridade
IA obrigatória em cada execução	Custo desnecessário

35. Avaliação estratégica
Critério	Avaliação preliminar
Redução de esforço operacional	Muito alta
Potencial de retenção	Muito alto
Potencial de monetização	Muito alto
Diferenciação competitiva	Muito alta
Valor transversal	Muito alto
Reaproveitamento técnico	Alto
Complexidade das preferências	Baixa/média
Complexidade das automações	Alta
Dependência inicial de APIs pagas	Baixa
Prioridade estratégica	Muito alta

Considero as preferências e ações rápidas mais importantes no curto prazo, enquanto as automações condicionais possuem potencial particularmente interessante de diferenciação e monetização no médio e longo prazo.

Progresso da segunda curadoria
Personalização de módulos72
Propostas
Hoje e painéis76
Propostas
Preferências e automações84
Propostas
Subtotal do lote 10232
Propostas


Total bruto acumulado2.114 propostas

090180270360Recursos pessoaisProdutividadeSaúde e hábitosEsportesAprendizagemCasaVeículosEntretenimentoAnotações e ListasPersonalização (par…
















Andamento do lote 10
10.1 — Personalização de módulos

Analisado
10.2 — Hoje, painéis e organização contextual

Analisado
10.3 — Preferências, atalhos e automações

Analisado
10.4 — Acessibilidade e notificações

Próximo
10.5 — Consolidação da experiência global

Pendente
230 frentes consolidadas nos nove lotes anteriores. Contagem bruta anterior à deduplicação e aprovação.
Conclusão
Recomendo fundamentar a redução de esforço operacional do Homya em cinco capacidades:
- Preferências reutilizáveis e contextualizadas.
- Atalhos personalizados com parâmetros.
- Integração com recursos nativos dos dispositivos.
- Motor determinístico de automações.
- Histórico, segurança e controle das operações.
A descoberta técnica mais relevante desta rodada foi a limitação compartilhada de 30 chaves nas configurações de ordenação, que deverá ser investigada antes da expansão dos atalhos.

As 84 propostas permanecem preliminares. Consultei cinco arquivos do repositório e documentação oficial de três referências externas. Não executei testes de regressão, não reproduzi perdas de preferências, não validei a implementação nativa de widgets e não medi custos reais de execução.

A arquitetura de automações, os níveis de autonomia e a divisão comercial proposta são recomendações minhas, ainda não aprovadas.

Nenhum código, design ou documento do GitHub foi alterado.

Próxima etapa: 10.4 — Acessibilidade, notificações e experiência transversal.

Aprofundaremos:
- Acessibilidade visual, motora e cognitiva.
- Compatibilidade com leitores de tela.
- Escalonamento de fontes.
- Contraste e daltonismo.
- Navegação por teclado.
- Preferências de movimento e animação.
- Sistema universal de notificações.
- Horários silenciosos.
- Agrupamento inteligente de lembretes.
- Prevenção de fadiga de notificações.
- Estados de carregamento, erro e ausência de dados.
- Funcionamento offline e sincronização.
- Consistência entre Android, iOS e web.
- Heurísticas de Nielsen e princípios de acessibilidade aplicados ao Homya.
Depois dessa etapa, consolidaremos todo o décimo lote antes de avançarmos para Gamificação e retenção.

---


<a id="doc-34"></a>

## DOC-34 — Curadoria aprofundada — Acessibilidade, notificações e experiência transversal

Fonte: `Texto colado (12)(2).txt` · SHA-256: `fc4c918fe822c41256029a7e2849a20f31b0f070d05d855a9b9b1978e3587b22`

# **Curadoria aprofundada — Acessibilidade, notificações e experiência transversal**

**Lote 10 de 12 — Personalização e experiência global | Etapa 10.4**

Nesta etapa, precisamos garantir que a expansão funcional do Homya não comprometa sua acessibilidade, previsibilidade, confiabilidade ou facilidade de utilização.

Não basta oferecer funcionalidades completas. O usuário precisa conseguir utilizá-las independentemente de suas limitações visuais, motoras, de seu dispositivo ou das condições de conectividade.

Também precisamos garantir que o Homya ajude o usuário a lembrar de suas responsabilidades sem se tornar uma fonte constante de interrupções.

A análise será fundamentada em quatro pilares:

- Acessibilidade e inclusão.
- Notificações e gerenciamento da atenção.
- Consistência da experiência entre módulos e plataformas.
- Confiabilidade, recuperação de erros e funcionamento offline.

## **1. Inventário atual do Homya**

Consultei a [documentação de Personalização](https://github.com/Marcel-Assis/homya-app/blob/main/docs/product/modulos/personalizacao.md?utm_source=chatgpt.com), a [documentação de Notificações](https://github.com/Marcel-Assis/homya-app/blob/main/docs/product/modulos/notificacoes.md?utm_source=chatgpt.com), os catálogos de módulos e integrações e o [relatório de auditoria de lançamento](https://github.com/Marcel-Assis/homya-app/blob/main/docs/audit/FINDINGS.md?utm_source=chatgpt.com).

| Capacidade                                    | Situação atual                                                   |
| --------------------------------------------- | ---------------------------------------------------------------- |
| Tema claro, escuro e automático               | Existente                                                        |
| Cores de destaque personalizadas              | Existente                                                        |
| Cores para daltonismo                         | Catalogada, implementação desativada conforme decisão registrada |
| Papéis semânticos de acessibilidade           | Amplamente presentes segundo auditoria                           |
| Rótulos de acessibilidade                     | Existentes                                                       |
| Testes automatizados de contraste             | Existentes                                                       |
| Escalonamento de fontes                       | Pendente de validação                                            |
| Compatibilidade completa com leitores de tela | Pendente de validação                                            |
| Central de avisos                             | Existente                                                        |
| Notificações push no celular                  | Existente                                                        |
| Web push                                      | Existente                                                        |
| Categorias de notificações                    | Existente                                                        |
| Horários silenciosos                          | Existente                                                        |
| Limite diário de avisos                       | Existente                                                        |
| Resumo da manhã                               | Existente                                                        |
| Incentivos opcionais                          | Existente                                                        |
| Avisos de conclusões domésticas               | Existente                                                        |
| Indicadores de novidades nas abas             | Existente                                                        |
| Fila de gravações offline                     | Existente                                                        |
| Tratamento de falhas de tela                  | Catalogado                                                       |
| Resolução assistida de conflitos              | A aprofundar                                                     |

O Homya já possui fundamentos importantes que deverão ser preservados, em vez de reconstruídos indiscriminadamente.

## **2. Evidências positivas da auditoria anterior**

Componentes Pressable com papel de acessibilidade

# **223/224**

Conforme auditoria de 24/11

Rótulos de acessibilidade identificados

# **269**

Conforme varredura anterior

Esses dados são evidências favoráveis da atenção já dedicada à acessibilidade no código.

Entretanto, a presença de propriedades como `accessibilityRole` e `accessibilityLabel` não comprova que toda a experiência esteja acessível.

Ainda precisamos verificar a ordem de leitura, o foco, as mudanças de estado, o comportamento com fontes ampliadas e a realização de operações completas utilizando tecnologias assistivas.

## **3. Problemas conhecidos**

| Registro | Problema                                              | Encaminhamento                           |
| -------- | ----------------------------------------------------- | ---------------------------------------- |
| F-010    | Fontes ampliadas e alturas fixas ainda não validadas  | Testes em dispositivos                   |
| F-015    | Logout sem tratamento adequado de gravações pendentes | Integridade e recuperação                |
| F-016    | Ajuda com caminhos desatualizados                     | Consistência da documentação             |
| F-017    | Botão de criação sobrepondo informações               | Acessibilidade e prevenção de obstáculos |
| F-027    | Alterações concorrentes sem aviso                     | Resolução de conflitos                   |
| F-028    | Registro indisponível apresentado como excluído       | Mensagens de erro precisas               |
| F-043    | Sombra com cor fixa                                   | Consistência entre temas                 |
| F-044    | Representação inadequada de avaliações por estrelas   | Semântica e leitores de tela             |

O F-010 continua classificado como hipótese de risco na auditoria. Não devemos afirmar que fontes ampliadas efetivamente quebram todas as telas sem reproduzir o comportamento.

## **4. Referências técnicas e padrões de acessibilidade**

Nesta etapa, as referências normativas e as diretrizes das plataformas são mais importantes do que a simples comparação com concorrentes.

| Referência                       | Aplicação                                                     |
| -------------------------------- | ------------------------------------------------------------- |
| WCAG 2.2 — W3C                   | Contraste, redimensionamento, navegação e interação acessível |
| Apple Human Interface Guidelines | Dynamic Type, VoiceOver e recursos assistivos do iOS          |
| Android Accessibility Guidelines | TalkBack, áreas de toque e tecnologias assistivas             |
| Apple Notifications Guidelines   | Relevância e privacidade dos avisos                           |
| Android Core App Quality         | Canais de notificações e qualidade da experiência             |

Recomendo adotar **WCAG 2.2 nível AA como referência para a experiência web**, complementada pelas diretrizes nativas do Android e do iOS. Isso não equivale a declarar que o Homya já possui conformidade certificada.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.w3.org\&sz=32)

w3.org+4



## **5. Curadoria aprofundada — propostas para Acessibilidade e experiência transversal**

### **Acessibilidade visual**

| ID   | Proposta                                            | Ação        | Prioridade |
| ---- | --------------------------------------------------- | ----------- | ---------- |
| AX01 | Escalonamento de fontes do sistema                  | Validar     | P1         |
| AX02 | Reorganização de conteúdo com fontes ampliadas      | Melhorar    | P1         |
| AX03 | Contraste textual adequado                          | Validar     | P1         |
| AX04 | Contraste de elementos interativos                  | Validar     | P1         |
| AX05 | Informações independentes de cor                    | Melhorar    | P1         |
| AX06 | Compatibilidade com diferentes formas de daltonismo | Melhorar    | P1         |
| AX07 | Tema de alto contraste                              | Investigar  | P2         |
| AX08 | Compatibilidade com ampliação da tela               | Validar     | P1         |
| AX09 | Legibilidade de indicadores financeiros             | Melhorar    | P1         |
| AX10 | Alternativas textuais aos gráficos                  | Acrescentar | P1         |
| AX11 | Redução de animações                                | Melhorar    | P1         |
| AX12 | Respeito às preferências visuais do sistema         | Melhorar    | P1         |

### **Acessibilidade motora e tecnologias assistivas**

| ID   | Proposta                                 | Ação        | Prioridade |
| ---- | ---------------------------------------- | ----------- | ---------- |
| AX13 | Áreas de toque adequadas                 | Validar     | P1         |
| AX14 | Espaçamento entre ações próximas         | Melhorar    | P1         |
| AX15 | Alternativas a gestos de arrastar        | Acrescentar | P1         |
| AX16 | Alternativas a gestos de deslizar        | Melhorar    | P1         |
| AX17 | Compatibilidade com VoiceOver            | Validar     | P1         |
| AX18 | Compatibilidade com TalkBack             | Validar     | P1         |
| AX19 | Navegação por teclado                    | Melhorar    | P1         |
| AX20 | Ordem de foco previsível                 | Melhorar    | P1         |
| AX21 | Foco visível                             | Melhorar    | P1         |
| AX22 | Restauração do foco após janelas         | Melhorar    | P1         |
| AX23 | Rótulos e papéis semânticos              | Melhorar    | P1         |
| AX24 | Anúncio de mudanças de estado            | Melhorar    | P1         |
| AX25 | Compatibilidade com controle por voz     | Investigar  | P2         |
| AX26 | Compatibilidade com controles assistivos | Validar     | P1         |

### **Acessibilidade cognitiva e compreensão**

| ID   | Proposta                                   | Ação        | Prioridade |
| ---- | ------------------------------------------ | ----------- | ---------- |
| AX27 | Vocabulário consistente                    | Melhorar    | P1         |
| AX28 | Instruções objetivas                       | Melhorar    | P1         |
| AX29 | Explicação de termos especializados        | Acrescentar | P2         |
| AX30 | Identificação clara de campos obrigatórios | Melhorar    | P1         |
| AX31 | Validação compreensível de formulários     | Melhorar    | P1         |
| AX32 | Divulgação progressiva                     | Integrar    | P1         |
| AX33 | Confirmações proporcionais ao risco        | Melhorar    | P1         |
| AX34 | Alternativas a operações irreversíveis     | Melhorar    | P1         |
| AX35 | Preservação de informações digitadas       | Melhorar    | P1         |
| AX36 | Ajuda contextual                           | Melhorar    | P1         |
| AX37 | Eliminação de instruções desatualizadas    | Melhorar    | P1         |
| AX38 | Redução de interrupções desnecessárias     | Melhorar    | P1         |

### **Notificações e gerenciamento da atenção**

| ID   | Proposta                                         | Ação        | Prioridade |
| ---- | ------------------------------------------------ | ----------- | ---------- |
| AX39 | Catálogo universal de notificações               | Melhorar    | P1         |
| AX40 | Classificação por finalidade                     | Melhorar    | P1         |
| AX41 | Preferências por categoria                       | Melhorar    | P1         |
| AX42 | Preferências por tipo de evento                  | Acrescentar | P2         |
| AX43 | Horários silenciosos                             | Melhorar    | P1         |
| AX44 | Limites configuráveis de frequência              | Melhorar    | P1         |
| AX45 | Agrupamento de avisos relacionados               | Acrescentar | P1         |
| AX46 | Prevenção de notificações duplicadas             | Melhorar    | P1         |
| AX47 | Resumos periódicos opcionais                     | Melhorar    | P2         |
| AX48 | Contexto de trabalho e descanso                  | Integrar    | P2         |
| AX49 | Adiamento de lembretes                           | Melhorar    | P1         |
| AX50 | Supressão de avisos obsoletos                    | Melhorar    | P1         |
| AX51 | Distinção entre urgência e importância           | Acrescentar | P1         |
| AX52 | Silenciamento temporário por módulo              | Acrescentar | P2         |
| AX53 | Pausa temporária de notificações                 | Acrescentar | P2         |
| AX54 | Controle independente de incentivos              | Melhorar    | P1         |
| AX55 | Controle independente de comunicações comerciais | Acrescentar | P1         |
| AX56 | Prévia de notificações                           | Acrescentar | P2         |
| AX57 | Ações rápidas em notificações                    | Investigar  | P2         |
| AX58 | Destino contextual de cada aviso                 | Melhorar    | P1         |
| AX59 | Privacidade de prévias na tela bloqueada         | Melhorar    | P1         |
| AX60 | Estado de leitura sincronizado                   | Melhorar    | P1         |
| AX61 | Histórico de avisos relevantes                   | Melhorar    | P1         |
| AX62 | Recuperação de avisos não entregues              | Acrescentar | P1         |

### **Confiabilidade e recuperação de erros**

| ID   | Proposta                                     | Ação     | Prioridade |
| ---- | -------------------------------------------- | -------- | ---------- |
| AX63 | Estados de carregamento consistentes         | Melhorar | P1         |
| AX64 | Estados vazios contextualizados              | Melhorar | P1         |
| AX65 | Distinção entre ausência e indisponibilidade | Melhorar | P1         |
| AX66 | Mensagens de erro acionáveis                 | Melhorar | P1         |
| AX67 | Recuperação de formulários interrompidos     | Integrar | P1         |
| AX68 | Indicação de funcionamento offline           | Melhorar | P1         |
| AX69 | Estado de sincronização                      | Melhorar | P1         |
| AX70 | Tratamento de falhas de gravação             | Melhorar | P1         |
| AX71 | Novas tentativas controladas                 | Melhorar | P1         |
| AX72 | Prevenção de gravações duplicadas            | Integrar | P1         |
| AX73 | Resolução de conflitos entre dispositivos    | Melhorar | P1         |
| AX74 | Resolução de conflitos entre moradores       | Melhorar | P1         |
| AX75 | Desfazer operações compatíveis               | Melhorar | P1         |
| AX76 | Tratamento de pendências antes do logout     | Melhorar | P1         |

### **Experiência multiplataforma e qualidade transversal**

| ID   | Proposta                                   | Ação        | Prioridade |
| ---- | ------------------------------------------ | ----------- | ---------- |
| AX77 | Matriz de capacidades por plataforma       | Acrescentar | P1         |
| AX78 | Consistência funcional entre plataformas   | Melhorar    | P1         |
| AX79 | Adaptação a diferentes tamanhos de tela    | Melhorar    | P1         |
| AX80 | Tratamento de recursos não suportados      | Melhorar    | P1         |
| AX81 | Continuidade entre aparelhos               | Melhorar    | P2         |
| AX82 | Formatação regional de datas e valores     | Validar     | P1         |
| AX83 | Tratamento de fusos horários               | Melhorar    | P1         |
| AX84 | Testes de desempenho em aparelhos modestos | Acrescentar | P1         |
| AX85 | Testes automatizados de acessibilidade     | Melhorar    | P1         |
| AX86 | Testes manuais com tecnologias assistivas  | Acrescentar | P1         |
| AX87 | Testes de jornadas completas               | Melhorar    | P1         |
| AX88 | Observabilidade com proteção de dados      | Melhorar    | P1         |

**Total: 88 propostas provisórias para Acessibilidade, Notificações e Experiência Transversal.**

A predominância de P1 decorre da natureza estrutural dessas capacidades. Isso não significa que todas as 88 propostas sejam bloqueadoras do lançamento. A classificação de bloqueadores deverá considerar a gravidade e a comprovação de cada problema.

## **6. Requisitos objetivos de acessibilidade**

Precisamos transformar princípios abstratos em critérios verificáveis.

| Critério                            | Referência recomendada                            |
| ----------------------------------- | ------------------------------------------------- |
| Contraste de texto comum            | Pelo menos 4,5:1                                  |
| Contraste de texto grande           | Pelo menos 3:1                                    |
| Contraste de componentes relevantes | Pelo menos 3:1, conforme critério aplicável       |
| Ampliação de texto na web           | Até 200%, sem perda de conteúdo ou funcionalidade |
| Área mínima de interação na web     | 24 × 24 CSS px, conforme exceções da WCAG 2.2     |
| Área de interação no Android        | Preferencialmente 48 × 48 dp                      |
| Reordenação por arraste             | Alternativa sem necessidade de arrastar           |
| Navegação por teclado               | Acesso às operações essenciais                    |
| Leitores de tela                    | Identificação de ações, estados e informações     |

Essas referências deverão orientar os futuros componentes do Homya. Os critérios web e as unidades utilizadas pelas plataformas nativas não deverão ser tratados como equivalentes indiscriminadamente.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.w3.org\&sz=32)

w3.org+3



## **7. Informações que não dependem exclusivamente de cor**

O Homya utiliza cores para indicar progresso, vencimentos, despesas, estados de conclusão e outras informações.

Precisamos garantir que essas informações também sejam identificáveis por texto, símbolos ou outros mecanismos.

**Dependência de cor**

Conta de energia

Internet

Aluguel

O significado depende da identificação da cor.

**Informação redundante**

Conta de energia

Paga

Internet

Vencida

Aluguel

A vencer

Texto e símbolos preservam o significado.

Demonstração de um princípio de acessibilidade, não proposta de design para Dinheiro.

Essa regra deverá ser aplicada transversalmente.

| Ecossistema    | Informação que exige redundância        |
| -------------- | --------------------------------------- |
| Dinheiro       | Saldo, vencimentos e orçamento excedido |
| Tarefas        | Prioridades e estados                   |
| Hábitos        | Realizado, pendente e suspenso          |
| Dieta          | Quantidades e objetivos                 |
| Estudos        | Revisões e desempenho                   |
| Esportes       | Intensidade e evolução                  |
| Casa           | Necessidade estimada de limpeza         |
| Veículos       | Manutenções e vencimentos               |
| Entretenimento | Avaliações e progresso                  |

A configuração específica para daltonismo poderá ser complementar, mas o funcionamento essencial não deverá depender de sua ativação.

## **8. Escalonamento de fontes**

O achado F-010 merece atenção especial porque poderá afetar praticamente todo o aplicativo.

Exemplo conceitual de ampliação de conteúdo

Tamanho habitual

**Conta de internet**

Vencimento: 30/11

**R$ 120**

Tamanho ampliado — conteúdo reorganizado

# **Conta de internet**

# **Vencimento: 30/11**

# **R$ 120**

Representação ilustrativa de reorganização vertical para preservar informações.

Não recomendo limitar indiscriminadamente a ampliação de fontes para evitar problemas de layout.

A solução preferencial deverá ser permitir que os componentes se adaptem ao conteúdo.

A Apple recomenda suporte ao Dynamic Type, que permite ao usuário ajustar a legibilidade do texto pelas configurações do sistema.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer Documentation



### **Componentes prioritários para validação**

| Componente                 | Risco                              |
| -------------------------- | ---------------------------------- |
| Barra de navegação         | Sobreposição ou truncamento        |
| Cartões financeiros        | Valores parcialmente ocultados     |
| Formulários                | Campos e instruções inacessíveis   |
| Modais                     | Conteúdo fora da área disponível   |
| Botões                     | Texto cortado                      |
| Tabelas                    | Informações difíceis de consultar  |
| Cronômetros                | Números incompatíveis com o espaço |
| Anúncios                   | Interferência nas ações principais |
| Botão universal de criação | Sobreposição de informações        |

Os testes deverão incluir os maiores tamanhos de acessibilidade disponíveis nos aparelhos utilizados para validação.

## **9. Leitores de tela**

Não basta atribuir um rótulo a um elemento. A leitura precisa transmitir sua finalidade e seu estado.

| Leitura inadequada                  | Leitura recomendada               |
| ----------------------------------- | --------------------------------- |
| Botão                               | Adicionar nova tarefa, botão      |
| Estrela preta, quatro vírgula cinco | Avaliação: 4,5 de 5               |
| Caixa marcada                       | Comprar leite, concluído          |
| 75%                                 | Objetivo de estudo: 75% realizado |
| Vermelho                            | Conta vencida                     |
| Ícone de relógio                    | Compromisso às 14 horas           |
| Mais                                | Mais opções de organização        |

Os leitores de tela também deverão informar quando uma operação for concluída ou quando ocorrer um erro relevante.

Por exemplo, adicionar um produto à lista deverá produzir uma confirmação perceptível sem exigir que a pessoa percorra novamente todos os elementos da tela.

## **10. Alternativas a gestos**

A personalização atual utiliza operações de reordenação por arraste.

Esse comportamento é conveniente para muitos usuários, mas pode dificultar a utilização por pessoas com limitações motoras.

**Demonstração — reordenação sem arrastar**

1\.

**Tarefas**

2\.

**Compras**

3\.

**Dinheiro**

4\.

**Hábitos**

Alternativa funcional demonstrativa. A ordem pode ser modificada sem utilizar gestos complexos.

A WCAG 2.2 estabelece alternativas para operações que exigem arrastar, salvo situações excepcionais previstas no próprio critério.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.w3.org\&sz=32)

W3C



Essa capacidade poderá ser reaproveitada em listas, tarefas, projetos, atalhos e planejamento de rotina.

## **11. Acessibilidade de gráficos e indicadores**

Os gráficos serão importantes para o Plus, mas não deverão excluir usuários que não conseguem interpretar sua representação visual.

Exemplo fictício — despesas mensais

R$ 0R$ 400R$ 800R$ 1,2 milR$ 1,6 milAgoSetOutNov

**Informações equivalentes**

| Mês      | Despesas |
| -------- | -------- |
| Agosto   | R$ 1.200 |
| Setembro | R$ 1.450 |
| Outubro  | R$ 1.300 |
| Novembro | R$ 1.100 |

Novembro apresentou despesas R$ 200 inferiores às de outubro.

Todos os indicadores relevantes deverão possuir uma representação textual acessível.

Essa alternativa também será útil para exportação e consulta em aparelhos com telas pequenas.

## **12. Movimento, animações e estímulos**

| Recurso                     | Comportamento recomendado           |
| --------------------------- | ----------------------------------- |
| Transições de telas         | Respeitar redução de movimento      |
| Celebrações de conclusão    | Permitir desativação                |
| Animações de gamificação    | Opcionais                           |
| Vibração                    | Respeitar preferências e finalidade |
| Sons de cronômetros         | Configuráveis                       |
| Elementos piscantes         | Evitar                              |
| Indicadores de carregamento | Preservar informação textual        |
| Animações decorativas       | Não bloquear operações              |

Esse princípio também deverá ser considerado no próximo lote, dedicado à Gamificação.

Animações de recompensas não deverão ser necessárias para compreender se uma tarefa foi concluída.

# **Notificações e gerenciamento da atenção**

## **13. Estrutura existente**

A documentação do Homya registra uma integração transversal de notificações, identificada como I30.

Atualmente, o sistema contempla:

| Configuração              | Comportamento catalogado                                |
| ------------------------- | ------------------------------------------------------- |
| Categorias de avisos      | Tarefas, Compras, Contas, Desafio da semana e Lembretes |
| Horário silencioso padrão | 22h às 7h                                               |
| Limite diário             | Configurável                                            |
| Incentivos                | Configuráveis                                           |
| Resumo da manhã           | Configurável                                            |
| Conclusões domésticas     | Configuráveis                                           |
| Central interna           | Para você e Novo no Homya                               |
| Entrega móvel             | Expo Push                                               |
| Entrega web               | Web push                                                |

O catálogo também documenta rotinas agendadas de lembretes e avisos, incluindo `casa-lembretes-5min` e `homya-avisos-1min`.

Portanto, não precisamos necessariamente construir uma nova infraestrutura de notificações.

Precisamos aprofundar suas regras e garantir que a expansão dos módulos não produza um volume excessivo de mensagens.

## **14. Classificação universal das notificações**

Recomendo classificar os avisos principalmente por sua finalidade.

| Categoria             | Exemplos                                        |
| --------------------- | ----------------------------------------------- |
| Segurança da conta    | Alterações relevantes de acesso                 |
| Compromissos          | Consultas e eventos                             |
| Vencimentos           | Contas e documentação                           |
| Lembretes pessoais    | Atividades configuradas                         |
| Colaboração           | Convites e solicitações                         |
| Alterações domésticas | Mudanças relevantes em registros compartilhados |
| Planejamento          | Preparação do próximo dia                       |
| Resumos               | Revisões semanais e mensais                     |
| Incentivos            | Gamificação e estímulos opcionais               |
| Novidades             | Atualizações do produto                         |
| Comunicação comercial | Ofertas e benefícios                            |

A categoria de origem não deverá ser o único critério de interrupção.

Uma atualização de ranking e um lembrete de compromisso podem pertencer ao mesmo aplicativo, mas possuem finalidades completamente diferentes.

## **15. Níveis de atenção**

**Atenção imediata**

Eventos relevantes de segurança e situações excepcionais.

**Sensível ao horário**

Compromissos e lembretes previamente configurados.

**Importante, mas não imediato**

Vencimentos próximos e solicitações domésticas.

**Agrupável**

Conclusões, atualizações e resumos periódicos.

**Somente na central interna**

Novidades, informações secundárias e sugestões dispensáveis.

Essa classificação é funcional. Não significa utilizar automaticamente os níveis especiais de interrupção dos sistemas operacionais.

O Homya deverá respeitar as permissões, os modos de foco e os controles oferecidos pelo dispositivo.

## **16. Simulação de agrupamento de notificações**

Imagine uma residência com quatro moradores utilizando frequentemente o aplicativo.

Durante um dia, poderão ocorrer dezenas de eventos diferentes.

**Simulador — volume de notificações**

Conclusões de tarefas

**8**

Atualizações de compras

**6**

Incentivos e hábitos não urgentes

**4**

Lembretes individuais essenciais

**2**

Agrupar informações não urgentes por categoria

Sem agrupamento

**20 avisos**

Com a configuração selecionada

**5 avisos**

Redução hipotética de interrupções

# **75%**

Simulação simplificada. Não representa volume medido no Homya nem agrupa automaticamente lembretes com horário específico.

O sistema poderá preservar todos os eventos relevantes na central interna, mesmo quando eles forem comunicados por meio de um único resumo.

## **17. Horários silenciosos adaptados à rotina**

O horário padrão atual de 22h às 7h é uma configuração inicial razoável, mas não representa a realidade de todos os usuários.

Pessoas que trabalham em turnos alternados poderão necessitar de horários completamente diferentes.

**Simulador — período silencioso**

Início22:00

Término07:00

Silencioso

Disponível

# **9 horas de silêncio**

Exemplo funcional. Horários iguais representam silêncio desativado nesta simulação; a regra definitiva deverá ser explícita.

### **Evolução proposta**

| Contexto          | Configuração possível              |
| ----------------- | ---------------------------------- |
| Dias de trabalho  | Horários específicos               |
| Plantões noturnos | Silêncio durante o descanso diurno |
| Dias de folga     | Horários habituais                 |
| Férias            | Configuração temporária            |
| Estudos           | Períodos de concentração           |
| Descanso          | Pausa voluntária de avisos         |
| Eventos           | Silenciamento temporário           |

A integração deverá utilizar os tipos de dia definidos em Rotina.

Não será necessário cadastrar novamente toda a escala de trabalho nas configurações de notificações.

## **18. Notificações obsoletas**

Um problema importante em aplicativos compartilhados é enviar avisos sobre situações que já foram resolvidas.

| Situação                   | Comportamento recomendado                 |
| -------------------------- | ----------------------------------------- |
| Conta foi paga             | Cancelar lembrete pendente correspondente |
| Tarefa foi concluída       | Não enviar novo aviso de atraso           |
| Compra foi realizada       | Atualizar lembrete de aquisição           |
| Compromisso foi cancelado  | Remover lembretes associados              |
| Responsável foi alterado   | Reavaliar destinatários                   |
| Morador saiu da residência | Revogar avisos compartilhados             |
| Automação foi pausada      | Suspender seus avisos futuros             |
| Horário foi modificado     | Atualizar agendamento correspondente      |

Antes do envio, os eventos que dependem do estado de um registro deverão ser revalidados sempre que tecnicamente possível.

Notificações que já foram entregues poderão continuar visíveis no sistema operacional, dependendo das capacidades da plataforma. Ao abrir o Homya, o conteúdo deverá refletir o estado atualizado.

## **19. Separação entre evento, aviso e entrega**

Recomendo estabelecer uma distinção estrutural entre três informações.

O evento pode existir independentemente da entrega da notificação ao dispositivo.

Essa separação é importante porque notificações push não possuem garantia absoluta de entrega.

A documentação do Expo esclarece que um recibo bem-sucedido confirma o recebimento pelo serviço de push da Apple ou do Google, mas não necessariamente pelo aparelho do usuário.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.expo.dev\&sz=32)

Expo documentation



Portanto, o Homya não deverá interpretar uma tentativa bem-sucedida de envio como confirmação de leitura.

## **20. Estados de uma notificação**

| Estado               | Significado                               |
| -------------------- | ----------------------------------------- |
| Gerada               | Evento convertido em aviso                |
| Programada           | Possui previsão de envio                  |
| Agrupada             | Será incluída em resumo                   |
| Silenciada           | Não interromperá o usuário                |
| Enviada ao provedor  | Serviço de entrega acionado               |
| Aceita pelo provedor | Serviço aceitou a mensagem                |
| Falha                | Entrega apresentou problema identificável |
| Aberta               | Usuário acessou por meio da notificação   |
| Lida                 | Aviso identificado como consultado        |
| Resolvida            | Situação original foi tratada             |
| Expirada             | Informação perdeu sua relevância          |

Nem todos esses estados estarão disponíveis em todas as plataformas.

O sistema deverá registrar somente aquilo que consegue efetivamente comprovar.

## **21. Permissão para notificações**

A solicitação de autorização deverá ocorrer quando o usuário compreender o benefício.

| Contexto                            | Momento adequado                           |
| ----------------------------------- | ------------------------------------------ |
| Criação de primeiro lembrete        | Explicar a possibilidade de receber avisos |
| Agendamento de compromisso          | Oferecer notificação                       |
| Cadastro de conta                   | Oferecer lembrete de vencimento            |
| Entrada em residência compartilhada | Explicar avisos coletivos                  |
| Primeiro acesso sem registros       | Evitar solicitação sem contexto            |

A recusa não deverá impedir o funcionamento das funcionalidades essenciais.

O Android 13 e versões posteriores utilizam uma permissão específica para notificações não isentas. Também existem canais que permitem ao usuário controlar diferentes categorias de avisos no próprio sistema operacional.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.android.com\&sz=32)

developer.android.com+1



O Homya deverá respeitar uma recusa explícita, evitando solicitações repetitivas sem uma nova ação voluntária do usuário.

## **22. Privacidade na tela bloqueada**

Prévia detalhada

**Homya**

Sua conta de R$ 850 vence amanhã.

Exposição de informação financeira.

Prévia discreta

**Homya**

Você possui um lembrete financeiro.

Detalhes após acesso autorizado.

O usuário deverá poder controlar a exposição de informações sensíveis.

Esse cuidado será particularmente relevante para:

- Finanças pessoais.
- Medicamentos e informações de saúde.
- Anotações privadas.
- Compromissos particulares.
- Documentos.
- Mensagens de moradores.

A Apple recomenda que prévias ocultas forneçam contexto suficiente sem revelar detalhes excessivos.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.apple.com\&sz=32)

Apple Developer Documentation



Além da apresentação, o próprio conteúdo enviado ao serviço de push deverá ser minimizado. Não devemos enviar dados sensíveis desnecessários no payload.

## **23. Central de avisos como fonte recuperável**

A central interna deverá permitir consultar informações relevantes mesmo quando o push não tiver sido entregue.

| Tipo de aviso             | Ação possível              |
| ------------------------- | -------------------------- |
| Tarefa atribuída          | Consultar responsabilidade |
| Conta a vencer            | Abrir registro financeiro  |
| Convite                   | Aceitar ou recusar         |
| Compra necessária         | Consultar lista            |
| Garantia próxima do fim   | Consultar documentação     |
| Compromisso               | Abrir Agenda               |
| Captura pendente          | Revisar Inbox              |
| Atualização do aplicativo | Consultar novidades        |

A central de avisos não deverá se transformar em uma segunda lista de tarefas.

O registro original continuará sendo a fonte do estado da informação.

# **Confiabilidade e experiência transversal**

## **24. Estados universais dos componentes**

Uma das melhores formas de aumentar a consistência do Homya será estabelecer comportamentos compartilhados para situações recorrentes.

| Estado        | Significado                                           | Comportamento                            |
| ------------- | ----------------------------------------------------- | ---------------------------------------- |
| Carregando    | Consulta em andamento                                 | Informar progresso                       |
| Disponível    | Dados recuperados                                     | Permitir interação                       |
| Vazio         | Não existem registros pertinentes                     | Orientar primeiro uso                    |
| Filtrado      | Existem registros, mas não correspondem aos critérios | Permitir limpar filtros                  |
| Offline       | Sem conexão disponível                                | Utilizar dados locais                    |
| Desatualizado | Informações ainda não sincronizadas                   | Identificar limitação                    |
| Erro          | Operação não realizada                                | Oferecer recuperação                     |
| Restrito      | Acesso não autorizado                                 | Explicar disponibilidade sem expor dados |
| Indisponível  | Registro não pode ser recuperado                      | Não presumir exclusão                    |

Essa padronização poderá beneficiar todos os módulos simultaneamente.

## **25. Mensagens de erro acionáveis**

O achado F-028 demonstra a necessidade de evitar conclusões que o sistema não pode comprovar.

| Mensagem inadequada  | Mensagem recomendada                                                   |
| -------------------- | ---------------------------------------------------------------------- |
| Algo deu errado      | Não foi possível carregar suas tarefas. Tentar novamente.              |
| Erro de gravação     | Sua alteração foi preservada. A sincronização ainda não foi concluída. |
| Item excluído        | Não foi possível acessar este item.                                    |
| Erro de autenticação | Sua sessão expirou. Entre novamente para continuar.                    |
| Dados inválidos      | Informe um valor válido para a despesa.                                |
| Conflito             | Este registro foi alterado em outro aparelho. Revise as alterações.    |

As mensagens que afirmam que dados foram preservados somente poderão ser utilizadas quando essa preservação estiver efetivamente garantida.

A orientação é informar o que aconteceu, quais dados permanecem disponíveis e qual ação poderá resolver o problema.

Isso corresponde ao princípio de recuperação de erros das heurísticas de Nielsen.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.nngroup.com\&sz=32)

NN/G+1



## **26. Funcionamento offline**

Considero o funcionamento offline uma característica estratégica do Homya.

Especialmente em situações como supermercados, deslocamentos, academias e ambientes com internet instável.

1. **Registro no aparelho**

   O usuário realiza uma operação autorizada.
2. **Persistência local**

   A alteração é preservada antes de ser considerada salva localmente.
3. **Aguardando sincronização**

   O sistema identifica que o servidor ainda não confirmou a operação.
4. **Envio após reconexão**

   A operação utiliza identidade própria e regras de validação.
5. **Confirmação ou recuperação**

   O aplicativo informa sucesso, rejeição ou necessidade de revisão.

A arquitetura existente de fila de gravações deverá ser preservada e aprofundada.

Não considero necessário reconstruir o funcionamento offline de cada módulo separadamente.

## **27. Visibilidade do estado de sincronização**

**Sincronizado**

O servidor confirmou as alterações.

**Aguardando sincronização**

As alterações estão preservadas no aparelho.

**Sem conexão**

Consultando informações locais disponíveis.

**Necessita de revisão**

Existe uma alteração que não pôde ser confirmada.

O estado de sincronização deverá ser visível quando possuir relevância para a operação realizada.

Não será necessário apresentar mensagens intrusivas em todas as gravações bem-sucedidas.

## **28. Conflitos entre moradores e dispositivos**

O F-027 registra que alterações concorrentes podem resultar na prevalência silenciosa da última gravação.

Nem todo conflito exige intervenção do usuário.

| Cenário                                       | Estratégia recomendada                 |
| --------------------------------------------- | -------------------------------------- |
| Duas pessoas adicionam produtos diferentes    | Preservar ambos                        |
| Dois aparelhos editam campos independentes    | Combinar quando seguro                 |
| Duas pessoas alteram o mesmo valor financeiro | Solicitar revisão                      |
| Dois moradores concluem a mesma ocorrência    | Prevenir duplicidade                   |
| Pessoa edita registro arquivado por outra     | Validar estado atual                   |
| Permissão foi revogada enquanto offline       | Rejeitar operação não autorizada       |
| Duas pessoas alteram uma anotação             | Preservar versões ou resolver conflito |

### **Exemplo conceitual**

**Conflito de alteração**

Exemplo fictício — orçamento doméstico

| Valor anterior             | R$ 1.000 |
| -------------------------- | -------- |
| Sua alteração              | R$ 1.200 |
| Alteração de outro morador | R$ 1.100 |

O sistema deverá preservar as alterações disponíveis e permitir uma decisão autorizada, em vez de sobrescrever silenciosamente o valor.

A estratégia técnica deverá depender da natureza de cada entidade.

Não recomendo aplicar indiscriminadamente a mesma política de resolução de conflitos a despesas, checklists, notas e configurações.

## **29. Tratamento de logout**

O achado F-015 merece atenção por envolver integridade e privacidade.

Antes de encerrar uma sessão, o aplicativo deverá identificar operações ainda pendentes.

| Situação                           | Comportamento esperado                  |
| ---------------------------------- | --------------------------------------- |
| Nenhuma pendência                  | Encerrar normalmente                    |
| Gravações aguardando sincronização | Informar situação                       |
| Falha recuperável                  | Oferecer nova tentativa                 |
| Usuário deseja sair mesmo assim    | Explicar consequências e opções seguras |
| Outra conta entra no aparelho      | Não acessar dados da conta anterior     |
| Permissão revogada                 | Impedir acesso aos dados protegidos     |

A política de preservação local deverá equilibrar dois requisitos: não perder dados do usuário e não permitir acesso indevido após a saída da conta.

Não devemos simplesmente apagar todas as operações pendentes sem informar suas consequências.

## **30. Consistência entre Android, iOS e web**

O Homya utiliza uma arquitetura multiplataforma, mas isso não significa que todos os recursos do dispositivo estejam disponíveis da mesma forma.

| Capacidade             | Android           | iOS               | Web                                 |
| ---------------------- | ----------------- | ----------------- | ----------------------------------- |
| Operações essenciais   | Priorizar         | Priorizar         | Priorizar                           |
| Pesquisa e organização | Priorizar         | Priorizar         | Priorizar                           |
| Leitores de tela       | TalkBack          | VoiceOver         | Tecnologias assistivas do navegador |
| Notificações           | Push nativo       | Push nativo       | Web push, quando suportado          |
| Widgets                | Investigar        | Investigar        | Alternativas específicas            |
| Atalhos                | Nativos           | Nativos           | Teclado e links                     |
| Persistência offline   | Validar           | Validar           | Validar limites do navegador        |
| Anexos                 | Recursos nativos  | Recursos nativos  | Seleção de arquivos                 |
| Cronômetros            | Validar suspensão | Validar suspensão | Validar abas em segundo plano       |

A tabela representa objetivos e necessidades de validação, não uma certificação das capacidades atualmente implementadas.

A recomendação é garantir equivalência das operações essenciais, oferecendo recursos específicos conforme as possibilidades de cada plataforma.

## **31. Desempenho e aparelhos modestos**

O Homya deverá permanecer utilizável mesmo conforme a quantidade de registros e funcionalidades aumenta.

| Área            | Estratégia                                 |
| --------------- | ------------------------------------------ |
| Listas extensas | Paginação e virtualização                  |
| Imagens         | Miniaturas e carregamento sob demanda      |
| Gráficos        | Agregações seletivas                       |
| Hoje            | Evitar cálculos repetitivos desnecessários |
| Pesquisa        | Índices e processamento eficiente          |
| Cronômetros     | Atualização local                          |
| Sincronização   | Operações incrementais                     |
| Anexos          | Limites e compressão apropriada            |
| Animações       | Respeitar capacidade e preferências        |

Não recomendo utilizar aparelhos de alto desempenho como única referência para os testes.

A experiência em dispositivos de entrada será especialmente importante para a estratégia de aquisição no mercado brasileiro.

## **32. Aplicação das dez heurísticas de Nielsen**

| Heurística                           | Aplicação no Homya                      |
| ------------------------------------ | --------------------------------------- |
| Visibilidade do estado do sistema    | Carregamento, gravação e sincronização  |
| Correspondência com o mundo real     | Vocabulário compreensível               |
| Controle e liberdade                 | Desfazer, cancelar e recuperar          |
| Consistência e padrões               | Comportamentos compartilhados           |
| Prevenção de erros                   | Validação e proteção contra duplicidade |
| Reconhecimento em vez de memorização | Pesquisa, atalhos e referências         |
| Flexibilidade e eficiência           | Preferências e automações               |
| Estética e minimalismo               | Divulgação progressiva                  |
| Recuperação de erros                 | Mensagens acionáveis                    |
| Ajuda e documentação                 | Orientações atualizadas e contextuais   |

A aplicação dessas heurísticas constitui um método de avaliação, não uma garantia automática de qualidade. A validação deverá considerar jornadas reais de utilização.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.nngroup.com\&sz=32)

NN/G+1



## **33. Matriz de testes recomendada**

**Acessibilidade visual**

Fontes ampliadas, contraste, temas e informações independentes de cor.

**Tecnologias assistivas**

VoiceOver, TalkBack, teclado e controles alternativos.

**Conectividade**

Offline, conexão intermitente, reconexão e falhas.

**Colaboração**

Alterações concorrentes, permissões e revogação de acesso.

**Notificações**

Horários silenciosos, agrupamentos, permissões e eventos obsoletos.

**Desempenho**

Aparelhos modestos, listas extensas e carregamento.

**Privacidade**

Contas distintas, telas bloqueadas, anexos e registros pessoais.

Os testes deverão combinar verificações automatizadas com testes manuais.

Uma análise estática do código não consegue reproduzir integralmente a experiência de uma pessoa utilizando um leitor de tela, por exemplo.

## **34. Conciliação com a curadoria anterior**

| Propostas | Referência permanente                   |
| --------- | --------------------------------------- |
| AX01–AX02 | EVO-F-010                               |
| AX03–AX06 | M-003 e configurações de aparência      |
| AX13–AX16 | EVO-F-017 e EVO-05BUXDESIG-004          |
| AX17–AX24 | M-004 e EVO-F-044                       |
| AX27–AX38 | EVO-F-016 e princípios de experiência   |
| AX39–AX62 | I30 e EVO-INT-I30                       |
| AX48      | I10 — escala e disponibilidade          |
| AX54      | Gamificação e incentivos                |
| AX65–AX66 | EVO-F-028                               |
| AX67      | EVO-IA-062                              |
| AX68–AX75 | I29 — sincronização e Desfazer          |
| AX73–AX74 | EVO-F-027                               |
| AX76      | EVO-F-015                               |
| AX88      | Observabilidade e achados de lançamento |

Esses relacionamentos são uma conciliação temática preliminar. Os registros permanentes deverão ser enriquecidos, evitando a criação de problemas duplicados.

## **35. Estratégia comercial**

Neste ecossistema, considero especialmente importante estabelecer limites para a monetização.

| Sempre disponível               | Plus — hipóteses de conveniência         |
| ------------------------------- | ---------------------------------------- |
| Acessibilidade                  | Resumos personalizados avançados         |
| Leitores de tela                | Automações adicionais de avisos          |
| Ampliação de fontes             | Regras contextuais avançadas             |
| Contraste adequado              | Relatórios personalizados                |
| Redução de movimento            | Planejamento avançado de notificações    |
| Lembretes essenciais            | Configurações adicionais de conveniência |
| Horários silenciosos            | Resumos multidimensionais                |
| Privacidade de notificações     | Automações entre módulos                 |
| Funcionamento offline essencial | —                                        |
| Recuperação de erros            | —                                        |
| Sincronização confiável         | —                                        |
| Segurança                       | —                                        |

**Não recomendo monetizar acessibilidade, segurança ou confiabilidade básica.**

Essas capacidades são requisitos de qualidade do produto, independentemente do plano contratado.

## **36. Complexidade técnica e custos**

| Capacidade                   | Complexidade | Custo operacional              |
| ---------------------------- | ------------ | ------------------------------ |
| Rótulos semânticos           | Baixa/média  | Muito baixo                    |
| Escalonamento de fontes      | Média        | Muito baixo                    |
| Contraste e temas            | Média        | Muito baixo                    |
| Alternativas a gestos        | Média        | Muito baixo                    |
| Acessibilidade de gráficos   | Média        | Muito baixo                    |
| Preferências de notificações | Média        | Baixo                          |
| Agrupamento de notificações  | Média/alta   | Baixo/variável                 |
| Horários contextuais         | Média        | Baixo                          |
| Controle de entrega          | Média/alta   | Variável                       |
| Estados universais           | Média        | Muito baixo                    |
| Resolução de conflitos       | Alta         | Variável                       |
| Persistência offline         | Alta         | Baixo/variável                 |
| Testes multiplataforma       | Alta         | Principalmente desenvolvimento |
| Observabilidade              | Média/alta   | Variável                       |

O principal custo desta etapa deverá estar na implementação, manutenção e validação.

Grande parte das melhorias de acessibilidade não exige serviços externos pagos.

## **37. Critérios de aceitação**

**Checklist de validação futura**

0/25

Fontes ampliadas preservam informações e ações essenciais.

O contraste atende aos critérios aplicáveis.

Estados importantes não dependem exclusivamente de cor.

Gráficos possuem informações textuais equivalentes.

Operações de reordenação possuem alternativa sem arrastar.

VoiceOver permite realizar jornadas essenciais.

TalkBack permite realizar jornadas essenciais.

A navegação web funciona por teclado.

Preferências de redução de movimento são respeitadas.

Mensagens de erro oferecem caminhos de recuperação.

Notificações podem ser desativadas por categoria.

Horários silenciosos atravessando meia-noite funcionam corretamente.

Avisos obsoletos são suprimidos quando possível.

Eventos agrupados não perdem suas informações.

A aceitação de um push pelo provedor não é confundida com leitura.

Recusar notificações não impede operações essenciais.

Prévias sensíveis podem ser protegidas.

Gravações offline sobrevivem a interrupções.

Novas tentativas não duplicam operações.

Conflitos relevantes não sobrescrevem dados silenciosamente.

Logout trata alterações pendentes.

Contas distintas permanecem isoladas.

Registros indisponíveis não são presumidos como excluídos.

Recursos não suportados possuem tratamento adequado.

Cancelar Plus não compromete acessibilidade ou segurança.

Requisitos propostos. Não representam resultados de testes executados.

## **38. Indicadores de qualidade e retenção**

| Indicador                              | Finalidade                    |
| -------------------------------------- | ----------------------------- |
| Jornadas concluídas com leitor de tela | Avaliar acessibilidade        |
| Falhas com fontes ampliadas            | Identificar problemas visuais |
| Tempo para concluir operações          | Avaliar eficiência            |
| Erros por operação                     | Avaliar estabilidade          |
| Rascunhos recuperados                  | Avaliar confiabilidade        |
| Falhas de sincronização                | Avaliar persistência          |
| Conflitos resolvidos                   | Avaliar colaboração           |
| Avisos obsoletos enviados              | Avaliar relevância            |
| Notificações desativadas               | Identificar possível excesso  |
| Entregas rejeitadas pelo provedor      | Avaliar infraestrutura        |
| Sessões sem falhas                     | Avaliar estabilidade          |
| Retorno após falhas                    | Avaliar recuperação           |
| Tempo de carregamento                  | Avaliar desempenho            |

A métrica de abertura de notificações não deverá ser interpretada isoladamente como sucesso.

Um lembrete que ajuda o usuário a executar uma atividade sem precisar abrir o aplicativo também poderá ter cumprido sua finalidade.

## **39. Sequência de implementação futura**

**0**

**Fase 0 — Auditoria dos riscos existentes**

Validar F-010, sobreposições, logout, conflitos e estados incorretos.

**1**

**Fase 1 — Componentes acessíveis**

Semântica, fontes ampliadas, contraste, foco e alternativas a gestos.

**2**

**Fase 2 — Estados universais**

Carregamento, ausência de dados, indisponibilidade, erros e recuperação.

**3**

**Fase 3 — Integridade operacional**

Persistência offline, sincronização, identidade e conflitos.

**4**

**Fase 4 — Notificações**

Classificação, relevância, privacidade, agrupamento e entrega.

**5**

**Fase 5 — Contextualização**

Horários silenciosos por rotina e preferências avançadas.

**6**

**Fase 6 — Qualidade multiplataforma**

Testes de jornadas, tecnologias assistivas e desempenho.

**7**

**Fase 7 — Prevenção de regressões**

Critérios de qualidade incorporados ao processo contínuo de desenvolvimento.

Os testes deverão acompanhar todas as fases, e não ocorrer exclusivamente no encerramento.

Essa sequência representa uma proposta de dependências funcionais, não um roadmap aprovado.

## **40. O que recomendo não desenvolver**

| Funcionalidade                               | Motivo                  |
| -------------------------------------------- | ----------------------- |
| Notificações compulsórias de engajamento     | Fadiga e interrupção    |
| Alertas comerciais misturados aos essenciais | Perda de confiança      |
| Solicitações repetitivas de permissão        | Fricção                 |
| Sons e celebrações obrigatórios              | Acessibilidade          |
| Modo de acessibilidade exclusivo do Plus     | Restrição inadequada    |
| Indicadores exclusivamente por cor           | Exclusão                |
| Gestos sem alternativas                      | Limitação motora        |
| Animações que bloqueiam ações                | Ineficiência            |
| Monitoramento invasivo de comportamento      | Privacidade             |
| Confirmações excessivas para ações simples   | Sobrecarga              |
| Sincronização que oculta falhas              | Risco de perda de dados |
| Declaração de conformidade sem testes        | Falta de evidência      |

## **41. Avaliação estratégica**

| Critério                            | Avaliação preliminar |
| ----------------------------------- | -------------------- |
| Impacto na confiança                | Muito alto           |
| Impacto na retenção                 | Muito alto           |
| Impacto na facilidade de utilização | Muito alto           |
| Valor transversal                   | Muito alto           |
| Monetização direta                  | Baixa                |
| Monetização indireta                | Muito alta           |
| Reaproveitamento técnico            | Muito alto           |
| Dependência de APIs pagas           | Baixa                |
| Prioridade estratégica              | Muito alta           |

A acessibilidade e a confiabilidade provavelmente não serão os principais argumentos utilizados para anunciar o Homya.

Entretanto, são fatores determinantes para que usuários permaneçam no aplicativo depois de experimentá-lo e confiem nele para armazenar informações importantes.

# **Progresso da segunda curadoria**

Personalização de módulos

# **72**

Propostas

Hoje e painéis

# **76**

Propostas

Preferências e automações

# **84**

Propostas

Acessibilidade e notificações

# **88**

Propostas

Subtotal do lote 10

# **320**

Total bruto acumulado

# **2.202**

090180270360Recursos pessoaisProdutividadeSaúde e hábitosEsportesAprendizagemCasaVeículosEntretenimentoAnotações e ListasPersonalização

**Andamento do lote 10**

10.1 — Personalização de módulos

Analisado

10.2 — Hoje, painéis e organização contextual

Analisado

10.3 — Preferências, atalhos e automações

Analisado

10.4 — Acessibilidade e notificações

Analisado

10.5 — Consolidação da experiência global

Próximo

230 frentes consolidadas nos nove lotes anteriores. As 2.202 propostas brutas ainda incluem redundâncias e hipóteses.

## **Conclusão**

Recomendo fundamentar a experiência transversal do Homya em cinco capacidades:

- Acessibilidade incorporada aos componentes compartilhados.
- Notificações relevantes, configuráveis e não intrusivas.
- Funcionamento offline confiável.
- Recuperação de erros e resolução de conflitos.
- Consistência funcional entre módulos e plataformas.

As 88 propostas permanecem preliminares. Consultei cinco arquivos de documentação e auditoria do repositório, além das referências oficiais do W3C, Apple, Android, Expo e Nielsen Norman Group.

Não executei testes em dispositivos, não reproduzi os problemas de acessibilidade e não confirmei integralmente a implementação das funções de entrega de notificações. A adoção da WCAG 2.2 AA como referência web, a classificação de avisos e as políticas de agrupamento são recomendações minhas, ainda não aprovadas.

Nenhum código, design ou documento do GitHub foi alterado.

# **Próxima etapa: 10.5 — Consolidação da experiência global**

Agruparemos as 320 propostas deste lote, estabelecendo uma estratégia integrada para:

- Modularidade do aplicativo.
- Personalização individual.
- Hoje como centro operacional.
- Preferências e ações rápidas.
- Automações condicionais.
- Acessibilidade.
- Gerenciamento da atenção.
- Consistência e confiabilidade.

Após essa consolidação, restarão os dois últimos lotes: **Gamificação e retenção** e **Monetização, onboarding e crescimento**.

Continuaremos sem definir novos designs visuais até a conclusão da curadoria funcional.

---


<a id="doc-35"></a>

## DOC-35 — Curadoria aprofundada — Consolidação da experiência global

Fonte: `Texto colado (13).txt` · SHA-256: `8b4e970d2c1100eed261cdaf814423fe03cd503bcfabdd0fb962b92df825bbf6`

# **Curadoria aprofundada — Consolidação da experiência global**

**Lote 10 de 12 — Personalização e experiência global | Etapa 10.5**

Concluímos a análise dos quatro componentes deste lote, totalizando 320 propostas preliminares.

Esta consolidação possui uma importância especial: precisamos estabelecer como todas as capacidades identificadas nos dez primeiros lotes poderão coexistir sem transformar o Homya em um aplicativo excessivamente complexo.

A direção estratégica que recomendo é:

**O Homya deverá ser abrangente em suas capacidades, simples na utilização cotidiana e progressivamente personalizável.**

O usuário não deverá perceber a complexidade total do produto, mas somente a profundidade necessária para atender às suas necessidades.

## **1. Responsabilidades funcionais**

| Componente        | Responsabilidade                                    |
| ----------------- | --------------------------------------------------- |
| Modularidade      | Determinar quais funcionalidades são utilizadas     |
| Personalização    | Adaptar a experiência individual                    |
| Hoje              | Centralizar informações operacionalmente relevantes |
| Painéis           | Acompanhar indicadores selecionados                 |
| Preferências      | Reduzir decisões repetitivas                        |
| Atalhos           | Reduzir etapas de interação                         |
| Automações        | Eliminar operações manuais previsíveis              |
| Notificações      | Comunicar informações pertinentes                   |
| Acessibilidade    | Permitir utilização inclusiva                       |
| Sincronização     | Preservar continuidade e integridade                |
| Pesquisa          | Facilitar descoberta e recuperação                  |
| Captura Universal | Simplificar a entrada de informações                |

Esses componentes representam responsabilidades funcionais compartilhadas. Não constituem uma proposta de novas abas ou seções.

## **2. Consolidação das 320 propostas**

As propostas das quatro etapas podem ser agrupadas em 40 frentes funcionais.

| ID   | Frente consolidada                                 | Prioridade |
| ---- | -------------------------------------------------- | ---------- |
| EG01 | Catálogo universal de funcionalidades              | P1         |
| EG02 | Ativação granular de módulos                       | P1         |
| EG03 | Perfis iniciais combináveis                        | P1         |
| EG04 | Ocultação, pausa e reativação                      | P1         |
| EG05 | Dependências entre funcionalidades                 | P1         |
| EG06 | Navegação personalizada                            | P1         |
| EG07 | Divulgação progressiva                             | P1         |
| EG08 | Modos essencial e avançado                         | P2         |
| EG09 | Descoberta contextual de funcionalidades           | P2         |
| EG10 | Hoje como centro operacional                       | P1         |
| EG11 | Linha do tempo e organização diária                | P1         |
| EG12 | Prioridades e relevância contextual                | P1         |
| EG13 | Disponibilidade e tipos de dia                     | P1         |
| EG14 | Planejamento por capacidade                        | P1         |
| EG15 | Conflitos e dependências temporais                 | P1         |
| EG16 | Próximos passos executáveis                        | P1         |
| EG17 | Catálogo universal de indicadores                  | P1         |
| EG18 | Painéis personalizados                             | P2         |
| EG19 | Revisões diárias, semanais e mensais               | P2         |
| EG20 | Recuperação após ausências                         | P1         |
| EG21 | Preferências globais e especializadas              | P1         |
| EG22 | Valores padrão reutilizáveis                       | P1         |
| EG23 | Atalhos e ações parametrizadas                     | P1         |
| EG24 | Favoritos e acessos recorrentes                    | P1         |
| EG25 | Widgets e integrações nativas                      | P2         |
| EG26 | Motor de automações condicionais                   | P2         |
| EG27 | Modelos reutilizáveis de automação                 | P2         |
| EG28 | Simulação, autorização e rastreabilidade           | P1         |
| EG29 | Prevenção de conflitos entre automações            | P1         |
| EG30 | Acessibilidade visual                              | P1         |
| EG31 | Acessibilidade motora e assistiva                  | P1         |
| EG32 | Acessibilidade cognitiva                           | P1         |
| EG33 | Gerenciamento universal de notificações            | P1         |
| EG34 | Silêncio, agrupamento e relevância dos avisos      | P1         |
| EG35 | Privacidade e controle de interrupções             | P1         |
| EG36 | Estados universais e recuperação de erros          | P1         |
| EG37 | Persistência offline e sincronização               | P1         |
| EG38 | Consistência multiplataforma                       | P1         |
| EG39 | Desempenho e qualidade transversal                 | P1         |
| EG40 | Personalização adaptativa e recursos experimentais | P3/P4      |

As prioridades P1 representam fundamentos importantes para a evolução dessas capacidades. Não significam que todas sejam requisitos obrigatórios para o lançamento inicial.

Por exemplo, os mecanismos de segurança das automações são P1 **caso o motor de automações seja desenvolvido**, mesmo que o próprio motor esteja classificado como P2.

## **3. Arquitetura funcional da experiência global**

Arquitetura conceitual da experiência. Não representa a navegação ou o layout definitivo.

Essa estrutura permite que o Homya evolua em profundidade sem exigir que cada usuário conheça todas as suas funcionalidades.

## **4. Os cinco pontos de interação fundamentais**

A consolidação dos últimos lotes indica cinco necessidades recorrentes de interação.

| Intenção do usuário                | Mecanismo correspondente |
| ---------------------------------- | ------------------------ |
| Quero saber o que fazer agora      | Hoje                     |
| Quero registrar alguma informação  | Captura Universal        |
| Quero encontrar uma informação     | Pesquisa Universal       |
| Quero administrar determinada área | Módulo especializado     |
| Quero adaptar o aplicativo         | Personalização           |

Essa divisão por intenção poderá orientar a futura arquitetura de informação.

Entretanto, não estou propondo que esses cinco mecanismos se transformem obrigatoriamente em cinco botões da navegação principal.

## **5. Separação das camadas de funcionamento**

Uma das conclusões técnicas mais importantes deste lote é que precisamos separar responsabilidades que atualmente podem estar associadas.

**Camada de dados**

Registros, históricos, estados e relacionamentos.

**Camada de autorização**

Permissões, titularidade, residência e plano contratado.

**Camada de comportamento**

Recorrências, automações, lembretes e preferências operacionais.

**Camada de apresentação**

Visibilidade, ordenação, painéis e informações contextuais.

**Camada de interação**

Acessibilidade, navegação e recursos específicos dos dispositivos.

### **Consequências práticas**

| Operação                   | O que deverá acontecer                           |
| -------------------------- | ------------------------------------------------ |
| Ocultar Hábitos            | Alterar apresentação                             |
| Pausar determinado hábito  | Alterar comportamento                            |
| Registrar hábito realizado | Alterar dados                                    |
| Revogar acesso de morador  | Alterar autorização                              |
| Ampliar fontes             | Alterar apresentação e interação                 |
| Cancelar Plus              | Alterar benefícios comerciais, preservando dados |
| Silenciar notificações     | Alterar política de avisos                       |
| Reordenar atalhos          | Alterar preferência individual                   |

Essa separação permitirá evitar problemas semelhantes aos já identificados em ocultação de funcionalidades, cálculo de conclusões, permissões e mudanças de assinatura.

## **6. Homya adaptável a diferentes perfis**

A modularidade deverá permitir experiências significativamente diferentes sem fragmentação do produto.

**Simulador — experiências contextualizadas**

Organização pessoal

**Funcionalidades sugeridas**

Tarefas

Agenda

Rotina

Anotações

Listas

**Informações prioritárias em Hoje**

Próxima atividade

Tarefas pendentes

Compromissos

Configurações ilustrativas. Os perfis poderão ser combinados e modificados livremente. Algumas capacidades ainda são propostas futuras.

Os perfis serão configurações iniciais sugeridas, não categorias permanentes de usuários.

## **7. Uma estrutura que acompanha o crescimento do usuário**

1. **Descoberta**

   O usuário conhece o Homya por uma necessidade específica.
2. **Ativação**

   Configura somente as funcionalidades relevantes naquele momento.
3. **Utilização recorrente**

   Cria registros, estabelece preferências e utiliza atalhos.
4. **Expansão voluntária**

   Descobre funcionalidades complementares.
5. **Integração**

   Passa a relacionar diferentes áreas de sua organização.
6. **Conveniência avançada**

   Poderá contratar Plus para obter automações, análises e maior profundidade.

Essa jornada poderá contribuir tanto para retenção quanto para monetização.

O objetivo não será obrigar o usuário a utilizar cada vez mais módulos. Será permitir que ele obtenha mais valor conforme suas necessidades evoluem.

## **8. Motor universal de contexto**

As informações contextuais poderão ser utilizadas por diferentes funcionalidades.

| Contexto                   | Fonte                             |
| -------------------------- | --------------------------------- |
| Dia de trabalho ou folga   | Rotina                            |
| Horário e data             | Relógio e configurações temporais |
| Residência selecionada     | Casa                              |
| Disponibilidade            | Agenda e Rotina                   |
| Objetivos atuais           | Módulos especializados            |
| Funcionalidades utilizadas | Personalização                    |
| Preferências               | Configurações individuais         |
| Conectividade              | Estado do dispositivo             |
| Recursos disponíveis       | Estoque e registros               |
| Permissões                 | Conta e residência                |

### **Aplicações compartilhadas**

| Componente   | Utilização do contexto         |
| ------------ | ------------------------------ |
| Hoje         | Priorizar informações          |
| Tarefas      | Sugerir atividades compatíveis |
| Estudos      | Organizar sessões              |
| Esportes     | Apresentar planejamento        |
| Casa         | Distribuir responsabilidades   |
| Notificações | Respeitar horários silenciosos |
| Automações   | Avaliar condições              |
| Captura      | Sugerir destinos               |
| Atalhos      | Reaproveitar parâmetros        |

Não recomendo que cada módulo desenvolva seu próprio mecanismo independente para interpretar a escala de trabalho, a disponibilidade ou o contexto residencial.

Esses dados deverão possuir fontes identificáveis e ser reutilizados conforme as permissões aplicáveis.

## **9. Motor universal de relevância**

O Homya precisará determinar quais informações merecem atenção sem tomar decisões arbitrárias pelo usuário.

Proponho utilizar uma hierarquia baseada em regras explícitas.

| Fator                   | Aplicação                            |
| ----------------------- | ------------------------------------ |
| Segurança e integridade | Informar problemas relevantes        |
| Compromisso temporal    | Identificar proximidade              |
| Prioridade manual       | Respeitar escolhas                   |
| Dependências            | Identificar bloqueios                |
| Disponibilidade         | Avaliar compatibilidade              |
| Escopo pessoal          | Priorizar responsabilidades próprias |
| Preferências            | Reduzir informações desnecessárias   |
| Estado efetivo          | Não destacar situações já resolvidas |

O mesmo mecanismo poderá ajudar a organizar Hoje, recomendações contextuais e avisos.

Entretanto, relevância não deverá ser confundida com autorização. Uma informação privada não poderá aparecer para outro morador mesmo que seja considerada importante.

## **10. Hoje como projeção operacional**

Recomendo preservar Hoje como uma visão integrada dos registros existentes.

Hoje consulta e contextualiza registros existentes. Não cria cópias independentes das informações.

Se uma tarefa aparece em Casa, Projetos e Hoje, sua conclusão deverá produzir um único evento operacional, refletido em todas as perspectivas correspondentes.

## **11. Hierarquia de preferências**

As preferências deverão respeitar diferentes níveis de aplicação.

| Nível                   | Exemplo                                       |
| ----------------------- | --------------------------------------------- |
| Requisitos obrigatórios | Permissões e validações                       |
| Escolha atual           | Categoria selecionada nesta despesa           |
| Contexto                | Preferência para dias de trabalho             |
| Módulo                  | Duração habitual de estudo                    |
| Conta                   | Unidades e configurações individuais          |
| Aparelho                | Tema e recursos de acessibilidade             |
| Padrão do produto       | Configuração utilizada na ausência de escolha |

Os escopos não deverão ser confundidos.

O tamanho de fonte do aparelho, por exemplo, não precisa alterar a configuração de outros dispositivos. Já uma preferência operacional da conta poderá ser sincronizada entre eles.

## **12. Redução progressiva de esforço**

A evolução do Homya deverá permitir que ações repetitivas se tornem cada vez mais convenientes.

Exemplo fictício — registro de hidratação

**Registro convencional**

Abrir módulo, selecionar quantidade e confirmar.

4 interações ilustrativas

**Preferência**

Quantidade habitual preenchida previamente.

3 interações ilustrativas

**Atalho personalizado**

Registrar a quantidade configurada.

2 interações ilustrativas

**Widget autorizado**

Registrar diretamente pelo recurso disponível no aparelho.

1 interação ilustrativa

Exemplo conceitual. A quantidade real de interações deverá ser medida posteriormente.

Essa estratégia deverá ser aplicada primeiro às operações de maior frequência, em vez de automatizar indiscriminadamente todas as funcionalidades.

## **13. Automações como capacidade transversal**

O motor de automações poderá combinar eventos de diferentes ecossistemas.

| Gatilho                     | Condição                        | Ação                         |
| --------------------------- | ------------------------------- | ---------------------------- |
| Estoque atualizado          | Produto abaixo do mínimo        | Sugerir reposição            |
| Início da folga             | Planejamento doméstico pendente | Sugerir atividades           |
| Compra concluída            | Bem durável adquirido           | Sugerir cadastro patrimonial |
| Garantia próxima do fim     | Registro ainda ativo            | Criar lembrete               |
| Encerramento da semana      | Revisão autorizada              | Preparar resumo              |
| Conta próxima do vencimento | Pagamento não confirmado        | Emitir lembrete              |
| Sessão acadêmica concluída  | Revisão programada              | Criar próxima revisão        |

Toda regra deverá possuir escopo, autorização, limites de execução, possibilidade de pausa e histórico.

A execução não poderá desrespeitar as regras especializadas dos módulos envolvidos.

## **14. Gerenciamento integrado da atenção**

As informações do Homya poderão ser comunicadas por diferentes mecanismos, conforme sua relevância.

| Informação                     | Canal preferencial         |
| ------------------------------ | -------------------------- |
| Próxima atividade              | Hoje                       |
| Compromisso com lembrete       | Notificação configurada    |
| Conclusões domésticas          | Resumo agrupado            |
| Alterações relevantes de conta | Aviso de segurança         |
| Sugestões de novos módulos     | Descoberta contextual      |
| Histórico de atividades        | Relatórios                 |
| Capturas não classificadas     | Inbox                      |
| Novidades do produto           | Central interna            |
| Oferta comercial               | Canal comercial controlado |

Essa divisão poderá reduzir a quantidade de interrupções sem fazer com que informações importantes desapareçam.

Não recomendo utilizar notificações push como principal mecanismo de retenção.

A retenção deverá resultar principalmente da utilidade do produto.

## **15. Acessibilidade como requisito estrutural**

Em vez de corrigir acessibilidade separadamente em cada funcionalidade, recomendo estabelecer contratos para os componentes compartilhados.

| Componente          | Requisito                                        |
| ------------------- | ------------------------------------------------ |
| Botões              | Finalidade identificável e acionamento acessível |
| Campos              | Rótulo, instrução e erro compreensível           |
| Checklists          | Estado anunciado corretamente                    |
| Gráficos            | Alternativa textual                              |
| Modais              | Controle e restauração de foco                   |
| Listas reordenáveis | Alternativa ao gesto de arrastar                 |
| Indicadores         | Significado independente de cor                  |
| Cartões             | Adaptação a fontes ampliadas                     |
| Animações           | Respeito à redução de movimento                  |
| Notificações        | Conteúdo acessível e controlável                 |

Esses requisitos deverão ser incorporados ao futuro design system e ao processo de validação.

A definição estética propriamente dita continuará reservada à etapa posterior à curadoria.

## **16. Contratos de experiência compartilhados**

Todo módulo novo ou existente deverá respeitar os mesmos princípios de funcionamento.

| Situação             | Contrato                                               |
| -------------------- | ------------------------------------------------------ |
| Criação              | Confirmar somente quando a operação estiver preservada |
| Edição               | Preservar identidade do registro                       |
| Exclusão             | Informar consequências relevantes                      |
| Arquivamento         | Preservar histórico aplicável                          |
| Compartilhamento     | Verificar autorização                                  |
| Pesquisa             | Respeitar privacidade                                  |
| Integração           | Evitar duplicidade de registros                        |
| Indicadores          | Utilizar metodologia consistente                       |
| Erro                 | Oferecer recuperação possível                          |
| Offline              | Informar limitações                                    |
| Sincronização        | Preservar integridade                                  |
| Personalização       | Não modificar dados involuntariamente                  |
| Cancelamento do Plus | Preservar dados essenciais                             |

A vantagem desse mecanismo será reduzir a quantidade de decisões que precisarão ser tomadas novamente a cada evolução do produto.

## **17. Integrações existentes verificadas**

Reconsultei o [catálogo geral de integrações do Homya](https://github.com/Marcel-Assis/homya-app/blob/main/docs/product/catalogos/integracoes.yaml?utm_source=chatgpt.com).

As seguintes integrações possuem importância especial para a consolidação deste lote:

| ID  | Integração                                | Estado catalogado |
| --- | ----------------------------------------- | ----------------- |
| I10 | Escala, disponibilidade, faxina e estudos | Proposta          |
| I26 | Personalização transversal                | Existente         |
| I27 | Permissões em todos os módulos            | Existente         |
| I28 | Limites dos planos Grátis e Plus          | Existente         |
| I29 | Fila de gravações e Desfazer              | Existente         |
| I30 | Notificações transversais                 | Existente         |
| I31 | Importação e exportação                   | Existente         |

### **Invariantes documentadas**

| Integração | Regra que deverá ser preservada                                                  |
| ---------- | -------------------------------------------------------------------------------- |
| I10        | Sugerir, confirmar e compartilhar somente disponibilidade autorizada             |
| I26        | Esconder não altera dados nem conclusões                                         |
| I27        | Autorização no servidor por titularidade, papel, casa e finalidade               |
| I28        | Rebaixamento de plano preserva dados                                             |
| I29        | Persistência durável, idempotência, transação e estado visível                   |
| I30        | Evento único, cancelamento, horário e conteúdo privado                           |
| I31        | Exportação autorizada, preservação de identificadores e prevenção de duplicidade |

O catálogo já possui princípios consistentes com grande parte desta consolidação.

Contudo, vários campos de verificação continuam classificados como não verificados. A existência documentada de uma integração não comprova seu comportamento em todos os cenários.

## **18. Conciliação com os problemas anteriores**

| Registro      | Frente correspondente          |
| ------------- | ------------------------------ |
| IA-019        | EG04 e EG05                    |
| IA-020        | EG05 e autorização transversal |
| IA-033        | EG04, EG10 e EG17              |
| IA-034        | EG33 e EG34                    |
| IA-036        | EG37 e autorização             |
| IA-061        | EG35 e privacidade transversal |
| IA-075        | EG21 e personalização          |
| IA-078–IA-085 | EG36 e EG37                    |
| F-010         | EG30                           |
| F-015         | EG37                           |
| F-016         | EG32                           |
| F-017         | EG30 e EG31                    |
| F-027         | EG37                           |
| F-028         | EG36                           |
| F-031         | EG21                           |
| F-033         | EG12                           |
| F-043         | EG30 e consistência            |
| F-044         | EG31                           |

Essa conciliação é temática e preliminar.

A situação atual de cada correção deverá ser reconciliada com o trabalho técnico de estabilização antes da criação do roadmap definitivo.

Não devemos encaminhar novamente uma correção já concluída.

## **19. Estratégia de infraestrutura consolidada**

| Processamento                       | Estratégia recomendada                  |
| ----------------------------------- | --------------------------------------- |
| Personalização de apresentação      | Local                                   |
| Preferências individuais            | Local com sincronização                 |
| Organização de Hoje                 | Local                                   |
| Priorização contextual              | Local                                   |
| Cálculos de capacidade              | Local                                   |
| Pesquisa de informações disponíveis | Local                                   |
| Simulação de automações             | Local quando possível                   |
| Execuções compartilhadas            | Validação no servidor                   |
| Automações com aplicativo fechado   | Infraestrutura remota quando necessária |
| Permissões                          | Autoridade no servidor                  |
| Notificações remotas                | Infraestrutura compartilhada            |
| Agregações históricas extensas      | Consultas seletivas                     |
| Inteligência artificial             | Opcional e sob demanda                  |

A recomendação continua sendo aproveitar a arquitetura atual, evitando introduzir uma infraestrutura independente para cada nova capacidade.

O processamento local deverá reduzir consultas desnecessárias, mas não substituir validações obrigatórias de segurança e consistência.

## **20. Estratégia comercial consolidada**

Este lote apresenta uma distinção importante entre qualidade essencial e conveniência avançada.

| Grátis                          | Plus — hipótese                    |
| ------------------------------- | ---------------------------------- |
| Seleção de funcionalidades      | Perfis contextuais avançados       |
| Personalização essencial        | Configurações adicionais           |
| Hoje e linha do tempo           | Painéis especializados             |
| Resumo por módulo               | Análises multidimensionais         |
| Preferências básicas            | Preferências contextuais avançadas |
| Atalhos essenciais              | Sequências personalizadas          |
| Valores padrão                  | Automações condicionais            |
| Lembretes essenciais            | Automações entre módulos           |
| Horários silenciosos            | Resumos avançados                  |
| Widgets essenciais              | Widgets especializados             |
| Acessibilidade                  | Conveniências adicionais           |
| Funcionamento offline essencial | —                                  |
| Segurança e privacidade         | —                                  |
| Recuperação de erros            | —                                  |
| Preservação de dados            | —                                  |

A personalização básica possui uma importância estratégica tão grande para a ativação que não recomendo restringi-la comercialmente.

Por outro lado, automações e análises avançadas poderão constituir argumentos relevantes para a contratação do Plus.

## **21. Priorização da evolução**

Recomendo a seguinte ordem, considerando dependências, impacto e complexidade.

**1**

**Fundação 1 — Confiabilidade**

Acessibilidade, persistência, autorização, sincronização e recuperação de erros.

**2**

**Fundação 2 — Modularidade**

Catálogo de funcionalidades, dependências e preferências individuais.

**3**

**Fundação 3 — Operação integrada**

Hoje, pesquisa, captura e consistência dos indicadores.

**4**

**Fundação 4 — Redução de esforço**

Valores padrão, atalhos, modelos e ações rápidas.

**5**

**Fundação 5 — Contextualização**

Disponibilidade, planejamento, relevância e notificações.

**6**

**Fundação 6 — Conveniência avançada**

Painéis, revisões, widgets e automações condicionais.

**7**

**Fundação 7 — Expansão experimental**

Integrações externas e personalização assistida por IA.

Essa sequência não significa implementar todas essas fundações antes de evoluir os módulos especializados.

Ela identifica mecanismos que poderão ser desenvolvidos progressivamente e reaproveitados pelas funcionalidades priorizadas.

## **22. Critérios de aceitação integrados**

**Checklist de validação futura**

0/30

Funcionalidades ocultadas preservam seus registros.

Ocultação não altera conclusões ou indicadores.

Pausar possui efeito distinto de ocultar.

Preferências individuais não alteram as de outros moradores.

Perfis iniciais são opcionais e combináveis.

Escolhas explícitas sobrevivem a alterações dos padrões.

Dependências entre módulos permanecem funcionais.

Hoje não duplica registros especializados.

Indicadores equivalentes utilizam a mesma metodologia.

Atividades bloqueadas são identificadas.

Planejamento respeita disponibilidade e descanso.

Sugestões podem ser dispensadas.

Atalhos respeitam permissões e validações.

Automações podem ser simuladas sem efeitos reais.

Automações possuem histórico e controle de execução.

Reenvios não criam duplicidades involuntárias.

Notificações obsoletas são suprimidas quando possível.

Horários silenciosos permanecem configuráveis.

Recusar notificações não impede operações essenciais.

Fontes ampliadas preservam informações e ações.

Informações relevantes não dependem exclusivamente de cor.

Operações essenciais possuem suporte assistivo.

Rascunhos e gravações offline são recuperáveis.

Conflitos relevantes não sobrescrevem dados silenciosamente.

Logout preserva privacidade e trata pendências.

Recursos indisponíveis apresentam alternativas ou explicações.

Pesquisa não revela registros não autorizados.

Restaurar preferências não exclui dados.

Acessibilidade e segurança independem do Plus.

Cancelar a assinatura preserva os dados essenciais.

30 requisitos preliminares de validação, não resultados de testes executados.

## **23. Indicadores estratégicos**

| Dimensão                 | Indicadores                                    |
| ------------------------ | ---------------------------------------------- |
| Ativação                 | Tempo até primeira atividade significativa     |
| Facilidade de utilização | Tempo e interações por operação                |
| Descoberta               | Tempo para encontrar uma funcionalidade        |
| Personalização           | Utilização dos módulos selecionados            |
| Eficiência               | Reutilização de preferências e atalhos         |
| Integração               | Operações relacionadas entre módulos           |
| Planejamento             | Conflitos identificados e resolvidos           |
| Automações               | Esforço eliminado e taxa de falhas             |
| Notificações             | Avisos obsoletos e taxa de desativação         |
| Acessibilidade           | Jornadas concluídas com tecnologias assistivas |
| Confiabilidade           | Falhas, perdas e conflitos de sincronização    |
| Desempenho               | Tempo de carregamento e resposta               |
| Retenção                 | D7, D30 e D90                                  |
| Monetização              | Conversão e permanência no Plus                |

Não devemos interpretar maior tempo de permanência dentro do aplicativo como necessariamente positivo.

Um usuário que consegue organizar suas atividades em dois minutos poderá estar recebendo mais valor do que outro que precisa permanecer vinte minutos realizando as mesmas operações.

## **24. O que recomendo descartar ou postergar**

| Proposta                                 | Decisão recomendada    |
| ---------------------------------------- | ---------------------- |
| Aplicativos separados por perfil         | Descartar              |
| Perfis obrigatórios                      | Descartar              |
| Navegação alterada automaticamente       | Descartar              |
| Pontuação universal da qualidade de vida | Descartar              |
| Monitoramento invasivo de comportamento  | Descartar              |
| Acessibilidade exclusiva do Plus         | Descartar              |
| Notificações comerciais compulsórias     | Descartar              |
| IA obrigatória para organização          | Descartar              |
| Editor irrestrito de interfaces          | Postergar              |
| Linguagem própria de automações          | Postergar              |
| Marketplace de automações                | Postergar              |
| Integrações externas ilimitadas          | Postergar              |
| Personalização adaptativa por IA         | Investigar futuramente |

O Homya deverá reduzir a complexidade da vida organizada pelo usuário, e não transferir para ele a responsabilidade de administrar um sistema excessivamente configurável.

# **Consolidação estratégica dos dez primeiros lotes**

Estamos chegando a uma definição mais abrangente do que o Homya poderá se tornar.

Até agora, identificamos seis sistemas transversais particularmente importantes.

**Sistema de planejamento**

Tempo, disponibilidade, recorrências, tarefas e objetivos.

**Sistema de recursos**

Dinheiro, compras, estoque, alimentação e patrimônio.

**Sistema de acompanhamento**

Hábitos, sessões, experiências, progresso e histórico.

**Sistema de colaboração**

Moradores, responsabilidades, permissões e decisões.

**Sistema de informação**

Anotações, listas, captura, pesquisa e documentação.

**Sistema de experiência**

Personalização, contexto, atalhos, automações e acessibilidade.

Classificação estratégica preliminar das fundações do produto, não uma proposta de navegação.

## **Importância relativa dos ecossistemas**

As avaliações abaixo representam minha análise estratégica preliminar, não métricas de mercado comprovadas.

| Ecossistema               | Valor direto | Valor transversal |
| ------------------------- | ------------ | ----------------- |
| Dieta, Compras e Dinheiro | Muito alto   | Muito alto        |
| Produtividade             | Muito alto   | Muito alto        |
| Saúde e hábitos           | Alto         | Alto              |
| Esportes                  | Alto         | Médio             |
| Aprendizagem              | Alto         | Alto              |
| Casa                      | Muito alto   | Muito alto        |
| Veículos                  | Médio        | Médio             |
| Entretenimento            | Médio        | Médio             |
| Anotações e Listas        | Alto         | Muito alto        |
| Personalização            | Alto         | Muito alto        |

A conclusão é que não devemos distribuir igualmente os investimentos entre todos os ecossistemas.

Algumas capacidades, especialmente as fundações transversais, poderão multiplicar o valor de diversos módulos simultaneamente.

# **Progresso geral da segunda curadoria**

Propostas brutas acumuladas

# **2.202**

Frentes consolidadas

# **270**

Lotes analisados

# **10 de 12**

Progresso por lotes

# **83,3%**

**Distribuição das propostas**

090180270360Recursos pessoaisProdutividadeSaúde e hábitosEsportesAprendizagemCasaVeículosEntretenimentoAnotações e ListasPersonalização

| Ecossistema        | Propostas | Frentes |
| ------------------ | --------- | ------- |
| Recursos pessoais  | 139       | 18      |
| Produtividade      | 209       | 22      |
| Saúde e hábitos    | 326       | 28      |
| Esportes           | 218       | 24      |
| Aprendizagem       | 244       | 26      |
| Casa               | 240       | 32      |
| Veículos           | 96        | 20      |
| Entretenimento     | 156       | 24      |
| Anotações e Listas | 254       | 36      |
| Personalização     | 320       | 40      |
| **Total**          | **2.202** | **270** |

**Andamento da curadoria**

1\. Dieta, Compras e Dinheiro

Analisado

2\. Tarefas, Projetos, Agenda e Rotina

Analisado

3\. Hábitos, Saúde e Bem-estar

Analisado

4\. Musculação, Corrida e Luta

Analisado

5\. Estudos, Leitura e Concentração

Analisado

6\. Casa, Moradores e Manutenção

Analisado

7\. Veículos

Analisado

8\. Entretenimento

Analisado

9\. Anotações e Listas

Analisado

10\. Personalização e experiência global

Analisado

11\. Gamificação e retenção

Próximo

12\. Monetização, onboarding e crescimento

Progresso da curadoria funcional, não do desenvolvimento. As contagens incluem propostas relacionadas, redundâncias e hipóteses ainda não aprovadas.

## **Conclusão do lote 10**

Minha recomendação é fundamentar a experiência global do Homya em seis princípios:

- Modularidade e personalização progressiva.
- Hoje como centro operacional integrado.
- Redução do esforço de registro e organização.
- Automações determinísticas, autorizadas e verificáveis.
- Gerenciamento respeitoso da atenção.
- Acessibilidade e confiabilidade como requisitos universais.

As 320 propostas foram agrupadas em 40 frentes temáticas. Reconsultei diretamente o catálogo de integrações do repositório, mas não executei testes, medições de desempenho ou uma deduplicação individual definitiva.

As decisões de arquitetura conceitual, priorização e divisão comercial continuam sendo recomendações minhas, sujeitas à aprovação posterior.

Nenhum código, design ou documento do GitHub foi alterado.

# **Próximo lote — Gamificação e retenção**

**Lote 11 de 12**

Esta será uma etapa particularmente importante porque o Homya já possui mecanismos de gamificação, mas precisamos avaliar se eles realmente contribuem para a retenção, colaboração e contratação do Plus.

Não pretendo simplesmente acrescentar mais pontos, medalhas e rankings. Precisamos investigar quais mecanismos possuem valor comportamental e quais poderão gerar desinteresse, competição injusta ou abandono.

A análise será dividida em cinco etapas:

| Etapa | Escopo                                              |
| ----- | --------------------------------------------------- |
| 11.1  | Pontos, experiência, níveis e progressão individual |
| 11.2  | Metas, sequências, conquistas e desafios            |
| 11.3  | Gamificação doméstica, rankings e ligas             |
| 11.4  | Psicologia comportamental, motivação e retenção     |
| 11.5  | Consolidação do ecossistema de gamificação          |

Investigaremos referências como Habitica, Duolingo, Finch, Forest e outros produtos que utilizam mecanismos de progressão e formação de hábitos.

Também aprofundaremos a possibilidade de oferecer **gamificação inteiramente opcional**, permitindo que usuários interessados exclusivamente em organização utilizem o Homya sem rankings, pontos ou recompensas.

Continuaremos sem definir novos designs visuais até o encerramento da curadoria funcional.

---


<a id="doc-36"></a>

## DOC-36 — Curadoria aprofundada — Pontos, experiência, níveis e progressão individual

Fonte: `Texto colado (14).txt` · SHA-256: `ea02fc51c7696773dcd30fc6c16654cbe25b27d2b1e83675ee5ee39500206ad0`

# **Curadoria aprofundada — Pontos, experiência, níveis e progressão individual**

**Lote 11 de 12 — Gamificação e retenção | Etapa 11.1**

Entramos em uma etapa que poderá influenciar diretamente a retenção e a identidade do Homya.

Precisamos avaliar a gamificação não apenas como um sistema de recompensas, mas como um mecanismo capaz de estimular comportamentos úteis, demonstrar evolução pessoal e tornar a organização cotidiana mais satisfatória.

Minha recomendação inicial é estabelecer uma distinção entre **progredir na vida utilizando o Homya e progredir dentro do sistema de gamificação do Homya**.

O segundo deverá incentivar o primeiro, nunca substituí-lo.

## **1. Responsabilidades do sistema**

| Mecanismo        | Finalidade                            |
| ---------------- | ------------------------------------- |
| Pontos           | Reconhecer ações elegíveis            |
| Experiência (XP) | Representar progressão acumulada      |
| Níveis           | Estabelecer marcos de evolução        |
| Conquistas       | Reconhecer realizações específicas    |
| Sequências       | Acompanhar consistência               |
| Desafios         | Incentivar objetivos voluntários      |
| Rankings         | Comparação competitiva opcional       |
| Ligas            | Ciclos de competição                  |
| Metas coletivas  | Estimular cooperação                  |
| Recompensas      | Oferecer reconhecimento ou benefícios |

Nesta primeira etapa, concentraremos a análise nos quatro elementos básicos: pontos, experiência, níveis e progressão individual.

## **2. Inventário atual do Homya**

Consultei a [documentação de Gamificação](https://github.com/Marcel-Assis/homya-app/blob/main/docs/product/modulos/gamificacao.md?utm_source=chatgpt.com), o [catálogo de oportunidades](https://github.com/Marcel-Assis/homya-app/blob/main/docs/evolution/oportunidades/gamificacao.yaml?utm_source=chatgpt.com), as regras de ligas, os mecanismos de pontuação e o catálogo de integrações.

O módulo já possui cinco funcionalidades catalogadas, duas integrações, nove problemas documentados e 21 registros de oportunidades.

| Capacidade                                 | Situação atual                 |
| ------------------------------------------ | ------------------------------ |
| Pontos por conclusão de tarefas            | Existente                      |
| Pontuação doméstica                        | Existente                      |
| Meta semanal da casa                       | Existente                      |
| Prêmios domésticos                         | Existente                      |
| Sequências                                 | Existente                      |
| Indicador de harmonia                      | Existente                      |
| Missões em dupla                           | Existente                      |
| Loja de recompensas domésticas             | Existente                      |
| Títulos de perfil                          | Existente                      |
| Bordas de perfil                           | Existente                      |
| Surpresa do dia                            | Existente                      |
| Ligas mensais                              | Existente                      |
| Histórico de temporadas                    | Existente                      |
| Moedas comerciais do Plus                  | Implementadas, mas desativadas |
| Progressão pessoal universal entre módulos | A aprofundar                   |
| Trilhas independentes por área da vida     | Nova proposta                  |
| Histórico unificado de eventos de XP       | A investigar                   |

O Homya já possui uma estrutura de gamificação relativamente sofisticada. O problema estratégico não é necessariamente a falta de mecanismos de recompensa, mas a possibilidade de existirem mecanismos demais, com finalidades pouco diferenciadas.

## **3. Regras atuais que precisam ser preservadas ou reavaliadas**

A leitura das regras de `casa.ts`, `pontos.ts`, `ligas.ts` e `moedas.ts` permite identificar mecanismos distintos de progressão.

| Mecanismo            | Regra atual identificada                                                |
| -------------------- | ----------------------------------------------------------------------- |
| Pontuação diária     | Limite de 60 pontos por pessoa                                          |
| Repetição de tarefa  | A mesma tarefa pontua até duas vezes por dia                            |
| Conclusões rápidas   | Apenas as três primeiras são elegíveis, conforme as exceções existentes |
| Missão em dupla      | Bônus de 10 pontos                                                      |
| Harmonia             | Progressão baseada nas metas semanais e contas domésticas               |
| Liga                 | Dez categorias, com temporada mensal                                    |
| Liga máxima          | Lenda, com marca de 1.000 pontos por morador                            |
| Moedas Plus          | Limite de 400 por mês                                                   |
| Liberação das moedas | Sete dias                                                               |
| Validade das moedas  | Doze meses                                                              |

Essas regras demonstram que já existe uma preocupação com abuso, progressão, economia de recompensas e retenção.

Entretanto, a expansão da gamificação para outros módulos exigirá uma reavaliação do modelo.

Não seria adequado simplesmente conceder os mesmos pontos domésticos por estudar, correr, beber água ou registrar uma despesa.

### **Problemas conhecidos**

| Registro | Assunto                                              | Estado documentado                        |
| -------- | ---------------------------------------------------- | ----------------------------------------- |
| IA-069   | Isolamento do saldo da loja doméstica                | Corrigido, validação de backend bloqueada |
| IA-070   | Possível duplicação no resgate de moedas             | Risco de ativação                         |
| IA-071   | Saldo após cancelamento do Plus                      | Risco de ativação                         |
| IA-072   | Controle de acesso às moedas desativadas             | Pendente                                  |
| IA-074   | Reconstrução histórica de metas e harmonia           | Pendente                                  |
| IA-076   | Sustentabilidade das regras de moedas                | Hipótese de produto                       |
| F-020    | Ambiguidade do termo «Sequência»                     | Pendente                                  |
| F-025    | Progresso de moedas apresentado a usuários gratuitos | Risco de ativação                         |

A correção de IA-069 aparece também no código consultado: o cache da loja passou a utilizar a combinação de usuário e residência. Isso é uma evidência de implementação, não uma confirmação de que todos os cenários de autorização foram testados.

## **4. Benchmarking competitivo**

| Referência | Mecanismo interessante                               | O que aproveitar                                |
| ---------- | ---------------------------------------------------- | ----------------------------------------------- |
| Habitica   | Experiência, níveis, personagens e recompensas       | Progressão associada à realização de atividades |
| Finch      | Energia, recompensas cosméticas e objetivos pessoais | Reconhecimento de pequenas realizações          |
| Duolingo   | XP por atividades realizadas                         | Progressão perceptível e feedback imediato      |

O Habitica transforma tarefas em experiências de RPG, utilizando experiência, moedas, equipamentos e personalização.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://habitica.com\&sz=32)

Habitica+1


