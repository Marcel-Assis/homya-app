# Estratégia de testes por impacto

## Regra para qualquer agente

A seleção é automática e conservadora. Nunca diminuir o conjunto para conseguir verde, usar --passWithNoTests como evidência, desabilitar teste, alterar fixture para esconder falha ou aprovar merge com resultado de SHA anterior. Não executar contra produção. Em caso de dúvida, ampliar cobertura. Este documento é o detalhamento da regra global em AGENTS.md.

## Comandos e quando usar

| Comando | Finalidade / quando usar | Limite |
|---|---|---|
| npm run ci:plan | Antes de verificar: classifica o diff local contra a base e o trabalho não commitado; mostra modo, motivos, caminhos críticos e indicadores banco/docs/curadoria | Não executa teste; indicação de risco não é cobertura |
| npm run verificar | Rodada local normal: plano, tipos integrais para código, lint e Jest relacionados ou suíte completa, docs:check | Não valida toda a web ou banco; seleção vazia recorre à suíte completa |
| npm run lab:check | Validação de lote: usa a mesma seleção conservadora, base do PR no CI ou origin/homya-2/desenvolvimento local; sem build | Não é gate de publicação; nenhum diff significa nenhuma execução |
| npm run lab:release | Valida diff contra origin/main por padrão, amplia para todas as suítes Lab quando isolado, fallback integral nos demais casos, export web descartável e smoke | Não publica; exige Playwright/Chromium e gates de banco/CI aplicáveis; atualmente usa todas as telas e rolagem, pois ainda não há rota Lab homologada |
| npm run verificar -- --tudo | Regressão local ampliada: tipos, lint, Jest e docs:check | Não substitui os workflows de build/browser/banco |
| npm run test:catalog | Descobre suítes Jest e lista casos declarados, fontes estáticas, módulos, caminho e linha | Títulos não certificam semântica; casos parametrizados podem gerar várias execuções |
| npm run test:catalog -- fila | Consulta direcionada por termo, arquivo, título, módulo ou descrição semântica (quando usar, asserções e limites) | Consulta, não execução; conferir estado da revisão |
| npm run test:catalog -- --conferir-revisao | Falha se houver suíte sem revisão, revisão órfã ou hash de fonte divergente | Não executa os testes |
| npm run test:catalog -- --autoteste | Exercita parser, hash, estados, casos negativos e leitura dos lotes reais | Não testa o app |
| npm run test:catalog -- --relatorio /tmp/relatorio-jest.json | Compara as contagens descritas por suíte com relatório gerado por jest --ci --json --outputFile | Relatório parcial é sinalizado; combinar com --conferir-revisao para exigir completude e nenhuma divergência |
| npm run test:catalog -- --modulo carro | Lista suítes relacionadas estaticamente ao ID oficial | Não cobre todos os efeitos indiretos |
| npm run test:module -- carro | Executa as suítes relacionadas ao módulo identificado | Adicional à verificação automática; módulo desconhecido ou seleção vazia é erro |
| npm run test:full | Todos os testes Jest | Não roda build, navegador, banco ou importação |
| npm run test:docs | Docs:check, documentos gerados e testes Jest das ferramentas de contexto | Importação Python e curadoria continuam verificações separadas |
| npm run test:ci | Testes rápidos do classificador de impacto (Node nativo) | Não testa a aplicação |
| npm run banco:testar | pgTAP local no Supabase descartável, após banco:subir | Não usar produção |
| npm run banco:tipos | Comparação dos tipos com o banco local | Não certifica regras RLS |

O índice canônico de testes usa a descoberta do Jest e o mapa que já existe em impacto/contexto; não manter uma segunda lista manual de nomes. Consultar o catálogo só para o tema relevante. Para interpretar um caso, ler o corpo no arquivo e linha fornecidos: o título é descrição declarada pelo autor, não garantia de que a asserção corresponde ao título. Casos dinâmicos/parametrizados, skips e helpers exigem conferência do código e relatório real de execução. Um teste pode aparecer em vários módulos, mas só roda uma vez por seleção. Ausência de ligação estática é lacuna, nunca aprovação para dispensar. A descrição semântica é lida dos lotes Markdown existentes; nunca é inventada pelo gerador. O hash Git blob é calculado a partir dos bytes locais, inclusive modificações não commitadas. O estado atual confirma apenas a identidade do arquivo lido; não certifica cobertura, qualidade ou aprovação. Se ausente ou desatualizada, abrir a fonte e rever as asserções, sem confiar na descrição como vigente.

A revisão das asserções reais está em [Revisão semântica de testes](testes/README.md), com escopo, condições de uso, limitações e hashes da fonte. Consulte o lote relevante antes de decidir que um teste protege determinado contrato; não confunda nomes como plano, assinaturas e excluir-ligado com sua finalidade real.

## Matriz de decisão

