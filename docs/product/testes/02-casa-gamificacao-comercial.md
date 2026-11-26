# Revisão semântica 02 — Casa, reconhecimento, benefícios e pedidos

Fonte lida: `e0985c52213bdaf4ac2f71b1fd99f9d40b7ee5ff`, 26/11/2026. Ordinais locais identificam as declarações ou combinações descritas, não IDs oficiais. Execute a suíte pelo caminho com `npx jest --ci --runTestsByPath __tests__/<arquivo>` durante investigação; conclua com `npm run verificar` e gates aplicáveis. Nenhuma regra histórica descrita aqui constitui autorização de produto, de anúncio ou de venda. Foco em asserções de cliente e regras puras, não certificação de backend.

## 1. casa.test.ts — colaboração residencial (7 casos)

[Fonte](../../../__tests__/casa.test.ts) · blob `722ccf624d128eb2e2ebb50b3225bab3168ff4a1`.

Quando usar: faxina, tarefas de cômodos, mural de atividade, votos, redistribuição sugerida e resumo doméstico. Cruzar com tarefas, acesso, pontos e pedidos.

| Caso | Asserções |
|---|---|
| 1 | Passos de cada responsável sequenciais, moradores diferentes simultâneos; tarefa semanal de sábado e fim 09:55. |
| 2 | Resumo prioriza duas atrasadas, depois sua vez hoje, amanhã e ausência. |
| 3 | Feed mostra voto que exige resposta e realização compartilhada de outro morador; omite realização própria e privada da fixture. |
| 4 | Pedidos filtram autor, já votado, tarefa sumida e vencido; ordenam fechamento hoje antes dos demais; desativar pontos oculta meta; dependente não vota. |
| 5 | Proposta de retirar tarefa de outro, aberta e compartilhada, é permitida ao responsável; bloqueia própria, privada, feita, dependente e votação já existente. |
| 6 | Sugere tarefas atribuídas a morador informado como inativo, abertas e vencidas/hoje, excluindo privadas, futuras, próprias e dispensadas. |
| 7 | Em dia 0,5 no cenário com uma conclusão no prazo e uma atrasada; feitas 1, total 3, atrasadas 1; sem dados, null. |

Limites: não testa efetivação de voto, RLS, concorrência, privacidade de todos os eventos, critério de inatividade real, redistribuição consensual nem justiça por esforço. Indicador Em dia não mede qualidade da convivência. F-019, IA-027/029 exigem validação própria.

## 2. editar-casa.test.ts — identidade visual e elegibilidade (5 casos)

[Fonte](../../../__tests__/editar-casa.test.ts) · blob `a59e371b269d7f02141af74cd7a84b38087cd695`.

Quando usar: títulos, molduras, Harmonia, ligas, cosméticos, emoji e atualização das configurações de casa.

| Caso | Asserções |
|---|---|
| 1 | 21 títulos, 41 molduras e desenho correspondente a cada moldura. |
| 2 | Liberação por nível de Harmonia, participação pública Bronze, melhor liga, título, itens de borda/título; h0 padrão disponível. |
| 3 | Ícone legado ou null vira casa; mantém emoji existente e seleciona primeiro grafema (inclui coração, família e bandeira). |
| 4 | Nome normalizado igual não gera patch; alteração gera campos avatar/name/house_title/frame/rank_public; nome vazio gera erro. |
| 5 | Com tudo true, todos os títulos/molduras disponíveis; sem flag, nem todos. |

Limites: regra local de visualização e patch, não comprova direito adquirido, concessão pelo admin, persistência ou autorização para tornar ranking público. Não alterar catálogo/tetos para ajustar fixture sem decisão de produto.

## 3. morador.test.ts — permissões e pontuação de dependentes (5 casos)

[Fonte](../../../__tests__/morador.test.ts) · blob `66a63b7a76f9216a873a3921db8e2af4a847792b`.

Quando usar: papel, permissão granular, transferência de responsabilidade, perfil externo e conclusão que exige aprovação.

| Caso | Asserções |
|---|---|
| 1 | Dependente usa permissões explícitas bills/shop e defaults own_tasks/house; admin tem acesso house. |
| 2 | Admin pode mudar outro; não a si via podeMudarAcesso; dependente não muda admin; validação impede rebaixar último responsável e permite promoção. |
| 3 | Borda externa usa nível quando nula/excede nível permitido, preserva opções especiais 11 e 120 no cenário. |
| 4 | Pontos de dependente sem task_ok aguardam aprovação para tarefa compartilhada; privada, permissão ligada ou admin não aguardam; texto distingue pendência e realização. |
| 5 | No prazo 15, fora do prazo 10; duas pessoas recebem 8 cada, três 5 cada no cenário de 15 pontos. |

