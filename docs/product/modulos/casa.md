# Casa (`casa`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: casa, moradores, morador, convite, convidar, cômodo, cômodos, mural, quem fez, atividade, na casa, em dia, pedido, pedidos, votação, dependente, responsável, parado, household, pet, pets, cachorro, gato, vacina, vermífugo, ração, carteirinha. Consulta rápida: `npm run context -- casa`.

## Notas (escritas à mão)

<!-- manual -->
- Pets (DEC-M-135 a DEC-M-138, v229): o pet mora na Casa porque é cuidado dividido entre os moradores; os cuidados são tarefas comuns (opts.pet) para entrar no Hoje, nos pontos e no revezamento sem tabela nova. O gasto é um gasto comum da Finanças com pet_id e é sempre de quem marcou (o RLS de expenses pede user_id = a pessoa): não existe "pago por outro" nem meio a meio aqui. A Finanças lê só 4 meses de gastos, por isso a parte pets lê os gastos dos pets de 400 dias para o custo do ano.
<!-- /manual -->

## Funcionalidades (16)

Catálogo: [casa.yaml](../catalogos/funcionalidades/casa.yaml), [hoje.yaml](../catalogos/funcionalidades/hoje.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `casa` | Casa | aba Casa (/casa) | implementada | todos |
| · `casa.comodos` | Cômodos | — | implementada | todos |
| · `casa.convidar` | Convidar para a casa | — | implementada | todos |
| · `casa.editar` | Editar casa (nome, emoji, título, moldura) | — | implementada | todos |
| · `casa.faxina` | Dia da faxina | — | implementada | todos |
| · `casa.levar-e-tirar` | Levar para outra casa e tirar da casa | Tarefa, conta, hábito e lista (Levar para outra casa); Casa › morador (Tirar da casa) | implementada | todos |
| · `casa.montar` | Montar a Casa (folha pulável da 1ª visita) | — | implementada | todos |
| · `casa.moradores` | Quem mora e acesso do morador | — | implementada | todos |
| · `casa.mural` | Mural e regras da casa | — | removida | todos |
| · `casa.pets` | Pets | — | removida | todos |
| · · `casa.pets.plus` | Carteirinha por foto e custo do pet no ano | — | removida | todos |
| · `casa.quemfez` | Quem fez o quê | — | implementada | todos |
| · `casa.seda` | Casa na Homya Seda (a semana da casa) | aba Casa (/casa) | implementada (__tests__/casa-seda.test.ts; prints v21-casa (mockup v19 aprovado pelo Gus em 04/12/2026)) | todos |
| · `casa.trocar` | Minhas casas (trocar, criar, sair) | — | implementada | todos |
| · `casa.votos` | Votação da casa | — | implementada | todos |
| · `hoje.pedidos` | Pedidos para você responder | — | implementada | todos |

### O que cada uma faz

- **Casa** (`casa`): A semana da casa (cartão A casa na semana, agenda até domingo), cômodos e as páginas da Casa; até 6 pessoas; morando sozinho(a) continua com liga. _Também: lar, família, moradores, república._
- **Cômodos** (`casa.comodos`): Os cômodos da casa, o que está em dia em cada um e as 3 últimas coisas feitas ali (Quem cuida e Mais esquecido saíram da página, DEC-M-255).
- **Convidar para a casa** (`casa.convidar`): Convite na hora certa (Marcel 01/01/2027, DEC-M-268): quem disse que mora com alguém e ainda está sozinho(a) na casa vê a oferta ao criar uma conta ("Quem divide com você?") ou uma tarefa que se repete ("Vamos revezar?"), no máximo 3 vezes, com 7 dias entre elas. Convite com motivo (Gus 12/12/2026, print c1, DEC-M-104): a conta sem dono no Hoje, numa casa que ainda só tem você, oferece "Chamar alguém" ("para dividir a luz"); a mensagem nunca leva nada das contas, só quem chama, o código e o link (mensagemDoConvite), e sai pelo WhatsApp ou copiada. O link https://homya.app/?convite= abre o app instalado (iPhone pelo apple-app-site-association; Android pelo assetlinks.json com a SHA-256 da chave de assinatura da Play e o intentFilters do app.json, desde 07/12/2026). _Também: convite, link de convite._
- **Levar para outra casa e tirar da casa** (`casa.levar-e-tirar`): Pedido do teste da Mya (Gus 10/12/2026, v209): tarefa, conta, hábito e lista vão para outra casa onde a pessoa também mora (Mover leva o histórico; Copiar começa do zero), e um responsável tira outra pessoa da casa. _Também: mover de casa, copiar para outra casa, transferir, remover morador, expulsar, tirar morador._
- **Montar a Casa (folha pulável da 1ª visita)** (`casa.montar`): Gus 25/12/2026 (DEC-M-246, print 4-por-area-v2): na 1ª visita com a Casa vazia, abre sozinha uma folha com as tarefas de costume já marcadas (com os dias em pílulas), a pergunta do bicho (nenhum, cachorro, gato), "+ Outra tarefa", "Mais tarefas comuns" e Pular. Quem pulou acha "Montar a casa" no bloco de Tarefas. Substitui o Montar a casa em etapas.
- **Quem mora e acesso do morador** (`casa.moradores`): Moradores, responsáveis e dependentes com permissões (PERMISSOES); quem está parado há 2 dias sai do revezamento.
- **Mural e regras da casa** (`casa.mural`): Saiu no enxugamento (Gus 27/12/2026, DEC-M-249): o Homya ficou só com o essencial da casa. O código saiu; os dados ficam no banco.
- **Pets** (`casa.pets`): Saiu no enxugamento (Gus 27/12/2026, DEC-M-249): o Homya ficou só com o essencial da casa. O código saiu; os dados ficam no banco. _Também: pet, cachorro, gato, bicho, animal de estimação, vacina do cachorro, vermífugo, banho e tosa, ração._
- **Carteirinha por foto e custo do pet no ano** (`casa.pets.plus`): Saiu no enxugamento (Gus 27/12/2026, DEC-M-249): o Homya ficou só com o essencial da casa. O código saiu; os dados ficam no banco. _Também: carteirinha de vacina, foto da carteirinha, quanto custa o pet, custo do cachorro._
- **Quem fez o quê** (`casa.quemfez`): A semana ou o mês de cada um, o bloco "Na casa" (o que aconteceu, do mais novo ao mais antigo, 5 à vista e o resto em Ver mais, com a votação aberta; era a página /casa/atividade, que se juntou a esta: DEC-M-185) e, no Plus, as tarefas por dia e a divisão (os quadros de número, as mais feitas e as semanas da casa saíram, DEC-M-255) e o Tempo nas tarefas, quanto cada uma levou na semana ou no mês (DEC-M-259). "Tudo o que aconteceu na casa" do sino abre aqui. _Também: na casa, atividade, o que aconteceu._
- **Casa na Homya Seda (a semana da casa)** (`casa.seda`): A aba na identidade Seda (DEC-M-020). Desde a DEC-M-240 (Gus, 24/12/2026: as abas organizam, o Hoje executa) as abas organizam. Desde a DEC-M-260 (Marcel, 31/12/2026) não há cartão no alto: depois da Mya vêm os Cômodos, um por linha, os que pedem limpeza primeiro, com Faxina no alto e Novo cômodo no fim; depois Pets, Mural e Para votar, quando há, e Mais da Casa, com Tarefas (quanto falta até domingo ou as atrasadas) e Anotações no alto. A casa nova ganha antes o bloco Monte a casa. O Custo da casa (repetia Finanças) e o "Criar outra coisa na casa" (repetia o +) saíram na DEC-M-255. _Também: esta semana, casa na semana, casa seda, agenda da semana._
- **Votação da casa** (`casa.votos`): Decisão que vale para a casa toda (tirar tarefa, mudar a meta) passa por maioria dos responsáveis.
- **Pedidos para você responder** (`hoje.pedidos`): Votações, convites e pedidos que esperam a pessoa; o sino conta; o Hoje mostra inteiro só o que vence hoje.

### Regras

Estado das regras das 16 funcionalidades: 1 nos-filhos, 11 nao-verificado, 4 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- O botão só aparece para quem mora em mais de uma casa. Só quem criou move; os outros só copiam o que a casa vê. Quem fazia ou pagava e não mora na casa de destino fica sem dono lá; a conta perde a divisão e o bolso. O banco confere tudo (mudar_de_casa). (`casa.levar-e-tirar`; evidência: `src/components/casa/LevarParaCasa.tsx#BotaoLevarParaCasa`)
- Quem é dependente segue as permissões nas duas casas (tarefas, Compras; conta só um responsável move ou recebe). Lista com item de outra pessoa só copia. A casa de origem também relê o que saiu (v210). (`casa.levar-e-tirar`; evidência: `src/components/casa/LevarParaCasa.tsx#BotaoLevarParaCasa`)
- Tirar da casa: só um responsável, nunca a si mesmo (para isso há Sair da casa). Não tem volta, então pede confirmação numa folha e espera o servidor; as tarefas e contas da pessoa ficam sem dono e ela volta só com um convite novo. (`casa.levar-e-tirar`; evidência: `src/dados/equipe.ts#tirarDaCasa`)
- A folha abre sozinha uma vez por pessoa (a dica mtcasa), só com a Casa vazia e os dados já vindos do banco; Pular fecha sem gravar nada. (`casa.montar`; evidência: `src/components/comecar/MontarArea.tsx#useMontarArea`)
- No Grátis, as tarefas que repetem passam do limite de rotinas: as que sobram entram uma vez só, para hoje (nada se perde), como a Nova tarefa. (`casa.montar`; evidência: `src/dados/regras/comecar.ts#colunasDoPacote`)
- Sem cartão no alto (DEC-M-260): Tarefas é uma linha de Mais da Casa que diz quanto falta até domingo ("Faltam 4 até domingo") ou quantas estão atrasadas; os blocos Pets (a ração acabando primeiro) e Mural (o último recado e há quanto tempo) somem quando não têm nada; marcar como feita fica no Hoje. (`casa.seda`; evidência: `src/dados/regras/resumos.ts#resumoDasTarefas`)
- A agenda da semana mostra as tarefas abertas da casa (sem as "só eu") que vencem até domingo, as atrasadas primeiro, sem as de dentro de um bloco aberto; as Próximas mostram as 5 primeiras da casa toda, com quem faz na linha (o filtro de pessoa saiu, DEC-M-120). (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#tarefasDaSemana`)
- O cartão conta as feitas de segunda a domingo mais o que falta até domingo ("12 de 14", em barras alternadas; antes era "em dia" e a semana sem nada feito aparecia 100%, Marcel 07/12); sem nada na semana, diz "Nada até domingo." no lugar de um 0. (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#cartaoDaSemana`)
- Na linha do cômodo a cor fica só no que pede ação (atrasada em vermelho, hoje em âmbar); em dia e sem tarefas ficam cinza. (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#linhaDoComodo`)
- Sem fileira de atalhos; o resumo antigo e a liga saem do alto (a liga abre pelo troféu, DEC-M-099). Sem cômodo nenhum e sem poder criar (dependente), o bloco Cômodos some em vez de mostrar um cartão vazio. (`casa.seda`; evidência: `src/app/(abas)/casa.tsx#Casa`)
- Cômodos mostra todos, um por linha, os que pedem limpeza (com cor) primeiro (DEC-M-260); o que os outros fizeram fica no sino (Avisos › Na casa hoje e "Tudo o que aconteceu na casa"); a votação que espera o seu voto segue na Casa, em "Para votar" (DEC-M-079). (`casa.seda`; evidência: `src/app/(abas)/casa.tsx#Casa`)
- A Casa não é central de contas (DEC-M-099): no cartão principal, só o custo de manter a casa no mês numa linha (DEC-M-120), puxado de Finanças (as contas da casa, os gastos divididos, o mercado e o carro); o toque abre Finanças, onde ficam pagar e o acerto. (`casa.seda`; evidência: `src/dados/regras/casaSeda.ts#custosDaCasa`)
- O Mural e as Anotações ficam em "Mais da casa"; a Divisão da semana saiu (DEC-M-258). A Liga saiu do cartão do alto e abre pelo troféu ao lado do sino, no alto das 5 abas (só com a liga ligada) (DEC-M-099). (`casa.seda`; evidência: `src/components/ui/TelaSeda.tsx#TelaSeda`)
- O pedido da liga (perto de subir nos 3 últimos dias da semana) sai do número do sino e do Hoje assim que a pessoa abre a Liga naquela semana; continua na lista do sino, sem contar (Gus, 25/12/2026: tocava no aviso e o número não saía). (`hoje.pedidos`; evidência: `src/dados/regras/pedidos.ts#numeroDoSino`)

## Personalizações (2)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-CASA-VISUAL` | Nome, emoji e título da casa (o anel de luz usa a cor da casa) | — | banco, households | casa | sim |
| `P-CASA-COMODOS` | Cômodos da casa | — | banco, households.rooms | casa | sim |

## Integrações (4)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I10` | rotina → casa | proposta | sugerir, confirmar e compartilhar só as janelas autorizadas |
| `I25` | casa → tarefas | proposta | conversão confirmada; escopo e destinatários |
| `I27` | casa → transversal | existente | PERMISSOES por morador (dependente) no app e my_perm nas regras de linha (RLS) do banco. |
| `I36` | casa → tarefas | existente | A tarefa diz o cômodo (comodosDaTarefa); a página do cômodo mostra o que está em dia e o mais esquecido; o Dia da faxina cria os passos por cômodo. |

## Código (43 arquivos, 5147 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/casa.ts` | 581 | A Casa, sem tela e sem rede (testado em __tests__/casa-pwa.test.ts, conferido com o PWA): | INFO_VAZIA, infoDe, inicioDaSemana, pontosValidos, semana, porSemana, metaAutomatica, metaViva, metaDa, metaParaGuardar, placar, jogoComecou, tarefasQueFaltam,… |
| `src/components/casa/Janelas.tsx` | 490 | As janelas da Casa: | JanelaMeta, JanelaVoto, JanelaComodo, JanelaFaxina |
| `src/dados/regras/pets.ts` | 319 | Os pets da casa (v229, Gus 13/12/2026, prints aprovados em project-files/pets, DEC-M-135 a DEC-M-138), sem te… | TIPOS_PET, nomeDoTipo, TIPOS_CUIDADO, nomeDoCuidado, REPETE_CUIDADO, textoDoRepete, GRUPOS_CUIDADO, cuidadosDeSempre, gruposDoTipo, petDaTarefa, tituloDoCuidad… |
| `src/dados/equipe.ts` | 246 | Ajustes › Ajuda: | versaoDoApp, useEquipe, mandarSugestao, temSenha, alterarSenha, useCompartilharPrecos, sairDaCasa, tirarDaCasa, CATEGORIAS_AVISO, SILENCIOS, HORAS_DA_MANHA, HO… |
| `src/app/(abas)/casa.tsx` | 234 | Casa na Homya Seda (DEC-M-020; enxuta pela DEC-M-120, Gus 12/12/2026): | Casa |
| `src/dados/regras/pedidos.ts` | 224 | Para você responder: | pedidos, numeroDoSino, pedidosDoHoje |
| `src/dados/casa.ts` | 217 | As gravações da Casa, como no PWA (saveGoal, applyGoalLocal e syncWeekGoal em js/house.js; startVote, castVot… | ctxCasaDe, useCtxCasa, useCasa |
| `src/app/(abas)/comodo/[id].tsx` | 206 | A página do cômodo (Gus 25/10, "Páginas dedicadas"): |  |
| `src/components/casa/QuemFez.tsx` | 193 | Casa › Quem fez o quê, uma página (Gus, 25/10): | useEmDia, PaginaQuemFez |
| `src/components/casa/Morador.tsx` | 191 | A página de quem mora, como SHEETS.member do PWA (js/house.js), agora página (Gus, 25/10): | PaginaMorador |
| `src/dados/regras/casaSeda.ts` | 191 | A Casa na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022; mockup v19 aprovado): | iniciais, tarefasDaSemana, cartaoDaSemana, semanaDoComodo, textoDaSemana, linhaDoComodo, sugestoesDaCasa, quandoDaTarefa, fraseDoEstado, divisaoDaSemana, tempo… |
| `src/components/casa/Pedido.tsx` | 158 | Um pedido para você responder, com a resposta na própria linha quando ela cabe (votar, topar a dupla), como o… | LinhaPedido |
| `src/dados/pets.ts` | 141 | As gravações dos pets da casa (v229): | usePets |
| `src/components/casa/Mais.tsx` | 123 | As linhas da Casa que abrem uma página dedicada (Pontos e prêmios, Mural e regras, Anotações, Para assistir, … | MaisDaCasa, EscolherCasa |
| `src/components/casa/EditarCasa.tsx` | 121 | Editar casa, como houseRankSheetHtml do PWA (js/ranking.js) e no mesmo jeito do Editar perfil: | JanelaEditarCasa |
| `src/components/casa/LevarParaCasa.tsx` | 121 | Levar para outra casa (Gus 10/12/2026, retornos do teste da Mya; print 5-6-listas-e-mudar-de-casa): | BotaoLevarParaCasa |
| `src/components/casa/CapaDaSemana.tsx` | 119 | A capa da semana, na Casa e em Pontos e prêmios: | CapaDaSemana |
| `src/dados/convite.ts` | 113 | O convite para a casa: | pedirConvite, abrirConvite, oferecerConvite, useConvite, useConvidarAgora |
| `src/dados/regras/editarCasa.ts` | 110 | Editar casa, sem tela e sem rede (testado em __tests__/editar-casa.test.ts), como houseRankSheetHtml, FRAMES … | NOME_CASA_MAX, ETAPAS, TITULOS, nomeDoTitulo, MOLDURAS, nomeDaMoldura, tituloLiberado, titulosDaLista, molduraLiberada, EMOJIS_CASA, emojiDaCasa, primeiroEmoji… |
| `src/components/casa/IconeComodo.tsx` | 90 | O ícone de traço de um cômodo (no lugar do emoji do PWA): | ICONES_COMODO, iconeDoComodo, chaveDoIcone, IconeComodo, EscolhaDoIcone |
| `src/dados/regras/resumos.ts` | 85 | As abas organizam, o Hoje executa (Gus, 24/12/2026, DEC-M-240, print 2-telas de project-files/resumo-nas-abas… | resumoDasTarefas, haQuanto, resumoDoMural, resumoDasNotas, fraseAcabando, outrasComItens, SETORES, setorDoItem |
| `src/components/casa/Quando.tsx` | 79 | Escolher o dia e a hora sem a roda do iPhone: | lerHora, LinhasDiaHora |
| `src/components/casa/TempoNasTarefas.tsx` | 75 | Quem fez o quê › Tempo nas tarefas (DEC-M-259, Homya Plus): | TempoNasTarefas |
| `src/dados/regras/atalhosDaCasa.ts` | 74 | Os atalhos do alto da Casa (as pílulas Compras, Tarefas, Faxina; Gus 01/11): | ATALHOS_DA_CASA, PREFIXO_ATALHO, chaveNaTela, atalhosQueExistem, atalhoLigado, atalhosNaOrdem, atalhosAVista, comOrdemDosAtalhos, LINHA_DO_ATALHO |
| `src/dados/pedidos.ts` | 71 | Os pedidos que esperam a sua resposta (regras em regras/pedidos.ts), com os dados de todas as áreas já carreg… | useSemanaParaMarcar, usePedidos |
| `src/components/casa/Moradores.tsx` | 62 | Casa › Quem mora (curadoria de espaço, 01/11): | PaginaMoradores |
| `src/components/casa/Parado.tsx` | 61 | Tarefas: | TarefasDoParado |
| `src/dados/editarCasa.ts` | 56 | Editar casa: | useLiberados, useSalvarCasa |
| `src/components/casa/NaCasa.tsx` | 55 | O "Na casa": | useEventosDaCasa, LinhaEvento |
| `src/dados/parado.ts` | 54 | Quem não abre o app há 2 dias (house_parados, v153): | useParados, useDeixadas |
| `src/components/casa/ConvidarAgora.tsx` | 46 | Chamar quem mora com você (Gus 12/12/2026, P0 da avaliação, print c1, na Homya Seda): | JanelaConvidarAgora |
| `src/dados/regras/acesso.ts` | 38 | O nível de acesso de cada morador, sem tela e sem rede (testado em __tests__/morador.test.ts), como PERMS, pe… | PERMISSOES, PADRAO, ehResponsavel, permDe, podeMudarAcesso, erroDoAcesso, pontosEsperam, pontosDeCada, textoDeFeita |
| `src/dados/regras/comodo.ts` | 37 | A página do cômodo (Gus 25/10, "Páginas dedicadas"): | feitasDoComodo, ultimaDaTarefa, divisaoDoComodo, maisEsquecido |
| `src/dados/conviteLink.ts` | 24 | O convite que chegou por link (homya.app/?convite=CÓDIGO ou homya://?convite=): | conviteGuardado, esquecerConvite, guardarConvite, useConviteDoLink |
| `src/dados/regras/convite.ts` | 24 | O convite na hora certa (Marcel 01/01/2027, DEC-M-268): | NUNCA_OFERECIDO, MAX_OFERTAS, ENTRE_OFERTAS_MS, podeOferecerDeNovo, casaEsperaAlguem, textoDaOferta, chegada |
| `src/dados/regras/levarParaCasa.ts` | 24 | Os textos de Levar para outra casa (v209, Gus 10/12/2026), sem tela, testados em __tests__/levar-para-casa.te… | textoDoLevar, fraseDeTirar |
| `src/dados/aprovar.ts` | 23 | Os pontos que esperam o ok (approveDone do PWA, js/tasks.js): | useAprovarPontos |
| `src/dados/morador.ts` | 19 | O perfil de outro morador (SHEETS.member do PWA): | useMudarAcesso |
| `src/components/casa/AvatarCasa.tsx` | 18 | A casa: | AvatarCasa |
| `src/dados/regras/linhasDaCasa.ts` | 18 | As linhas da Casa que a pessoa liga e desliga (CASA_LINHAS e casaLinesAll do PWA), sem tela e sem rede (testa… | CHAVES_DA_CASA, chavesDaCasa, ordemNa |
| … | | +3 arquivos | |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `announcements` (le), `expenses` (exclui, insere), `feedback` (insere, le), `house_unlocks` (le), `house_weeks` (insere), `households` (altera), `pets` (altera, exclui, insere), `tasks` (altera, exclui, insere).

Funções do banco: `approve_completion`, `cancel_vote`, `cast_vote`, `feedback_seen`, `get_prefs`, `leave_household`, `mudar_de_casa`, `my_house_titles`, `remover_morador`, `seen_announcements`, `set_evening`, `set_house_feed`, `set_member_access`, `set_morning`, `set_morning_at`, `set_notify_done`, `set_nudges`, `set_push_cat`, `set_push_prefs`, `set_share_prices`, `start_vote`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/atalhos-casa.test.ts`, `__tests__/bolinhas.test.ts`, `__tests__/casa-pwa.test.ts`, `__tests__/casa-seda.test.ts`, `__tests__/casa.test.ts`, `__tests__/comodo.test.ts`, `__tests__/convite-na-hora.test.ts`, `__tests__/dicas.test.ts`, `__tests__/editar-casa.test.ts`, `__tests__/levar-para-casa.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/linhas-casa.test.ts`, `__tests__/mcp-casa.test.ts`, `__tests__/morador.test.ts`, `__tests__/paginas-casa.test.ts`, `__tests__/pedidos.test.ts`, `__tests__/pets.test.ts`, `__tests__/pontos-pwa.test.ts`, `__tests__/premios.test.ts`, `__tests__/redesenho-etapa1.test.ts`, `__tests__/resumos.test.ts`. Rodar: `npx jest __tests__/atalhos-casa.test.ts __tests__/bolinhas.test.ts __tests__/casa-pwa.test.ts __tests__/casa-seda.test.ts __tests__/casa.test.ts __tests__/comodo.test.ts __tests__/convite-na-hora.test.ts __tests__/dicas.test.ts __tests__/editar-casa.test.ts __tests__/levar-para-casa.test.ts __tests__/ligacoes.test.tsx __tests__/linhas-casa.test.ts __tests__/mcp-casa.test.ts __tests__/morador.test.ts __tests__/paginas-casa.test.ts __tests__/pedidos.test.ts __tests__/pets.test.ts __tests__/pontos-pwa.test.ts __tests__/premios.test.ts __tests__/redesenho-etapa1.test.ts __tests__/resumos.test.ts`.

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

## Decisões do proprietário (12)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-070` Gus, 26/10/2026: Plus e abrem o convite (Gus, 26/10). (main:LEIA-ME.md#L299)
- `DEC-075` Gus, 02/11/2026: Casa: a capa é o resumo (`ResumoDaCasa`, Gus 02/11): a casa com quem mora, "Em dia" (a média dos cômodos, `numerosDaCasa`) e a (main:LEIA-ME.md#L516)
- `DEC-M-099` Gus, 12/12/2026: A Casa é a central das tarefas e da organização dos moradores, não de contas: logo abaixo do estado da casa fica só o custo de manter a casa no mês, puxado de Finanças, e o toque abre Finanças (pagar e o acerto ficam lá). O Mural, as Anota… (thread "Resolver os P1 da avaliação" (projeto Homya): o Gus pediu às 10:05Z que a Liga não saísse e sugeriu um troféu ao lado do sino; escolheu "Sim, aplica assim" no cartão da nova Casa às 10:42Z e às 10:54Z ajustou: "nao quero que a casa seja uma central de contas, o financeiro é para isso; ela deverá mostrar apenas os custos dela (puxará do financeiro) pra manter a casa, etc e será a central de tarefas e organizacao dos familiares")
- `DEC-M-106` Gus, 12/12/2026: A Casa é a central das tarefas e da organização de quem mora junto. De dinheiro, ela só mostra os custos da casa (o que custa manter a casa no mês), puxados de Finanças, e o toque leva para lá. As contas, quem paga e o acerto ficam em Fina… (thread "Ambientar o usuário em cada aba" (projeto Homya), mensagem do Gus às 10:54Z ("nao quero que a casa seja uma central de contas, o financeiro é para isso / ela deverá mostrar apenas os custos dela (puxará do financeiro) pra manter a casa, etc e será a central de tarefas e organizacao dos familiares"))
- `DEC-M-135` Gus, 13/12/2026: O Homya ganha Pets na Casa (Mais da casa › Pets): cada pet com os cuidados (vacina, vermífugo, antipulgas, banho, consulta, unhas) como tarefas que se repetem no Hoje de quem cuida, com revezamento; a ração contada pelo pacote sobe para "P… (thread "Cuidar dos pets da casa" (projeto Homya): o Gus respondeu "boa, quero isso" às 10:17Z à ideia de pets e aprovou os prints em project-files/pets às 10:33Z ("ok"))
- `DEC-M-136` Gus, 13/12/2026: Marcar um cuidado do pet como feito pergunta quanto custou (opcional); o valor vira um gasto comum da Finanças na categoria Pet, ligado ao pet, pago por quem marcou. A página do pet mostra o gasto do mês. (thread "Cuidar dos pets da casa" (projeto Homya): prints aprovados às 10:33Z ("ok"), tela "Feito" com o custo)
- `DEC-M-137` Gus, 13/12/2026: No Plus, a Mya lê a carteirinha de vacina por foto (a pessoa confere antes de criar os lembretes; a foto não fica guardada; 1 pedido da Mya) e a página mostra o custo do pet no ano por parte (ração, banho, saúde, outros). No Grátis os dois… (thread "Cuidar dos pets da casa" (projeto Homya): prints aprovados às 10:33Z ("ok"), tela "Mya e Plus")
- `DEC-M-159` Gus, 13/12/2026: "Em dia" na Casa é uma medida só, em todo lugar (cômodo, Quem fez o quê, Mais da Casa): as tarefas da casa feitas nesta semana sobre as feitas mais as que ainda vencem até domingo ("X de Y na semana"). Só tarefas; as contas ficam em Finanç… (thread "Revisar a UX do app por heurísticas" (projeto Homya): print 8 (decisão A), Gus às 11:47Z ("decido tudo o que voce recomendou"))
- `DEC-M-185` Gus, 14/12/2026: Quem fez o quê mora num lugar só: a página "Na casa" juntou-se a Casa › Quem fez o quê, que ganhou o bloco "Na casa" (o que aconteceu, do mais novo ao mais antigo, com a votação aberta), e "Tudo o que aconteceu na casa" do sino leva para l… (thread "Melhorar a coerência do app inteiro" (projeto Homya), mensagem do Gus às 10:18Z ("começe pelo A, mas ja faça as threads pro B, C e D"), aprovando o grupo B ("Coisas repetidas") da avaliação de coerência)
- `DEC-M-240` Gus, 24/12/2026: As abas organizam e o Hoje executa. A Casa e as Compras viram uma pilha de blocos de resumo, um por parte que a casa usa (Tarefas, Cômodos, Pets, Mural, Custo da casa, Anotações; Lista do mercado, Acabando, Cardápio, Outras listas, Mercado… (thread "Levar a visão de resumo às outras abas" (projeto Homya): "a tela inteira das seções", "outras seções = organizadores, hoje = executor" (21:56Z); "Agora sim, perfeito" ao print 2-telas de project-files/resumo-nas-abas (22:04Z))
- `DEC-M-249` Gus, 27/12/2026, 28/12/2026: O Homya fica só com o essencial da casa: quanto a casa gasta e quem paga, o que fazer e quem faz, o que falta comprar e quem mora. Saem das telas, da Mya e do conector (o código sai; os dados ficam no banco): na Casa, os Pets, o Mural e o … (thread "Enxugar o Homya para o essencial da casa" (projeto Homya): "podemos enxugar o Homya ... deixar o mais centrado as funçoes para qual ele está sendo criado" (23:41Z), "até mesmo configuraçoes e preferencias" (23:42Z); "Liga, pontos da liga, louros, comodos, votacao, para assistir, cardapio da semana ficam ... de resto ok" (23:51Z); prévia do Hoje "OK PERFEITO" (00:08Z); proposta em https://claude.ai/artifact/JiRsKwufwtQxw1f2X3BHhT e prints em project-files/homya-enxuto)
- `DEC-M-268` Marcel, 01/01/2027: O convite e os avisos aparecem na hora em que servem. Quem disse que mora com alguém e ainda está sozinho(a) na casa vê a oferta de chamar a outra pessoa ao criar uma conta ("Quem divide com você?") ou uma tarefa que se repete ("Vamos reve… (thread "Atrair e manter usuários no Homya" (projeto Homya), 01/01/2027, 00:05 (São Paulo): "Aprovar e publicar" no cartão de decisão, depois dos prints em project-files/homya-convite-e-avisos)