| Alteração | Durante desenvolvimento/PR rascunho | PR funcional pronto |
|---|---|---|
| Markdown, CSV, JSON, YAML ou TXT em docs, instruções raiz conhecidas | Documentação (sem build, tsc e Jest do app) | Documentação |
| TS/JS localizado em src ou testes | Tipos integrais, lint dos alterados, Jest relacionado, docs; ampliar por impact | Regressão completa |
| Fila, dados, autenticação, permissões, recorrências, temas, componentes compartilhados ou configuração | Completa, conservadoramente | Completa |
| Banco, migração, tipos gerados | Regressão + workflow Banco quando aplicável (no rascunho, usar banco local se necessário) | Regressão + Banco |
| Exclusão, renomeação de código, arquivo desconhecido, diff incerto | Completa, investigar motivo | Completa |
| Mudança no CI ou no próprio seletor | Completa e testes do classificador | Completa |

Para código seletivo, o plano expõe grupos de contratos complementares (organização, compras/finanças e casa/pedidos). A verificação descobre testes por arquivo antes de unir as suítes e os complementos sem duplicar; se qualquer descoberta estiver vazia ou inválida, ou houver mais de quatro sementes (até 16 exclusivamente para código localizado em src/homya2 e testes homya2-*; mudanças críticas, mistas e PRs prontos mantêm o comportamento conservador), usa regressão completa. Cada semente continua exigindo descoberta válida; a exceção não é autorização para pular testes ou reduzir a regressão de publicação. A opção passWithNoTests é usada apenas na descoberta, nunca para aprovar execução. Consulte [trilhas complementares](testes/fora-do-jest.md). Antes de editar, consultar impacto. Para alteração localizada, ampliar a seleção quando houver integração registrada, navegação por string, efeito em RPC/RLS, dependência dinâmica ou risco transversal que o Jest não enxerga. O plano por caminhos é primeira classificação, não um analisador semântico completo. Regressão completa pode ser necessária mesmo quando classificado como seletivo. Se o plano não cobre risco identificado, executar --tudo e explicar no PR.

## GitHub Actions

O job seletivo usa lab:check com a base real do PR (também serve a alterações legadas), sem repetir docs:sync. O gate completo continua rodando tipos, lint, Jest, docs, catálogo, export web e navegador. Export descartável usa credenciais fictícias e pasta temporária, não sobe build no Cloudflare. Antes da publicação em main, CI completo, autorização remota, testes de isolamento e banco aplicável continuam obrigatórios. Não reutilizar build de teste na produção.

- Testes: plano em cada atualização do PR e acionamento manual. Rascunhos localizados usam verificação seletiva. PR funcional pronto sempre roda suíte Jest, tipos, lint, docs:check, compilação web, telas claro/escuro e rolagem. Cada novo SHA do PR pronto recebe nova execução. Execuções obsoletas canceladas. A regressão gera relatório JSON do Jest e confere a descoberta de todas as suítes, executa o autoteste do catálogo e registra hashes divergentes, revisões ausentes/órfãs e diferenças por suíte no resumo do job. Divergências de revisão são sinalizadas, não alteram seleção nem representam aprovação; a opção --conferir-revisao permite exigir ausência de divergências em uma auditoria.
- Job final testes: verifica o estado esperado dos jobs; falha/cancelamento/skip inesperado não é sucesso. Dispensa de app em PR documental não substitui o workflow Documentação.
- Documentação: docs:check, gerados, ferramentas de contexto e importação não destrutiva. Banco: pgTAP, tipos e ferramentas com Supabase local, com check obrigatório `banco` em todo PR. O job registra dispensa explícita quando não há impacto em `supabase/`, `scripts/banco/`, tipos do banco ou no próprio workflow; PR pronto com impacto ou execução manual roda a suíte integral. Diferenças são classificadas pelo merge-base, incluindo remoções e renomeações; falha de classificação interrompe o job. Rascunho com impacto sinaliza a validação pendente, e `ready_for_review` executa o gate completo.
- Manter proteção da main e confirmar os nomes efetivos das checks obrigatórias antes de adotar. Nenhum merge sem CI verde no SHA final. Não desativar a proteção para economizar.
- Publicação, mudanças críticas, seleção incerta e acionamento manual mantêm regressão completa. Não usar ação de terceiros nova nesta fase.

## Próximas etapas (não implementadas nesta fase)

Medir duração real por suíte e job, classificar casos sem ligação estática, manter atualizadas as descrições semânticas das asserções, ampliar dependências documentadas e implementar validador específico dos CSVs da curadoria. Comparar seleção com regressão completa em PRs representativos antes de reduzir a regressão exigida no merge. Verificar os cenários de mudanças em rascunho/pronto, somente docs, exclusão, banco, configuração, falha e cancelamento. Não inventar números de economia. A suíte existente continua intacta; não criar 38 workflows por módulo.