Limites: não comprova administração no servidor, invariância de último responsável sob concorrência, privacidade de menores, justiça de pontuação ou aprovação atômica. Pontos arredondados para cima podem totalizar mais que o original; não presumir conservação. IA-036/F-009 e banco/RLS exigem verificação separada.

## 4. beneficios.test.ts — catálogo administrativo de benefícios (5 casos)

[Fonte](../../../__tests__/beneficios.test.ts) · blob `903078cd616b317b7f7b57f5036d63b8c8038061`.

Quando usar: formulário administrativo, códigos, identificador de benefício, estoque apresentado e aviso de preço.

| Caso | Asserções |
|---|---|
| 1 | Separa códigos por espaços de margem, linhas/vírgula/ponto e vírgula; remove duplicidade e rejeita string de 121 caracteres. |
| 2 | Slug de nome normalizado, sufixo -2 em colisão, fallback item e máximo 30 caracteres. |
| 3 | Formulário válido passa; nome vazio, moedas vazias/excessivas e estoque não numérico apontam campo. |
| 4 | 150 e 2400 moedas sem alerta; 3000 exibe estimativa mínima de oito meses com teto histórico de 400. |
| 5 | Linha de fixture exibe preço/códigos; alerta três livres, esgotado com zero e sem alerta quando inativo. |

Limites: não testa restrição admin, transação, segredo de códigos, colisão simultânea, parceiro, inventário real, preço sustentável ou resgate. Teto e valores da fixture são regras existentes do código, não política comercial aprovada.

## 5. liga-e-anuncios.test.ts — ranking, cartões e anúncios (7 casos)

[Fonte](../../../__tests__/liga-e-anuncios.test.ts) · blob `3b1024cdd417299ec0f47d96981d6eaea2111cce`.

Quando usar: rival, cor de liga, cartão da casa, gate local de anúncios, rotas e elegibilidade.

| Caso | Asserções |
|---|---|
| 1 | Casa imediatamente acima é rival, diferença mais um ponto (13). |
| 2 | Primeiro lugar não tem rival. |
| 3 | Tokens liga-0, liga-9; valores acima são limitados ao último no cenário. |
| 4 | Anúncio permitido para Free, flag ligada, nativo, responsável e 10 dias; bloqueia Plus, flag desligada, web, dependente ou 3 dias. |
| 5 | Classifica Hoje/Compras/Dinheiro/Casa/Metas pelas rotas fornecidas; exclui ajustes, Plus, perfil, edição Hoje e mercado. |
| 6 | Cartão com liga mostra nome, posição 2 e 268 pontos. |
| 7 | Sem liga mostra título; sem ranking mostra uma pessoa; casa única mostra liga/pontos sem posição. |

Limites: caso 4 não testa o limite exato de 7 dias; não comprova consentimento, SDK, frequência, tráfego, anúncio exibido, elegibilidade real ou ranking autorizado. Cruzar com loja, premios, moedas, ligas, privacidade, rotas e gates comerciais.

## 6. moedas.test.ts — apresentação de saldo e progresso comercial (6 casos)

[Fonte](../../../__tests__/moedas.test.ts) · blob `6396ad4f0f5aea655666a09e744ac66c623bb58f`.

Quando usar: regras de moedas no cliente, teto, progresso, estimativa, extrato e catálogo. Não confundir com pontos de tarefa ou XP.

| Caso | Asserções |
|---|---|
| 1 | Constantes dia 5, semana 15, desafio 20, mês 50, sequência 100; teto 400; soma hipotética ultrapassa teto. |
| 2 | Com 230 faltam 170 para teto; com 400 informa reset dia 1. |
| 3 | Ritmo: pronto com zero falta, sem ritmo mostra falta, 300/300 mostra 5 semanas, 1160/340 mostra 3 meses. |
| 4 | Fixture: semana 3/5 e concluída, desafio 120/200 ou sem casa, mês 640/1000, sequência 22→30 (+100), 30→100 (+300), 400 com progresso 1. |
| 5 | Extrato de exemplo distingue ganho +5 com data de liberação 07/11 e resgate -150 identificado pelo catálogo. |
| 6 | Item de exemplo disponível sem aviso; mostra estoque 12/20 e falta 1160, falta 50 e esgotado até dia 1. |

