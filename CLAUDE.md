# Homya (app novo): guia do projeto

Leia antes de mexer. Tudo em pt-BR (código, comentários, textos, commits). Detalhes de uso: `LEIA-ME.md`.
As regras do Expo para IAs estão em `AGENTS.md` (o Expo muda a cada versão: confira a documentação da versão do `package.json`).

## Regras
- **O banco é o do PWA** (`casa-em-dia`). Este repositório não tem migrações: mudança no banco é migração no `casa-em-dia`,
  com o ok do Marcel ou do Gus (um "ok" ao pedido que inclui a migração já basta, Gus 01/11). Regra do banco nunca fica só no app.
- **Sair é só deste aparelho** (`signOut({ scope: 'local' })`): o padrão do Supabase apaga o login de todos os aparelhos da pessoa.
- **Segredos**: só a chave pública do Supabase, e só no `.env` (fora do git). A `service_role` nunca entra aqui.
- **Toda gravação passa pela fila** (`gravarLinha`, `chamarFuncao` em `src/dados/fila.ts`): a tela muda na hora e funciona sem internet.
  A leitura relê só o que mudou (`src/dados/partes.ts`): função nova do banco na fila = uma linha em `RPC_TABELAS`; o cliente tem os tipos do banco (`src/dados/banco.tipos.ts`, gerado: depois de cada migração, gere de novo; `chamarFuncao` e `gravarLinha` só aceitam nome que existe, e `solto` é o cliente sem tipos para o argumento null de propósito); tabela nova = uma parte em `PARTES` e as linhas dela em `TABELA_PARTES` (`regras/leitura.ts`).
- **Cores só por token** (`src/tema/tokens.ts` = o design system v5): classes `bg-primary`, `text-muted-foreground`…, ou `useTema().cores`
  quando a cor vai em JavaScript. Nada de cor fixa. Regra 60-30-10: a cor de destaque só no que se toca.
- **Identidade "Suave"** (Gus 01/11, inspirada no Lóvi; substitui o estilo Ticto): fundo branco quente `#FEFCFB` (Prussian Blue `#0A1128` no escuro, Gus 01/11), itens em pílulas
  cinza-claras (`Grupo` desenha cada linha numa pílula de 20 px; `Divisoria` com o nome no meio, em maiúsculas, no lugar do título de bloco; o `Cartao` com o mesmo contorno fino da `Capa`; o círculo por fazer em cinza (`input`) e o feito cheio na cor, Gus 12/11), capa (`Capa`) num
  cartão branco com contorno fino e sem sombra (Gus 12/11), um brilho pastel no alto de toda tela (`LuzDoAlto`, tokens `luz-1..3`), título em semi, saudação
  com o nome na cor de destaque (`text-nome`) e a semana logo abaixo no Hoje. Fonte Hanken Grotesk (peso pela família: `font-leve`…`font-forte`,
  nunca `font-bold`), botão em pílula. Sem degradê: botão, + do menu, anel, barra, fatia e ícone da aba aberta em cor lisa (`degradeDe` devolve
  a mesma cor duas vezes; `FioDoAlto` não desenha nada). Gus 01/11: "esse degradê tá muito feio".
- **Cores** (Gus 01/11): a cor de destaque a pessoa escolhe em Aparência (`PALETAS`: Índigo `#545CE7`, Verde `#25A18E`, Rosa `#C96480`; no
  claro o verde e o rosa escurecem e no escuro o índigo clareia, para o AA) e vai no que se toca, no círculo de feito e no nome do alto. Gráfico e assuntos
  em quatro vizinhas do lilás com a mesma força no OKLCH (lilás, rosa, azul, violeta, `grafico-1..4`), para harmonizar; laranja e verde de
  gráfico saíram (o verde fica só para feito, o vermelho para atrasado). Nenhuma seção tem cor própria (Gus 01/11): o ícone e o círculo de
  todo assunto vão na cor de destaque (`COR_DO_ASSUNTO` aponta tudo para `destaque`, via a prop `cor` de `LinhaItem` e `Linha`); a família fica para gráfico, anel e cartão. Texto
  continua preto ou cinza. O cartão do hábito usa a cor que a pessoa escolheu (`cfg.cor`, `CORES_DO_HABITO`) ou a da sequência (`corDoCartao(i)`);
  o + do cartão em tom sobre tom (fundo suave da cor e o + nela). Avatar sem foto: letra `secondary-foreground` sobre `secondary`.
