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
- **Moedas do Plus** (Gus 01/11): pessoais, só de quem paga o Plus, em Seu perfil › Recompensas (`/eu/recompensas`, `/eu/moedas`).
  O app nunca dá moedas: quem dá é a contagem de madrugada no banco (v170, `private.coin_award`) e quem gasta é `coin_redeem`;
  a tela lê `coin_state` (`dados/moedas.ts`). Regra de ganho nova = o banco e `REGRAS_DAS_MOEDAS` juntos, com o limite à vista
  em Como ganhar moedas. Sem Pix, sem mês de Plus grátis, sem sorteio nem prêmio por posição (promoção comercial); a liga não dá moedas.
- **Benefícios** (Gus 01/11): o catálogo das moedas é cadastrado pelo admin do app (`app_admins`, `useAdminDoApp`) em Seu perfil › Só para o admin ›
  Benefícios (`/eu/beneficios`): nome, tipo, preço, limite do mês, a chave "Aparece em Recompensas" e os códigos do parceiro colados um por linha
  (`separarCodigos`, até 500 por vez). O banco confere de novo (v171: `coin_admin_list`, `coin_admin_save`, `coin_admin_codes`) e grava em `admin_log`;
  os códigos nunca saem pela API. Salvar espera o banco, como a troca, para o admin ver quantos códigos entraram.
<!-- /manual -->

## Funcionalidades (5)

