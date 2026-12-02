# Trilhas de verificação fora do Jest

Complemento ao [índice Jest](README.md) e ao [protocolo de testes por impacto](../testes-por-impacto.md). Inventário por trilha, não contagem de casos. Fontes conferidas em 26/11/2026: workflows Testes, Documentação e Banco, testes-web/telas.js, testes-web/rolagem.js, scripts/banco/tipos.js e classificador. O código executável e o workflow do SHA avaliado são a referência. Nenhuma trilha isolada comprova produção.

| Trilha | Quando executar | Evidência e limite |
|---|---|---|
| `npm run tipos` | Mudanças TS/JS, contratos, tipos de dados, componentes | Compilador integral; não verifica comportamento nem RLS. |
| `npm run lint` | Código e regras de lint | Regras de hooks e análise estática; não substitui testes. |
| `npm run test:ci` | Classificador, caminhos críticos, status do diff, regressão por modo | Node test; verifica regras do plano, não execução real dos workflows. |
| `npm run test:catalog -- --autoteste` | Parser, hashes e catálogo semântico | Verifica formatos e casos negativos; não prova que as asserções estão corretamente interpretadas. |
| `npm run docs:check` | Catálogo vivo, referências, código e evolução | Valida referências e lacunas novas; dívida antiga contabilizada; não valida todas as regras de negócio ou CSVs de curadoria. |
| `npm run index -- --conferir` | Mudanças de código, índices, ferramentas | Compara índices determinísticos; não detecta todas as dependências dinâmicas. |
| `node scripts/contexto/gerar-docs.js --conferir` | Alterações em código, catálogos e documentação gerada | Compara documentação derivada; não certifica as notas manuais. |
| `python3 -m unittest discover -s scripts/contexto/importacao -v` | Importador de auditorias, IDs e preservação do catálogo vivo | Testes de importação; requer PyYAML; não substitui validação de dados da curadoria. |
| `npx expo export --platform web --output-dir dist` | Código, dependências, assets, configuração de build | Build web com configuração de teste; não é distribuição nativa ou deploy. |
| `node testes-web/telas.js` | Rotas, telas, tema, layout, dados de exemplo | Chromium local, claro 375 px e escuro 344 px, bloqueio dos domínios externos definidos no código; falha em erro de página, rota inválida, console não ignorado e overflow horizontal. Rotas dinâmicas com exemplo null são dispensadas; não cobre todos os estados, acessibilidade ou dispositivos. |
| `node testes-web/rolagem.js` | Gestos, linhas deslizáveis, Hoje e Tarefas | Toque CDP, amostra de até três linhas por rota; subida exige 40 px e ações fechadas; gesto lateral e Amanhã quando há linha. Não cobre todos os gestos, navegadores ou componentes nativos. |
| `npm run banco:testar` | Migrações, políticas, RPC, integridade, regras de servidor | pgTAP em banco local iniciado por banco:subir; não usar produção. Escopo detalhado por arquivo SQL ainda precisa de inventário individual. |
| `npm run banco:tipos` | Alteração de esquema ou tipos gerados | Compara tipos public locais ignorando formatação/comentários e metadados internos; não certifica RLS, semântica SQL ou outros schemas. |
| `python3 -m unittest discover -s scripts/banco -p 'teste_*.py' -v` | Ferramentas de linha de base e comparação de esquema | Testes das ferramentas, não prova igualdade atual com produção. |

**Revisão 01/12/2026:** [padrão de testes web](../padroes/testes-web.md) prevalece para execução: Full paralelizado com contagem esperada/visitada; modos Quick/Integration explícitos, prontidão observável, headless-only, gestos exigidos em ambas as rotas. Estado novo pendente de CI. Não confundir navegação em Chromium com validação nativa.

## Execução segura e critérios

- Web: replicar configuração de teste do workflow Testes, gerar dist, instalar Playwright na versão ali fixada e Chromium. Usar apenas fixtures, nunca credenciais reais. Uma saída verde não autoriza publicar.
- Banco: usar CLI fixada no workflow, Docker e projeto local descartável. Rodar banco:subir, banco:testar e banco:tipos; encerrar com banco:parar. Não executar reset, migração, deploy ou comparação que acesse produção sem autorização e escopo específicos. O workflow Banco é filtrado por caminhos e só roda PR pronto ou dispatch manual. Se a mudança no cliente altera um contrato do servidor sem tocar SQL, solicitar/rodar verificação local explícita; não interpretar ausência do workflow como aprovação.
- O job documental roda docs:check, comparação de gerados, testes de contexto (Jest) e importação Python. O classificador e seu gate devem rodar em todos os PRs, inclusive os exclusivamente documentais.
- Não usar o total de 986 casos Jest como denominador dessas trilhas. Não inventar quantidade pgTAP ou Python sem descoberta e relatório reais.
- Não há validador específico dos CSVs da curadoria neste inventário. Não confundir curadoria-hoje.test.ts com validação de dados de curadoria.

## Dependências indiretas: política de ampliação

Antes de executar seleção em código localizado, consultar impact para o caminho e os símbolos afetados. Acrescentar testes dos contratos conectados, mesmo quando não importam diretamente o arquivo. Se não houver vínculo confiável, houver efeito desconhecido em RPC, autorização, dados compartilhados, recorrência, navegação por string, persistência, integração dinâmica ou mudança de direito comercial, executar regressão completa e a trilha complementar pertinente.

Grupos mínimos de investigação (não listas exaustivas):
- Tarefas, Hoje, agenda e hábitos: tarefas, hoje, amanha, agenda-habito, projetos, dia-escolhido, ligacoes.
- Compras e finanças: compras, compras-registrar, bolsos, dinheiro, dinheiro-gasto, paginas-dinheiro, dieta-compra, ligacoes, hoje. Consentimento de preços acrescenta precos-perguntar e pgTAP aplicável.
- Conta, fila e privacidade: entrar, captcha, r1-privacidade, fila, excluir-ligado, leitura, ligacoes e banco aplicável.
- Plus: loja e revenuecat, regressão, backend/lojas em sandbox autorizado quando aplicável. assinaturas.test.ts é de despesas recorrentes, não Plus.
- Pedidos, casa e gamificação: pedidos, casa, pontos-pwa, morador, ligacoes, hoje. Mudança em autorização, saldo ou resgate exige trilha do banco quando aplicável.

Os grupos de organização, compras/finanças e casa/pedidos são complementos automatizados em plano-ci.js para os caminhos seletivos correspondentes. Conta, fila, privacidade e Plus continuam sujeitos à regressão conservadora e à revisão do contrato. verificar.js descobre os testes de cada arquivo separadamente, une os complementos sem duplicar e recorre à regressão completa se uma semente não tiver testes, a descoberta falhar, houver suíte inválida ou existirem mais de quatro sementes. Não reduz testes existentes nem substitui a revisão humana/IA. As descrições semânticas são consultáveis no catálogo e devem ser verificadas contra fonte e hash atuais.