- **Contraste AA sempre** (Gus 01/11): texto normal 4,5:1 (inclusive o cinza sobre o brilho do alto), texto grande (o nome do alto, o número do
  cartão) 3:1, e o que se toca ou desenha informação 3:1: `input` é a borda do campo, do círculo de marcar e da chave desligada; gráfico, pessoa e
  brilho sobre o cartão e a trilha; a bolinha da chave é `primary-foreground`. Letra pequena nunca na cor do gráfico (use a bolinha da cor ao lado).
  `__tests__/tokens.test.ts` confere cada par; cor nova entra lá.
  Rótulo dentro da rosca: só o número grande; o nome vai na legenda. Menu de baixo (`MenuBrilho`, branco, com a borda fina em cima):
  Hoje · Pessoal · Casa · Compras · Dinheiro (Gus 16/11: na ordem do uso e do seu para o da casa; o começo na primeira aba, como no iFood e no YouTube; as 5 abas com ícone e nome de área,
  coesas; a sua foto fica no alto, não no menu; o Hoje é sempre a página inicial; a rota `/eu` e as chaves `eu` são a aba Pessoal; a Rotina, as Tarefas e a Agenda moram no Hoje, em fichas logo abaixo da capa); o + flutua à direita, acima do menu,
  abre o Criar (`CriarJanela.tsx`, Gus 16/11: sem campo de escrever; uma folha curta que sobe de baixo com as 4 opções da seção, `PRIMEIRO_DA_SECAO`, em pílulas duas por fileira, e o resto em Mais opções; cada opção abre a janela ou a página dela, `GRUPOS_CRIAR`; opção nova entra em Mais opções, e só sobe para as 4 com o ok do Gus; abaixo das 4, "Sugeridas para você": até 4 pelo que a pessoa mais abre pelo + no aparelho, depois `ORDEM_SUGERIDAS`, em `sugeridas`) e some ao rolar para baixo (`ui/rolagem.ts`), e ícones de traço do Lucide, a aba aberta (ícone e nome) na cor de destaque (Gus 12/11, o visual da Rotina flexível). Todo ícone do app é do Lucide, pelo `Icone` (o + também); nada de ícone desenhado à mão. Símbolo: o H com o corte sob a barra (`SIMBOLO_H` em `src/components/Logo.tsx`).
- A opção escolhida do segmentado em lilás (`bg-primary`, sobre o trilho `bg-muted`); fichas escolhidas em tom suave (`bg-secondary`, borda `primary`); o filtro
  Pessoal · Casa · os bolsos criados · Tudo em fichas pequenas (`FiltroFichas`). A chave ligada, o ícone da linha, a aba aberta e o foco seguem na cor da paleta.
  Topo com a linha de contexto e o sino, título, uma capa (`Capa`) no alto para o que decide algo, blocos (`Bloco`) e listas abaixo.
- **Escolhas de uma janela em linhas** (Gus 22/10), como nos Ajustes do iPhone: Dia, Hora, Repete, Quem vê, Quem faz… são `Escolha` (`ui/Lista.tsx`)
  dentro de um `Grupo`, com o valor à direita; o toque abre as opções ali mesmo, com o ✓, e `useAberta` deixa uma aberta por vez. Dia e hora juntos:
  `LinhasDiaHora` (`casa/Quando.tsx`). Fichas ficam para escolher várias (dias da semana, a ordem da vez) e para atalhos de um toque.
- **Janela em dois níveis** (projeto de UX, Gus 12/11): à vista só o essencial (o quê, quanto, quando); o resto mora em `MaisOpcoes` (`ui/MaisOpcoes.tsx`),
  uma linha com o resumo do que dá para mudar e, à direita, o que já foi escolhido fora do padrão; abre ali mesmo e começa aberta ao mudar um item.
  Hoje: Nova tarefa, Nova conta, Novo gasto e Novo compromisso. Opção nova que nem todo mundo usa entra dentro dela, nunca à vista.
- **Aparência** (Gus 01/11): o tema (Automático, Claro ou Escuro), a cor de destaque (`EscolherPaleta`) e as Cores do Plus; o daltonismo segue desligado (`TemaProvider`).
- **Um tema só** (Gus 01/11): Pôr do sol e Noite calma saíram. A pessoa troca só a cor de destaque (`PALETAS`), e `coresDe` refaz o app
  inteiro na família dela (`FAMILIAS`, a receita do Índigo, que o Gus aprovou): a de destaque no botão, no +, na aba aberta, no nome do alto, nas
  tarefas e no primeiro cartão; as outras 3 do gráfico vizinhas dela no OKLCH (a conta sempre azul); a luz do alto com o creme no meio.
  Fundos e cores de estado (`success`, `warning`, `destructive`) são iguais em todas; o teste confere. Paleta nova = uma entrada em `PALETAS`,
  `TROCAS`, `FAMILIAS`, `NOMES_DO_HABITO` e `BRILHO_DO_BOTAO` (hoje: Índigo, Verde, Rosa, Azul, Violeta e Grafite), com o AA conferido em `__tests__/tokens.test.ts`.