Limites: título fala em valores do banco, mas teste não executa private.coin_award. Não testa saldo real, isolamento uid, aplicação do teto servidor, validade, concorrência, reembolso, idempotência ou direito de resgate. Exemplos não são saldo. IA-069–076 requerem verificações próprias; números históricos não são novas decisões comerciais.

## 7. liga-mensal.test.ts — progressão mensal e apresentação do ranking (11 casos)

[Fonte](../../../__tests__/liga-mensal.test.ts) · blob `f830d8a954ba36d7d05a5edfd27090623cd3e293`.

Quando usar: cálculo de marcas, resumo, posições, vizinhança, trilha, fechamento e atualização local da identidade residencial.

| Caso | Asserções |
|---|---|
| 1 | Liga ligada exige jogo e flagRanking; função não recebe contagem de pessoas/tarefas. |
| 2 | Dez marcas estritamente crescentes; Lenda 1000; divisão por 30 inferior a 34. |
| 3 | Próxima liga 3, marca 180, falta 60; Lenda sem próxima. |
| 4 | Frase mostra posição quando elegível, omite com uma casa ou privada; zero pede tarefa, topo feito, null carregando. |
| 5 | Dica informa 120 por morador e falta 60; Bronze pede 40; Lenda menciona retorno a Bronze. |
| 6 | Ranking de três casas em lista única, posições 1–3. |
| 7 | Preserva ligas diferentes em ranking único; recorte mostra top 3 e posições 8–12 quando casa é 10ª; casa 4ª retorna grupo de sete. |
| 8 | Trilha mostra estado e data de Esmeralda/Ouro/Prata/Bronze, topo 1000. |
| 9 | Texto de fechamento Rubi com 420 e posição 2/6; Lenda sem posição também tem título. |
| 10 | Atualiza nome, emoji, borda e título apenas da própria casa, preserva posição/pontos e referência da outra. |
| 11 | Nome/emoji vazios mantêm anteriores, null remove borda/título, ranking null permanece null. |

Limites: não testa house_ranking/close_house_month, cálculo real de média, fechamento atômico, isolamento de dados ou consentimento para ligas. IA-035/073/074 e pgTAP são complementares; mensagens de reset não comprovam execução.

## 8. liga-pedido.test.ts — aviso de fim de temporada (2 casos)

[Fonte](../../../__tests__/liga-pedido.test.ts) · blob `53c28e2c5c84ee817d374308f39273a0c2d9fd8c`.

Quando usar: pedido de liga, calendário de fechamento, limiar de proximidade e projeção no Hoje.

| Caso | Asserções |
|---|---|
| 1 | 30/10 mostra falta 30 e fecha amanhã, hoje false; 31/10 fecha hoje e hoje true; 28/10 null. |
| 2 | 101 pontos longe da próxima, Lenda, zero e ranking null retornam null. |

Limites: não testa todos os limites exatos (29/10 não está na fixture), fuso global, push, cron ou envio. Complementar pedidos.test.ts e ligas.

## 9. loja.test.ts — ofertas e entitlement observado no SDK (5 casos)

[Fonte](../../../__tests__/loja.test.ts) · blob `aeb7f927d5c92d55faa37edf9d76960ff9bbcc08`.

Quando usar: pacote mensal/anual, ofertas RevenueCat, detecção de fase gratuita, preço e interpretação de entitlement.

| Caso | Asserções |
|---|---|
| 1 | Identificador mensal e seleção anual; pacote ausente ou lista null retorna null. |
| 2 | Aceita identificadores padrão monthly/annual e prioriza plus_mes quando ambos existem. |
| 3 | introPrice zero ou freePhase P1W indica teste; preço positivo, fase null e pacote null não. |
| 4 | Usa priceString quando presente; sem pacote usa fallback. |
| 5 | Presença de plus no objeto retorna Plus; vazio/null retorna Free. |

Limites críticos: não prova elegibilidade individual, duração correta, preço contratável do fallback, desconto, compra, restauração, cobrança, cancelamento ou sincronização user_plans. IA-098/099/101 mantêm seus estados. Testar oferta real em sandbox autorizado e reconciliar backend; não tratar fallback como oferta disponível.

## 10. premios.test.ts — elegibilidade e apresentação de surpresa (3 casos)

[Fonte](../../../__tests__/premios.test.ts) · blob `cbd08b9c2ca828861eaabbe71ff35f9f6b948cb2`.

Quando usar: gate de vídeo premiado, surpresa diária/residencial e molduras exclusivas.

