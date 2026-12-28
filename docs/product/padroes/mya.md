# Mya: a cara da IA do Homya

> **Desde 28/12/2026 (DEC-M-249, DEC-M-250):** a Mya é uma só (sem escolher aparência, sem energia nem prêmios) e virou a 5ª aba do menu de baixo, com as estrelinhas
> do Lucide só no menu. No alto das abas fica a foto (abre Você). Onde este guia fala em Sua Mya em Pessoal › Aparência, vale a aba Mya.

> Aprovada pelo Gus em 10/12/2026 (DEC-M-069): o Seixo com brilho às 03:44Z e "ok pode aplicar tudo" às 03:58Z.
> Pedido dele às 03:59Z: "guarda bem os arquivos e documentação da Mya pra podermos mexer nela posteriormente, como customização e alterações".
> Este é o guia para mexer nela. Os protótipos e os prints aprovados estão em [docs/design/mya/](../../design/mya/README.md).

## Onde está no código

| O quê | Arquivo |
|---|---|
| A peça (o desenho em SVG) | `src/components/ui/mya/Mya.tsx` (`Mya`, `Desenho`, `coresDoBrilho`) |
| Os momentos e o movimento (função pura, testada) | `src/components/ui/mya/pose.ts` (`pose(momento, t, antes)`) |
| O catálogo das partes trocáveis | `src/components/ui/mya/partes.ts` (`PARTES_MYA`, `MYA_PADRAO`, `aparenciaValida`) |
| A escolha da pessoa (guardada no aparelho) | `src/components/ui/mya/aparencia.ts` (`useAparenciaMya`, `trocarAparenciaMya`, chave `homya-mya`) |
| As cores | `src/tema/seda.ts`: tokens `mya-1`, `mya-2`, `mya-3` e a constante `MYA` |
| A aba Mya | `src/app/(abas)/mya.tsx`, rota `/mya` (5ª aba do menu de baixo: Sua Mya com o uso em %, o campo, as conversas e Mais da Mya; DEC-M-250) |
| A fala transcrita | `src/dados/fala.ts` (`useFala`) e `src/dados/regras/fala.ts` |
| O uso em % | `src/dados/regras/usoIA.ts` (`usoEmPorcento`, `contadorDoCampo`) |
| Os testes | `__tests__/mya.test.ts`, `__tests__/uso-ia-campo.test.ts`, `__tests__/seda.test.ts` (contraste das cores) |

## Regras de uso

- A Mya aparece **sempre que a IA aparece**: no botão do alto das abas, ao lado do troféu (abre a conversa desde a DEC-M-222; antes, Sua Mya, DEC-M-171), nos cartões de sugestão (no lugar da faísca), no alto do chat,
  ao lado de cada resposta, nas sugestões do chat, no botão de enviar e enquanto a pessoa fala. Nunca use a faísca (`Sparkles`) para a IA.
- É **uma peça só** (`<Mya tamanho momento />`). Em cada lugar muda só o tamanho e o momento; a aparência vem da escolha da pessoa.
- O degradê da Mya (`mya-1..3`) é **só dela e do campo da IA**: nunca em botão, gráfico ou status. O resto do app segue a cor da casa.
- O texto ao lado dela fica sempre neutro (`texto`, `texto-suave`), para o contraste AA. As cores são só da borda, do brilho e da luz.
- A Mya é enfeite para o leitor de tela: quem a usa dá o rótulo (o botão "Enviar", a linha "Sua Mya").
- Nas esperas de dentro do app, ela aparece no momento `pensando` (Gus 10/12/2026): no alto do carregamento das telas (`CarregandoSeda`, com a frase ao lado)
  e no lugar da rodinha enquanto o chat espera o cartão. A abertura do app (splash) segue com o "homya.", que é a marca.
- Com "reduzir movimento" ligado no aparelho, ela fica parada (só troca de cara entre os momentos). Em listas longas, use `parada`.

