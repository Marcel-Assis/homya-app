# Casa (`casa`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: casa, moradores, morador, convite, convidar, cômodo, cômodos, mural, quem fez, atividade, na casa, em dia, pedido, pedidos, votação, dependente, responsável, parado, household. Consulta rápida: `npm run context -- casa`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (15)

Catálogo: [casa.yaml](../catalogos/funcionalidades/casa.yaml), [hoje.yaml](../catalogos/funcionalidades/hoje.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `casa` | Casa | aba Casa (/casa) | implementada | todos |
| · `casa.comodos` | Cômodos | — | implementada | todos |
| · `casa.convidar` | Convidar para a casa | — | implementada | todos |
| · `casa.editar` | Editar casa (nome, emoji, título, moldura) | — | implementada | todos |
| · `casa.faxina` | Dia da faxina | — | implementada | todos |
| · `casa.levar-e-tirar` | Levar para outra casa e tirar da casa | Tarefa, conta, hábito e lista (Levar para outra casa); Casa › morador (Tirar da casa) | implementada | todos |
| · `casa.montar` | Montar a casa | — | implementada | todos |
| · `casa.moradores` | Quem mora e acesso do morador | — | implementada | todos |
| · `casa.mural` | Mural e regras da casa | — | implementada | todos |
| · `casa.nacasa` | Na casa (atividade) | — | implementada | todos |
| · `casa.quemfez` | Quem fez o quê | — | implementada | todos |
| · `casa.seda` | Casa na Homya Seda (a semana da casa) | aba Casa (/casa) | implementada (__tests__/casa-seda.test.ts; prints v21-casa (mockup v19 aprovado pelo Gus em 04/12/2026)) | todos |
| · `casa.trocar` | Minhas casas (trocar, criar, sair) | — | implementada | todos |
| · `casa.votos` | Votação da casa | — | implementada | todos |
| · `hoje.pedidos` | Pedidos para você responder | — | implementada | todos |

### O que cada uma faz

- **Casa** (`casa`): A semana da casa (cartão A casa na semana, agenda até domingo), cômodos, Na casa e as páginas da Casa; até 6 pessoas; morando sozinho(a) continua com liga. _Também: lar, família, moradores, república._
- **Cômodos** (`casa.comodos`): Os cômodos da casa, o que está em dia em cada um e o mais esquecido.
- **Convidar para a casa** (`casa.convidar`): Convite com motivo (Gus 12/12/2026, print c1, DEC-M-104): a conta sem dono no Hoje, numa casa que ainda só tem você, oferece "Chamar alguém" ("para dividir a luz"); a mensagem nunca leva nada das contas, só quem chama, o código e o link (mensagemDoConvite), e sai pelo WhatsApp ou copiada. O link https://homya.app/?convite= abre o app instalado (iPhone pelo apple-app-site-association; Android pelo assetlinks.json com a SHA-256 da chave de assinatura da Play e o intentFilters do app.json, desde 07/12/2026). _Também: convite, link de convite._
- **Levar para outra casa e tirar da casa** (`casa.levar-e-tirar`): Pedido do teste da Mya (Gus 10/12/2026, v209): tarefa, conta, hábito e lista vão para outra casa onde a pessoa também mora (Mover leva o histórico; Copiar começa do zero), e um responsável tira outra pessoa da casa. _Também: mover de casa, copiar para outra casa, transferir, remover morador, expulsar, tirar morador._
- **Quem mora e acesso do morador** (`casa.moradores`): Moradores, responsáveis e dependentes com permissões (PERMISSOES); quem está parado há 2 dias sai do revezamento.
- **Mural e regras da casa** (`casa.mural`): Recados da casa (30 dias) e regras. Na Casa, um bloco "Mural" abaixo de "Na semana" mostra os 2 últimos recados e a linha das Anotações da casa; "Escrever" abre o mural já na janela de escrever (/casa/mural?abrir=escrever). Sozinho, o bloco mostra só as Anotações.
- **Casa na Homya Seda (a semana da casa)** (`casa.seda`): A aba na identidade Seda (DEC-M-020 e DEC-M-022; mockup v19 aprovado pelo Gus em 04/12/2026): "Esta semana" no título, os moradores em abas sublinhadas, o campo da IA, o cartão A casa na semana (quanto já foi feito, feitas de seg a dom, hoje, quem mais fez), a agenda até domingo com o check à direita, os cômodos com barra (Faxina no título), Na casa com a votação na linha e Mais da casa. _Também: esta semana, casa na semana, casa seda, agenda da semana._
- **Votação da casa** (`casa.votos`): Decisão que vale para a casa toda (tirar tarefa, mudar a meta) passa por maioria dos responsáveis.
- **Pedidos para você responder** (`hoje.pedidos`): Votações, convites e pedidos que esperam a pessoa; o sino conta; o Hoje mostra inteiro só o que vence hoje.

### Regras

Estado das regras das 15 funcionalidades: 1 nos-filhos, 12 nao-verificado, 2 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- O botão só aparece para quem mora em mais de uma casa. Só quem criou move; os outros só copiam o que a casa vê. Quem fazia ou pagava e não mora na casa de destino fica sem dono lá; a conta perde a divisão e o bolso. O banco confere tudo (mudar_de_casa). (`casa.levar-e-tirar`; evidência: `src/components/casa/LevarParaCasa.tsx#BotaoLevarParaCasa`)
- Quem é dependente segue as permissões nas duas casas (tarefas, Compras; conta só um responsável move ou recebe). Lista com item de outra pessoa só copia. A casa de origem também relê o que saiu (v210). (`casa.levar-e-tirar`; evidência: `src/components/casa/LevarParaCasa.tsx#BotaoLevarParaCasa`)
- Tirar da casa: só um responsável, nunca a si mesmo (para isso há Sair da casa). Não tem volta, então pede confirmação numa folha e espera o servidor; as tarefas e contas da pessoa ficam sem dono e ela volta só com um convite novo. (`casa.levar-e-tirar`; evidência: `src/dados/equipe.ts#tirarDaCasa`)
- A agenda da semana mostra as tarefas abertas da casa (sem as "só eu") que vencem até domingo, as atrasadas primeiro, sem as de dentro de um bloco aberto; a aba de um morador mostra só as dele. (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#tarefasDaSemana`)
- O cartão conta as feitas de segunda a domingo mais o que falta até domingo; o número do alto é a parte já feita ("40% feito"; antes era "em dia" e a semana sem nada feito aparecia 100%, Marcel 07/12); quem mais fez só aparece na casa toda. (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#cartaoDaSemana`)
- Na linha do cômodo a cor fica só no que pede ação (atrasada em vermelho, hoje em âmbar); em dia e sem tarefas ficam cinza. (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#linhaDoComodo`)
- Sem fileira de atalhos nem + flutuante; o resumo antigo e a liga saem do alto (a liga segue em Pontos e prêmios). (`casa.seda`; evidência: `src/app/(abas)/casa.tsx#Casa`)
- Cômodos mostra só os que pedem limpeza (a linha com cor) e uma linha que abre todos ("4 cômodos em dia, 1 sem tarefas · ver todos"); o que os outros fizeram saiu da Casa e fica no sino (Avisos › Na casa hoje e "Tudo o que aconteceu na casa"); a votação que espera o seu voto segue na Casa, em "Para votar" (DEC-M-079). (`casa.seda`; evidência: `src/app/(abas)/casa.tsx#Casa`)
- A Casa não é central de contas (DEC-M-099): logo abaixo do estado da casa, só o custo de manter a casa no mês, puxado de Finanças (as contas da casa, os gastos divididos, o mercado e o carro), com os 4 maiores tipos; o toque abre Finanças, onde ficam pagar e o acerto. No cartão do alto, "Contas a pagar" deu lugar às tarefas de hoje. (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#custosDaCasa`)
- O Mural, as Anotações e a Divisão da semana ficam em "Mais da casa"; a Divisão abre numa janela com a parte de cada um. A Liga saiu do cartão do alto e abre pelo troféu ao lado do sino, no alto das 5 abas (só com a liga ligada) (DEC-M-099). (`casa.seda`; evidência: `src/components/ui/TelaSeda.tsx#TelaSeda`)

## Personalizações (3)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-ATALHOS-CASA` | Atalhos do alto e linhas da Casa | — | banco, set_tela (tela "casa") | pessoa | sim |
| `P-CASA-VISUAL` | Nome, emoji e título da casa (o anel de luz usa a cor da casa) | — | banco, households | casa | sim |
| `P-CASA-COMODOS` | Cômodos da casa | — | banco, households.rooms | casa | sim |

## Integrações (4)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I10` | rotina → casa | proposta | sugerir, confirmar e compartilhar só as janelas autorizadas |
| `I25` | casa → tarefas | proposta | conversão confirmada; escopo e destinatários |
| `I27` | casa → transversal | existente | PERMISSOES por morador (dependente) no app e my_perm nas regras de linha (RLS) do banco. |
| `I36` | casa → tarefas | existente | A tarefa diz o cômodo (comodosDaTarefa); a página do cômodo mostra o que está em dia e o mais esquecido; o Dia da faxina cria os passos por cômodo. |

## Código (48 arquivos, 5939 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/casa.ts` | 581 | A Casa, sem tela e sem rede (testado em __tests__/casa-pwa.test.ts, conferido com o PWA): | INFO_VAZIA, infoDe, inicioDaSemana, pontosValidos, semana, porSemana, metaAutomatica, metaViva, metaDa, metaParaGuardar, placar, jogoComecou, tarefasQueFaltam,… |
| `src/components/casa/Janelas.tsx` | 490 | As janelas da Casa: | JanelaMeta, JanelaVoto, JanelaComodo, JanelaFaxina |
| `src/app/(abas)/casa.tsx` | 383 | Casa na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022; mockup v19 aprovado às 14:53Z): | Casa |
| `src/components/casa/QuemFez.tsx` | 337 | Casa › Quem fez o quê, uma página (Gus, 25/10; a página "stats" do PWA, js/stats.js): | useEmDia, PaginaQuemFez |
| `src/dados/equipe.ts` | 244 | Ajustes › Ajuda: | versaoDoApp, useEquipe, mandarSugestao, temSenha, alterarSenha, useCompartilharPrecos, sairDaCasa, tirarDaCasa, CATEGORIAS_AVISO, SILENCIOS, HORAS_DA_MANHA, HO… |
| `src/components/casa/MontarCasa.tsx` | 241 | "Montar a casa" (Gus, 31/10): | MontarCasa |
| `src/components/casa/Mural.tsx` | 238 | Casa › Mural, como js/mural.js do PWA, numa página (Gus, 25/10): | DIAS_DO_RECADO, valorDoMural, PaginaMural |
| `src/app/(abas)/comodo/[id].tsx` | 230 | A página do cômodo (Gus 25/10, "Páginas dedicadas"): |  |
| `src/dados/regras/pedidos.ts` | 219 | Para você responder: | pedidos, numeroDoSino, pedidosDoHoje |
| `src/dados/casa.ts` | 217 | As gravações da Casa, como no PWA (saveGoal, applyGoalLocal e syncWeekGoal em js/house.js; startVote, castVot… | ctxCasaDe, useCtxCasa, useCasa |
| `src/components/casa/Morador.tsx` | 191 | A página de quem mora, como SHEETS.member do PWA (js/house.js), agora página (Gus, 25/10): | PaginaMorador |
| `src/dados/regras/casaSeda.ts` | 185 | A Casa na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022; mockup v19 aprovado): | iniciais, tarefasDaSemana, cartaoDaSemana, semanaDoComodo, textoDaSemana, linhaDoComodo, sugestoesDaCasa, quandoDaTarefa, fraseDoEstado, divisaoDaSemana, tempo… |
| `src/components/casa/CartaoDaLiga.tsx` | 174 | A liga das casas em destaque na Casa (Gus 04/12/2026: | CartaoDaLiga, LinhaDaLiga |
| `src/components/casa/Pedido.tsx` | 158 | Um pedido para você responder, com a resposta na própria linha quando ela cabe (votar, topar a dupla), como o… | LinhaPedido |
| `src/components/casa/AtalhosDaCasa.tsx` | 133 | Os atalhos do alto da Casa (Compras, Tarefas, Faxina; Gus 01/11): | AtalhosDaCasa, EscolherAtalhos |
| `src/components/casa/EditarCasa.tsx` | 121 | Editar casa, como houseRankSheetHtml do PWA (js/ranking.js) e no mesmo jeito do Editar perfil: | JanelaEditarCasa |
| `src/components/casa/LevarParaCasa.tsx` | 121 | Levar para outra casa (Gus 10/12/2026, retornos do teste da Mya; print 5-6-listas-e-mudar-de-casa): | BotaoLevarParaCasa |
| `src/components/casa/Mais.tsx` | 120 | As linhas da Casa que abrem uma página dedicada (Pontos e prêmios, Mural e regras, Anotações, Para assistir, … | MaisDaCasa, EscolherCasa |
| `src/components/casa/CapaDaSemana.tsx` | 119 | A capa da semana, na Casa e em Pontos e prêmios: | CapaDaSemana |
| `src/components/casa/MuralNaCasa.tsx` | 119 | O Mural e as Anotações da casa à vista na Casa (Gus, 05/12/2026: | MuralNaCasa |
| `src/dados/regras/editarCasa.ts` | 110 | Editar casa, sem tela e sem rede (testado em __tests__/editar-casa.test.ts), como houseRankSheetHtml, FRAMES … | NOME_CASA_MAX, ETAPAS, TITULOS, nomeDoTitulo, MOLDURAS, nomeDaMoldura, tituloLiberado, titulosDaLista, molduraLiberada, EMOJIS_CASA, emojiDaCasa, primeiroEmoji… |
| `src/components/casa/IconeComodo.tsx` | 90 | O ícone de traço de um cômodo (no lugar do emoji do PWA): | ICONES_COMODO, iconeDoComodo, chaveDoIcone, IconeComodo, EscolhaDoIcone |
| `src/dados/convite.ts` | 88 | O convite para a casa: | pedirConvite, abrirConvite, useConvite, useConvidarAgora |
| `src/components/casa/CustosDaCasa.tsx` | 85 | Os custos de manter a casa, no alto da Casa (Gus 12/12/2026, DEC-M-099): | CustosDaCasa, CustoNaLinha |
| `src/components/casa/CartaoDaCasa.tsx` | 83 | O cartão da casa no alto da Casa (Gus, 01/11: | CartaoDaCasa |
| `src/components/casa/Quando.tsx` | 79 | Escolher o dia e a hora sem a roda do iPhone: | lerHora, LinhasDiaHora |
| `src/components/casa/NaCasa.tsx` | 78 | O "Na casa": | useEventosDaCasa, PaginaNaCasa, LinhaEvento |
| `src/dados/regras/atalhosDaCasa.ts` | 74 | Os atalhos do alto da Casa (as pílulas Compras, Tarefas, Faxina; Gus 01/11): | ATALHOS_DA_CASA, PREFIXO_ATALHO, chaveNaTela, atalhosQueExistem, atalhoLigado, atalhosNaOrdem, atalhosAVista, comOrdemDosAtalhos, LINHA_DO_ATALHO |
| `src/dados/regras/montarCasa.ts` | 74 | "Montar a casa" (Gus, 31/10): | ETAPAS_DA_CASA, etapasDaCasa, PREMIOS_SUGERIDOS, ideiaComum, ideiasDoComodo, ideiasIniciais, chaveDaIdeia, comodoNovo, diasDaSemana, tarefasDaCasa, cabemTarefa… |
| `src/dados/pedidos.ts` | 67 | Os pedidos que esperam a sua resposta (regras em regras/pedidos.ts), com os dados de todas as áreas já carreg… | useSemanaParaMarcar, usePedidos |
| `src/components/casa/Moradores.tsx` | 62 | Casa › Quem mora (curadoria de espaço, 01/11): | PaginaMoradores |
| `src/components/casa/Parado.tsx` | 61 | Tarefas: | TarefasDoParado |
| `src/dados/editarCasa.ts` | 56 | Editar casa: | useLiberados, useSalvarCasa |
| `src/dados/parado.ts` | 54 | Quem não abre o app há 2 dias (house_parados, v153): | useParados, useDeixadas |
| `src/dados/regras/acesso.ts` | 38 | O nível de acesso de cada morador, sem tela e sem rede (testado em __tests__/morador.test.ts), como PERMS, pe… | PERMISSOES, PADRAO, ehResponsavel, permDe, podeMudarAcesso, erroDoAcesso, pontosEsperam, pontosDeCada, textoDeFeita |
| `src/dados/regras/comodo.ts` | 36 | A página do cômodo (Gus 25/10, "Páginas dedicadas"): | feitasDoComodo, ultimaDaTarefa, divisaoDoComodo, maisEsquecido |
| `src/components/casa/ConvidarAgora.tsx` | 31 | Chamar quem mora com você (Gus 12/12/2026, P0 da avaliação, print c1, na Homya Seda): | JanelaConvidarAgora |
| `src/dados/conviteLink.ts` | 24 | O convite que chegou por link (homya.app/?convite=CÓDIGO ou homya://?convite=): | conviteGuardado, esquecerConvite, guardarConvite, useConviteDoLink |
| `src/dados/regras/levarParaCasa.ts` | 24 | Os textos de Levar para outra casa (v209, Gus 10/12/2026), sem tela, testados em __tests__/levar-para-casa.te… | textoDoLevar, fraseDeTirar |
| `src/dados/aprovar.ts` | 23 | Os pontos que esperam o ok (approveDone do PWA, js/tasks.js): | useAprovarPontos |
| … | | +8 arquivos | |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `announcements` (le), `feedback` (insere, le), `house_unlocks` (le), `house_weeks` (insere), `households` (altera), `tasks` (altera, exclui, insere).

Funções do banco: `approve_completion`, `cancel_vote`, `cast_vote`, `feedback_seen`, `get_prefs`, `leave_household`, `mudar_de_casa`, `my_house_titles`, `remover_morador`, `seen_announcements`, `set_evening`, `set_house_feed`, `set_member_access`, `set_morning`, `set_morning_at`, `set_notify_done`, `set_nudges`, `set_push_cat`, `set_push_prefs`, `set_share_prices`, `start_vote`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/atalhos-casa.test.ts`, `__tests__/bolinhas.test.ts`, `__tests__/casa-pwa.test.ts`, `__tests__/casa-seda.test.ts`, `__tests__/casa.test.ts`, `__tests__/comodo.test.ts`, `__tests__/dicas.test.ts`, `__tests__/editar-casa.test.ts`, `__tests__/levar-para-casa.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/linhas-casa.test.ts`, `__tests__/mcp-casa.test.ts`, `__tests__/montar-casa.test.ts`, `__tests__/morador.test.ts`, `__tests__/mya-arrastavel.test.ts`, `__tests__/paginas-casa.test.ts`, `__tests__/pedidos.test.ts`, `__tests__/pontos-pwa.test.ts`, `__tests__/premios.test.ts`, `__tests__/redesenho-etapa1.test.ts`. Rodar: `npx jest __tests__/atalhos-casa.test.ts __tests__/bolinhas.test.ts __tests__/casa-pwa.test.ts __tests__/casa-seda.test.ts __tests__/casa.test.ts __tests__/comodo.test.ts __tests__/dicas.test.ts __tests__/editar-casa.test.ts __tests__/levar-para-casa.test.ts __tests__/ligacoes.test.tsx __tests__/linhas-casa.test.ts __tests__/mcp-casa.test.ts __tests__/montar-casa.test.ts __tests__/morador.test.ts __tests__/mya-arrastavel.test.ts __tests__/paginas-casa.test.ts __tests__/pedidos.test.ts __tests__/pontos-pwa.test.ts __tests__/premios.test.ts __tests__/redesenho-etapa1.test.ts`.

## Problemas conhecidos (9, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-009` | P1 | aberto | Pendente | Um responsável rebaixa outro adulto a dependente num toque, sem aviso nem desfazer |
| `IA-006` | P1 | corrigido | Bloqueado | IA-006 — P1 — Novo: exclusão parcial possível — Mesmo endpoint sai de cada casa sequencialmente, retorna 500 após falha, e não verifica explicitamente errors n… |
| `IA-029` | P1 | aberto | Bloqueado no backend | **IA-029 P1 (escopo e privacidade analítica)**: QuemFez.tsx 346–389 passa dados.conclusoes sem filtrar para tempoGasto; regras/tarefas.ts 373–398 soma registro… |
| `IA-036` | P1 | aberto | Bloqueado no backend | IA-036 P1, extensão do F-009 — morador.ts 8–18 otimista antes de set_member_access; comentário afirma leitura corrige recusa; regras/acesso.ts 23–29 impede últ… |
| `IA-037` | P1 | aberto | Pendente | IA-037 P1, integridade relacional — comodo/[id].tsx 211–220 exclui apenas cômodo da lista; dados/casa.ts 151–161 grava JSON de cômodos, sem migração explícita … |
| `IA-038` | P1 | aberto | Bloqueado no backend | IA-038 P1 investigação, não defeito confirmado — convite.ts 26–45 compartilha link baseado no invite_code corrente; Moradores.tsx 45 impede convite pela UI dep… |
| `F-019` | P2 | corrigido | Pendente | "Em dia" mostra 88% na Casa e 96% em Quem fez o quê |
| `F-026` | P2 | parcial | Pendente | Sem convite com recompensa nem medição do funil |
| `IA-027` | P2 | aberto | Pendente | **IA-027 P2 (modelo de justiça doméstica)**: QuemFez.tsx 276–281 define equilíbrio por distância de divisão igual; regras/casa.ts 159–183 estima meta de pontos… |

## Oportunidades de evolução (21)

Estados: em análise 21. Nada aqui está aprovado só por estar listado. Arquivo: [casa.yaml](../../evolution/oportunidades/casa.yaml).

- `EVO-02ATAREFAS-014` [em análise] Cômodos, sugestões de tarefas, faxina, responsabilidade compartilhada
- `EVO-02ATAREFAS-015` [em análise] - Sweepy: https://sweepy.com/ ; https://apps.apple.com/br/app/sweepy-home-cleaning-schedule/id1498897320 .…
- `EVO-02BHOJEROT-003` [em análise] - Sweepy: https://apps.apple.com/br/app/sweepy-home-cleaning-schedule/id1498897320 — prioridade por sujeira,…
- `EVO-05CPOSICIO-004` [em análise] Casa
- `EVO-05CPOSICIO-013` [em análise] Priorizar ASO Brasil, screenshots por benefício real, site com páginas específicas (rotina, finanças+compras,…
- `EVO-BACKENDR0R-006` [em análise] 4. **Fechar G2 por evidência no backend reconciliado.** Testar o contrato de autorização com usuários…
- `EVO-CBENCHMARK-005` [em análise] - **Como adaptar no Homya**: o Plus já é por pessoa; vale testar um Plus da casa (todos os moradores) como…
- `EVO-CCOVERAGE-001` [em análise] - **Toque (web)**: 20 roteiros com Playwright que abrem janelas pelo toque (Criar, tarefa, gasto, conta,…
- `EVO-CCOVERAGE-006` [em análise] Dependente real e conflito entre dois moradores
- `EVO-CPROPOSTAS-003` [em análise] Todas as propostas acima são hipóteses fortes, não certezas: a amostra é pequena (15 pessoas) e parte do dado…
- `EVO-CUSERJOURNE-004` [em análise] Mora sozinho(a)
- `EVO-F-009` [em análise; P1] Resolver F-009: Um responsável rebaixa outro adulto a dependente num toque, sem aviso nem desfazer
- … +9 (veja o arquivo)

## Decisões do proprietário (5)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-070` Gus, 26/10/2026: Plus e abrem o convite (Gus, 26/10). (main:LEIA-ME.md#L299)
- `DEC-075` Gus, 02/11/2026: Casa: a capa é o resumo (`ResumoDaCasa`, Gus 02/11): a casa com quem mora, "Em dia" (a média dos cômodos, `numerosDaCasa`) e a (main:LEIA-ME.md#L516)
- `DEC-M-099` Gus, 12/12/2026: A Casa é a central das tarefas e da organização dos moradores, não de contas: logo abaixo do estado da casa fica só o custo de manter a casa no mês, puxado de Finanças, e o toque abre Finanças (pagar e o acerto ficam lá). O Mural, as Anota… (thread "Resolver os P1 da avaliação" (projeto Homya): o Gus pediu às 10:05Z que a Liga não saísse e sugeriu um troféu ao lado do sino; escolheu "Sim, aplica assim" no cartão da nova Casa às 10:42Z e às 10:54Z ajustou: "nao quero que a casa seja uma central de contas, o financeiro é para isso; ela deverá mostrar apenas os custos dela (puxará do financeiro) pra manter a casa, etc e será a central de tarefas e organizacao dos familiares")
- `DEC-M-106` Gus, 12/12/2026: A Casa é a central das tarefas e da organização de quem mora junto. De dinheiro, ela só mostra os custos da casa (o que custa manter a casa no mês), puxados de Finanças, e o toque leva para lá. As contas, quem paga e o acerto ficam em Fina… (thread "Ambientar o usuário em cada aba" (projeto Homya), mensagem do Gus às 10:54Z ("nao quero que a casa seja uma central de contas, o financeiro é para isso / ela deverá mostrar apenas os custos dela (puxará do financeiro) pra manter a casa, etc e será a central de tarefas e organizacao dos familiares"))
- `DEC-M-159` Gus, 13/12/2026: "Em dia" na Casa é uma medida só, em todo lugar (cômodo, Quem fez o quê, Mais da Casa): as tarefas da casa feitas nesta semana sobre as feitas mais as que ainda vencem até domingo ("X de Y na semana"). Só tarefas; as contas ficam em Finanç… (thread "Revisar a UX do app por heurísticas" (projeto Homya): print 8 (decisão A), Gus às 11:47Z ("decido tudo o que voce recomendou"))