- **Sem Metas** (Gus 13/11): a seção Metas saiu do app (ninguém tinha criado uma meta) e a Rotina ficou no lugar dela no menu.
  O que era meta mora no lugar do assunto: algo grande em etapas é **projeto** (Tarefas › Mais), dinheiro é **objetivo** (Dinheiro › Plano),
  o que se repete é **hábito** (Pessoal). Linhas `goals` de kind 'meta' antigas ficam no banco e fora das telas (`FORA`).
- **Cartão de número, um só para toda seção** (Gus 31/10): hábito, cômodo, meta, os números de Dinheiro e os blocos das páginas usam `Cartao`
  (`ui/Cartao.tsx`; o `Bloco` já desenha por ele) dentro de `Cartoes`: dois por fileira (o que sobra sozinho fica largo), 132 px no mínimo,
  na ordem ícone e nome → número grande na cor do cartão com a unidade em cinza (o toque do dia no canto) → detalhe e barra no pé. Cores em
  sequência por `corDoCartao(i)`. A `Capa` leva o rótulo em maiúsculas no alto pela prop `rotulo`. Nada de cartão desenhado à mão numa tela.
- **Bolsos** (Gus 02/11): gasto, conta, entrada e compra dizem de qual bolso são (`EscolhaBolso`, no lugar do "Quem vê" em Dinheiro):
  Casa (`private` falso), Pessoal (`private` sem `pocket`) e os que a pessoa cria (`private` com `pocket`, v172). A tabela `pockets` (v174, `useBolsos` em `dados/bolsos.ts`) guarda o bolso criado, mesmo vazio, com a renda do mês (`income`) e o plano dele (`plan`, aberto pelo `PlanoDoBolso`); o item diz o bolso pelo nome:
  a lista sai dos itens (`bolsosDe`; nas telas, `useMeusBolsos`, que junta os de `pockets`, v174), e renomear ou excluir (volta para o Pessoal) muda item por item (`mudarBolso`, Dinheiro › Bolsos).
  Dinheiro e Análises filtram com `useFiltroDeBolso` (Pessoal · Casa · criados · Tudo, também morando sozinho(a)); a soma dos bolsos dá o Tudo
  (`__tests__/bolsos.test.ts`). Lugar novo que soma dinheiro: respeite o bolso (`dadosDoBolso`, `idasDaVista`).
- **Ligas** (Gus 01/11): a temporada é o mês. A liga sai da média de pontos por morador que pontuou no mês e sobe na hora ao passar da marca
  (`MARCAS` em `regras/ligas.ts` = `league_marks` no banco, v169; Lenda com 1000); ninguém cai no mês e, no dia 1, todas voltam para o Bronze
  (`close_house_month`, guardado em `house_seasons`). Vale desde o primeiro dia, sem outras casas e para quem mora sozinho(a) (`ligaLigada`).
  Na Casa, a liga fica na capa do resumo, ao lado do "Em dia" (`ResumoDaCasa`, Gus 02/11: escudo, nome e lugar; tocar abre Pontos e prêmios ›
  Liga, com a vizinhança e a casa para passar, `rival`), a posição na linha da casa do Hoje e o fechamento do mês uma vez, nos 7 primeiros dias (`useResultadoDaLiga`). Brasão (`Escudo`): o cristal
  facetado na cor do nome da liga numa coroa de louros que enche a cada liga e fecha na Lenda (`fimDaCoroa`), sem número; `liga-0..9`
  e `faceta-luz`/`faceta-sombra` nos tokens, iguais em todas as paletas, a exceção à família do lilás.
- **Anúncios do Grátis** (Gus 01/11): um anúncio nativo de uma linha e altura fixa no alto de toda seção e página, logo abaixo do título
  (`AnuncioDaTela` na `Tela`); nunca em janela, no Criar, nos ajustes do Seu perfil, no Plus nem no Mercado (`lugarDaRota`). Só no
  celular, no Grátis, com `flags.anuncios`, para responsável e depois de 7 dias (`mostraAnuncio`). O SDK do AdMob ainda não entrou
  (`SDK_DE_ANUNCIOS`): até lá nada aparece. O validador de anúncio nativo do Google (a janelinha sobre o anúncio de teste) fica desligado
  (`GADNativeAdValidatorEnabled: false` no `infoPlist`; Gus 01/11). Nunca dar pontos por anúncio.