## Nos textos: "Mya", não "IA" (DEC-M-071)

Todo texto que a pessoa lê sobre a IA do Homya diz "Mya" ("Organize com a Mya", "pedidos à Mya", "Peça à Mya"). "IA" fica só para outra IA (Conectar a sua IA, ChatGPT, Claude), para a IA da Anthropic que a Mya usa (consentimento, privacidade) e para os nomes internos do código. Texto novo já nasce assim.

## Cores

A Mya usa **três tons da cor da casa** (Gus 10/12/2026, 04:21Z, opção A: o coral, o rosa e o roxo do primeiro desenho "destoavam do tema").
Os tokens `mya-1`, `mya-2` e `mya-3` saem de `CORES_DA_CASA[].mya` em `src/tema/seda.ts` (`coresSeda` os põe no lugar):

| Cor da casa | Escuro | Claro |
|---|---|---|
| Verde | #4CC38A, #36B9C9, #8FE3B5 | #087450, #0F7A86, #1F7A55 |
| Azul | #7AAEFF, #5ED3E0, #A9A0FF | #2F6FDB, #0F7A86, #5B4FD1 |
| Âmbar | #F2B154, #F08A5D, #F7D08A | #9A5B00, #B4570B, #8A6A00 |
| Ametista | #B79CFF, #8FA8FF, #E0B8FF | #7A4FD1, #3D6FE0, #9B3FBF |

Todos passam 3:1 sobre o fundo e o vidro nos dois temas (`__tests__/seda.test.ts`). Em Sua Mya, "Cor do brilho" começa em "Da casa";
as outras fixam uma cor mesmo se a casa trocar. A borda e a luz do campo da IA dão uma volta a cada 5 s (`MYA.giroS`).
Trocar a paleta = mudar só esses valores; nenhuma tela muda.

## O corpo

Tudo num quadro de 200 × 200 (abaixo de 40 px, o desenho corta as sobras em volta para ela não ficar minúscula):
- **Seixo cheio, a Bala** (Gus 21/12/2026, DEC-M-218, no lugar do vidro escuro, que "não estava ficando legal"): o corpo é cheio com as três cores
  do brilho na diagonal (sempre os tons vivos, os do escuro, nos dois temas), uma sombra suave embaixo para dar volume, o reflexo de bala no alto
  (uma mancha de luz, um ponto) e um risco de luz embaixo, com a borda branca fina. No Grátis (apagada), um véu deixa o corpo mais fosco.
  Os números ficam em `MYA_CORPO.bala` (`src/tema/seda.ts`).
- **Luz embaixo e sombra no chão**: degradês redondos (fazem o papel do desfoque, que o celular não desenha igual em todo lugar).
- **Olhos**: dois traços arredondados de 9 × 22, separados por 30, na cor do corpo quase preta (82% de preto), nos dois temas. Felizes = arcos ^ ^.
- **Brilho**: a estrela de 4 pontas em traço, como os ícones Lucide, em (100, 36), com uma cópia larga e transparente atrás (a luz).

## Os momentos

`pose(momento, t, antes)` devolve a pose de cada instante; trocar de momento desliza da pose anterior para a nova em 0,55 s.

| Momento | Quando usar | O que ela faz |
|---|---|---|
| Esperando | parada, campo vazio | Respira a cada 3,2 s, pisca a cada 2,7 s, o brilho pulsa de leve |
| Ouvindo | microfone ligado | Inclina a cabeça, abre os olhos, o brilho pulsa forte e saem 3 ondas de voz |
| Pensando | depois de enviar | Olha para cima; o brilho dá uma volta a cada 1,5 s, por trás e pela frente |
| Respondendo | o texto chegando | Pula de leve no ritmo da fala, os olhos variam, o brilho cintila |
| Pronto | Aplicar, criar, deu certo | Pulinho com amassado na queda, olhos ^ ^, o brilho estoura em 8 raios; depois de 2,4 s volta sozinha a Esperando |

