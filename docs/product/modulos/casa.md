# Casa (`casa`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: casa, moradores, morador, convite, convidar, cômodo, cômodos, mural, quem fez, atividade, na casa, em dia, pedido, pedidos, votação, dependente, responsável, parado, household. Consulta rápida: `npm run context -- casa`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (13)

Catálogo: [casa.yaml](../catalogos/funcionalidades/casa.yaml), [hoje.yaml](../catalogos/funcionalidades/hoje.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `casa` | Casa | aba Casa (/casa) | implementada | todos |
| · `casa.comodos` | Cômodos | — | implementada | todos |
| · `casa.convidar` | Convidar para a casa | — | implementada | todos |
| · `casa.editar` | Editar casa (nome, emoji, título, moldura) | — | implementada | todos |
| · `casa.faxina` | Dia da faxina | — | implementada | todos |
| · `casa.montar` | Montar a casa | — | implementada | todos |
| · `casa.moradores` | Quem mora e acesso do morador | — | implementada | todos |
| · `casa.mural` | Mural e regras da casa | — | implementada | todos |
| · `casa.nacasa` | Na casa (atividade) | — | implementada | todos |
| · `casa.quemfez` | Quem fez o quê | — | implementada | todos |
| · `casa.trocar` | Minhas casas (trocar, criar, sair) | — | implementada | todos |
| · `casa.votos` | Votação da casa | — | implementada | todos |
| · `hoje.pedidos` | Pedidos para você responder | — | implementada | todos |

### O que cada uma faz

- **Casa** (`casa`): Resumo da casa (Em dia, liga), atalhos editáveis, cômodos e Na casa; até 6 pessoas; morando sozinho(a) continua com liga. _Também: lar, família, moradores, república._
- **Cômodos** (`casa.comodos`): Os cômodos da casa, o que está em dia em cada um e o mais esquecido.
- **Quem mora e acesso do morador** (`casa.moradores`): Moradores, responsáveis e dependentes com permissões (PERMISSOES); quem está parado há 2 dias sai do revezamento.
- **Votação da casa** (`casa.votos`): Decisão que vale para a casa toda (tirar tarefa, mudar a meta) passa por maioria dos responsáveis.
- **Pedidos para você responder** (`hoje.pedidos`): Votações, convites e pedidos que esperam a pessoa; o sino conta; o Hoje mostra inteiro só o que vence hoje.

## Personalizações (3)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-ATALHOS-CASA` | Atalhos do alto e linhas da Casa | — | banco, set_tela (tela "casa") | pessoa | sim |
| `P-CASA-VISUAL` | Nome, emoji, título e moldura da casa | — | banco, households | casa | sim |
| `P-CASA-COMODOS` | Cômodos da casa | — | banco, households.rooms | casa | sim |

## Integrações (4)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I10` | rotina → casa | proposta | sugerir, confirmar e compartilhar só as janelas autorizadas |
| `I25` | casa → tarefas | proposta | conversão confirmada; escopo e destinatários |
| `I27` | casa → transversal | existente | PERMISSOES por morador (dependente) no app e my_perm nas regras de linha (RLS) do banco. |
| `I36` | casa → tarefas | existente | A tarefa diz o cômodo (comodosDaTarefa); a página do cômodo mostra o que está em dia e o mais esquecido; o Dia da faxina cria os passos por cômodo. |

## Código (43 arquivos, 5184 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/casa.ts` | 579 | A Casa, sem tela e sem rede (testado em __tests__/casa-pwa.test.ts, conferido com o PWA): | INFO_VAZIA, infoDe, inicioDaSemana, pontosValidos, semana, porSemana, metaAutomatica, metaViva, metaDa, metaParaGuardar, placar, jogoComecou, tarefasQueFaltam,… |
| `src/components/casa/Janelas.tsx` | 490 | As janelas da Casa: | JanelaMeta, JanelaVoto, JanelaComodo, JanelaFaxina |
| `src/components/casa/QuemFez.tsx` | 420 | Casa › Quem fez o quê, uma página (Gus, 25/10; a página "stats" do PWA, js/stats.js): | useEmDia, PaginaQuemFez |
| `src/components/casa/MontarCasa.tsx` | 238 | "Montar a casa" (Gus, 31/10): | MontarCasa |
| `src/app/(abas)/comodo/[id].tsx` | 228 | A página do cômodo (Gus 25/10, "Páginas dedicadas"): |  |
| `src/components/casa/Mural.tsx` | 228 | Casa › Mural, como js/mural.js do PWA, numa página (Gus, 25/10): | DIAS_DO_RECADO, valorDoMural, PaginaMural |
| `src/components/casa/EditarCasa.tsx` | 224 | Editar casa, como houseRankSheetHtml do PWA (js/ranking.js) e no mesmo jeito do Editar perfil: | JanelaEditarCasa |
| `src/dados/regras/pedidos.ts` | 220 | Para você responder: | pedidos, numeroDoSino, pedidosDoHoje |
| `src/app/(abas)/casa.tsx` | 219 | Casa: | Casa |
| `src/dados/casa.ts` | 217 | As gravações da Casa, como no PWA (saveGoal, applyGoalLocal e syncWeekGoal em js/house.js; startVote, castVot… | ctxCasaDe, useCtxCasa, useCasa |
| `src/dados/equipe.ts` | 198 | Seu perfil › Ajuda: | versaoDoApp, useEquipe, mandarSugestao, temSenha, alterarSenha, useCompartilharPrecos, sairDaCasa, CATEGORIAS_AVISO, SILENCIOS, usePrefsAvisos |
| `src/components/casa/Morador.tsx` | 150 | A página de quem mora, como SHEETS.member do PWA (js/house.js), agora página (Gus, 25/10): | PaginaMorador |
| `src/components/casa/Pedido.tsx` | 135 | Um pedido para você responder, com a resposta na própria linha quando ela cabe (votar, topar a dupla, abrir a… | LinhaPedido |
| `src/components/casa/AtalhosDaCasa.tsx` | 133 | Os atalhos do alto da Casa (Compras, Tarefas, Faxina; Gus 01/11): | AtalhosDaCasa, EscolherAtalhos |
| `src/components/casa/CapaDaSemana.tsx` | 119 | A capa da semana, na Casa e em Pontos e prêmios: | CapaDaSemana |
| `src/dados/regras/editarCasa.ts` | 104 | Editar casa, sem tela e sem rede (testado em __tests__/editar-casa.test.ts), como houseRankSheetHtml, FRAMES … | NOME_CASA_MAX, ETAPAS, TITULOS, nomeDoTitulo, MOLDURAS, nomeDaMoldura, tituloLiberado, molduraLiberada, EMOJIS_CASA, emojiDaCasa, primeiroEmoji, mudancasDaCasa |
| `src/components/casa/Mais.tsx` | 98 | As linhas da Casa que abrem uma página dedicada (Pontos e prêmios, Mural e regras, Anotações, Para assistir, … | MaisDaCasa, EscolherCasa |
| `src/components/casa/ResumoDaCasa.tsx` | 96 | O resumo da Casa no alto (Gus 02/11: | ResumoDaCasa |
| `src/components/casa/Quando.tsx` | 92 | Escolher o dia e a hora sem a roda do iPhone (o app ainda não tem um seletor de data): | lerHora, LinhasDiaHora |
| `src/components/casa/IconeComodo.tsx` | 90 | O ícone de traço de um cômodo (no lugar do emoji do PWA): | ICONES_COMODO, iconeDoComodo, chaveDoIcone, IconeComodo, EscolhaDoIcone |
| `src/components/casa/CartaoDaCasa.tsx` | 83 | O cartão da casa no alto da Casa (Gus, 01/11: | CartaoDaCasa |
| `src/components/casa/NaCasa.tsx` | 78 | O "Na casa": | useEventosDaCasa, PaginaNaCasa, LinhaEvento |
| `src/dados/regras/atalhosDaCasa.ts` | 74 | Os atalhos do alto da Casa (as pílulas Compras, Tarefas, Faxina; Gus 01/11): | ATALHOS_DA_CASA, PREFIXO_ATALHO, chaveNaTela, atalhosQueExistem, atalhoLigado, atalhosNaOrdem, atalhosAVista, comOrdemDosAtalhos, LINHA_DO_ATALHO |
| `src/dados/regras/montarCasa.ts` | 74 | "Montar a casa" (Gus, 31/10): | ETAPAS_DA_CASA, etapasDaCasa, PREMIOS_SUGERIDOS, ideiaComum, ideiasDoComodo, ideiasIniciais, chaveDaIdeia, comodoNovo, diasDaSemana, tarefasDaCasa, cabemTarefa… |
| `src/dados/convite.ts` | 71 | O convite para a casa: | pedirConvite, abrirConvite, useConvite, useConvidarAgora |
| `src/dados/pedidos.ts` | 65 | Os pedidos que esperam a sua resposta (regras em regras/pedidos.ts), com os dados de todas as áreas já carreg… | useSemanaParaMarcar, usePedidos |
| `src/components/casa/Moradores.tsx` | 62 | Casa › Quem mora (curadoria de espaço, 01/11): | PaginaMoradores |
| `src/components/casa/Parado.tsx` | 61 | Tarefas: | TarefasDoParado |
| `src/dados/editarCasa.ts` | 56 | Editar casa: | useLiberados, useSalvarCasa |
| `src/dados/parado.ts` | 54 | Quem não abre o app há 2 dias (house_parados, v153): | useParados, useDeixadas |
| `src/dados/regras/acesso.ts` | 38 | O nível de acesso de cada morador, sem tela e sem rede (testado em __tests__/morador.test.ts), como PERMS, pe… | PERMISSOES, PADRAO, ehResponsavel, permDe, podeMudarAcesso, erroDoAcesso, pontosEsperam, pontosDeCada, textoDeFeita |
| `src/dados/regras/comodo.ts` | 36 | A página do cômodo (Gus 25/10, "Páginas dedicadas"): | feitasDoComodo, ultimaDaTarefa, divisaoDoComodo, maisEsquecido |
| `src/components/casa/ConvidarAgora.tsx` | 28 | Casa criada! Logo depois de criar a casa, uma vez: | JanelaConvidarAgora |
| `src/dados/aprovar.ts` | 23 | Os pontos que esperam o ok (approveDone do PWA, js/tasks.js): | useAprovarPontos |
| `src/dados/conviteLink.ts` | 22 | O convite que chegou por link (homya.app/?convite=CÓDIGO ou homya://?convite=): | conviteGuardado, esquecerConvite, useConviteDoLink |
| `src/dados/morador.ts` | 19 | O perfil de outro morador (SHEETS.member do PWA): | useMudarAcesso |
| `src/components/casa/AvatarCasa.tsx` | 18 | A casa: | AvatarCasa |
| `src/dados/regras/linhasDaCasa.ts` | 18 | As linhas da Casa que a pessoa liga e desliga (CASA_LINHAS e casaLinesAll do PWA), sem tela e sem rede (testa… | CHAVES_DA_CASA, chavesDaCasa, ordemNa |
| `src/app/(abas)/casa/morador/[id].tsx` | 6 | Casa › Quem mora › a pessoa (a página está em src/components/casa/Morador.tsx) |  |
| `src/app/(abas)/casa/atividade.tsx` | 5 | Casa › Na casa (a página está em src/components/casa/NaCasa.tsx) |  |
| … | | +3 arquivos | |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `announcements` (le), `feedback` (insere, le), `house_unlocks` (le), `house_weeks` (insere), `households` (altera), `tasks` (altera, exclui, insere).

Funções do banco: `approve_completion`, `cancel_vote`, `cast_vote`, `feedback_seen`, `get_prefs`, `leave_household`, `my_house_titles`, `seen_announcements`, `set_member_access`, `set_morning`, `set_notify_done`, `set_nudges`, `set_push_cat`, `set_push_prefs`, `set_share_prices`, `start_vote`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/atalhos-casa.test.ts`, `__tests__/bolinhas.test.ts`, `__tests__/casa-pwa.test.ts`, `__tests__/casa.test.ts`, `__tests__/comodo.test.ts`, `__tests__/dicas.test.ts`, `__tests__/editar-casa.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/linhas-casa.test.ts`, `__tests__/montar-casa.test.ts`, `__tests__/morador.test.ts`, `__tests__/paginas-casa.test.ts`, `__tests__/pedidos.test.ts`, `__tests__/pontos-pwa.test.ts`, `__tests__/premios.test.ts`. Rodar: `npx jest __tests__/atalhos-casa.test.ts __tests__/bolinhas.test.ts __tests__/casa-pwa.test.ts __tests__/casa.test.ts __tests__/comodo.test.ts __tests__/dicas.test.ts __tests__/editar-casa.test.ts __tests__/ligacoes.test.tsx __tests__/linhas-casa.test.ts __tests__/montar-casa.test.ts __tests__/morador.test.ts __tests__/paginas-casa.test.ts __tests__/pedidos.test.ts __tests__/pontos-pwa.test.ts __tests__/premios.test.ts`.

## Problemas conhecidos (9, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-009` | P1 | aberto | Pendente | Um responsável rebaixa outro adulto a dependente num toque, sem aviso nem desfazer |
| `IA-006` | P1 | aberto | Bloqueado | IA-006 — P1 — Novo: exclusão parcial possível — Mesmo endpoint sai de cada casa sequencialmente, retorna 500 após falha, e não verifica explicitamente errors n… |
| `IA-029` | P1 | aberto | Bloqueado no backend | **IA-029 P1 (escopo e privacidade analítica)**: QuemFez.tsx 346–389 passa dados.conclusoes sem filtrar para tempoGasto; regras/tarefas.ts 373–398 soma registro… |
| `IA-036` | P1 | aberto | Bloqueado no backend | IA-036 P1, extensão do F-009 — morador.ts 8–18 otimista antes de set_member_access; comentário afirma leitura corrige recusa; regras/acesso.ts 23–29 impede últ… |
| `IA-037` | P1 | aberto | Pendente | IA-037 P1, integridade relacional — comodo/[id].tsx 211–220 exclui apenas cômodo da lista; dados/casa.ts 151–161 grava JSON de cômodos, sem migração explícita … |
| `IA-038` | P1 | aberto | Bloqueado no backend | IA-038 P1 investigação, não defeito confirmado — convite.ts 26–45 compartilha link baseado no invite_code corrente; Moradores.tsx 45 impede convite pela UI dep… |
| `F-019` | P2 | aberto | Pendente | "Em dia" mostra 88% na Casa e 96% em Quem fez o quê |
| `F-026` | P2 | aberto | Pendente | Sem convite com recompensa nem medição do funil |
| `IA-027` | P2 | aberto | Pendente | **IA-027 P2 (modelo de justiça doméstica)**: QuemFez.tsx 276–281 define equilíbrio por distância de divisão igual; regras/casa.ts 159–183 estima meta de pontos… |

## Oportunidades de evolução (25)

Estados: em análise 25. Nada aqui está aprovado só por estar listado. Arquivo: [casa.yaml](../../evolution/oportunidades/casa.yaml).

- `EVO-02ATAREFAS-014` [em análise] Cômodos, sugestões de tarefas, faxina, responsabilidade compartilhada
- `EVO-02ATAREFAS-015` [em análise] - Sweepy: https://sweepy.com/ ; https://apps.apple.com/br/app/sweepy-home-cleaning-schedule/id1498897320 .…
- `EVO-02BHOJEROT-003` [em análise] - Sweepy: https://apps.apple.com/br/app/sweepy-home-cleaning-schedule/id1498897320 — prioridade por sujeira,…
- `EVO-02BHOJEROT-008` [em análise] Free: Hoje útil, rotinas e alertas básicos, compartilhamento seguro, convite e privacidade, correções de…
- `EVO-05AINTEGRA-010` [em análise] Pré-requisitos: checkout da base, dependências lockadas, inventário git ls-files (rotas, modais, componentes,…
- `EVO-05CPOSICIO-004` [em análise] Casa
- `EVO-05CPOSICIO-013` [em análise] Priorizar ASO Brasil, screenshots por benefício real, site com páginas específicas (rotina, finanças+compras,…
- `EVO-BACKENDR0R-006` [em análise] 4. **Fechar G2 por evidência no backend reconciliado.** Testar o contrato de autorização com usuários…
- `EVO-CBENCHMARK-005` [em análise] - **Como adaptar no Homya**: o Plus já é por pessoa; vale testar um Plus da casa (todos os moradores) como…
- `EVO-CCOVERAGE-001` [em análise] - **Toque (web)**: 20 roteiros com Playwright que abrem janelas pelo toque (Criar, tarefa, gasto, conta,…
- `EVO-CCOVERAGE-006` [em análise] Dependente real e conflito entre dois moradores
- `EVO-CPRELAUNCH-004` [em análise] 2. Criar casa, convidar pelo link num segundo aparelho, entrar.
- … +13 (veja o arquivo)

## Decisões do proprietário (3)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-001` Gus, 01/11/2026: com o ok do Marcel ou do Gus (um "ok" ao pedido que inclui a migração já basta, Gus 01/11). (main:CLAUDE.md#L8)
- `DEC-070` Gus, 26/10/2026: Plus e abrem o convite (Gus, 26/10). (main:LEIA-ME.md#L299)
- `DEC-075` Gus, 02/11/2026: Casa: a capa é o resumo (`ResumoDaCasa`, Gus 02/11): a casa com quem mora, "Em dia" (a média dos cômodos, `numerosDaCasa`) e a (main:LEIA-ME.md#L516)