- **Moedas do Plus** (Gus 01/11): pessoais, só de quem paga o Plus, em Seu perfil › Recompensas (`/eu/recompensas`, `/eu/moedas`).
  O app nunca dá moedas: quem dá é a contagem de madrugada no banco (v170, `private.coin_award`) e quem gasta é `coin_redeem`;
  a tela lê `coin_state` (`dados/moedas.ts`). Regra de ganho nova = o banco e `REGRAS_DAS_MOEDAS` juntos, com o limite à vista
  em Como ganhar moedas. Sem Pix, sem mês de Plus grátis, sem sorteio nem prêmio por posição (promoção comercial); a liga não dá moedas.
- **Benefícios** (Gus 01/11): o catálogo das moedas é cadastrado pelo admin do app (`app_admins`, `useAdminDoApp`) em Seu perfil › Só para o admin ›
  Benefícios (`/eu/beneficios`): nome, tipo, preço, limite do mês, a chave "Aparece em Recompensas" e os códigos do parceiro colados um por linha
  (`separarCodigos`, até 500 por vez). O banco confere de novo (v171: `coin_admin_list`, `coin_admin_save`, `coin_admin_codes`) e grava em `admin_log`;
  os códigos nunca saem pela API. Salvar espera o banco, como a troca, para o admin ver quantos códigos entraram.
- **Vídeo premiado** (Gus 01/11): a surpresa do dia (Seu perfil › Bordas) enche com o uso só no Plus; no Grátis, só com vídeos
  (`VIDEOS_DA_SURPRESA`, uma surpresa por dia). A surpresa da casa (Editar casa › Borda) enche com um vídeo por morador por dia e dá
  as bordas de `MOLDURAS_DO_VIDEO`, que só saem ali; liga, pódio e harmonia continuam só pelo jogo. No Plus o mesmo toque vale sem
  vídeo; web e dependente não têm vídeo (`modoDoPremio`, `regras/premios.ts`). Vídeo nunca dá pontos.
- **Espaço** (curadoria 01/11, Gus): régua 4 · 8 · 12 · 16 · 24 · 32 (dentro da linha · entre pílulas e título→conteúdo · cartões e
  controles empilhados · margem e título da tela→1º bloco · entre blocos · antes do raro). Título de bloco é sempre a `Divisoria`, com a ação
  à direita (`acao`: texto, ou `icone`); a `Capa` leva o `rotulo` em maiúsculas. `Grupo` com mais de uma linha vira um cartão
  com fio (Gus 12/11; `junto` força com uma linha só); pílulas soltas só para o que se marca. Toda tela tem a barra fina de 44 pt ao rolar (`Tela`, nome em
  `tituloBarra` quando difere do título), translúcida com desfoque e fio fino, como a do iPhone; na web, a barra de status do celular segue o tema do app (`corDaBarraDoSistema`). Linha "Novo X" só com a lista vazia. Página de acompanhar entra em `SEM_MAIS` (o + cobria o valor
  à direita). Tela que passa de duas rolagens ganha página: Casa › Na casa (`/casa/atividade`), Casa › Quem mora (`/casa/moradores`),
  Compras › Mercado da casa (`/compras/mercado-da-casa`); a Aparência mora em Ajustes e Minhas casas no alto do Seu perfil.
- **Tamanhos de letra, um por papel** (Gus 16/11: "algumas páginas estão com a fonte maior que outras"): o título de toda aba e página é `tituloGrande` (34; a saudação do Hoje também);
  o número grande de toda `Capa` é `numero` (28), em todas as seções e páginas; o do `Cartao` também (diminui sozinho só quando é longo). `tituloGrande` nunca dentro de capa ou cartão.
- **Painel do admin** (`public/admin.html`, 10/11): o do PWA, no banco novo; só para quem está em `app_admins`. O `config.js` dele é gravado no build da web (`scripts/config-do-painel.js`).
- **Chaves do admin** (`src/dados/chavesDoAdmin.ts`, só para `ADMINS_DE_TESTE`, no grupo "Só para o admin" de Seu perfil): "Ver anúncios neste
  aparelho" (os blocos de teste do Google) e "Liberar tudo" (Gus 01/11: todas as bordas, títulos e enfeites da casa; `tudo` em `CtxPerfil` e
  `Liberados`; o banco deixa por `private.enfeites_livres`, v167, separado de `app_admins`). Chave nova do admin: um `chaveDoAdmin` ali.