| Caso | Asserções |
|---|---|
| 1 | Free nativo elegível retorna video; Plus retorna plus; flag desligada, Free web e dependente retornam null. |
| 2 | 0/2/3 vídeos geram falta 3/1/pronta; já abriu mostra mensagem correspondente. |
| 3 | Fixture residencial mostra falta um vídeo ou todas conquistadas; IDs das molduras marcadas video coincidem com catálogo exclusivo. |

Limites: asserções de apresentação, não entrega de vídeo, confirmação de rewarded, abertura atômica por dia, autorização, estoque nem concessão real. IA-100 e decisão de desativação inicial continuam aplicáveis.

## 11. pedidos.test.ts — composição do sino e Hoje (9 casos)

[Fonte](../../../__tests__/pedidos.test.ts) · blob `fcacc08a9e1742981675e0d727bd3c3341f07ef0`.

Quando usar: alteração em pedidos de qualquer módulo, ordenação, contadores, exposição no Hoje, leitura e visibilidade.

| Caso | Asserções |
|---|---|
| 1 | Missão em dupla antes de sequência e surpresa; Hoje destaca sequência e conta 3; jogo desligado oculta os três. |
| 2 | Notas do titular, não arquivadas, vencimento próximo em janela; duas mais próximas (IPVA atrasado e Seguro), exclui demais fixtures. |
| 3 | Atribuição recente aparece no sino, não Hoje; visto posterior zera contador mas mantém pedido. |
| 4 | Sessão de filme hoje sem RSVP pede resposta, sem duplicar no Hoje; resposta existente remove. |
| 5 | Revisão semanal tem ordem 3, hoje false e sino 1. |
| 6 | Visto antes da solicitação conta; visto depois zera sino, mas revisão permanece. |
| 7 | Pontos retidos do dependente aparecem com ref e ordem 1 para responsável; não para o próprio dependente ou já aprovados. |
| 8 | Sugestão de chamar moradores inativos quando todos os outros pararam; não quando visto, vazio, só parte inativa ou usuário dependente. |
| 9 | Pedido de liga aparece no sino em 30/10, no alto do Hoje em 31/10. |

Limites: não prova push, leitura persistida, dedupe entre dispositivos, privacidade do backend, duração real da inatividade, consentimento, nem efeito de aprovação. Os valores de dois dias de inatividade e janela de notas são fixtures/contratos existentes, não critérios novos de retenção.

## 12. semana-pedido.test.ts — identidade da semana avaliada (2 casos)

[Fonte](../../../__tests__/semana-pedido.test.ts) · blob `d37a7a31622c02c7c8d3f57035fb4958dc696e44`.

Quando usar: janela semanal, solicitação de avaliação, abertura da página e correspondência de semana.

| Caso | Asserções |
|---|---|
| 1 | Segunda 02/11 pede semana encerrada 26/10, igual a semanaDeMarcar; início da atual 02/11. |
| 2 | Nota da atual não remove pedido da anterior; nota de 26/10 remove. |

Limites: não executa hook de navegação, persistência, fuso fora do exemplo ou avaliação de outro titular. Complementar pedidos e hábitos.

## 13. pontos-pwa.test.ts — paridade histórica de pontos, Harmonia e contribuições (13 casos expandidos)

[Fonte](../../../__tests__/pontos-pwa.test.ts) · blob `4ffd0b675999e8500c119e9a76f21439c3b83b55`; fixture `__tests__/dados/pontos-pwa.json`, blob `e2b684c751866a7599072ae0be5358dc1f74f4c0`: dois titulares de sequência (sufixos 1/2), três períodos de estatística, duas missões verificadas dentro de um caso. Não consultar PWA aposentado.

Quando usar: pontos/ocorrências, metas históricas, sequências, pausas, contas, Em dia, missão, estatísticas por pessoa e intervalos. Testar também casa, morador, liga e pedidos conforme mudança.

| Caso | Asserções |
|---|---|
| 1 | Semanas batidas e histórico de pontos/meta/estado coincidem com fixture. |
| 2 | Sequência do titular 1: n, livres, usados, recuperados e recuperar iguais à fixture. |
| 3 | Mesmo contrato para titular 2. |
| 4 | Recupera dia 17 com duas conclusões dia 18, retorna sequência 7; ontem vazio sugere recuperar com duas; dois dias vazios quebram, pausa preserva. |
| 5 | Semanas das contas, nível de Harmonia e última semana com pontos/percentual/dias/contas iguais à fixture. |
| 6 | Em dia: percentual e áreas tarefas/contas/compras com causa/dica iguais à fixture. |
| 7 | Resumo da semana passada: total/meta/n, destaques, mais feita, prêmio e frase de equilíbrio. |
| 8 | Progresso das duas missões coincide com fixture. |
| 9 | Quem fez o quê em 7 dias: n, no prazo, pts, atrasadas, média, dias, por dia/pessoa, top5, percentuais e frase de equilíbrio. |
| 10 | Mesmo contrato para 15 dias. |
| 11 | Mesmo contrato para 30 dias. |
| 12 | Períodos atual/passado, rótulos e limite minK; soma de contagens por dia e pessoa coincide com total no intervalo escolhido. |
| 13 | Formatação de 70,588%, 29,4% e 100% com uma casa decimal. |