## Tamanhos por lugar

| Lugar | Tamanho | Momento |
|---|---|---|
| Botão do alto das abas, ao lado do troféu e do sino (DEC-M-171; antes, o botão flutuante da DEC-M-073/098) | `MarcaIA` 17 (Mya de 34) num botão redondo de 44 px | Esperando, com o humor do momento (a peça lê o estado sozinha) e o jeito de se mexer de Sua Mya; apagada no Grátis. O toque abre Sua Mya (`/eu/mya`). Conversar fica com o campo da Mya abaixo do título (`CampoMya`), que tem a estrelinha `Sparkle` no lugar da Mya para ela não se repetir |
| Campo da IA (Criar, guias e prévias) | 30 a 38 px | Esperando |
| Botão de enviar do chat | 40 px (toque de 44) | vazio: Esperando; com texto: vidro claro e setinha; enviando: Pensando; falando: Ouvindo |
| Cartão de sugestão das abas | 56 px, por cima da borda de cima à esquerda (centro a 46 px, 58% acima da borda), cartão inteiro, sem recorte (Gus 10/12, print 23b) | Esperando |
| Alto do chat | 28 px, com o nome "Mya" | Esperando |
| Ao lado de cada resposta | 56 px na coluna da esquerda, a resposta alinhada a ela (Gus 10/12, print 23 "A. Ao lado") | Pensando, Respondendo enquanto chega, Pronto ao aplicar |
| Chat vazio | 84 px | Esperando |
| Sua Mya (prévia) | 150 px | tocar passa pelos momentos |

## A Mya no ícone do app

O celular só troca para ícones que já vêm prontos no build, então existem 4 ícones da Mya: o Seixo em cada cor da casa
(`MyaVerde`, `MyaAzul`, `MyaAmbar`, `MyaAmetista`; Gus 10/12/2026: "somente o seixo normal, sem gota"). Em Aparência › Ícone do app, o primeiro
é "Sua Mya", que usa o da cor do brilho dela (`iconeDaMya` em `src/dados/regras/icone.ts`). Mudar a Mya nunca troca o ícone: a tela Sua Mya não tem botão do ícone (Gus 11/12/2026,
o "Pôr a Mya no ícone do app" logo abaixo de "Usar esta Mya" trocava o ícone de quem só queria guardar a Mya).
Forma, olhos, lugar do brilho e enfeite não entram no ícone. Ficam no Plus. Só no app instalado, e cor nova pede ícone novo num build
novo: gere com `node lojas/icones_mya.js` e acrescente no `app.json`, em `ICONES_APP` e na prévia de `IconeDoApp.tsx`.

## A resposta escrita aos poucos

A resposta aparece crescendo, como no ChatGPT (Gus 10/12/2026): o texto que chega pela rede entra na tela num ritmo calmo (~65 letras por
segundo) e só acelera quando fica muito para trás (`src/dados/regras/escritaDaMya.ts`). Enquanto escreve, a Mya fica em Respondendo e os
cartões da resposta entram só no fim. Com "reduzir movimento", o texto aparece inteiro.

## Personalização (liberada aos poucos)

A aparência é `{ forma, olhos, bochecha, enfeite, brilho, cor, festa, mexer, falar }` (`AparenciaMya`), escolhida em Pessoal › Aparência › Sua Mya
e guardada **neste aparelho** (chave `homya-mya`), como o resto da Aparência. Para valer em todos os aparelhos, um dia ela vai para o perfil no banco
(migração com ok). Quem guardou na versão de antes (5 grupos) ganha o resto do padrão (`aparenciaValida`).

O catálogo (`PARTES_MYA`) tem cada parte com `id`, `nome`, `liberada` e `plus`. O que tem `liberada: false` aparece em Sua Mya trancado.

**Lote 2 (Gus 10/12/2026, 11:46Z "perfeito", DEC-M-072; prints em project-files/mya/lote2):**