- **Rotina** (Gus 12/11): a escala e os tipos de dia moram num `goals` de kind `rotina` (Só eu, `cfg` até 16 KB, v178) e ficam fora das listas de hábitos (`FORA` em `habitos/base.ts`; lista nova de `goals`: tire o kind `rotina`). Trocar a escala nunca reescreve o passado (escala nova com `desde`, tipo que sai vai para `arq`); imprevisto muda só um dia (`trocas`, `atrasos`). Bloco que mostra algo do app: um caso em `conteudoDaLiga` (`regras/rotinaLigas.ts`). A rotina não pressupõe trabalho (Gus 12/11): o primeiro caminho é "Um dia normal" (um tipo só, "Meu dia", sem turno), e o Hoje não mostra selo de tipo nem de escala, só o "Mudar"; texto da Rotina fala de rotina e de dia, e escala só para quem alterna dias (`alternaOsDias`). A página Rotina (abre pela Linha do tempo do Hoje, Gus 16/11; acende a aba Hoje) mostra os próximos dias, o dia escolhido e os tipos de dia; os ajustes (Dias da rotina, aviso antes de dormir, rotinas antigas, apagar) moram em Personalizar › Rotina (`EscolherRotina`).
- **Remédio** (Gus 16/11): Criar › Remédio (`JanelaRemedio`) grava uma tarefa por horário (todo dia, dias da semana com `opts.w` ou a cada N dias com `opts.fix`), com o fim em `repeat_until` e a marca `opts.rem = { g, s, d, i }` (o remédio, a dose de sempre, a deste horário, como tomar) (`regras/remedios.ts`); sem tabela. Tudo que abre uma tarefa com `opts.rem` abre a janela do remédio (os horários juntos); no Hoje, a linha é `LinhaRemedio` (hora e dose). Parar tratamento fecha os horários (`status` done, `repeat_until` hoje) sem apagar, para as doses tomadas (`completions`) continuarem ligadas. Não gasta o limite de tarefas que se repetem.
- **Uma porta só para personalizar** (projeto de UX, Gus 12/11): toda seção termina com "Personalizar esta tela" (`PersonalizarTela`, `comum/Personalizar.tsx`),
  que abre `/eu/personalizar/[secao]`; Seu perfil › Ajustes › Personalizar junta a Aparência, cada tela e O que você usa. Nada de "Editar" solto numa
  tela nem janela de editar: seção nova que a pessoa ajusta = uma entrada em `SECOES_PERSONALIZAR` e o conteúdo em `[secao].tsx`.
- **Use as peças de `src/components/ui`** antes de criar outra; peça nova entra lá e no `index.ts`.
- **Um caminho para criar por tela** (curadoria 01/11, Gus): tela com o campo de anotar no alto (Compras, outra lista, Para assistir) e o Seu
  perfil com os ajustes ficam sem o + flutuante (`SEM_MAIS` em `MenuBrilho.tsx`); o + abre o Criar com os blocos da seção onde a pessoa
  está primeiro (`gruposDaSecao`, Gus 01/11; no Hoje, o de acesso rápido). A linha "Novo X" só
  aparece com a lista vazia, e o vazio não repete o que a capa já diz.
- **Datas e horas num formato** (curadoria 01/11): o que venceu é "venceu ontem" ou "venceu 18/10" (`textoVenceu`), a hora é "19h" ou
  "15h30" (`hora` de `lib/datas`); "Excluir" para tirar algo, "Apagar" só para o registro de um dia.
- **Excluir o que tem coisas ligadas** (Gus, 31/10): sem nada ligado, exclui direto, com Desfazer. Com algo ligado (as tarefas que o hábito
  pôs em Tarefas), pergunta antes com `JanelaExcluir` (numa página) ou `EscolhaExcluir`
  (no lugar do botão, dentro de uma janela já aberta): o que está ligado, onde mora, o que fica e por quê; o Desfazer continua no aviso.
