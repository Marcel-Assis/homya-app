# Homya (app novo): guia do projeto

Leia antes de mexer. Tudo em pt-BR (código, comentários, textos, commits). Detalhes de uso: `LEIA-ME.md`.
As regras do Expo para IAs estão em `AGENTS.md` (o Expo muda a cada versão: confira a documentação da versão do `package.json`).

## Regras
- **O banco é o do PWA** (`casa-em-dia`). Este repositório não tem migrações: mudança no banco é migração no `casa-em-dia`,
  com o "pode aplicar" do Marcel ou do Gus. Regra do banco nunca fica só no app.
- **Segredos**: só a chave pública do Supabase, e só no `.env` (fora do git). A `service_role` nunca entra aqui.
- **Toda gravação passa pela fila** (`gravarLinha`, `chamarFuncao` em `src/dados/fila.ts`): a tela muda na hora e funciona sem internet.
  A leitura relê só o que mudou (`src/dados/partes.ts`): função nova do banco na fila = uma linha em `RPC_TABELAS`; tabela nova = uma parte em `PARTES` e as linhas dela em `TABELA_PARTES` (`regras/leitura.ts`).
- **Cores só por token** (`src/tema/tokens.ts` = o design system v5): classes `bg-primary`, `text-muted-foreground`…, ou `useTema().cores`
  quando a cor vai em JavaScript. Nada de cor fixa. Regra 60-30-10: a cor de destaque só no que se toca.
- **Identidade (estilo Ticto, Gus 21/10)**: cores só do brand book da Ticto (paleta padrão Índigo e as outras 4 tiradas da marca; o rosa saiu de vez; fora dele só o verde de feito e o vermelho de atrasado, e os temas de cor Pôr do sol e Noite calma, Gus 26/10 e 31/10), fonte Hanken Grotesk (peso pela família: `font-leve`…`font-forte`,
  nunca `font-bold`), caixas com borda fina, botão em pílula. Degradê no sol desfocado (`Sol`, sem borda nenhuma): na capa preta
  do alto da tela (`Capa`) e no fundo do Entrar; nunca dentro do símbolo.
- **Progresso e gráficos sempre no degradê da marca (Gus 21/10)**: barra de progresso, anel, barras de gráfico e fatia de rosca usam os
  degradês da marca (frio índigo → magenta, quente magenta → laranja), por `DEGRADE`/`degradeDe(cores, 'grafico-N')` em `src/tema/tokens.ts`.
  Use as peças `Barra` (com `cor`), `Anel`, `Barras` e `Rosca` (com `deg` em cada fatia) de `ui/Graficos.tsx`; nada de progresso em cor lisa.
  Completo fica no verde de feito. Cartões de uma lista de itens com número (os hábitos do Eu) ganham cada um a sua cor do gráfico
  (a linha de degradê no alto, `FioDoAlto` de `ui/Brilho.tsx`, como no `Bloco`; ícone, número e o botão do toque no degradê). A linha de degradê no alto (`FioDoAlto`, ou `Grupo brilho`; `brilho="quente"` em pontos, prêmio e o que pede atenção) vai só na caixa de número, progresso ou gráfico, nunca numa lista (Gus 22/10), nunca só preto e branco. Rótulo dentro da rosca: só o número grande; o nome vai na legenda. Menu de baixo "Brilho" (`MenuBrilho`, Gus 21/10):
  Metas · Eu · Hoje · Casa · Dinheiro (Gus, 30/10: o Hoje no meio e sempre a página inicial), com Compras dentro da Casa; o + flutua à direita, acima do menu,
  abre o Criar (o campo de escrever e a grade com todas as opções, `GRUPOS_CRIAR`) e some ao rolar para baixo (`ui/rolagem.ts`), e ícones próprios no desenho do H (`IconeHomya`; o Hoje é o símbolo). Símbolo: o H com o corte sob a barra (`SIMBOLO_H` em `src/components/Logo.tsx`).
