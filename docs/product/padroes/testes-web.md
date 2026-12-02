# Padrão de testes web (DEC-M-009, 01/12/2026)

Normativo para qualquer agente. Complementa [engenharia.md](engenharia.md) e [testes por impacto](../testes-por-impacto.md). Objetivo: reduzir tempo e custo sem perder evidências de segurança, compatibilidade, comportamento ou cobertura. Não substituir Jest, pgTAP, build, regressão final ou validação visual por smoke.

## Baseline medido

Workflow Testes 46647255151, SHA 6bcfb21, job 142641999572: 123 suítes Jest, 1166 testes aprovados, 1 TODO, 63,179 s. Instalação npm ~59 s, tsc ~16 s, lint ~71 s, Expo export ~197 s; instalação Playwright/Chromium + telas ~268 s; gestos ~12 s. 77 rotas x 2 temas = 154 visitas, 231 s de espera fixa sequencial. Gestos aprovados com somente uma linha exercitada no conjunto das duas rotas. Medição histórica, não garantia de desempenho atual. Meta experimental: aproximar etapa completa de navegador de 60 s, sem reduzir cobertura; primeiro medir após paralelismo e só depois eliminar espera histórica onde prontidão comprovada.

## Execução

Build descartável web com configuração sintética do workflow Testes; nunca usar conta/credencial real. Instalação já existente: npm i --no-save --package-lock=false playwright@1.63.0; no Linux CI, npx playwright install --with-deps --only-shell chromium (https://playwright.dev/docs/browsers). Em ambiente local, instalar chromium --only-shell conforme SO. Usar mesmo dist em todos os roteiros da rodada; não recompilar por rota/tema.

| Modo | Comando após build | Quando |
|---|---|---|
| Quick | node testes-web/telas.js --modo quick --rota /tarefas | Investigação/alteração local, caminhos concretos explícitos; repetir --rota conforme impacto |
| Integration | node testes-web/telas.js --modo integration --grupo organizacao --rota /compras | Integração de lote; grupos organizacao, compras, casa; repetir --grupo; ampliar rotas explícitas conforme dependências |
| Full | node testes-web/telas.js --modo full --workers 4 | Default; obrigatório no CI completo, antes de merge funcional; sem filtros |
| Gestos | node testes-web/rolagem.js | Regressão completa e alterações de Hoje/tarefas/gestos/rolagem |
| Plano puro | node --test testes-web/testar-plano.js | Alteração do plano de navegação e em todo workflow Testes |

Quick/Integration são seleção manual explícita de rotas, não cobertura automática comprovada por impacto. Ambos usam claro 375 px e escuro 344 px. Full descobre as rotas do Expo Router e exemplos de parâmetros já catalogados em telas.js. Exemplos null são lacunas conhecidas, não cobertura: criar fixtures para expandir quando pertinente. Rotas novas sem exemplo falham. Cada caso esperado deve ser visitado exatamente uma vez; falha, timeout, inventário vazio/duplicado, seleção desconhecida, worker interrompido ou caso faltante não vale verde. A execução usa até 4 workers, contextos separados por tema/lote, um navegador, um servidor loopback, fixtures locais antes da montagem, bloqueio HTTP externo e service workers. --workers 1 permite comparação/reprodução; não aumentar sem medir memória e CPU. Prints existentes continuam aceitos por argumento posicional ou --prints caminho; usar sem concorrência se necessário para diagnóstico.

## Prontidão e limites

Quick e Integration esperam texto não vazio, fontes prontas e estabilidade de texto/largura/path por 300 ms, com timeout de 10 s. Full mantém pelo menos 1500 ms de observação após navegação, além dessa condição, até validar equivalência e falhas tardias. Isto não certifica hidratação completa, identidade da rota ou estados internos; não aceitar tela vazia/erro explícito, e testar estados relevantes com fixtures e marcadores confiáveis de prontidão quando necessário. Melhorar gradualmente o filtro de console e a cobertura de rotas protegidas; não usar networkidle como sinônimo de pronto em app com realtime, nem reduzir timeout apenas para ganhar tempo. Verificar erros de página, console não ignorado, tela de erro (inclusive ErroDaTela), largura e conclusão dos casos. Gestos exigem pelo menos uma linha em cada rota Hoje e Tarefas e execução da ação lateral Amanhã; falha se cenário ausente. Não ocultar fixture insuficiente com skip. O novo roteiro precisa ser validado no CI; corrigir causas reais de falso verde/falso vermelho antes de publicar.

## Regras para qualquer IA

1. Consultar context/impact antes de escolher rotas; componentes compartilhados, navegação, identidade, sync, temas, armazenamento, configuração e efeitos desconhecidos requerem Full.
2. Não rodar navegador para mudanças exclusivamente documentais ou regras puras isoladas em rascunho quando seletor autoriza. Seleção incerta ou PR pronto mantém Full. O diff do PR é cumulativo: alterações de workflow ou banco continuam acionando regressão conservadora.
3. Usar lotes coesos; evitar dezenas de commits intermediários e builds descartados; não reutilizar resultado de outro SHA para merge. Cada execução deve registrar modo, casos esperados/visitados, workers e duração; comparar baseline em condições equivalentes.
4. Testes de navegador não certificam iOS/Android nativos, RLS ou sincronização real. Manter trilhas respectivas e G-DADOS/G-SEG/G-CODIGO. Não diminuir cobertura para cumprir meta de tempo.
5. Cache de Chromium, separação de workflow/build e redução de redundância documental/banco: medir custo/benefício e confirmar proteções obrigatórias antes de mudar. O download headless reduz artefatos; cache de browser não foi adotado neste lote. Remover workflows temporários só após comprovar equivalência e preservar gates. Não alterar proteção da main.

## Pendências de otimização

Validar novo Full e gestos; comparar tempos (1 vs 4 workers, modo dinâmico contra baseline com espera) e testes negativos; introduzir prontidão explícita por rota/estado onde necessário, ampliar exemplos protegidos, reduzir esperas fixas do Full somente com evidência. Consolidar verificações duplicadas e revisar dependências/código/testes redundantes em lote separado com inventário e evidência semântica. Não substituir Jest ou adicionar framework apenas para reduzir contagem. Nenhum teste existente removido por contagem.


## Medição confirmada e segundo lote (01/12/2026)

SHA 8bca933, workflow 46662740364, job 142696660849: Full 77 rotas × 2 temas, 154/154 concluídas em 83,5 s, quatro workers; gestos 3 linhas exercitadas, ~12 s; Jest 124 suítes, 1175 aprovados, 1 TODO, 62,613 s. Todos os seis workflows verdes. O trecho de telas anterior levou ~246 s (download concluído 12:41:13, final 12:45:19; aproximação), redução ~66%. Instalação+shell do novo roteiro ~78 s, export ~193 s. Instalação e telas agora somam ~162 s vs ~268 s anteriormente. O objetivo de ~60 s para navegador completo ainda não foi atingido.

Lote homya-2/ci-web-medicao: no CI instala Playwright 1.63.0 em RUNNER_TEMP/homya-playwright, sem resolver novamente dependências do app nem alterar lockfile; NODE_PATH aponta para instalação isolada, versão e caminho verificados, shell headless mantido. Sem bibliotecas novas no produto. Ganho dessa segunda alteração ainda não medido. Para execução local, o procedimento anterior permanece disponível. Não mudar a janela Full, cache, cobertura ou checks obrigatórias neste lote. Avaliar tempos antes de consolidar workflows; evitar cache de browser sem evidência de benefício.