- **Prévia da seção** (Gus, 31/10): a primeira vez numa seção abre "Como funciona" (`Previa`, `ui/Previa.tsx`): 3 passos com título, uma frase, o exemplo feito das peças de verdade num quadro cinza e, no último, o primeiro passo. É uma janela por cima da seção escurecida, com o passo no alto ("Pessoal · 1 de 3"), X, Voltar e Próximo (Gus 02/11: o leigo achou que já era a seção); fica vista assim que abre, e o ? no alto da seção reabre (`useComoFunciona` + `ajuda` da `Tela`). Seção nova: uma entrada em `PREVIAS` (`components/previas/Previas.tsx`), com chave curta (conta para o limite de 100 de `perfil.guias`), e o `ajuda` na `Tela`. Configuração em etapas (`Etapas`, `ui/Etapas.tsx`; a primeira é Montar o seu mês, em Dinheiro) só quando há 4 ou mais decisões feitas uma vez: grava tudo no fim, com um Desfazer só; o que se cria todo dia fica numa janela de um passo.
- **Movimento** (Gus 22/10): sutil, de 150 a 320 ms, e só quando diz algo (deu certo, abriu, mudou de valor); nunca segura o toque.
  Durações e molas em `MOV` (`ui/Movimento.tsx`); toque que aperta com `Apertavel`, valor que enche com `useAte` ou `ArcoQueEnche`,
  trocar o que a seção mostra (vista, filtro, mês) com `Troca`, linha que abre com `SetaQueGira` e `Abre` (ou `abrindo` para as linhas de um Grupo), sempre com o Reanimated
  (que para sozinho com "reduzir movimento" ligado; fora dele, pergunte a `useMenosMovimento`). Nada de animação em laço fora das bordas.
  Concluir dá retorno (Gus 02/11, `ui/Comemorar.tsx`): o círculo da `LinhaItem` estoura (anel e faíscas, `Estouro`) com uma vibração leve (`vibrar`, `expo-haptics`;
  na web só o Android vibra), e a linha fica riscada 420 ms antes de chamar `aoConcluir` (`ANTES_DE_SAIR`); o `Anel` pula quando sobe (o do Seu dia, no Hoje, tem traço grosso, `largura={10}`, Gus 02/11); fechar o dia
  (a última do "Para hoje") chama `useComemorar()`: confetes lisos e o cartão "Dia fechado", com a vibração de sucesso. Momento novo de comemorar: só o
  que fecha algo grande (o dia, a meta), nunca a cada toque.
  Estilo animado (`useAnimatedStyle`) nunca passa por um componente com `cssInterop`: o NativeWind o junta à classe e, no aparelho,
  o Reanimated descarta o objeto inteiro (o botão perde cantos e margem; na web não aparece). `Apertavel` resolve a classe antes da escala.
- **O que vem antes do nome numa linha** (ícone, foto, número; Gus 31/10) vai em `CaixaDoIcone` (`ui/Lista.tsx`; o `IconeTile` já usa): 44 px a partir de 8 px da borda,
  como o círculo da `LinhaItem`, para o ícone e o nome ficarem na mesma coluna em todo cartão; o fio entre as linhas começa no nome (`ml-16`). Nada de `w-6` solto.
- Ícones só do Lucide (`Icone`), traço 2. Toque com pelo menos 44 px. Campo com letra de 17 px. Erro de campo embaixo do campo, nunca em aviso.
- **Campos de número** (Gus 02/11): ninguém digita vírgula, dois-pontos nem barra. `Campo` e `EntradaDeTexto` levam `mascara` (`src/lib/mascaras.ts`), que abre o teclado de números:
  `decimal` (dinheiro e medida: km, kg, litros) enche da direita para a esquerda com duas casas (5 2 0 → 5,20) e, se a pessoa toca a vírgula, fica livre (5,2);
  `tempo` (32 = minutos, 3230 → 32:30, 10500 → 1:05:00), `hora` (730 → 7:30) e `data` (1503 → 15/03, com o ano se vier). Contagem (páginas, rounds, dias, %, quantidade) fica sem máscara, no `number-pad` ou no `decimal-pad`.
- **Teclado** (Gus 01/11): nenhuma tela ou janela abre com o teclado (sem `autoFocus` ao abrir; a pessoa vê as opções e toca no campo).
  `autoFocus` só no campo que aparece por um toque (o "Outro", a "Data final", o comentário). Todo campo tem o "Concluir": o `Campo` já põe;
  `TextInput` solto é `EntradaDeTexto` (`ui/Teclado.tsx`; no iPhone a barra acima do teclado: nas abas o InputAccessoryView, na janela um View comum no pé, `BarraDaJanela`, nunca o InputAccessoryView dentro do Modal; no Android a tecla ✓ nos campos de uma linha).
- **A rolagem vem antes do arrastar** (Gus 02/11): gesto para o lado numa lista só começa com 16 px para o lado e desiste se o dedo subir ou descer 10 px antes (`activeOffsetX`, `failOffsetY`), e leva `touchAction: 'pan-y'` no próprio gesto, para a web rolar a partir dele (no `GestureDetector` ele se perde; foi por isso que o `ReanimatedSwipeable` saiu da `LinhaItem`).
- **Aviso** (`useAviso`) no alto da tela, abaixo da barra de status (Gus 01/11): embaixo ele cobria o botão. Arrastar para cima tira o aviso; o gesto é do `react-native-gesture-handler` (`Gesture.Pan`), nunca `PanResponder`, que no iPhone perde o arrasto.
- **Tocar na aba aberta** volta a tela para o alto (`irAoTopoDaAba` em `ui/rolagem.ts`; a `Tela` à vista rola), como no iPhone (Gus 01/11).
- **Janela que fecha** fica montada com `aberta={false}` (como `JanelaTarefa`), em vez de sumir com `return null`: no iPhone o X da página do passo não fechava (Gus 01/11).
- **Fichas numa linha só** (Gus 02/11): toda fileira de fichas (`Fichas`, `FiltroFichas`, `Atalhos`) rola para o lado, de borda a borda, e nada cai para a linha de baixo (a pílula que sobrava sozinha embaixo parecia quebrada). Não há mais o `rolar`: é sempre assim.
- **Atalhos** (`Atalhos`, `ui/Fichas.tsx`): o que se abre de vez em quando numa seção (Análises, Extrato, Plano no Dinheiro) vira uma
  fileira de fichas com ícone logo abaixo do resumo, no lugar de linhas de menu no fim. Ficha dentro de uma pílula do `Grupo`: `Fichas sobreCartao`.
  A fileira é editável (Gus 02/11, como a da Casa): `AtalhosEditaveis` (`components/comum`) com a ficha "Editar" no fim, que abre Personalizar da seção; quais aparecem e a ordem
  por pessoa (`EscolherAtalhosDaSecao`); ficha só com contorno, sem fundo (Gus 12/11); seção nova = uma `Secao` em `regras/atalhos.ts` (prefixo próprio na tela "hoje" de `set_tela`, que só aceita hoje, casa e compras).
  Linha que só leva a outra página vira ficha, não linha da seção.