| Grupo | Grátis | Plus |
|---|---|---|
| Forma | Seixo, Gota, Mochi, Ovo | Nuvem, Estrela |
| Olhos | Traços, Felizes, Redondos, Com sono, Piscadinha | Brilhantes, Corações |
| Bochechas | Nenhuma, Rosadas | Da cor dela |
| Enfeite | Nenhum, Laço, Óculos, Folhinha | Fone, Coroa, Gorro de Natal, Chapéu de festa |
| Brilho | (a Mya fica apagada) | Em cima, De lado, Dois, Por dentro, Coração, Lua |
| Cor do brilho | (apagada) | Da casa, Verde, Azul, Âmbar, Ametista, Aurora, Pôr do sol, Prata, Ouro, Arco-íris |
| Quando ela termina (o Pronto) | (apagada) | Estouro, Confete, Corações, Estrelinhas |
| Jeito de se mexer | Calma | Calma, Animada, Quietinha (`comJeito` em `pose.ts`) |
| Jeito de falar | (a IA é do Plus) | Direta, Carinhosa, Divertida, Bem curta |

- **Regra**: no Grátis fica o que não depende de luz; tudo que tem brilho é do Plus. A Mya da marca (o padrão) é de todo mundo.
- **Prontas para usar** (`PRONTAS_MYA`): Clássica (a da marca), Soninho, Estudiosa, Festa, Natal, Charmosa. A pronta muda o visual e guarda o jeito de falar.
- **No Grátis**, as partes do Plus aparecem acesas, com a estrelinha dourada (`anel-ouro`). Tocar numa delas acende a prévia ("Assim ela fica com o Plus")
  e troca o botão por "Conhecer o Plus" e "Voltar ao que é do Grátis" (`semPartesDoPlus`). Nada do Plus é guardado no Grátis, e quem cancelou o Plus
  vê a Mya sem as partes do Plus (`Mya` usa `semPartesDoPlus` quando está apagada).
- **Enfeite na cabeça** (Folhinha, Coroa, Gorro, Chapéu): o brilho de cima vai sozinho para o lado; no Gorro, para o outro lado. Os enfeites ficam
  dentro do `<G transform={tr}>`, então pulam e inclinam junto com ela.
- **Jeito de falar**: o app manda `jeito` no pedido do chat (`jeitoDeFalarDaMya`), e o servidor acrescenta uma instrução curta (`JEITOS_DE_FALAR` em
  `supabase/functions/homya-mcp/chat.ts`). Muda só o tom; as regras (blocos, cartões, destaque, botões) valem igual. "Direta" é o de sempre e não manda nada.
- **Animações**: `__tests__/mya.test.ts` desenha cada parte de cada grupo em cada momento, nos dois temas, acesa e apagada, e cada forma com cada enfeite,
  e falha se algum número sair torto (NaN, infinito). Rode-o depois de mexer em qualquer parte.

**Para liberar uma parte nova:**
1. Desenhe-a em `Mya.tsx` (a forma em `FORMAS_MYA`, com a altura dos olhos e o alto da cabeça; os olhos no `switch` dos olhos; a cor em `coresDoBrilho`, só com tokens `anel-*`;
   o enfeite por cima do corpo, dentro do `<G transform={tr}>`).
2. Acrescente a parte em `partes.ts`, com `plus` certo. A tela Sua Mya não muda.
3. O teste das animações já passa por ela; acrescente o caso do Grátis × Plus em `__tests__/mya.test.ts`. Prints antes, com o ok do Gus ou do Marcel.

"Nome" foi mostrado como ideia, mas não entrou: a Mya é a marca da IA.

## A energia da Mya e a cara do dia (Gus 13/12/2026, DEC-M-172 a 174)

> **Saiu no enxugamento (Gus 27/12/2026, DEC-M-249)**: a energia, os prêmios e a aparência escolhida da Mya saíram; todos veem a Mya padrão
> (a aparência guardada no aparelho não vale mais). No menu de baixo, e só ali, o ícone dela são as estrelinhas do Lucide (DEC-M-250). O texto abaixo fica como histórico.