Limites: paridade com demonstração não comprova justiça, completude, privacidade de todas as entradas nem correção de histórico ausente. Não presumir que toda ausência vale zero; IA-027/029/074 e F-019 exigem testes específicos. Índice estático conta oito declarações, mas laços geram cinco casos adicionais.

## 14. em-dia.test.ts — ritmo de hábitos, não Em dia da casa (4 casos)

[Fonte](../../../__tests__/em-dia.test.ts) · blob `d26816cc652b47c46ee8bb306158c09c879a0611`.

Quando usar: anel pessoal de hábitos, emDia/noAlvo, proporção de objetivo semanal/mensal.

| Caso | Asserções |
|---|---|
| 1 | Quarta com 5,8/10 km está em dia, mas alvo não atingido. |
| 2 | Segunda sem registro ainda está em dia. |
| 3 | Sábado com 3/10 km está atrasada. |
| 4 | Alvo atingido de 10 km no domingo está em dia. |

Limites: todos os casos são corrida semanal da fixture; não certificam outros hábitos, metas mensais, saúde, ausência de registro ou Em dia residencial.

## 15. constancia.test.ts — realização pessoal por dia (2 casos)

[Fonte](../../../__tests__/constancia.test.ts) · blob `c1600a063fbcc0e207036fb849e8ce627c8a33e6`.

Quando usar: calendário e sequência de constância pessoal, inclusão de tarefas e hábitos por titular.

| Caso | Asserções |
|---|---|
| 1 | Dois dias só com tarefas próprias contam um cada; com hábito anterior, sequência 3. |
| 2 | Tarefa e hábito de outra pessoa não contam; dia e sequência zero. |

Limites: não testa dedupe no mesmo dia, importação, fuso, persistência, privacidade de backend ou distinção de dado ausente. Não confundir constância de realização pessoal com sequência de uso comercial, F-020.

## 16. avaliar.test.ts — solicitação de avaliação nas lojas (9 casos)

[Fonte](../../../__tests__/avaliar.test.ts) · blob `bce3ae96cfed3e72bae8b1b849058f4e9797d446`.

Quando usar: pedido de avaliação, limiares de uso, contador, histórico e links nativos (I43).

| Caso | Asserções |
|---|---|
| 1 | 10 dias de uso e cinco tarefas habilitam pedido. |
| 2 | Quatro tarefas não habilitam. |
| 3 | Dois dias de uso ou primeiroUso null não habilitam. |
| 4 | Web e dependente não habilitam. |
| 5 | Bloqueia um dia antes de DIAS_ENTRE_PEDIDOS; habilita no limite da constante. |
| 6 | Três pedidos nos últimos 360/240/121 dias bloqueiam novo. |
| 7 | Duas conclusões incrementam contador de zero para dois. |
| 8 | Registrar pedido zera contador, remove data de 400 dias, mantém 200 e adiciona agora; próxima tarefa não habilita. |
| 9 | Apple acrescenta action=write-review; Android mantém URL; null retorna null. |

Limites: não testa limite exato do primeiro uso (3 dias), valor literal da constante de intervalo (título menciona 120), persistência, API real de avaliação, consentimento, política atual das lojas ou efeito sobre notas. Não premiar avaliação positiva.

## Síntese

16 suítes, 95 casos expandidos identificados por leitura. Nenhum teste novo nem reexecução específica nesta revisão. Regras críticas mantêm regressão e backend quando aplicável. Corrigir a interpretação antes de alterar o seletor: loja != webhook, em-dia != Em dia doméstico, pontos-pwa != moedas, beneficios != autorização admin, premios != entrega de rewarded. Constantes e fixtures documentadas não são novas políticas. Não renomear automaticamente; o índice precisa de revisão de dependências (inclusive não-importadas) antes de reduzir cobertura. Nenhuma alteração de produto/banco.