- Layout ou navegação novos: prints antes, e aplica só com o ok do Marcel ou do Gus. Cada tela passa pelas 10 heurísticas de Nielsen.
- **Pedir avaliação nas lojas** (Gus 01/11): só a janela de estrelas do sistema (`expo-store-review`), num momento bom (depois de marcar uma tarefa feita) e pelas regras de `regras/avaliar.ts`; nunca uma janela própria antes ("Gostou do app?"), nunca em troca de pontos ou prêmios (as lojas proíbem). Momento novo de pedir: chame `tarefaFeita` ou uma função irmã em `dados/avaliar.ts`, que respeita os mesmos limites.
- **O Hoje é uma linha do tempo** (Gus 16/11, `components/hoje/LinhaDoTempo.tsx`, regras em `regras/linhaDoTempo.ts`): no alto a capa Próxima
  (a próxima coisa do dia, a hora e quanto falta, o Feito ali mesmo, o que vem depois e a barra do dia; à noite, com a rotina, a Hora de dormir).
  Abaixo, o dia em ordem: fio fino com os pontos à esquerda e a hora como rótulo acima de cada coisa ("11h · em 20 min"), nunca numa coluna
  à esquerda (espremia os cartões); os nomes todos na mesma coluna. O Agora é um ponto com halo e a pílula "Agora · 10h40"; o que não tem
  hora e o que venceu vêm logo abaixo dele. A rotina é opção (`rotina` em `DENTRO_DO_HOJE`): os blocos dela entram na mesma linha.
  Coisa nova com hora no dia: um `ItemHoje` com `hora`, desenhado pela mesma `linha(i)` do Hoje.
- **O Resumo do Hoje** (Gus 02/11): um `Cartao` por seção (`ResumoDoHoje`, texto em `regras/resumo-hoje.ts`) com o que espera a pessoa ali hoje
  (o que pede atenção no detalhe, em vermelho), no fim do Hoje por padrão (Gus 02/11); Personalizar › Hoje (`EscolherResumo`) escolhe quais cartões, a ordem
  (`CARTOES_DO_HOJE`, prefixo `r_` na tela "hoje") e no alto ou no fim (`resumoalto`). No fim do Hoje, as pílulas (`PilulasDoHoje`: a surpresa e
  os resumos de uma vez). Seção nova que espera algo no dia: um cartão ali; aviso de uma vez: uma pílula. Nunca um bloco novo no Hoje.
- **Seu perfil pela foto** (Gus 30/10; de novo em 16/11, depois de um dia como aba Você, que ficou extensa): o perfil, os ajustes, a aparência, a ajuda e a conta
  moram em Seu perfil (`/voce`), que abre pela sua foto no alto de toda aba (`VoceTopo`, 36 px, com a borda), ao lado do sino; o Pessoal fica só com o que é seu
  no dia a dia. Linha nova de ajuste ou de conta entra lá, nunca no Pessoal. Nenhuma aba do menu é foto: todas têm ícone.
- **Atalhos: até 4 à vista** (Gus 16/11, lei de Hick): `Atalhos` com `aVista={4}` mostra 4 e um "Mais", que abre o resto ali mesmo (o "Editar"
  aparece depois). Uma coisa num lugar só: o que já é aba do menu não é atalho padrão de outra seção (Compras na Casa, Mercado no Dinheiro).
