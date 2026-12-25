# Pontos, liga, prêmios, bordas e moedas (`gamificacao`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: pontos, pts, ranking, liga, ligas, brasão, escudo, prêmio, prêmios, surpresa, borda, bordas, título, nível, moedas, recompensas, benefícios, harmonia, conquista, sequência, loja de pontos. Consulta rápida: `npm run context -- gamificacao`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Ligas** (Gus 01/11): a temporada é o mês. A liga sai da média de pontos por morador que pontuou no mês e sobe na hora ao passar da marca
  (`MARCAS` em `regras/ligas.ts` = `league_marks` no banco, v169; Lenda com 1000); ninguém cai no mês e, no dia 1, todas voltam para o Bronze
  (`close_house_month`, guardado em `house_seasons`). Vale desde o primeiro dia, sem outras casas e para quem mora sozinho(a) (`ligaLigada`).
  Na Casa, a liga fica na capa do resumo, ao lado do "Em dia" (`ResumoDaCasa`, Gus 02/11: escudo, nome e lugar; tocar abre Pontos e prêmios ›
  Liga, com a vizinhança e a casa para passar, `rival`), a posição na linha da casa do Hoje e o fechamento do mês uma vez, nos 7 primeiros dias (`useResultadoDaLiga`). Brasão (`Escudo`): o cristal
  facetado na cor do nome da liga numa coroa de louros que enche a cada liga e fecha na Lenda (`fimDaCoroa`), sem número; `liga-0..9`
  e `faceta-luz`/`faceta-sombra` nos tokens, iguais em todas as paletas, a exceção à família do lilás.
- **Moedas, Recompensas e Benefícios saíram do app** (Gus, 04/12/2026, limpeza do layout novo): as telas, as regras e o cadastro do admin
  foram apagados. O banco (v170 e v171: `coin_award`, `coin_redeem`, `coin_state`, `coin_admin_*` e o cron da madrugada) fica como está
  até o ok do Gus ou do Marcel para tirar.
<!-- /manual -->

## Funcionalidades (5)