Catálogo: [casa.yaml](../catalogos/funcionalidades/casa.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `gamificacao` | Jogo da casa (pontos, meta e prêmio da semana) | Casa › Pontos e prêmios (/casa/pontos) | implementada | todos |
| · `gamificacao.beneficios` | Benefícios (catálogo das moedas, só admin) | — | implementada | todos |
| · `gamificacao.bordas` | Bordas, títulos e surpresa do dia | — | implementada | todos |
| · `gamificacao.liga` | Liga da casa | — | implementada | todos |
| · `gamificacao.moedas` | Moedas e recompensas do Plus | Seu perfil › Recompensas (/eu/recompensas, /eu/moedas) | escondida | Plus · celular (escondido na web) |

### O que cada uma faz

- **Jogo da casa (pontos, meta e prêmio da semana)** (`gamificacao`): Pontos por tarefa, meta e prêmio da semana, sequência, harmonia, missão em dupla e loja; só com o jogo ligado. _Também: pontos, ranking, meta da casa, prêmio._
- **Liga da casa** (`gamificacao.liga`): A temporada é o mês; a liga sai da média por morador que pontuou e sobe na hora; no dia 1 todas voltam para o Bronze.
- **Moedas e recompensas do Plus** (`gamificacao.moedas`): Pessoais, só de quem paga o Plus; o banco dá (coin_award) e troca (coin_redeem); desligadas por MOEDAS_LIGADAS.

### Regras

Estado das regras das 5 funcionalidades: 1 nos-filhos, 4 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Personalizações (2)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-PERFIL-VISUAL` | Borda, título e emoji do perfil | — | banco, members (título e borda) pela fila | pessoa (na casa) | sim |
| `P-CASA-META` | Meta e prêmio da semana (automática ou escolhida, com votação) | — | banco, households.info pela função da meta | casa | sim |

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I11` | tarefas → gamificacao | existente | complete_task (banco) grava a conclusão e os pontos; a meta da semana, o ranking e a liga somam no banco (league_of_pts, close_house_month). |
| `I32` | gamificacao → plus | existente | As moedas são contadas de madrugada no banco (coin_award, cron homya-moedas) e trocadas por coin_redeem; desligadas por MOEDAS_LIGADAS até a decisão de lançar. |

## Código (27 arquivos, 3574 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/casa/Pontos.tsx` | 650 | Casa › Pontos e prêmios, uma página (Gus, 25/10; a página "pontos" do PWA): | PaginaPontos, useValorDosPontos |
| `src/dados/regras/pontos.ts` | 398 | Pontos e prêmios e Quem fez o quê, sem tela e sem rede (testado em __tests__/pontos-pwa.test.ts, conferido co… | DUO_TITULO, DUO_BONUS, LIVRES_MAX, DIAS_DA_SEQUENCIA, ehBonusDupla, fmtPct, pontosPorSemana, semanasBatidas, historicoDeSemanas, PAUSA_MAX, pausaDeAgora, novaP… |
| `src/dados/pontos.ts` | 320 | Pontos e prêmios, Mural e Quem fez o quê: | usePode, useJogo, useSemanas, useSequencia, useHarmonia, useRanking, lugarNaLiga, usePublicarNaLiga, useLoja, valorDaLoja, useResponderMissao, useDupla, regras… |
| `src/components/casa/Liga.tsx` | 234 | Casa › Liga, uma página só da liga (Gus 08/11: | PaginaDaLiga |
| `src/dados/regras/ligas.ts` | 202 | As ligas entre casas, sem tela e sem rede (testado em __tests__/liga-mensal.test.ts). | LIGA_TOPO, MARCAS, corDaLiga, ligaLigada, minhaCasa, comMinhaCasa, ptsDoMes, paraSubir, diasAteFechar, pedidoDaLiga, contagem, fraseDaLiga, dicaDaLiga, zonas, … |
| `src/dados/regras/moedas.ts` | 159 | Moedas do Plus (Gus, 01/11: | TETO_DO_MES, DIAS_A_LIBERAR, MESES_DE_VALIDADE, DESAFIO_DO_MES, MARCOS_DA_SEQUENCIA, REGRAS_DAS_MOEDAS, NAO_CONTA, milhar, diaMes, ritmoAte, fraseDoTeto, andam… |
| `src/app/(abas)/eu/recompensas.tsx` | 152 | Seu perfil › Recompensas (as moedas do Plus, layout aprovado pelo Gus em 01/11): | Pagina |
| `src/dados/premios.ts` | 148 | O vídeo premiado (Gus, 01/11): | SDK_DO_PREMIO, usePremio |
| `src/components/eu/Beneficios.tsx` | 136 | A janela de um benefício (só admin): | JanelaBeneficio |
| `src/components/casa/Escudo.tsx` | 128 | O brasão de uma liga (Gus, 01/11): | fimDaCoroa, Escudo, NaCoroa |
| `src/dados/beneficios.ts` | 122 | Os benefícios das moedas, para o admin (v171 no banco do app novo). | useAdminDoApp, useBeneficios |
| `src/components/eu/Moedas.tsx` | 113 | As peças das moedas do Plus: | ICONE_DO_ITEM, JanelaDoItem |
| `src/dados/regras/beneficios.ts` | 109 | Seu perfil › Benefícios (só admin, Gus 01/11: | TIPOS_DO_BENEFICIO, precisaDeCodigo, MAX_CODIGOS, separarCodigos, idDoNome, conferirBeneficio, fraseDoPreco, detalheDoBeneficio, avisoDoBeneficio, formDe, bene… |
| `src/components/bordas/Borda.tsx` | 104 | A borda do avatar (css/bordas.css do PWA, redesenhada em SVG): | ComBorda |
| `src/app/(abas)/eu/moedas.tsx` | 99 | Recompensas › Como ganhar moedas (Gus 01/11: | Pagina |
| `src/dados/moedas.ts` | 97 | As moedas do Plus (v170 no banco do app novo): | MOEDAS_LIGADAS, useMoedas |
| `src/app/(abas)/eu/beneficios.tsx` | 74 | Seu perfil › Benefícios (só admin, Gus 01/11): | Beneficios |
| `src/components/bordas/arte.ts` | 70 | O desenho de cada borda: | ARTE |
| `src/components/bordas/casa.ts` | 52 | As bordas da casa (css/telas.css do PWA, .hav.fr-*): | ARTE_CASA |
| `src/dados/liga.ts` | 52 | O lugar da casa na liga do mês, para a capa da Casa ("Liga Ouro · 3º lugar"), e o fechamento do mês que passo… | useLugarNaLiga, useResultadoDaLiga |
| `src/dados/regras/premios.ts` | 52 | O vídeo premiado (Gus, 01/11: | VIDEOS_DA_CASA, VIDEOS_DA_SURPRESA, fraseDaSurpresaDoVideo, MOLDURAS_DO_VIDEO, modoDoPremio, fraseDaSurpresaDaCasa |
| `src/dados/ligaCasa.ts` | 38 | A liga vista de fora, como o PWA (js/ranking.js): | useCasaDaLiga |
| `src/components/casa/ResultadoDaLiga.tsx` | 31 | O fechamento do mês da liga (Gus, 01/11), uma vez, na primeira abertura dos primeiros dias do mês novo: | ResultadoDaLiga |
| `src/app/(abas)/eu/perfil/bordas.tsx` | 12 | Seu perfil › Perfil › Bordas: | Pagina |
| `src/app/(abas)/eu/perfil/titulo.tsx` | 12 | Seu perfil › Perfil › Título: | Pagina |
| `src/app/(abas)/casa/liga.tsx` | 5 | Casa › Liga (a página está em src/components/casa/Liga.tsx) |  |
| `src/app/(abas)/casa/pontos.tsx` | 5 | Casa › Pontos e prêmios (a página está em src/components/casa/Pontos.tsx) |  |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `house_posts` (exclui, insere), `house_seasons` (le), `households` (altera).

Funções do banco: `coin_redeem`, `coin_set_goal`, `coin_state`, `duo_answer`, `duo_cancel`, `duo_claim`, `duo_propose`, `gift_video`, `house_detail`, `house_ranking`, `house_video`, `house_video_state`, `reward_shop`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/beneficios.test.ts`, `__tests__/editar-casa.test.ts`, `__tests__/liga-e-anuncios.test.ts`, `__tests__/liga-mensal.test.ts`, `__tests__/liga-pedido.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/moedas.test.ts`, `__tests__/paginas-casa.test.ts`, `__tests__/pausa.test.ts`, `__tests__/pontos-pwa.test.ts`, `__tests__/premios.test.ts`. Rodar: `npx jest __tests__/beneficios.test.ts __tests__/editar-casa.test.ts __tests__/liga-e-anuncios.test.ts __tests__/liga-mensal.test.ts __tests__/liga-pedido.test.ts __tests__/ligacoes.test.tsx __tests__/moedas.test.ts __tests__/paginas-casa.test.ts __tests__/pausa.test.ts __tests__/pontos-pwa.test.ts __tests__/premios.test.ts`.

## Problemas conhecidos (9, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-035` | P0 | corrigido | Bloqueado no backend | IA-035 P0 condicional, transparência/privacidade liga — Liga.tsx 92–95 diz só nome/foto/liga/pontos; 160–207 renderiza título, harmonia, medalhas, semanas, ape… |
| `IA-069` | P1 | corrigido | Bloqueado no backend | IA-069 — P1 investigação — dados/pontos.ts 143–161 cache da loja global por casa, saldo potencialmente individual; não usa uid, hook depende de casaId/ligada. … |
| `IA-070` | P1 | aberto | Risco/hipótese de ativação | IA-070 — P1 gate ativação moedas — dados/moedas.ts 67–85 novoId() por chamada de coin_redeem; retry após resposta perdida terá nova chave. RPC pode ter outra p… |
| `IA-071` | P1 | aberto | Risco/hipótese de ativação | IA-071 — P1 gate ativação — eu/moedas.tsx 94 diz saldo guardado após cancelamento; eu/recompensas.tsx 118–148 substitui estado real por exemplo quando Free e i… |
| `IA-072` | P1 | aberto | Limitado no cliente · P1 ativação | IA-072 — P1 gate ativação — dados/moedas.ts 14 flag false só oculta linha no perfil (voce.tsx 59); comentário diz página abre via endereço; 37–46 usa chave loc… |
| `IA-074` | P1 | aberto | Pendente | IA-074 — P1 investigação — regras/pontos.ts 24–33 fallback local para semanas, 36–52 compara metaDa atual/histórica; 230–248 recomputa harmonia até 104 semanas… |
| `F-025` | P2 | aberto | Risco/hipótese de ativação | Grátis vê "Como ganhar moedas" com progresso (moedas são só do Plus) |
| `IA-076` | P2 | aberto | Risco/hipótese de ativação | IA-076 — P2 hipótese de produto — regras/moedas.ts 6–34 prevê até 400/mês, 7 dias pendente, 12 meses validade; marcos 100/300/1000 e várias regras simultâneas.… |
| `F-020` | P3 | aberto | Pendente | "Sequência" quer dizer duas coisas (dias no app e hábito) |

## Oportunidades de evolução (21)

Estados: em análise 21. Nada aqui está aprovado só por estar listado. Arquivo: [gamificacao.yaml](../../evolution/oportunidades/gamificacao.yaml).

- `EVO-02ATAREFAS-005` [em análise; P2] - **IA-027 P2 (modelo de justiça doméstica)**: QuemFez.tsx 276–281 define equilíbrio por distância de divisão…
- `EVO-02ATAREFAS-007` [em análise; P1] - **IA-029 P1 (escopo e privacidade analítica)**: QuemFez.tsx 346–389 passa dados.conclusoes sem filtrar para…
- `EVO-04BGAMIFIC-003` [em análise] Três camadas distintas: (1) progresso pessoal (marcos objetivos e consistência flexível), (2) cooperação…
- `EVO-05CPOSICIO-012` [em análise] 10.000 usuários ativos mensais (não downloads), 1/3/5% pagantes = 100/300/500. Se 100% mensal R$14,90: MRR…
- `EVO-CFINALREPOR-004` [em análise] Essas propostas contrariam decisões registradas no `CLAUDE.md` (menu de 16/11, ligas e moedas de 01/11,…
- `EVO-CINVENTORY-006` [em análise] - Só para o admin: Benefícios (catálogo das moedas), "Ver anúncios neste aparelho", "Liberar tudo"; painel…
- `EVO-CPROPOSTAS-002` [em análise] O app tem 67 rotas, 93 janelas e páginas, 17 tipos de hábito, 15 opções no Criar, 5 moedas de jogo (pts da…
- `EVO-F-020` [em análise; P3] Resolver F-020: "Sequência" quer dizer duas coisas (dias no app e hábito)
- `EVO-F-025` [em análise; P2] Resolver F-025: Grátis vê "Como ganhar moedas" com progresso (moedas são só do Plus)
- `EVO-FINALREPOR-005` [em análise] P-03 gamificação
- `EVO-IA-035` [em análise; P0] Resolver IA-035: Opt-in explícito casa e morador, preview dos dados, pseudônimo opcional, exclusão imediata de cache e RPC pública, não…
- `EVO-IA-069` [em análise; P1] Resolver IA-069: dados/pontos.ts 143–161 cache da loja global por casa, saldo potencialmente individual; não usa uid, hook depende de…
- … +9 (veja o arquivo)

## Decisões do proprietário (2)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-016` Gus, 01/11/2026: Ligas (Gus 01/11): a temporada é o mês. (main:CLAUDE.md#L63)
- `DEC-019` Gus, 01/11/2026: Moedas do Plus (Gus 01/11): pessoais, só de quem paga o Plus, em Seu perfil › Recompensas (`/eu/recompensas`, `/eu/moedas`). (main:CLAUDE.md#L75)