- **Página ou janela** (Gus 25/10; o padrão completo no documento "Páginas dedicadas: proposta para o app novo"): o que a pessoa
  acompanha e a que volta (um hábito, um projeto, uma conta, Pontos, Para assistir) é uma página, rota própria em `src/app/(abas)` com a
  `Tela` (`voltar` com o nome de onde a pessoa veio, que recua pelo histórico; `aba` acende a aba onde a página mora; `direita` com
  "Editar"), a capa, até 4 seções no `Segmentado` e, no fim, o Acompanhamento. Janela fica para criar, mudar, pagar ou confirmar num
  passo. Rotas com o nome da coisa, no singular, dentro da aba quando só ela abre (`/eu/ajustes`), na raiz quando várias abrem (`/habito/[id]`).
  Página nova = uma linha `Tabs.Screen` em `src/app/(abas)/_layout.tsx` (sem ela, o endereço aberto na web cai no Hoje); com item (`/habito/[id]`), `export default porItem(Pagina, 'id')` (`src/lib/porItem.tsx`), para o estado não passar de um item para outro; nunca `getId` nas abas (a chave nova deixava a velha no caminho e o voltar do Android saía de tudo, Gus 02/11).
- **Erros no Sentry** (Gus 02/11, `dados/erros.ts`): liga só no celular fora do desenvolvimento e na web em homya.app (`sentryLigado`); sai só o id da conta, sem e-mail, IP, cabeçalhos, console nem o "?" dos endereços (`semDadosPessoais`, `migalhaSemDados`, `__tests__/erros.test.ts`); só erros, sem medir velocidade. Erro que uma tela pega e não sobe sozinho: `mandarErro`. O build da web (`npm run build:web`) manda os source maps ao Sentry e tira os `.map` do site (`scripts/sourcemaps-sentry.js`). O `client_errors` do painel continua.
- **Tela que quebra** não deixa o branco sem menu: o `ErrorBoundary` das abas (`ErroDaTela`) mostra Tentar de novo e Ir para o Hoje; na web, o pedaço de uma página que saiu do site com a versão nova recarrega sozinho, já na nova (`dados/versaoNova.ts`, tira a cópia da página do service worker antes).
- **Acompanhamento e Plus** (Gus 25/10): tudo o que se faz é livre. Gráfico, média,
  evolução, comparação e o histórico mais antigo ficam atrás de `useTravas().graficos`, no lugar, nunca escondidos: o gráfico ou a seção de verdade dentro de `PreviaPlus`, borrada com o convite por cima (Gus 25/10); `LinhaPlus` só para os meses de antes (`histDesde`, `FRASE_HISTORICO`). No Grátis, o progresso do dia e da semana é livre, o histórico é o mês atual e há limite de 30 tarefas por fazer e 60 gastos por mês (`cheio`, `fraseDoLimite`). O que se repete é o empurrão para o Plus (Gus 02/11): no Grátis, até 3 contas e 3 tarefas se repetem, 3 hábitos e 1 lista além da do mercado (`PLAN_LIMITS`); passado o limite, a conta e a tarefa nova entram de uma vez (nunca ficam de fora: `deUmaVez` no Anotar), tocar em repetir abre o Plus, e o que já se repete continua.
- **Widgets da tela inicial** (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com
  as cores dos tokens); o desenho fica em `src/widgets/ios.tsx` e `android.tsx`, só com as peças do Expo UI que o widget tem, e o toque
  abre o app no lugar (`homya://`). Valor de dinheiro vai escondido por padrão. Mudou o `app.json` dos widgets: build novo das lojas.
- PR em rascunho primeiro; ao marcar como pronto, o CI (`Testes`) roda uma vez. Merge pelo método "merge".
- **Telas da web no CI** (`testes-web/telas.js`): depois da compilação web, abre todas as rotas de `src/app` com os dados de exemplo
  (`testes-web/dados.js`) e sem internet, no claro (375 px) e no escuro (344 px), e falha com erro na página, tela de erro ou página
  mais larga que a tela. Página nova com `[id]` no caminho: um exemplo em `EXEMPLOS`. `testes-web/rolagem.js` confere, com toque de verdade, que subir começando numa linha que desliza rola a tela. Local: `npx expo export --platform web` e `node testes-web/telas.js pasta-dos-prints`.
- **Plus na web**: escondido e liberado (`planoNoAparelho`). As páginas do Plus ficam dentro de `SoComPlanos` (sem os planos, voltam para o
  Seu perfil); na busca, `parte: 'plus'`; na Ajuda, o que fala das moedas sai (`doPlus`).
- Antes de enviar: `npm run tipos`, `npm run lint` e `npm test`. O lint (`eslint.config.mjs`) liga só as regras que acham bug (sonarjs e os hooks do React); as de estilo e as de alarme falso ficam desligadas, com o motivo ao lado. Regra nova desligada: diga por quê ali.