Catálogo: [casa.yaml](../catalogos/funcionalidades/casa.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `gamificacao` | Jogo da casa (pontos, meta e prêmio da semana) | Casa › Pontos e prêmios (/casa/pontos) | implementada | todos |
| · `gamificacao.beneficios` | Benefícios (catálogo das moedas, só admin) | — | removida | todos |
| · `gamificacao.bordas` | Anel de luz (borda do perfil e da casa) e títulos | Seu perfil › Perfil › Bordas; avatar da casa | implementada | todos |
| · `gamificacao.liga` | Liga da casa | — | implementada | todos |
| · `gamificacao.moedas` | Moedas e recompensas do Plus | Seu perfil › Recompensas (/eu/recompensas, /eu/moedas) | removida | Plus · celular (escondido na web) |

### O que cada uma faz

- **Jogo da casa (pontos, meta e prêmio da semana)** (`gamificacao`): Pontos por tarefa, meta e prêmio da semana, sequência, missão em dupla e loja; só com o jogo ligado. Fora de vista desde a DEC-M-035 (PLACAR_NA_TELA = false em regras/pontos.ts) e a Harmonia desde a DEC-M-034; ficam a Liga, as bordas, os títulos e o nível. O banco segue somando os pontos. _Também: pontos, ranking, meta da casa, prêmio._
- **Benefícios (catálogo das moedas, só admin)** (`gamificacao.beneficios`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza). O banco fica como está até o ok do Gus ou do Marcel.
- **Anel de luz (borda do perfil e da casa) e títulos** (`gamificacao.bordas`): Homya Seda (Gus, 04/12/2026, escolheu "A. Anel de luz"): perfis e casas ganham um anel fino com luz difusa; o tom segue o nível (cobre 1 a 3, prata 4 a 6, ouro 7 a 9, a cor da casa do 10). Não se escolhe borda; as 73 bordas antigas e a surpresa do dia com vídeo saíram (o banco das bordas e de gift_state fica como está).
- **Liga da casa** (`gamificacao.liga`): Liga da semana (Gus 21/12/2026, retenção, print C, DEC-M-207, v236): a temporada é a semana (segunda a domingo, fecha na segunda às 0h); desde 25/12/2026 (Gus, DEC-M-243, v242) todas as casas públicas disputam num ranking só, de todas as ligas e de todos os tamanhos, pela média por morador que pontuou; o quarto de cima sobe e o quarto de baixo desce (pelo menos uma; quem está no Bronze fica), e com menos de 3 casas sobe pela marca da semana (10 a 250 pts). Antes, grupos de até 5 casas (DEC-M-223, v238), que com poucas casas deixavam alguém quase sozinho. Tarefa, conta paga (10 pts, até 3 por dia), compra (Ida ao mercado) e hábito registrado (5 pts por hábito, até 4 por dia) dão pontos, só na Liga (private.liga_pontos); a tarefa "Só eu" segue sem ponto, menos na casa de uma pessoa (v238). A casa que pontua, ou que usou o app nos últimos 14 dias (v238), entra sozinha no ranking. Antes era o mês com grupos de 20 (DEC-M-084, v212). A página da Liga (aberta pelo troféu ao lado do sino, DEC-M-099) mostra o ranking sempre que há outra casa e alguém pontuou no mês, mesmo com a sua casa em 0 pts (Gus, 08/12/2026, PR #410).
- **Moedas e recompensas do Plus** (`gamificacao.moedas`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza). O banco (coin_award, coin_redeem) fica como está até o ok do Gus ou do Marcel.

### Regras

Estado das regras das 5 funcionalidades: 1 nos-filhos, 3 nao-verificado, 1 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Liga da semana num ranking só (DEC-M-243, v242; antes grupos de até 5, DEC-M-207/DEC-M-223): todas as casas de todas as ligas e de todos os tamanhos (cada casa sobe ou desce a partir da própria liga); sobe o quarto de cima (com ponto na semana) e desce o quarto de baixo, arredondado e pelo menos uma (nunca abaixo do Bronze: quem está no Bronze fica); com menos de 3 casas, sobe pela marca. A página mostra as zonas "Sobem", "Ficam" e "Descem", quanto falta para subir ou sair da descida, e o cartão avisa quando uma casa passou a sua. (`gamificacao.liga`; evidência: `src/dados/regras/ligas.ts#noGrupo`)
- O elo de cada liga é o cristal de vidro da Seda (opção B, Gus 11/12/2026): o mesmo cristal alto, mais facetas a cada 2 ligas, a cor e o brilho dizem o nível. (`gamificacao.liga`; evidência: `src/components/casa/Escudo.tsx#Escudo`)
- A página da Liga é só da casa (Gus 21/12/2026, DEC-M-208): o seu nível e a barra de pontos saíram dela e ficam na página do seu perfil. Só a tarefa da casa conta pontos (a "Só eu" não conta), também para quem mora sozinho(a): a tarefa com cômodo que a Mya cria nasce da casa. (`gamificacao.liga`; evidência: `src/components/casa/Liga.tsx#PaginaDaLiga`)

## Personalizações (2)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-PERFIL-VISUAL` | Título e emoji do perfil (o anel de luz segue o nível, não se escolhe) | — | banco, members (título) pela fila | pessoa (na casa) | sim |
| `P-CASA-META` | Meta e prêmio da semana (automática ou escolhida, com votação) | — | banco, households.info pela função da meta | casa | sim |

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I11` | tarefas → gamificacao | existente | complete_task (banco) grava a conclusão e os pontos; a meta da semana, o ranking e a liga somam no banco (league_of_pts, close_house_month). |
| `I32` | gamificacao → plus | removida | As moedas são contadas de madrugada no banco (coin_award, cron homya-moedas) e trocadas por coin_redeem; a tela e o código do app saíram na limpeza de 04/12/2026 (Gus); o banco fica até o ok do Gus o… |

## Código (18 arquivos, 2579 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/casa/Pontos.tsx` | 651 | Casa › Pontos e prêmios, uma página (Gus, 25/10; a página "pontos" do PWA): | PaginaPontos, useValorDosPontos |
| `src/dados/regras/pontos.ts` | 404 | Pontos e prêmios e Quem fez o quê, sem tela e sem rede (testado em __tests__/pontos-pwa.test.ts, conferido co… | DUO_TITULO, DUO_BONUS, LIVRES_MAX, DIAS_DA_SEQUENCIA, ehBonusDupla, fmtPct, pontosPorSemana, semanasBatidas, historicoDeSemanas, PAUSA_MAX, pausaDeAgora, novaP… |
| `src/dados/regras/ligas.ts` | 344 | As ligas entre casas, sem tela e sem rede (testado em __tests__/liga-mensal.test.ts). | LIGA_TOPO, MARCAS, corDaLiga, O_QUE_PONTUA, ligaLigada, minhaCasa, comMinhaCasa, ptsDoMes, rankingAVista, noGrupo, paraSubir, diasAteFechar, pedidoDaLiga, cont… |
| `src/dados/pontos.ts` | 323 | Pontos e prêmios, Mural e Quem fez o quê: | usePode, useJogo, useSemanas, useSequencia, useHarmonia, useRanking, lugarNaLiga, usePublicarNaLiga, useLoja, valorDaLoja, useResponderMissao, useDupla, regras… |
| `src/components/casa/Liga.tsx` | 246 | Casa › Liga, uma página só da liga (Gus 08/11: | PaginaDaLiga |
| `src/components/casa/Escudo.tsx` | 132 | O elo de uma liga: | fimDaCoroa, Escudo, NaCoroa |
| `src/dados/liga.ts` | 79 | O lugar da casa na liga da semana, para a capa da Casa ("Liga Ouro · 3º lugar"), e o fechamento da semana que… | marcarLigaVista, useLigaVista, useLugarNaLiga, useResultadoDaLiga |
| `src/components/bordas/arte.ts` | 70 | O desenho de cada borda: | ARTE |
| `src/components/bordas/Borda.tsx` | 62 | A borda do avatar na Homya Seda: | nomeDoAnel, FAIXAS_DO_ANEL, ComBorda |
| `src/components/bordas/anel.ts` | 61 | A cor do anel de luz que a pessoa escolhe (Gus 04/12/2026: | CORES_LIVRES, TONS_DO_NIVEL, TOKENS_DA_AURORA, tomDaBorda, NOME_DO_TOM, anelDe, escolhaValida |
| `src/components/bordas/casa.ts` | 52 | As bordas da casa (css/telas.css do PWA, .hav.fr-*): | ARTE_CASA |
| `src/dados/regras/premios.ts` | 52 | O vídeo premiado (Gus, 01/11: | VIDEOS_DA_CASA, VIDEOS_DA_SURPRESA, fraseDaSurpresaDoVideo, MOLDURAS_DO_VIDEO, modoDoPremio, fraseDaSurpresaDaCasa |
| `src/dados/ligaCasa.ts` | 38 | A liga vista de fora, como o PWA (js/ranking.js): | useCasaDaLiga |
| `src/components/casa/ResultadoDaLiga.tsx` | 31 | O fechamento da semana da liga (v236; antes o mês, Gus 01/11), uma vez, na primeira abertura de segunda a qua… | ResultadoDaLiga |
| `src/app/(abas)/eu/perfil/bordas.tsx` | 12 | Ajustes › Perfil › Bordas: | Pagina |
| `src/app/(abas)/eu/perfil/titulo.tsx` | 12 | Ajustes › Perfil › Título: | Pagina |
| `src/app/(abas)/casa/liga.tsx` | 5 | Casa › Liga (a página está em src/components/casa/Liga.tsx) |  |
| `src/app/(abas)/casa/pontos.tsx` | 5 | Casa › Pontos e prêmios (a página está em src/components/casa/Pontos.tsx) |  |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `house_posts` (exclui, insere), `house_seasons` (le), `households` (altera).

Funções do banco: `duo_answer`, `duo_cancel`, `duo_claim`, `duo_propose`, `house_detail`, `house_ranking`, `reward_shop`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/anel.test.ts`, `__tests__/editar-casa.test.ts`, `__tests__/liga-grupos.test.ts`, `__tests__/liga-mensal.test.ts`, `__tests__/liga-pedido.test.ts`, `__tests__/liga.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/paginas-casa.test.ts`, `__tests__/pausa.test.ts`, `__tests__/pontos-pwa.test.ts`, `__tests__/premios.test.ts`. Rodar: `npx jest __tests__/anel.test.ts __tests__/editar-casa.test.ts __tests__/liga-grupos.test.ts __tests__/liga-mensal.test.ts __tests__/liga-pedido.test.ts __tests__/liga.test.ts __tests__/ligacoes.test.tsx __tests__/paginas-casa.test.ts __tests__/pausa.test.ts __tests__/pontos-pwa.test.ts __tests__/premios.test.ts`.

## Problemas conhecidos (9, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-035` | P0 | corrigido | Bloqueado no backend | IA-035 P0 condicional, transparência/privacidade liga — Liga.tsx 92–95 diz só nome/foto/liga/pontos; 160–207 renderiza título, harmonia, medalhas, semanas, ape… |
| `IA-069` | P1 | corrigido | Bloqueado no backend | IA-069 — P1 investigação — dados/pontos.ts 143–161 cache da loja global por casa, saldo potencialmente individual; não usa uid, hook depende de casaId/ligada. … |
| `IA-070` | P1 | corrigido | Risco/hipótese de ativação | IA-070 — P1 gate ativação moedas — dados/moedas.ts 67–85 novoId() por chamada de coin_redeem; retry após resposta perdida terá nova chave. RPC pode ter outra p… |
| `IA-071` | P1 | corrigido | Risco/hipótese de ativação | IA-071 — P1 gate ativação — eu/moedas.tsx 94 diz saldo guardado após cancelamento; eu/recompensas.tsx 118–148 substitui estado real por exemplo quando Free e i… |
| `IA-072` | P1 | corrigido | Limitado no cliente · P1 ativação | IA-072 — P1 gate ativação — dados/moedas.ts 14 flag false só oculta linha no perfil (voce.tsx 59); comentário diz página abre via endereço; 37–46 usa chave loc… |
| `IA-074` | P1 | aberto | Pendente | IA-074 — P1 investigação — regras/pontos.ts 24–33 fallback local para semanas, 36–52 compara metaDa atual/histórica; 230–248 recomputa harmonia até 104 semanas… |
| `F-025` | P2 | corrigido | Risco/hipótese de ativação | Grátis vê "Como ganhar moedas" com progresso (moedas são só do Plus) |
| `IA-076` | P2 | corrigido | Risco/hipótese de ativação | IA-076 — P2 hipótese de produto — regras/moedas.ts 6–34 prevê até 400/mês, 7 dias pendente, 12 meses validade; marcos 100/300/1000 e várias regras simultâneas.… |
| `F-020` | P3 | aberto | Pendente | "Sequência" quer dizer duas coisas (dias no app e hábito) |

## Oportunidades de evolução (21)

Estados: em análise 16, rejeitada 5. Nada aqui está aprovado só por estar listado. Arquivo: [gamificacao.yaml](../../evolution/oportunidades/gamificacao.yaml).

- `EVO-02ATAREFAS-005` [em análise; P2] - **IA-027 P2 (modelo de justiça doméstica)**: QuemFez.tsx 276–281 define equilíbrio por distância de divisão…
- `EVO-02ATAREFAS-007` [em análise; P1] - **IA-029 P1 (escopo e privacidade analítica)**: QuemFez.tsx 346–389 passa dados.conclusoes sem filtrar para…
- `EVO-04BGAMIFIC-003` [em análise] Três camadas distintas: (1) progresso pessoal (marcos objetivos e consistência flexível), (2) cooperação…
- `EVO-05CPOSICIO-012` [em análise] 10.000 usuários ativos mensais (não downloads), 1/3/5% pagantes = 100/300/500. Se 100% mensal R$14,90: MRR…
- `EVO-CFINALREPOR-004` [em análise] Essas propostas contrariam decisões registradas no `CLAUDE.md` (menu de 16/11, ligas e moedas de 01/11,…
- `EVO-CINVENTORY-006` [em análise] - Só para o admin: Benefícios (catálogo das moedas), "Ver anúncios neste aparelho", "Liberar tudo"; painel…
- `EVO-CPROPOSTAS-002` [em análise] O app tem 67 rotas, 93 janelas e páginas, 17 tipos de hábito, 15 opções no Criar, 5 moedas de jogo (pts da…
- `EVO-F-020` [em análise; P3] Resolver F-020: "Sequência" quer dizer duas coisas (dias no app e hábito)
- `EVO-F-025` [rejeitada; P2] Resolver F-025: Grátis vê "Como ganhar moedas" com progresso (moedas são só do Plus)
- `EVO-FINALREPOR-005` [em análise] P-03 gamificação
- `EVO-IA-035` [em análise; P0] Resolver IA-035: Opt-in explícito casa e morador, preview dos dados, pseudônimo opcional, exclusão imediata de cache e RPC pública, não…
- `EVO-IA-069` [em análise; P1] Resolver IA-069: dados/pontos.ts 143–161 cache da loja global por casa, saldo potencialmente individual; não usa uid, hook depende de…
- … +9 (veja o arquivo)

## Decisões do proprietário (14)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-016` Gus, 01/11/2026: Ligas (Gus 01/11): a temporada é o mês. (main:CLAUDE.md#L63)
- `DEC-019` Gus, 01/11/2026: Moedas do Plus (Gus 01/11): pessoais, só de quem paga o Plus, em Seu perfil › Recompensas (`/eu/recompensas`, `/eu/moedas`). (main:CLAUDE.md#L75)
- `DEC-M-027` Gus, 04/12/2026: As bordas de perfis e casas viram um anel fino com luz difusa (Homya Seda). O tom acompanha o nível: cobre (1 a 3), prata (4 a 6), ouro (7 a 9) e a cor da casa (10 em diante); a casa usa a cor da casa. Não se escolhe borda: saem as 73 bord… (thread "Levar o Homya Seda a todas as telas" (projeto Homya), cartão das bordas, opção "A. Anel de luz")
- `DEC-M-029` Gus, 04/12/2026: Revê a DEC-M-027: o anel de luz segue, mas a pessoa escolhe a cor desde o começo: dez cores livres (Verde, Azul, Ametista, Âmbar, Rosa, Vermelho, Ciano, Lima, Branco e Aurora) e Cobre, Prata e Ouro, que se ganham pelo nível. Sem escolha, o… (thread "Levar o Homya Seda a todas as telas" (projeto Homya), prints v42 aprovados às 21:28Z ("liga e cores das bordas aprovados"))
- `DEC-M-034` Gus, 05/12/2026: A Harmonia sai de vista: some de Quem fez o quê (linha e janela), da página da casa na Liga e do texto de Nova casa; na lista de Título da casa, os 9 títulos da harmonia que a casa ainda não ganhou somem (os já ganhos e o em uso ficam). Se… (thread "Tirar a Harmonia que sobrou na Casa" (projeto Homya), cartão "Tirar a Harmonia do app?", opção "Tirar a Harmonia de vista" às 07:44Z)
- `DEC-M-035` Gus, 05/12/2026: O placar sai de vista e o jogo fica só com a Liga: somem Pontos e prêmios (linha, atalho e busca), o desafio e o prêmio da semana (votação, Montar a casa), os combinados, a sequência, a missão em dupla, os pontos para aprovar e os "+pts" n… (thread "Tirar a Harmonia que sobrou na Casa" (projeto Homya), cartão "O que fazer com os pontos e prêmios que ainda aparecem na Casa e no perfil?", opção "Ficar só com a Liga" às 08:03Z)
- `DEC-M-084` Gus, 11/12/2026: A Liga passa a ser em grupos: no mês, cada casa pública disputa num grupo de até 20 casas da mesma liga; a liga não muda durante o mês; no fechamento, as 5 primeiras do grupo (com ponto) sobem uma liga e as 5 últimas descem uma, nunca abai… (thread "Definir a estratégia comercial do Plus" (projeto Homya): cartão "Mudar a Liga para dar vontade de subir?" (recomendação "Grupos de 20, sobe e desce") aceito pelo "finalize sozinho o q ta em andamento" do Gus às 01:29Z; elos "B" do Gus às 01:00Z sobre project-files/estrategia-comercial/v2/elos-B-mesmo-cristal.png)
- `DEC-M-129` Gus, 12/12/2026: O painel do admin ganha a aba Testar a Liga: o admin dá ou tira pontos de Liga do mês, põe a casa noutra liga na hora e apaga os pontos de teste, sempre só na casa dele. O banco confere que é admin (is_app_admin) e grava tudo no admin_log;… (thread "Dar pontos de Liga a mim mesmo pelo painel" (projeto Homya): pedido do Gus às 20:46Z ("coloque uma opcao no painel adm no pwa pra eu me dar pontos de ranking das ligas pra poder testar"))
- `DEC-M-160` Gus, 13/12/2026: Saem os avisos de desafio, meta da semana, ranking e sequência (o push não manda mais week, goal, goalclose, rank e streak, e a escolha "Desafio da semana" sai dos Avisos). Os 6 títulos que pediam sequência ou desafio passam a pedir metas … (thread "Revisar a UX do app por heurísticas" (projeto Homya): print 8 (decisão B), Gus às 11:47Z ("decido tudo o que voce recomendou"))
- `DEC-M-207` Gus, 21/12/2026: A Liga vira semanal (v236): segunda a domingo, fecha na segunda às 0h. Grupos de até 5 casas da mesma liga e do mesmo tamanho (quem mora sozinho só com quem mora sozinho); num grupo de 4 ou 5 sobem as 2 primeiras e desce a última, com 3 so… (thread "Melhorar a retenção do Homya": cartão "A, B e C" às 07:17Z; print project-files/retencao/1-tres-mudancas.png (C))
- `DEC-M-208` Gus, 21/12/2026: A Liga mostra só a casa: o seu nível e a barra de pontos ficam na página do seu perfil. Tarefa da casa conta pontos também para quem mora sozinho(a): a Mya cria a tarefa da casa como da casa (so_minha=false), e a tarefa com cômodo nasce da… (thread "Resolver as anotações dos prints" (21/12/2026): notas do WhatsApp mandadas pelo Gus às 07:06Z ("A liga aparece dados do perfil como a barra de experiência, deveria ser só da casa"; "Quem mora sozinho não pontua na liga?"))
- `DEC-M-223` Marcel, 21/12/2026, 22/12/2026: A Liga começa para todo mundo na segunda (v238): o grupo de até 5 casas junta todas as ligas e todos os tamanhos de casa (quem mora sozinho disputa com as outras, pela média por morador; substitui essa parte da DEC-M-207), e cada casa sobe… (thread "Corrigir entrada das casas na liga" (projeto Homya): "todos os elos disputam entre si independente do ranking, não precisa ter mais casas no bronze pra liga começar" às 23:24Z; e "Junte todas as casas" em 22/12 às 00:18Z, sobre quem mora sozinho)
- `DEC-M-229` Gus, 22/12/2026: Na Liga pontuam só as tarefas (a ida ao mercado inclusive) e as contas pagas. O hábito deixa de pontuar a partir de 28/12/2026, para não tirar pontos no meio da semana (migração v240). (thread "Deixar o Homya 100% para a casa" (projeto Homya), consequência da DEC-M-228: os hábitos saem do Homya)
- `DEC-M-243` Gus, 25/12/2026: A Liga da semana volta a ser um ranking só, com todas as casas públicas que pontuaram ou usaram o app nos últimos 14 dias, de todas as ligas e de todos os tamanhos, cada uma com o seu elo (v242). No domingo à noite, o quarto de cima sobe u… (thread "Corrigir o aviso e o placar da Liga" (projeto Homya): "so esta aparecendo uma casa, de outra pessoa solo, é pra competir e aparecer todas, de todos os elos" (04:46Z) e o cartão "Trocar os grupos de 5 casas por um ranking só com todas as casas?", opção "Ranking único, 1/4 sobe e 1/4 desce" (04:56Z), sobre project-files/liga-todas-as-casas/1-ranking-unico.png)
