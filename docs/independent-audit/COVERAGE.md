# COVERAGE — matriz de reconciliação provisória
Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. O denominador é IMPORTADO da matriz Claude, não árvore independente. Nenhum item recebeu crédito de execução independente por ser citado em um relatório. Esta matriz mantém as 160 linhas rastreáveis e encaminha a validação; não confirma que sejam todos os componentes do código. A coluna "referências" é uma busca literal de IDs nos relatórios (pode indicar pendência ou passagem estática; ranges e aliases não são expandidos). Nomes e caminhos originais da fonte; corrigir divergências quando git ls-files for executado.
## Balanço de evidências
| Método | Claude (secundário) | Independente |
|---|---|---|
| Rotas | 53/67 completas web, 14 parciais | inspeção estática selecionada, sem denominação validada |
| Janelas/páginas | 37/93 completas web, 53 parciais, 3 bloqueadas | inspeção estática selecionada, sem denominação validada |
| Screenshots | 306 web, recorte 812px, fixtures | 0 novas capturas |
| Roteiros web | 19 de 20 bem-sucedidos segundo relatório | 0 executados |
| iOS | 0 validados | 0 executados |
| Banco | leitura anterior Claude, não prova RLS | 0 testes de autorização |
| Lógica isolada | não comparável | 6 simulações (IA-018/019/022 e 078/079/080), não suíte |
| Contraste | código anterior | cinco pares de tokens, não interface renderizada |
Fonte: [COVERAGE Claude](https://github.com/Marcel-Assis/homya-app/blob/claude/project-thread-jxnte6/docs/audit/COVERAGE.md). 
## Matriz por elemento
Legenda: completo/parcial/bloqueado é status original Claude, não endosso. Todas as linhas têm status independente "não certificado": testes web, visual, iOS e RLS aplicável PENDENTES. Código independente: consultar referência e trechos; não contar mera menção como inspeção. 
| ID | Nome/área | Rota ou arquivo original | Método Claude | Status Claude | Referência independente (menção literal) | Estado independente |
|---|---|---|---|---|---|---|
| R001 | Hoje · Hoje | `/` | tela (web) + código | Analisado completamente | [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R002 | Dinheiro · Análises | `/analises` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| R003 | Dinheiro · Carro | `/carro` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R004 | Casa · Casa | `/casa` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R005 | Casa · Na casa | `/casa/atividade` | tela (web) + código | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R006 | Casa · Para assistir | `/casa/filme/[id]` | tela (web) + código | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R007 | Casa · Para assistir | `/casa/filmes` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R008 | Casa · Liga | `/casa/liga` | tela (web) + código | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R009 | Casa · Morador | `/casa/morador/[id]` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R010 | Casa · Quem mora | `/casa/moradores` | tela (web) + código | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R011 | Casa · Mural | `/casa/mural` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R012 | Casa · Anotação | `/casa/nota/[id]` | código + tela (redireciona) | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R013 | Casa · Anotações | `/casa/notas` | código + tela (redireciona) | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R014 | Casa · Pontos e prêmios | `/casa/pontos` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R015 | Casa · Quem fez o quê | `/casa/quem-fez` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R016 | Casa · — | `/casas` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| R017 | Casa · Cômodo | `/comodo/[id]` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R018 | Compras · Compras | `/compras` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| R019 | Compras · Compra | `/compras/compra/[id]` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| R020 | Compras · Lista | `/compras/lista/[k]` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| R021 | Compras · Mercado da casa | `/compras/mercado-da-casa` | tela (web) + código | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| R022 | Compras · Produto | `/compras/produto/[k]` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| R023 | Dinheiro · Conta | `/conta/[id]` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| R024 | Dinheiro · Dinheiro | `/dinheiro` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| R025 | Dinheiro · Bolsos | `/dinheiro/bolsos` | tela (web) + código | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| R026 | Dinheiro · Categoria | `/dinheiro/categoria/[k]` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| R027 | Dinheiro · Gastos | `/dinheiro/gastos` | tela (web) + código | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| R028 | Dinheiro · Objetivo | `/dinheiro/objetivo/[id]` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R029 | Entrada · — | `/entrar` | tela (web) + código | Analisado completamente | — | Não certificado |
| R030 | Seu perfil · Pessoal | `/eu` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R031 | Seu perfil · Ajuda | `/eu/ajuda` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R032 | Seu perfil · Ajustes | `/eu/ajustes` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R033 | Seu perfil · O que avisar | `/eu/ajustes/avisos` | tela (web) + código | Analisado completamente | — | Não certificado |
| R034 | Seu perfil · Pausar por uns dias | `/eu/ajustes/pausa` | tela (web) + código | Analisado completamente | — | Não certificado |
| R035 | Seu perfil · Aparência | `/eu/aparencia` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R036 | Seu perfil · Benefícios | `/eu/beneficios` | tela (web) + código | Parcialmente analisado | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R037 | Seu perfil · Minhas casas | `/eu/casas` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R038 | Pessoal · Minhas listas | `/eu/listas` | tela (web) + código | Analisado completamente | — | Não certificado |
| R039 | Seu perfil · Mensagens da equipe | `/eu/mensagens` | tela (web) + código | Analisado completamente | [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R040 | Seu perfil · Como ganhar moedas | `/eu/moedas` | tela (web) + código | Parcialmente analisado | [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R041 | Seu perfil · Novidades | `/eu/novidades` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R042 | Seu perfil · Perfil | `/eu/perfil` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R043 | Seu perfil · Bordas | `/eu/perfil/bordas` | tela (web) + código | Analisado completamente | — | Não certificado |
| R044 | Seu perfil · Título | `/eu/perfil/titulo` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R045 | Seu perfil · Personalizar | `/eu/personalizar` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R046 | Seu perfil · Personalizar | `/eu/personalizar/[secao]` | tela (web) + código | Analisado completamente | [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R047 | Seu perfil · Homya Plus | `/eu/plus` | tela (web) + código | Parcialmente analisado | [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R048 | Seu perfil · Recompensas | `/eu/recompensas` | tela (web) + código | Parcialmente analisado | [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| R049 | Hoje · Rotina | `/eu/rotina` | código + tela (redireciona) | Analisado completamente | — | Não certificado |
| R050 | Pessoal · Sua semana | `/eu/semana` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R051 | Pessoal · Hábito | `/habito/[id]` | tela (web) + código | Analisado completamente | [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md), [03B](modules/03B-saude-sono-medicamentos.md) | Não certificado |
| R052 | Pessoal · Exercício | `/habito/[id]/[ex]` | tela (web) + código | Analisado completamente | [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md) | Não certificado |
| R053 | Pessoal · Corrida | `/habito/[id]/corrida/[dia]` | tela (web) + código | Parcialmente analisado | [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md) | Não certificado |
| R054 | Pessoal · Livro | `/habito/[id]/livro/[livro]` | tela (web) + código | Analisado completamente | [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md) | Não certificado |
| R055 | Pessoal · Matéria | `/habito/[id]/materia/[sid]` | tela (web) + código | Parcialmente analisado | [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md) | Não certificado |
| R056 | Compras · Histórico | `/historico` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| R057 | Hoje · Editar Hoje | `/hoje/editar` | código + tela (redireciona) | Analisado completamente | — | Não certificado |
| R058 | Compras · Mercado | `/mercado` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| R059 | Hoje · Rotina | `/metas` | código + tela (redireciona) | Analisado completamente | — | Não certificado |
| R060 | Pessoal · Anotação | `/nota/[id]` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R061 | Pessoal · Anotações | `/notas` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| R062 | Dinheiro · Plano do mês | `/plano` | tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| R063 | Hoje · Projeto | `/projeto/[id]` | tela (web) + código | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| R064 | Hoje · Rotina | `/rotina` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R065 | Hoje · Tipo de dia | `/rotina/[tipo]` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| R066 | Hoje · Tarefas | `/tarefas` | tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| R067 | Seu perfil · Seu perfil | `/voce` | tela (web) + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| J001 | EscolherAtalhosDaSecao | `src/components/comum/AtalhosEditaveis.tsx:39` | tela da rota + código | Analisado completamente | — | Não certificado |
| J002 | EscolherAtalhos | `src/components/casa/AtalhosDaCasa.tsx:104` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J003 | EscolherCasa | `src/components/casa/Mais.tsx:82` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J004 | EscolherCompras | `src/components/comum/Personalizar.tsx:48` | tela da rota + código | Analisado completamente | — | Não certificado |
| J005 | EscolherPaleta | `src/components/EscolherPaleta.tsx:10` | tela da rota + código | Analisado completamente | — | Não certificado |
| J006 | EscolherResumo | `src/components/hoje/Resumo.tsx:151` | tela da rota + código | Analisado completamente | — | Não certificado |
| J007 | EscolherRotina | `src/components/rotina/PersonalizarRotina.tsx:29` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J008 | Etapas | `src/components/ui/Etapas.tsx:35` | código (sem toque) | Parcialmente analisado | — | Não certificado |
| J009 | FormDieta | `src/components/eu/FormDieta.tsx:67` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J010 | FormHabito | `src/components/eu/FormHabito.tsx:54` | toque na tela (web) + código | Analisado completamente | [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md), [03B](modules/03B-saude-sono-medicamentos.md) | Não certificado |
| J011 | FormObjetivo | `src/components/dinheiro/Guardar.tsx:324` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J012 | FormTarefaDaMeta | `src/components/tarefas/JanelaTarefa.tsx:125` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| J013 | JanelaAbastecer | `src/components/dinheiro/Carro.tsx:162` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J014 | JanelaBanco | `src/components/dinheiro/Banco.tsx:15` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J015 | JanelaBeneficio | `src/components/eu/Beneficios.tsx:25` | código (sem toque) | Parcialmente analisado | — | Não certificado |
| J016 | JanelaBloco | `src/components/rotina/JanelaBloco.tsx:25` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J017 | JanelaCadastro | `src/components/dinheiro/Carro.tsx:90` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J018 | JanelaCarroFeito | `src/components/dinheiro/Janelas.tsx:1562` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J019 | JanelaCodigo | `src/components/compras/CodigoDeBarras.tsx:16` | código | Bloqueado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J020 | JanelaComodo | `src/components/casa/Janelas.tsx:214` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J021 | JanelaCompromisso | `src/components/tarefas/JanelaCompromisso.tsx:18` | toque na tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| J022 | JanelaConta | `src/components/dinheiro/Janelas.tsx:97` | toque na tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J023 | JanelaConvidarAgora | `src/components/casa/ConvidarAgora.tsx:10` | toque na tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J024 | JanelaDivisao | `src/components/dinheiro/Plano.tsx:65` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J025 | JanelaDoItem | `src/components/eu/Moedas.tsx:19` | código (sem toque) | Parcialmente analisado | — | Não certificado |
| J026 | JanelaEditarCasa | `src/components/casa/EditarCasa.tsx:18` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J027 | JanelaEditarObjetivo | `src/components/dinheiro/Guardar.tsx:250` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J028 | JanelaEditarPerfil | `src/components/eu/Perfil.tsx:136` | código (sem toque) | Parcialmente analisado | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| J029 | JanelaEmCasa | `src/components/compras/EmCasa.tsx:15` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J030 | JanelaEntrada | `src/components/dinheiro/Janelas.tsx:1412` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J031 | JanelaEtapa | `src/components/tarefas/Etapa.tsx:15` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| J032 | JanelaExcluir | `src/components/eu/Conta.tsx:42` | toque na tela (web) + código | Analisado completamente | — | Não certificado |
| J033 | JanelaExcluir | `src/components/ui/Excluir.tsx:49` | código (sem toque) | Parcialmente analisado | — | Não certificado |
| J034 | JanelaFale | `src/components/eu/Ajuda.tsx:175` | toque na tela (web) + código | Analisado completamente | — | Não certificado |
| J035 | JanelaFaxina | `src/components/casa/Janelas.tsx:313` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J036 | JanelaGastos | `src/components/dinheiro/Janelas.tsx:766` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J037 | JanelaGasto | `src/components/dinheiro/Janelas.tsx:978` | toque na tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J038 | JanelaHabito | `src/components/eu/JanelaHabito.tsx:37` | toque na tela (web) + código | Analisado completamente | [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md) | Não certificado |
| J039 | JanelaIdeias | `src/components/eu/JanelaIdeias.tsx:21` | código (sem toque) | Parcialmente analisado | — | Não certificado |
| J040 | JanelaIdeias | `src/components/tarefas/Ideias.tsx:21` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J041 | JanelaInstalar | `src/components/hoje/Instalar.tsx:72` | código | Parcialmente analisado | — | Não certificado |
| J042 | JanelaItem | `src/components/compras/Item.tsx:19` | toque na tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J043 | JanelaItem | `src/components/dinheiro/Carro.tsx:468` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J044 | JanelaKm | `src/components/dinheiro/Carro.tsx:419` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J045 | JanelaLancar | `src/components/dinheiro/Guardar.tsx:242` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J046 | JanelaLimite | `src/components/dinheiro/Plano.tsx:196` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J047 | JanelaMercado | `src/components/compras/Mercado.tsx:23` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J048 | JanelaMeta | `src/components/casa/Janelas.tsx:50` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J049 | JanelaMudarDia | `src/components/rotina/JanelaMudarDia.tsx:25` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J050 | JanelaNota | `src/components/compras/NotaFiscal.tsx:26` | código | Bloqueado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J051 | JanelaNovaLista | `src/components/compras/Outras.tsx:273` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J052 | JanelaNovoBolso | `src/components/dinheiro/Bolso.tsx:143` | toque na tela (web) + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J053 | JanelaObjetivo | `src/components/dinheiro/Guardar.tsx:72` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J054 | JanelaPagar | `src/components/dinheiro/Janelas.tsx:582` | código; toque falhou no roteiro (dados) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J055 | JanelaParte | `src/components/dinheiro/Plano.tsx:167` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J056 | JanelaPix | `src/components/dinheiro/Janelas.tsx:1511` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J057 | JanelaPlanos | `src/components/eu/Planos.tsx:22` | código | Bloqueado | — | Não certificado |
| J058 | JanelaPreco | `src/components/compras/Preco.tsx:22` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J059 | JanelaProjetos | `src/components/tarefas/Projetos.tsx:19` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| J060 | JanelaRegistrar | `src/components/compras/Registrar.tsx:25` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J061 | JanelaRemedio | `src/components/tarefas/JanelaRemedio.tsx:41` | toque na tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [03A](modules/03A-habitos-treino-corrida-estudos-leitura.md), [03B](modules/03B-saude-sono-medicamentos.md) | Não certificado |
| J062 | JanelaRendaDoBolso | `src/components/dinheiro/Bolso.tsx:180` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J063 | JanelaRenda | `src/components/dinheiro/Janelas.tsx:1271` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J064 | JanelaSenha | `src/components/eu/Conta.tsx:89` | código (sem toque) | Parcialmente analisado | — | Não certificado |
| J065 | JanelaSobra | `src/components/dinheiro/Sobra.tsx:33` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J066 | JanelaSuporte | `src/components/eu/Suporte.tsx:13` | código (sem toque) | Parcialmente analisado | — | Não certificado |
| J067 | JanelaTarefa | `src/components/tarefas/JanelaTarefa.tsx:76` | toque na tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md) | Não certificado |
| J068 | JanelaVerba | `src/components/dinheiro/Carro.tsx:325` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md), [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J069 | JanelaVoto | `src/components/casa/Janelas.tsx:144` | toque na tela (web) + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J070 | JanelasDoCriar | `src/components/Criar.tsx:60` | toque na tela (web) + código | Analisado completamente | — | Não certificado |
| J071 | Janela | `src/components/ui/Janela.tsx:25` | código + todas as janelas abertas | Analisado completamente | — | Não certificado |
| J072 | MontarCasa | `src/components/casa/MontarCasa.tsx:31` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J073 | MontarMes | `src/components/dinheiro/MontarMes.tsx:33` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J074 | MontarRotina | `src/components/rotina/MontarRotina.tsx:70` | código (sem toque) | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J075 | PaginaBordas | `src/components/eu/Perfil.tsx:312` | tela da rota + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| J076 | PaginaCompra | `src/components/compras/UmaCompra.tsx:21` | tela da rota + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| J077 | PaginaDaLiga | `src/components/casa/Liga.tsx:30` | tela da rota + código | Parcialmente analisado | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| J078 | PaginaDaNota | `src/components/casa/Notas.tsx:112` | tela da rota + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J079 | PaginaDividirGasto | `src/components/dinheiro/Dividir.tsx:414` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J080 | PaginaDividir | `src/components/dinheiro/Dividir.tsx:115` | código (sem toque) | Parcialmente analisado | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J081 | PaginaDoFilme | `src/components/casa/Filmes.tsx:52` | tela da rota + código | Parcialmente analisado | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J082 | PaginaFilmes | `src/components/casa/Filmes.tsx:42` | tela da rota + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J083 | PaginaMercadoDaCasa | `src/components/compras/MercadoDaCasa.tsx:19` | tela da rota + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md), [01B](modules/01B-cobertura-integridade.md) | Não certificado |
| J084 | PaginaMoradores | `src/components/casa/Moradores.tsx:15` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J085 | PaginaMorador | `src/components/casa/Morador.tsx:23` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J086 | PaginaMural | `src/components/casa/Mural.tsx:52` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J087 | PaginaNaCasa | `src/components/casa/NaCasa.tsx:23` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md) | Não certificado |
| J088 | PaginaNotas | `src/components/casa/Notas.tsx:90` | tela da rota + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md) | Não certificado |
| J089 | PaginaPerfil | `src/components/eu/Perfil.tsx:84` | tela da rota + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| J090 | PaginaPontos | `src/components/casa/Pontos.tsx:54` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| J091 | PaginaProduto | `src/components/compras/Produto.tsx:13` | tela da rota + código | Analisado completamente | [01](modules/01-compras-dieta-dinheiro.md) | Não certificado |
| J092 | PaginaQuemFez | `src/components/casa/QuemFez.tsx:42` | tela da rota + código | Analisado completamente | [02A](modules/02A-tarefas-projetos-agenda-rotina-casa.md), [02B](modules/02B-hoje-rotina-casa.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |
| J093 | PaginaTitulo | `src/components/eu/Perfil.tsx:294` | tela da rota + código | Analisado completamente | [04A](modules/04A-veiculos-filmes-notas-metas-ajustes.md), [04B](modules/04B-gamificacao-personalizacao-conta.md) | Não certificado |

## Como transformar em cobertura real
1. Em checkout isolado, gerar manifestos por git ls-files -- src/app src/components src/dados __tests__ testes-web e migrations (backend correto identificado). Registrar SHA, layouts, aliases, rotas dinâmicas, navegação condicional, todos modais e formulários aninhados, CRUD e controles por plano/role. Confrontar cada linha; acrescentar novos IDs estáveis sem reutilizar antigos; marcar aliases/remoções com justificativa.
2. Para cada elemento, enumerar estados aplicáveis: vazio, carregando, erro, offline, lento, dados extensos/antigos, permissões, Free/Plus, sessão/conta/casa, texto ampliado, teclado, gestos, editar/excluir/undo, tema e integrações. N/A justificado por estado. Não marcar página inteira a partir de screenshot do topo.
3. Evidência por método e estado: inspeção de código (arquivo/linhas), visual web (captura topo/fim), interação web (passos/resultados), iOS (build, dispositivo, OS e captura), banco isolado (seed e assert). Estados: não iniciado, parcial, passou, falhou, bloqueado, N/A. Cada falha liga a IA/F ou novo registro. Manter cobertura secundária separada.
4. Começar lacunas conhecidas: R006/R008/R010/R021/R025/R039/R047/R048/R052–055/R063, formulários compras, dieta, finanças, rotina, projeto, remédio, casa, autenticação, conta e assinatura. Janelas bloqueadas pela auditoria Claude não presumir resolvidas. Rastrear todas as restantes, inclusive elementos que só receberam código.
5. Só calcular percentuais por método a partir do manifesto reconciliado e denominador de estados aplicáveis; só certificar um item quando todos os estados e métodos exigidos passam ou N/A justificado. Falta de acesso não é aprovação. 
## Checklist para executor
Registrar revisão de base e build; executar suíte e scripts reais do package.json; executar testes de regressão T01–T15; simular falha de conexão e backend, contas A/B/C e dependente; validar iOS via TestFlight/simulador quando disponível, StoreKit/RevenueCat sandbox e RLS em staging descartável, sem dados reais. Produzir COVERAGE-RESULTS.md + evidências redigidas. Não executar alteração em produção nem gerar compra real. 