- O que a pessoa faz no dia dá energia à Mya **dela** (regras em `src/dados/regras/energiaMya.ts`). A meta é o que está marcado para hoje, de 1 a 5.
- A cara do dia (`HumorMya`: sonolenta, acordou, animada, radiante, dormindo) é um ajuste da pose (`comHumor` em `pose.ts`) que vale só no momento
  Esperando: falando, ouvindo ou pensando ela é como sempre. Nunca triste: com sono os olhos ficam meio fechados; radiante, os olhos sorriem.
- **Toda `Mya` que se mexe já mostra a cara do dia sozinha** (lê `useHumorMya()`, que o `<EnergiaDaMya />` do layout das abas define). Parada (as peças
  de escolher) fica sem humor. Para forçar uma cara (a semana em Sua Mya, a linha da manhã), passe `humor`; `humor={null}` tira.
- Ganhou energia: `pularMya()` faz toda Mya à vista dar o pulinho do Pronto (sem aviso por cima do Desfazer).
- A barra da energia é `BarraDaEnergia` (um pedaço por coisa da meta), de `src/components/eu/EnergiaDaMya.tsx`.
- Prêmios: a cada 5 dias cheios, uma parte de `PREMIOS_MYA` (fora as das Prontas). A parte de prêmio não ganha aparece trancada com um presente e os dias que faltam.

## Uso da IA em %

No lugar de "12 de 300 pedidos" (print 13): até 80%, "4% usado este mês" com a barrinha; de 80% a 99%, em cor de aviso,
"85% usado · renova dia 1"; em 100%, "Você usou tudo deste mês · volta dia 1". O primeiro pedido já conta 1% (nunca "0%" depois de usar).
O aviso de uso ficava no campo das abas, que saiu com a Mya flutuante (DEC-M-073): aparece no chat e no cartão Seu plano, sempre no teste grátis e, no Plus, a partir de 80%. Vale também no cartão Seu plano.

## Fala transcrita

O microfone do chat transforma a fala em texto com o reconhecimento do **próprio aparelho** (expo-speech-recognition no iPhone e no Android;
a Web Speech API na web). Não passa pela IA e não gasta o uso. A Mya fica em Ouvindo, o texto aparece no campo enquanto a pessoa fala,
o microfone vira um quadrado de parar e, ao parar, o texto fica no campo para ela conferir e tocar na Mya para enviar.
- No app instalado, pede um **build novo** (módulo nativo). Num build antigo, o microfone não aparece (sem quebrar a tela).
- Na web, só aparece onde o navegador entende fala (Chrome, Edge, Safari); no Firefox, não.
- Permissões: microfone e reconhecimento de fala, com os textos em `app.json`.

## Campo com mais de uma linha

O campo do chat cresce com o texto, com folga de 12 px em cima e embaixo e as linhas a 1,4 da letra (Gus 10/12/2026).

## Histórico das escolhas (10/12/2026)

03:10Z o Gus deu o nome Mya · 03:25Z nenhuma das 3 primeiras agradou · 03:33Z gostou de Brilho e Seixo · 03:40Z pediu as cores do Firefox
com o brilho girando · 03:44Z escolheu o Seixo com brilho e pediu variações e animações fluidas · 03:47Z pediu a Mya em todo lugar e
personalizável · 03:53Z pediu o uso em % · 03:54Z ficou o coral · 03:56Z aprovou a Mya como botão de enviar e pediu a fala transcrita ·
03:58Z "ok pode aplicar tudo" · 04:08Z sem brilho no Grátis, com brilho no Plus · 04:16Z a paleta destoava do tema · 04:21Z escolheu as cores da casa (opção A). Descartadas: prints 7, 7b, 7c, 7d e 7e (em project-files/mya/prints).