- **Toda tela segue o manual da marca** (https://claude.ai/artifact/M5tN79DWB3J6or6DcpwmzR, Gus 21/10): nada copia o visual do PWA que está no ar.
  A cor da paleta vai no que se toca (Gus 22/10, o preto no branco deixava o app sem cor). Botões no modelo B (Gus 22/10): o botão
  principal no degradê da marca de cada paleta; o + do menu num círculo no degradê da marca, com brilho embaixo (Gus 26/10); o + do Anotar item em preto (branco no escuro) com só o desenho do + no degradê (`useDegradeDoMais`, Gus 22/10); ícones do menu sempre cheios, cinza na aba fechada e no degradê na aberta (Gus 26/10) (`BRILHO_DO_BOTAO` em `tokens.ts`, `FundoBrilho`/`useBrilho`
  de `ui/Brilho.tsx`; a Grafite fica sem degradê, no preto); a opção escolhida do segmentado em preto no branco (branco no escuro);
  fichas escolhidas em tom suave (`bg-secondary`, borda `primary`); o filtro Seu · Da casa · Tudo em fichas pequenas (`FiltroFichas`).
  A chave ligada, o ícone da linha (sem quadradinho atrás), a aba aberta e o foco seguem na cor da paleta; o círculo de feito fica no verde de feito. Texto continua preto ou branco, e a capa continua preta. Topo com a linha de contexto e o sino, título fino, uma capa (`Capa`) no alto para o que decide algo, blocos (`Bloco`) e listas abaixo.
- **Escolhas de uma janela em linhas** (Gus 22/10), como nos Ajustes do iPhone: Dia, Hora, Repete, Quem vê, Quem faz… são `Escolha` (`ui/Lista.tsx`)
  dentro de um `Grupo`, com o valor à direita; o toque abre as opções ali mesmo, com o ✓, e `useAberta` deixa uma aberta por vez. Dia e hora juntos:
  `LinhasDiaHora` (`casa/Quando.tsx`). Fichas ficam para escolher várias (dias da semana, a ordem da vez) e para atalhos de um toque.
- **Aparência só com o tema** (Gus 22/10): Automático, Claro ou Escuro; a paleta fica no Índigo e o daltonismo desligado (`TemaProvider`).
- **Temas de cor** (Gus 26/10): Seu perfil › Aparência › Cores (Homya, Pôr do sol, Noite calma; os dois no Plus; cada tema com pelo menos 3 cores que se alternam, para não cansar, Gus 31/10). Todo tema tem a mesma estrutura:
  4 cores de brilho (1 início, 2 meio, 3 fundo escuro, 4 ponta quente) e os 4 degradês saem delas pelos papéis de `DEGRADE`
  (principal 1 → 2, quente 2 → 4, 2 → 1 e 3 → 1). Tema novo = uma linha em `TEMAS_COR` (`tokens.ts`); nenhuma tela muda.
  Degradê sempre por `degradeDe`, `FioDoAlto` ou `cores['brilho-N']`, nunca com cor fixa, para seguir o tema.
- **Metas** (Gus, 30/10): a meta é uma linha de `goals` com kind 'meta' e as partes em `cfg.partes` (`src/dados/regras/metas.ts`).
  Uma parte liga o que já existe (hábito, projeto, objetivo de Dinheiro) ou cria o novo na aba dele; o % nunca é gravado, sai na hora
  dos registros. Uma palavra por coisa: **meta** é só a da aba Metas; a dos pontos da casa é o **Desafio da semana**. Item que uma meta usa mostra "Faz parte de" abaixo da capa (`FazParteDe`). A meta é uma trilha de passos (Gus 31/10): `cfg.passos` em ordem e `parte.passo`, lidos por `trilhaDaMeta` (passo feito fora da ordem = "Feito antes da hora", o "Você está aqui" no primeiro que falta); modelo novo = uma linha em `PASSOS_DO_MODELO`. O ritmo fica à vista (Gus 31/10): estado e próximo passo por `estadoDaMeta`, o passo de cada parte por `passoDaParte`, o traço do ideal em `Barra marca`; o peso da parte (`peso`, 2 ou ½) entra na média e a conta abre em "Como chegamos a X%". Modelo novo: uma linha em `CATEGORIAS`. Criar meta é sempre em páginas (`PaginaModelo`: nome → até quando → passos → itens → revisão; Gus 31/10), e a seção abre com a prévia na primeira vez (`PreviaMetas`).
  Cada parte conta por uma medida do tipo dela (`MEDIDAS`: nome, unidade fixa e se o alvo mora no item ou na parte); nada de alvo e unidade soltos. A página da parte abre o formulário completo do tipo em rascunho (`rascunho` em `FormHabito`, `FormObjetivo`, `FormTarefaDaMeta`), e a meta cria tudo junto (curadoria 31/10).
- **Cartão de número, um só para toda seção** (Gus 31/10): hábito, cômodo, meta, os números de Dinheiro e os blocos das páginas usam `Cartao`
  (`ui/Cartao.tsx`; o `Bloco` já desenha por ele) dentro de `Cartoes`: dois por fileira (o que sobra sozinho fica largo), 132 px no mínimo,
  na ordem ícone e nome → número grande na cor do cartão com a unidade em cinza (o toque do dia no canto) → detalhe e barra no pé. Cores em
  sequência por `corDoCartao(i)`. A `Capa` leva o rótulo em maiúsculas no alto pela prop `rotulo`. Nada de cartão desenhado à mão numa tela.
- **Use as peças de `src/components/ui`** antes de criar outra; peça nova entra lá e no `index.ts`.
- **Um caminho para criar por tela** (curadoria 01/11, Gus): tela com o campo de anotar no alto (Compras, outra lista, Filmes) e o Seu
  perfil com os ajustes ficam sem o + flutuante (`SEM_MAIS` em `MenuBrilho.tsx`); o + abre o Criar com os blocos da seção onde a pessoa
  está primeiro (`gruposDaSecao`, Gus 01/11; no Hoje, o de acesso rápido). A linha "Novo X" só
  aparece com a lista vazia, e o vazio não repete o que a capa já diz.
- **Datas e horas num formato** (curadoria 01/11): o que venceu é "venceu ontem" ou "venceu 18/10" (`textoVenceu`), a hora é "19h" ou
  "15h30" (`hora` de `lib/datas`); "Excluir" para tirar algo, "Apagar" só para o registro de um dia.
- **Excluir o que tem coisas ligadas** (Gus, 31/10): sem nada ligado, exclui direto, com Desfazer. Com algo ligado (os itens da meta,
  as tarefas que o hábito pôs em Tarefas, a meta que usa o item), pergunta antes com `JanelaExcluir` (numa página) ou `EscolhaExcluir`
  (no lugar do botão, dentro de uma janela já aberta): o que está ligado, onde mora, o que fica e por quê; o Desfazer continua no aviso.
  Item de meta excluído diz no aviso de que meta saiu (`saiuDasMetas`).
- **Prévia da seção** (Gus, 31/10): a primeira vez numa seção abre "Como funciona" (`Previa`, `ui/Previa.tsx`): 3 páginas com o exemplo feito das peças de verdade, título, uma frase e, na última, o primeiro passo. Seção nova: uma entrada em `PREVIAS` (`components/previas/Previas.tsx`), com chave curta (conta para o limite de 40 de `perfil.guias`). Configuração em etapas (`Etapas`, `ui/Etapas.tsx`; a primeira é Montar o seu mês, em Dinheiro) só quando há 4 ou mais decisões feitas uma vez: grava tudo no fim, com um Desfazer só; o que se cria todo dia fica numa janela de um passo.
- **Movimento** (Gus 22/10): sutil, de 150 a 320 ms, e só quando diz algo (deu certo, abriu, mudou de valor); nunca segura o toque.
  Durações e molas em `MOV` (`ui/Movimento.tsx`); toque que aperta com `Apertavel`, valor que enche com `useAte` ou `ArcoQueEnche`,
  trocar o que a seção mostra (vista, filtro, mês) com `Troca`, linha que abre com `SetaQueGira` e `Abre` (ou `abrindo` para as linhas de um Grupo), sempre com o Reanimated
  (que para sozinho com "reduzir movimento" ligado; fora dele, pergunte a `useMenosMovimento`). Nada de animação em laço fora das bordas.
  Estilo animado (`useAnimatedStyle`) nunca passa por um componente com `cssInterop`: o NativeWind o junta à classe e, no aparelho,
  o Reanimated descarta o objeto inteiro (o botão perde cantos e margem; na web não aparece). `Apertavel` resolve a classe antes da escala.
- **O que vem antes do nome numa linha** (ícone, foto, número; Gus 31/10) vai em `CaixaDoIcone` (`ui/Lista.tsx`; o `IconeTile` já usa): 44 px a partir de 8 px da borda,
  como o círculo da `LinhaItem`, para o ícone e o nome ficarem na mesma coluna em todo cartão; o fio entre as linhas começa no nome (`ml-16`). Nada de `w-6` solto.
- Ícones só do Lucide (`Icone`), traço 2. Toque com pelo menos 44 px. Campo com letra de 17 px. Erro de campo embaixo do campo, nunca em aviso.
- Layout ou navegação novos: prints antes, e aplica só com o ok do Marcel ou do Gus. Cada tela passa pelas 10 heurísticas de Nielsen.
- **Seu perfil pela foto** (Gus 30/10): o perfil, os ajustes, a aparência, a ajuda e a conta moram em Seu perfil (`/voce`), que abre pela
  sua foto no alto de toda aba; o Eu fica só com o que é seu no dia a dia. Linha nova de ajuste ou de conta entra lá, nunca no Eu.
- **Página ou janela** (Gus 25/10; o padrão completo no documento "Páginas dedicadas: proposta para o app novo"): o que a pessoa
  acompanha e a que volta (um hábito, um projeto, uma conta, Pontos, Filmes) é uma página, rota própria em `src/app/(abas)` com a
  `Tela` (`voltar` com o nome de onde a pessoa veio, que recua pelo histórico; `aba` acende a aba onde a página mora; `direita` com
  "Editar"), a capa, até 4 seções no `Segmentado` e, no fim, o Acompanhamento. Janela fica para criar, mudar, pagar ou confirmar num
  passo. Rotas com o nome da coisa, no singular, dentro da aba quando só ela abre (`/eu/ajustes`), na raiz quando várias abrem (`/habito/[id]`).
  Página nova = uma linha `Tabs.Screen` em `src/app/(abas)/_layout.tsx` (sem ela, o endereço aberto na web cai no Hoje); com item (`/habito/[id]`), `getId: ({ params }) => params?.id`, para o estado não passar de um item para outro.
- **Acompanhamento e Plus** (Gus 25/10): tudo o que se faz é livre. Gráfico, média,
  evolução, comparação e o histórico mais antigo ficam atrás de `useTravas().graficos`, no lugar, nunca escondidos: o gráfico ou a seção de verdade dentro de `PreviaPlus`, borrada com o convite por cima (Gus 25/10); `LinhaPlus` só para os meses de antes (`histDesde`, `FRASE_HISTORICO`). No Grátis, o progresso do dia e da semana é livre, o histórico é o mês atual e há limite de 30 tarefas por fazer e 60 gastos por mês (`cheio`, `fraseDoLimite`).
- **Widgets da tela inicial** (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com
  as cores dos tokens); o desenho fica em `src/widgets/ios.tsx` e `android.tsx`, só com as peças do Expo UI que o widget tem, e o toque
  abre o app no lugar (`homya://`). Valor de dinheiro vai escondido por padrão. Mudou o `app.json` dos widgets: build novo das lojas.
- PR em rascunho primeiro; ao marcar como pronto, o CI (`Testes`) roda uma vez. Merge pelo método "merge".
- Antes de enviar: `npm run tipos` e `npm test`.
