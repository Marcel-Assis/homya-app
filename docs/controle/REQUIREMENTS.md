# REQUIREMENTS — matriz de rastreabilidade do pedido de 24/11/2026

Pedido: "Homya — transferência de conhecimento, documentação viva, arquitetura e otimização para desenvolvimento assistido por IA" (Gus, 24/11/2026 16:58Z, 26 seções).
Branch: `docs/product-knowledge-architecture`. Base: `main` em `35ebd247863ca21dfb2acd26e37479aede6a43ea`.

Estados: `não iniciado` · `em andamento` · `parcial` · `concluído` (com evidência) · `bloqueado` · `N/A` (com justificativa).
"Concluído" exige a evidência da coluna, não só a existência de um arquivo. A revisão final de cada linha está na seção "Revisão final" no fim.

| ID | Seção | Requisito atômico | Etapa | Critério de conclusão | Estado | Evidência / arquivos | Pendência |
|---|---|---|---|---|---|---|---|
| R01.1 | 1 | Tratar o Homya como projeto autodescritivo: uma IA nova localiza qualquer funcionalidade sem ler o repositório todo | C,D | Teste de reconhecimento (seção 24) acha arquivo/símbolo certo sem ler arquivos inteiros | concluído | testes-reconhecimento.md: 12/12 casos acham funcionalidade e símbolo com linhas | — |
| R01.2 | 1 | Registrar a divisão de papéis (Claude implementa, ChatGPT estratégia e revisão, GitHub fonte compartilhada) | E | Papéis escritos em AGENTS.md/HOMYA.md | concluído | AGENTS.md e HOMYA.md, seção Papéis | — |
| R02.1 | 2 | Documentar a visão: organização integrada da vida pessoal e doméstica, substituir apps e planilhas aos poucos | C | docs/product/visao.md com a visão e sem reduzir a "casa" | concluído | docs/product/visao.md | — |
| R02.2 | 2 | Listar os domínios (finanças, tarefas, projetos, hábitos, rotina, agenda, compras, alimentação, musculação, corrida, saúde, estudos, leitura, veículos, entretenimento, anotações, metas, casa) | C | Cada domínio tem módulo no catálogo ou é marcado como ausente/planejado | concluído | visao.md, tabela de domínios (Metas: saiu em 13/11) | — |
| R02.3 | 2 | Registrar os princípios: profundidade por módulo, integração entre módulos, personalização sem perder capacidade | C | Princípios em visao.md e HOMYA.md | concluído | visao.md e HOMYA.md, Princípios | — |
| R03.1 | 3 | Ler as 5 branches citadas (docs/independent-audit, audit/independent-validation, fix/ia-001-compras-sem-preco, audit/operacao-ci-cd, claude/project-thread-jxnte6) | A | Cada branch com commit lido registrado em PROGRESS e fontes.md | concluído | docs/evolution/fontes.md (7 branches com commit) | — |
| R03.2 | 3 | Ler MASTER-SPEC, FINAL-REPORT, FINDINGS, COVERAGE, ROADMAP, PRE-LAUNCH, PROGRESS, VALIDATION-RESULTS, CODEX-HANDOFF, CODEX-REVIEW e os relatórios por módulo, integrações, UX, monetização | A | Lista de arquivos processados em docs/evolution/fontes.md | concluído | fontes.md + rastreabilidade/ (40 arquivos) | — |
| R03.3 | 3 | Ler resultados do Codex (testes, regressões, refutações, evidências, backend, CI/CD) | A | VALIDATION-RUN, FINDING-RESULTS, COVERAGE-RESULTS, RELEASE-GATES, BACKEND-R0-R1, OPERACAO-CI-CD listados e usados | concluído | rastreabilidade/ (VALIDATION-RUN, FINDING-RESULTS, BACKEND-R0-R1, OPERACAO-CI-CD…); campo validacao_codex | — |
| R03.4 | 3 | Não repetir auditorias: reaproveitar os 106 IA, 44 F e 15 frentes | A | Problemas conhecidos referenciam IDs existentes, sem nova auditoria | concluído | catalogos/problemas.yaml: 150 IDs existentes, nenhuma auditoria nova | — |
| R03.5 | 3 | Identificar o commit atual da main | A | SHA registrado em PROGRESS e HOMYA.md | concluído | 35ebd24 em PROGRESS, HOMYA.md e verificado_em | — |
| R03.6 | 3 | Confrontar o histórico das auditorias com o código atual e registrar divergências | A,B | docs/product/problemas-conhecidos.md com estado por ID na main atual | concluído | problemas-conhecidos.md (estado_na_main); arquivos citados existem (docs:check) | — |
| R03.7 | 3 | Tratar IA-065 como refutado | A | IA-065 marcado refutado em problemas-conhecidos e em evolution | concluído | IA-065 refutado em problemas.yaml e EVO-IA-065 | — |
| R03.8 | 3 | Verificar o estado de IA-001/F-001 na branch fix/ia-001-compras-sem-preco sem refazer | A | Estado (commit, PR, merge) registrado | concluído | IA-001/F-001: b62ad8a na branch, sem PR e sem merge | — |
| R03.9 | 3 | Diferenciar decisões aprovadas, recomendações, hipóteses, experimentos e implementado | A,C | Registro de decisões com campo de origem/estado; evolução com estados | concluído | decisoes.yaml (estado, quem), oportunidades (origem, estado, aprovacao) | — |
| R04.1 | 4 | Criar docs/product/ modular (Markdown semântico, YAML/JSON estruturado) | C | Árvore docs/product com índice | concluído | docs/product/README.md | — |
| R04.2 | 4 | Criar HOMYA.md central e conciso | C | HOMYA.md na raiz com visão, princípios, módulos, arquitetura e links | concluído | HOMYA.md | — |
| R04.3 | 4 | Cobrir os 21 temas mínimos (visão, funcionalidades, integrações, personalizações, navegação, regras, jornadas, permissões, monetização, notificações, gamificação, arquitetura, banco, design system, acessibilidade, plataformas, decisões, problemas, testes, histórico, roadmap) | C | Cada tema com arquivo próprio ligado no índice | concluído | docs/product/README.md: os 21 temas com arquivo | — |
| R04.4 | 4 | Separar estado atual, resultados de auditorias e planejamento futuro | C | docs/product (atual), docs/audit + independent (auditorias, referências), docs/evolution (futuro) | concluído | README de docs/product, seção Separação | — |
| R05.1 | 5 | Inventário recursivo de páginas, subpáginas, abas, formulários, janelas, modais, componentes, menus, ações, configurações, filtros, estados e fluxos | B | Inventário gerado do código (rotas, janelas, componentes) e cada item classificado em COVERAGE.json | parcial | inventario.md + COVERAGE.json (rotas, janelas, arquivos); estados e fluxos de cada tela não inventariados um a um (GAPS D3) | ver GAPS |
| R05.2 | 5 | ID permanente por funcionalidade e referências verificáveis (arquivo + símbolo) | C | docs:check valida IDs únicos e arquivos/símbolos existentes | concluído | docs:check (IDs únicos, arquivos e símbolos existem) | — |
| R05.3 | 5 | Campos por funcionalidade (finalidade, local, caminho, arquivos, símbolos, dados, regras, cálculos, validações, exceções, estados, CRUD, offline, sync, personalização, integrações, dependências, permissões, escopo, plano, limites, plataforma, testes, problemas, auditorias, estado, evidência/versão) | C | Esquema do catálogo com esses campos; campos não aplicáveis omitidos ou explicitados | parcial | esquema em funcionalidades.md; campos finos (exceções, CRUD, offline) só em parte (GAPS D1) | ver GAPS |
| R05.4 | 5 | Estado de implementação separado do estado de validação | C | Campos `estado` e `validacao` distintos | concluído | campos estado × validacao | — |
| R05.5 | 5 | Não registrar propostas como disponíveis | C | Propostas só em docs/evolution | concluído | propostas só em docs/evolution e estado planejada | — |
| R05.6 | 5 | Sem limite arbitrário de quantidade | C | Contagem final no relatório; itens do inventário sem entrada justificados | concluído | 154 funcionalidades, sem corte | — |
| R06.1 | 6 | Catálogo individual de personalizações (temas, paletas, aparência, acessibilidade, telas, atalhos, ordem, visibilidade, cartões, indicadores, filtros, categorias, metas, horários, recorrências, escalas, notificações, hábitos, gamificação, privacidade, compartilhamento, por módulo) | C | catalogos/personalizacoes.yaml com cada opção | concluído | catalogos/personalizacoes.yaml (28) | — |
| R06.2 | 6 | Por personalização: ID, local, opções, padrão, armazenamento, escopo, efeito na UI e nas regras, dependências, plano, plataforma, reset e entre aparelhos | C | Campos presentes e validados por docs:check | concluído | personalizacoes.yaml: padrão, guardado, escopo, efeito, plano, reset, entre aparelhos | — |
| R07.1 | 7 | Catálogo de integrações expandindo as 32 relações da auditoria | C | catalogos/integracoes.yaml com as 32 mapeadas (INT ↔ relação original) | concluído | integracoes.yaml I01–I32 com ID original | — |
| R07.2 | 7 | Investigar vínculos não evidentes | C | Integrações achadas no código além das 32, com arquivo/função | concluído | I33–I43 achadas no código | — |
| R07.3 | 7 | Campos por integração (origem, destino, direção, gatilho, condições, dados, transformações, chaves, regras, efeitos, permissões, escopo, falhas, offline, sync, duplicidade, editar, excluir, desfazer, dependências, arquivos, testes, riscos) | C | Esquema validado | parcial | esquema completo; campos finos preenchidos só onde o código foi lido (GAPS D2) | ver GAPS |
| R07.4 | 7 | Diferenciar existentes, parciais e propostas | C | Campo estado; propostas em evolution | concluído | estado existente/proposta | — |
| R07.5 | 7 | Permitir que uma IA descubra o que é afetado antes de mudar um módulo | D | `npm run impact` devolve integrações e dependências | concluído | npm run impact (testado) | — |
| R07.6 | 7 | Representação navegável dos relacionamentos entre módulos | C | Diagrama Mermaid gerado + tabela módulo × módulo | concluído | mapa-modulos.md (Mermaid + matriz) | — |
| R08.1 | 8 | Medir tamanho, responsabilidades, coesão, acoplamento, dependências e ciclos | F | diagnostico.md com números do índice | concluído | arquitetura/diagnostico.md | — |
| R08.2 | 8 | Medir complexidade, duplicação e código potencialmente morto | F | Métricas por função e lista de exports sem uso | concluído | diagnostico.md: complexidade, duplicação, 56 exports sem uso; scripts/contexto/diagnostico.js | — |
| R08.3 | 8 | Identificar concentração de regras, componentes amplos, funções complexas, arquivos com responsabilidades misturadas, hooks/contextos amplos | F | Seção por categoria com exemplos citando arquivo:linha | concluído | diagnostico.md, Concentração e Regras fora do lugar | — |
| R08.4 | 8 | Consultas e carregamento desnecessário; dificuldade de localizar; efeitos indiretos; frontend×backend; organização dos testes | F | Seções correspondentes | concluído | diagnostico.md, Consultas, Dificuldade de localizar, Testes | — |
| R08.5 | 8 | Analisar os 9 arquivos citados (Registrar, FormHabito, FormDieta, JanelaTarefa, dinheiro/Janelas, casa/Janelas, dados/dinheiro, dados.tsx, dieta.ts) | F | Ficha de cada um com responsabilidades reais | concluído | diagnostico.md, os 9 arquivos | — |
| R08.6 | 8 | Casos em que corrigir algo local exige ler muito código não relacionado | F | Lista de casos com medida (linhas) | concluído | diagnostico.md, Casos medidos | — |
| R08.7 | 8 | Não condenar arquivo só por tamanho | F | Critério explícito na metodologia | concluído | diagnostico.md, Critério | — |
| R09.1 | 9 | Avaliar arquitetura por funcionalidades (monólito modular) preservando Expo Router | F | plano-modularizacao.md | concluído | arquitetura/plano-modularizacao.md | — |
| R09.2 | 9 | Separar navegação, módulos, compartilhados, infraestrutura, auth, sync, persistência, design system, contratos | F | Mapa de camadas proposto | concluído | plano, Camadas propostas | — |
| R09.3 | 9 | Alternativas conservadora, evolutiva e abrangente com prós, contras, riscos, dependências e critério | F | Três alternativas comparadas | concluído | plano, Três alternativas | — |
| R09.4 | 9 | Plano incremental compatível com o roadmap de estabilização (R0–R14) | F | Passos ligados aos pacotes R | concluído | plano, M0–M7 ligados a R0–R14 | — |
| R09.5 | 9 | Não executar a reestruturação; sem microsserviços nem fragmentação | F | Nenhum código funcional movido no PR | concluído | nenhum arquivo de src/ mudou (git diff) | — |
| R10.1 | 10 | Indexador local com AST do TypeScript, imports, símbolos, referências e grafo | D | scripts/contexto/indexar.js gera índices | concluído | scripts/contexto/indexar.js + lib/analisar.js | — |
| R10.2 | 10 | Localizar funcionalidades, páginas, componentes, funções, classes, hooks, tipos, constantes, regras, testes, rotas, tabelas, RPCs, Edge Functions, integrações e dependências | D | Consultas de teste para cada tipo | concluído | consultas por funcionalidade, rota, tabela, função do banco, símbolo, tipo, constante, teste, problema (testadas) | — |
| R10.3 | 10 | Gerar CODE-MAP, DEPENDENCIES, TEST-MAP e FEATURE-MAP | D | Arquivos em docs/index/ | concluído | docs/index/CODE-MAP, DEPENDENCIES, TEST-MAP, FEATURE-MAP (+ CALLERS, ROUTES, DB-MAP, UI-TEXT) | — |
| R10.4 | 10 | Comandos npm run context, impact e docs:check | D | Scripts no package.json, testados | concluído | package.json; __tests__/contexto.test.ts | — |
| R10.5 | 10 | Controle de profundidade, número de resultados e expansão | D | Opções --profundidade/--limite/--codigo documentadas e testadas | concluído | --profundidade, --limite, --codigo | — |
| R10.6 | 10 | Ligar IDs da documentação aos símbolos reais | D | Catálogos com `simbolos`; docs:check confere | concluído | simbolos nos catálogos; docs:check | — |
| R10.7 | 10 | Diferenciar dependência estática, documentada e dinâmica | D | Saída marca a origem de cada relação | concluído | saída rotula estática, documentada e por texto | — |
| R10.8 | 10 | Sem APIs pagas, embeddings ou serviços externos | D | Só node + typescript + yaml locais | concluído | só typescript + yaml locais | — |
| R10.9 | 10 | O índice não pode virar outra fonte excessiva de contexto | D | Saída padrão limitada; medição em medicao-contexto.md | concluído | medicao-contexto.md: saída 4–15 mil caracteres | — |
| R11.1 | 11 | Revisar AGENTS.md, CLAUDE.md e LEIA-ME.md: duplicado, desatualizado, contraditório, específico demais | E | Relatório de revisão das instruções | concluído | docs/controle/revisao-instrucoes.md | — |
| R11.2 | 11 | Reduzir o contexto global obrigatório ao mínimo seguro | E | Tamanho antes/depois medido | concluído | 34.249 → ~7,7 mil bytes carregados sempre | — |
| R11.3 | 11 | Preservar regras de segurança, dados, testes, acessibilidade, compatibilidade e publicação | E | Tabela de regras preservadas e para onde foram | concluído | revisao-instrucoes.md: as 59 regras e o destino; 58 verbatim | — |
| R11.4 | 11 | Mover o específico para docs modulares sob demanda | E | Regras de módulo nos docs de módulo | concluído | padroes/interface.md e notas de 11 módulos | — |
| R11.5 | 11 | Fonte canônica única compartilhada entre IAs (sem cópias entre AGENTS e CLAUDE) | E | AGENTS.md canônico; CLAUDE.md importa | concluído | CLAUDE.md = @AGENTS.md | — |
| R11.6 | 11 | Avaliar instruções locais por módulo sem carregar contexto demais | E | Decisão registrada | concluído | revisao-instrucoes.md: avaliado, não adotado, com motivo | — |
| R11.7 | 11 | Decisões históricas como decisões com justificativa e condição de revisão, não proibições | E | Registro de decisões (ADR/decisoes.yaml) | concluído | decisoes.yaml (revisar_quando) e ADRs | — |
| R11.8 | 11 | Protocolo de reconhecimento inicial para qualquer IA | E | docs/product/protocolo-ia.md | concluído | protocolo-ia.md, Reconhecimento inicial | — |
| R12.1 | 12 | Protocolo de investigação direcionada com os 12 passos | E | protocolo-ia.md com os 12 passos | concluído | protocolo-ia.md, 12 passos | — |
| R12.2 | 12 | Preferir busca por símbolo, referência, mensagem, caminho e linhas antes de abrir arquivo inteiro | E | Comandos e exemplos no protocolo | concluído | protocolo-ia.md, comandos e exemplos | — |
| R12.3 | 12 | Sem orçamento rígido de contexto; não sacrificar dependências, segurança, regras ou testes | E | Texto explícito no protocolo | concluído | protocolo-ia.md, princípio | — |
| R13.1 | 13 | Verificar a situação atual do backend com acessos existentes, só metadados | B | banco.md com fonte e data da consulta | concluído | banco.md (metadados de 24/11, SQL em banco/README.md) | — |
| R13.2 | 13 | Documentar schema, tabelas, colunas, relações, índices, restrições, funções, RPCs, triggers, RLS, Storage, Edge Functions, Auth, assinaturas, notificações, workers, deploy, variáveis, ambientes de teste | C | infraestrutura.md + banco.md (+ banco gerado dos tipos) | concluído | banco.md + infraestrutura.md | — |
| R13.3 | 13 | Reconciliar as 8 tabelas e 13 funções do relatório R0/R1 | B | Tabela de reconciliação | concluído | banco.md, Reconciliação (8 tabelas, 13 funções, 5 colunas existem) | — |
| R13.4 | 13 | Não copiar dados pessoais, credenciais ou segredos | todas | Revisão de segredos antes do push | concluído | só metadados; varredura de segredos antes do PR (FINAL-REPORT) | — |
| R13.5 | 13 | Não presumir histórico = produção | B | Divergências registradas | concluído | banco.md, Divergências | — |
| R13.6 | 13 | Propor centralizar o backend no homya-app e ambientes descartáveis | F | Proposta em infraestrutura.md | concluído | infraestrutura.md + ADR 0003 | — |
| R13.7 | 13 | Divergências código × tipos × migrações × serviços | B | Seção de divergências | concluído | banco.md, Divergências; GAPS G1–G3 | — |
| R13.8 | 13 | Responsabilidades e limites de GitHub, Supabase, Cloudflare, RevenueCat e outros | C | Tabela de serviços | concluído | infraestrutura.md, Quem faz o quê | — |
| R13.9 | 13 | Nenhuma migração ou mudança em produção | todas | Só leitura de metadados registrada | concluído | só SELECT de catálogo do Postgres | — |
| R14.1 | 14 | Protocolo: toda mudança funcional atualiza a documentação no mesmo PR | E | manutencao.md + AGENTS.md + modelo de PR | concluído | manutencao.md + AGENTS.md passo 5 | — |
| R14.2 | 14 | Gerar automaticamente o estrutural; o semântico fica com quem implementa | D,E | npm run index + docs:check | concluído | docs:gerar, index; catálogos à mão | — |
| R14.3 | 14 | IDs estáveis em movimentações e renomeações | E | Regra + campo `antes` (nomes anteriores) | concluído | manutencao.md, IDs estáveis (nome antigo em aliases) | — |
| R14.4 | 14 | Uma fonte por informação | E | Mapa de fontes canônicas em manutencao.md | concluído | manutencao.md, Uma fonte por informação | — |
| R14.5 | 14 | Registro de decisões com contexto, alternativas, decisão, consequências, revisão | C | docs/product/decisoes/ | concluído | docs/product/decisoes/ (4 ADRs) + decisoes.yaml | — |
| R14.6 | 14 | Histórico de alterações legível | C | historico.md | concluído | historico.md | — |
| R15.1 | 15 | Validar IDs duplicados, referências inválidas, arquivos e símbolos inexistentes | G | docs:check com testes | concluído | checar-docs.js + teste | — |
| R15.2 | 15 | Integrações com funcionalidades não catalogadas; rotas sem documento; componentes relevantes não mapeados | G | docs:check com testes | concluído | checar-docs.js: rota sem funcionalidade, arquivo sem módulo, funcionalidade sem código | — |
| R15.3 | 15 | Índice desatualizado, catálogo inválido, ciclos, violação de fronteiras | G | docs:check com testes | parcial | índice velho, catálogo inválido e ciclos no docs:check; fronteiras só no diagnostico.js (regra de fronteira proposta no M0) | ver GAPS |
| R15.4 | 15 | Separar verificação objetiva de semântica | G | Níveis erro/aviso e lista do que é revisão humana | concluído | erros × avisos; manutencao.md lista o que é revisão humana | — |
| R15.5 | 15 | Avaliar GitHub Actions sem rigidez excessiva | G | Passo no workflow, documentado | concluído | passo docs:check --sem-avisos no testes.yml | — |
| R16.1 | 16 | Metodologia para medir economia de contexto antes × depois | G | medicao-contexto.md | concluído | medicao-contexto.md, Método | — |
| R16.2 | 16 | Exemplos: calorias, água, finalizar compra, notificações, sincronização, integração multi-módulo | G | 6 casos medidos | concluído | 6 casos + 3 problemas | — |
| R16.3 | 16 | Medir arquivos, linhas/caracteres, buscas, tempo, relevância, qualidade, testes, regressões | G | Tabela com medidas reais e estimativas separadas | parcial | arquivos, linhas, caracteres, tempo de execução e acertos medidos; tempo de tarefa, qualidade e regressões não (GAPS D7) | ver GAPS |
| R16.4 | 16 | Não inventar percentuais; separar medido de estimado | G | Rótulos explícitos | concluído | medido × estimado rotulados | — |
| R17.1 | 17 | Executar etapas A–H em ordem, autonomamente | todas | PROGRESS com cada etapa | concluído | PROGRESS.md (A–H) | — |
| R17.2 | 17 | Registrar bloqueios e seguir | todas | GAPS.md | concluído | GAPS.md | — |
| R17.3 | 17 | Arquivo de progresso persistente para retomar | todas | PROGRESS.md no GitHub | concluído | PROGRESS.md | — |
| R18.1 | 18 | Revisão adversarial dos 13 pontos (omissões, superficialidade, integração ignorada, estados, proposta×atual, regra histórica, referência errada, dependência mal lida, leitura excessiva, índice caro, complexidade, duplicação, manutenção manual) | H | revisao-adversarial.md com cada ponto | concluído | revisao-adversarial.md (13 pontos) | — |
| R18.2 | 18 | Corrigir as inconsistências achadas dentro do escopo | H | Commits de correção listados | concluído | commits 58ab028 e 67718cd | — |
| R19.1 | 19 | Respeitar os limites: sem refatoração, regra de negócio, remoção, identidade visual, monetização, comportamento, banco, dados, infraestrutura, merge, deploy, lojas | todas | Diff só em docs/, scripts/contexto, instruções, package.json (scripts/devDep), workflow de CI | concluído | revisao-adversarial.md, Escopo | — |
| R19.2 | 19 | Trabalhar na branch docs/product-knowledge-architecture | todas | Branch publicada | concluído | branch publicada | — |
| R19.3 | 19 | Preservar relatórios anteriores e evidências | todas | docs/audit intacto; branches de auditoria não alteradas | concluído | docs/audit sem diff contra a main | — |
| R20.1 | 20 | Entregar os 20 itens da lista (base, HOMYA, catálogos, inventário, docs técnicos/negócio, mapas, ferramentas, scripts, AGENTS/CLAUDE, protocolo, diagnóstico, plano, metodologia, manutenção, matriz de cobertura, relatório final) | H | Checklist de entregáveis no FINAL-REPORT | concluído | FINAL-REPORT.md, entregáveis | — |
| R20.2 | 20 | Relatório final com contagens verificadas × pendentes, testes, limitações, decisões, próximos passos | H | docs/controle/FINAL-REPORT.md | concluído | FINAL-REPORT.md | — |
| R20.3 | 20 | Não declarar cobertura integral sem evidência | H | Revisão do texto final | concluído | FINAL-REPORT.md, Limites | — |
| R21.1 | 21 | Decompor o pedido em requisitos atômicos com ID antes de executar | A | Este arquivo (commit inicial) | concluído | este arquivo | — |
| R21.2 | 21 | Criar REQUIREMENTS, EXECUTION-PLAN, PROGRESS, COVERAGE.json, GAPS | A | docs/controle/ | concluído | docs/controle/ | — |
| R21.3 | 21 | Campos por requisito (ID, descrição, etapa, critério, estado, evidência, arquivos, dependências, verificações, pendências) | A | Colunas desta tabela + seção de revisão | concluído | colunas desta tabela | — |
| R21.4 | 21 | Comparar periodicamente o inventário automático com os catálogos | G | docs:check cobertura + COVERAGE.json | concluído | docs:gerar refaz COVERAGE.json | — |
| R21.5 | 21 | Todo elemento identificado classificado com referência documental ou justificativa | G | COVERAGE.json sem item "sem classificação" | concluído | COVERAGE.json: 0 sem classificação | — |
| R21.6 | 21 | Profundidade proporcional à relevância | C | Critério em manutencao.md | concluído | manutencao.md, Profundidade proporcional | — |
| R21.7 | 21 | Sem amostragem no lugar de cobertura; amostra declarada | G | Rótulo de alcance nas avaliações qualitativas | concluído | amostras declaradas (revisao-adversarial #2, revisao-cobertura) | — |
| R22.1 | 22 | Checkpoints no GitHub antes de transições (concluídos, parciais, próximos, decisões, evidências, arquivos, questões) | todas | Commits de checkpoint + PROGRESS | concluído | commits d5aad7e, 996d73b, 8734338, 119da79, 63272ec, 2431334, 58ab028, 67718cd + PROGRESS | — |
| R22.2 | 22 | Ao retomar, consultar a matriz e o último checkpoint | todas | Instrução no topo do PROGRESS | concluído | topo do PROGRESS | — |
| R23.1 | 23 | Indexar funções (exportadas e internas), componentes, hooks, métodos, tipos, constantes, linhas, imports, chamadores, dependências, RPCs, tabelas, testes, mensagens de erro, IDs de funcionalidade, achados | D | CODE-MAP com esses campos | concluído | CODE-MAP (símbolos, linhas, cx, tabelas, rpcs, membros dos hooks), CALLERS, UI-TEXT | — |
| R23.2 | 23 | Busca por nome técnico e por termo da interface, sinônimos e nomes antigos | D | vocabulario.yaml + testes de consulta | concluído | aliases e termos (desvio do vocabulario.yaml explicado em GAPS D6) | — |
| R23.3 | 23 | Recuperação progressiva: metadados primeiro, trecho e dependências sob pedido | D | Opções do comando | concluído | profundidade 0/1/2 e --codigo | — |
| R23.4 | 23 | Evitar arquivos inteiros quando um símbolo ou intervalo basta | D | --codigo imprime só o intervalo do símbolo | concluído | --codigo imprime só o intervalo | — |
| R23.5 | 23 | Consultas de exemplo ("registro de água", "custo mensal da dieta", "erro ao finalizar compra", "alteração de pagamento", "IA-079") | D,G | Saídas registradas | concluído | testes em __tests__/contexto.test.ts e testes-reconhecimento.md | — |
| R23.6 | 23 | Informar ambiguidade, resultado incompleto e limites da análise estática | D | Avisos na saída | concluído | avisos de ambiguidade e limites na saída | — |
| R24.1 | 24 | Testes práticos com funcionalidades simples, complexas e integradas de vários módulos | G | testes-reconhecimento.md | concluído | testes-reconhecimento.md | — |
| R24.2 | 24 | Avaliar se acha funcionalidade, interface, regra, símbolo, dependências, integrações e testes | G | Tabela por caso | concluído | testes-reconhecimento.md, Avaliação por critério | — |
| R24.3 | 24 | Comparar investigação tradicional × novo sistema | G | Medidas lado a lado | concluído | medicao-contexto.md | — |
| R24.4 | 24 | Usar problemas já reproduzidos (IA-001, IA-079, IA-009…) como casos de referência | G | Casos incluídos | concluído | IA-001, IA-079, IA-009 | — |
| R24.5 | 24 | Registrar volume, arquivos, precisão, omissões e tempo; tokens só se medidos | G | Colunas na tabela | concluído | tokens só como estimativa rotulada | — |
| R25.1 | 25 | Revisão final da matriz antes de encerrar | H | Seção "Revisão final" preenchida | concluído | seção Revisão final | — |
| R25.2 | 25 | Apresentar totais (requisitos, concluídos, parciais, bloqueados, N/A), justificativas, evidências, cobertura, testes, limites | H | FINAL-REPORT + mensagem ao Gus | concluído | FINAL-REPORT.md | — |
| R25.3 | 25 | Sem "cobertura completa" com lacunas; plano de retomada preciso | H | GAPS + PROGRESS | concluído | GAPS + PROGRESS | — |
| R26.1 | 26 | Base de evolução em docs/evolution/ | C | Árvore criada | concluído | docs/evolution/ | — |
| R26.2 | 26 | Recuperar todas as propostas das auditorias (ChatGPT, Claude, Codex), inclusive as sem ID | C | Oportunidades com fonte branch/arquivo/seção | concluído | 523 oportunidades de 40 fontes | — |
| R26.3 | 26 | Cobrir os 30 temas listados (aprimorar, aprofundar, novas, simplificar, concorrentes, planilhas, integrações, automações, personalização, navegação, interfaces, design system, acessibilidade, Nielsen, leis de UX, Gestalt, psicologia, gamificação, ativação, retenção, monetização, planos, preços, conversão, aquisição, import/export, arquitetura, segurança, experimentos) | C | Campo `tema`; contagem por tema | concluído | revisao-cobertura.md: os 30 temas | — |
| R26.4 | 26 | Campos por oportunidade (ID, módulo, descrição, problema, fonte, concorrentes, justificativa, benefício, retenção/monetização, dependências, integrações, riscos, esforço, prioridade, aceitação, evidências, validação, estado) | C | Esquema validado | concluído | esquema em docs/evolution/README.md; faltas em a_definir | — |
| R26.5 | 26 | Estados (em análise, aguardando validação, aprovada, planejada, em implementação, implementada, rejeitada, adiada, substituída); nada aprovado só por ter sido sugerido | C | Estados atribuídos com origem | concluído | estados; aprovacao "nenhuma" por padrão | — |
| R26.6 | 26 | Preservar propostas divergentes com prós e contras | C | Campo `alternativas` | concluído | 11 com alternativas | — |
| R26.7 | 26 | Matriz de rastreabilidade fonte → oportunidade | C | docs/evolution/rastreabilidade.md | concluído | rastreabilidade/ (2.268 trechos) | — |
| R26.8 | 26 | Deduplicar sem perder referências | C | Campo `fontes` múltiplo | concluído | 150 com várias fontes | — |
| R26.9 | 26 | Ligar cada oportunidade a funcionalidades, personalizações, integrações, arquivos, símbolos e testes | C | Campos de ligação validados | parcial | 284 ligadas a problema, arquivo, integração ou relacionadas; 239 só pelo módulo (GAPS D4) | ver GAPS |
| R26.10 | 26 | Integrar evolução à recuperação de contexto (ex.: Dieta em 10 blocos) | D | `npm run context -- dieta` mostra os 10 blocos | concluído | npm run context -- dieta: blocos 1–10 | — |
| R26.11 | 26 | Não implementar propostas; ausência no roadmap não exclui | todas | Nenhuma mudança funcional | concluído | nenhuma mudança funcional | — |
| R26.12 | 26 | Revisão de cobertura da curadoria (todas as fontes processadas e rastreáveis) | H | docs/evolution/revisao-cobertura.md | concluído | revisao-cobertura.md | — |

## Revisão final (24/11/2026)
Conferida linha a linha contra os arquivos citados na coluna de evidência, depois do `docs:check` sem erros e dos testes das ferramentas.
Totais: **134 requisitos**: 128 concluídos, 6 parciais, 0 bloqueados, 0 N/A. Os parciais e o motivo estão em [GAPS.md](GAPS.md).

