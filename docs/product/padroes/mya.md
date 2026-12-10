# Mya: a cara da IA do Homya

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
| A tela Sua Mya | `src/components/eu/SuaMya.tsx`, rota `/eu/mya` (Pessoal › Aparência › Sua Mya) |
| A fala transcrita | `src/dados/fala.ts` (`useFala`) e `src/dados/regras/fala.ts` |
| O uso em % | `src/dados/regras/usoIA.ts` (`usoEmPorcento`, `contadorDoCampo`) |
| Os testes | `__tests__/mya.test.ts`, `__tests__/uso-ia-campo.test.ts`, `__tests__/seda.test.ts` (contraste das cores) |

## Regras de uso

- A Mya aparece **sempre que a IA aparece**: no campo da IA das abas, nos cartões de sugestão (no lugar da faísca), no alto do chat,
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
- **Seixo**: vidro escuro (#26262C → #17171B → #101013; no claro, #FFFFFF → #F6F4F8 → #ECE8F0), com a borda de luz que "vaza" por baixo
  (branco fraco no alto, os tons da casa embaixo).
- **Seda por dentro**: três fitas de luz nas cores do brilho, cortadas pelo corpo, ondulando devagar.
- **Luz embaixo e sombra no chão**: degradês redondos (fazem o papel do desfoque, que o celular não desenha igual em todo lugar).
- **Olhos**: dois traços arredondados de 9 × 22, separados por 30 (claros no escuro, roxo escuro no claro). Felizes = arcos ^ ^.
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
| Campo da IA das abas | 30 a 38 px | Esperando |
| Botão de enviar do chat | 40 px (toque de 44) | vazio: Esperando; com texto: vidro claro e setinha; enviando: Pensando; falando: Ouvindo |
| Cartão de sugestão das abas | 56 px, por cima da borda de cima à esquerda (centro a 46 px, 58% acima da borda), cartão inteiro, sem recorte (Gus 10/12, print 23b) | Esperando |
| Alto do chat | 28 px, com o nome "Mya" | Esperando |
| Ao lado de cada resposta | 56 px na coluna da esquerda, a resposta alinhada a ela (Gus 10/12, print 23 "A. Ao lado") | Pensando, Respondendo enquanto chega, Pronto ao aplicar |
| Chat vazio | 84 px | Esperando |
| Sua Mya (prévia) | 150 px | tocar passa pelos momentos |

## A Mya no ícone do app

O celular só troca para ícones que já vêm prontos no build, então existem 4 ícones da Mya: o Seixo em cada cor da casa
(`MyaVerde`, `MyaAzul`, `MyaAmbar`, `MyaAmetista`; Gus 10/12/2026: "somente o seixo normal, sem gota"). Em Aparência › Ícone do app, o primeiro
é "Sua Mya", que usa o da cor do brilho dela (`iconeDaMya` em `src/dados/regras/icone.ts`); a tela Sua Mya tem "Pôr a Mya no ícone do app".
Forma, olhos, lugar do brilho e enfeite não entram no ícone. Ficam no Plus. Só no app instalado, e cor nova pede ícone novo num build
novo: gere com `node lojas/icones_mya.js` e acrescente no `app.json`, em `ICONES_APP` e na prévia de `IconeDoApp.tsx`.

## A resposta escrita aos poucos

A resposta aparece crescendo, como no ChatGPT (Gus 10/12/2026): o texto que chega pela rede entra na tela num ritmo calmo (~65 letras por
segundo) e só acelera quando fica muito para trás (`src/dados/regras/escritaDaMya.ts`). Enquanto escreve, a Mya fica em Respondendo e os
cartões da resposta entram só no fim. Com "reduzir movimento", o texto aparece inteiro.

## Personalização (liberada aos poucos)

A aparência é `{ forma, brilho, cor, olhos, enfeite }` (`AparenciaMya`), escolhida em Pessoal › Aparência › Sua Mya e guardada **neste aparelho**
(chave `homya-mya`), como o resto da Aparência. Para valer em todos os aparelhos, um dia ela vai para o perfil no banco (migração com ok).

O catálogo (`PARTES_MYA`) tem cada parte com `id`, `nome` e `liberada`. O que tem `liberada: false` aparece em Sua Mya trancado, "Em breve".

| Grupo | Já saiu | Em breve |
|---|---|---|
| Forma | Seixo, Gota | Nuvem, Estrela |
| Brilho | Em cima, De lado, Dois | Por dentro (o desenho já existe) |
| Cor do brilho | Da casa, Verde, Azul, Âmbar, Ametista | Aurora |
| Olhos | Traços, Felizes | Redondos, Com sono |
| Enfeite | Nenhum | Laço, Fone, Gorro de Natal |

**Para liberar uma parte nova:**
1. Desenhe-a em `Mya.tsx` (o corpo em `corpo()`, os olhos no bloco dos olhos, a cor em `coresDoBrilho`, o enfeite por cima do corpo, dentro do `<G transform={tr}>`, para ele acompanhar os pulos).
2. Troque `liberada` para `true` em `partes.ts` (ou acrescente a parte, se for nova). A tela Sua Mya não muda.
3. Acrescente o caso em `__tests__/mya.test.ts` e confira o desenho nos dois temas (prints antes, com o ok do Gus ou do Marcel).
4. Uma parte paga (Plus, evento) ganha a regra junto do `liberada`; quem tinha e perdeu volta ao padrão por `aparenciaValida`.

"Jeito de falar" e "Nome" foram mostrados como ideia nos prints, mas mudam a IA, não só o visual: só entram com o ok do Gus.

## Uso da IA em %

No lugar de "12 de 300 pedidos" (print 13): até 80%, "4% usado este mês" com a barrinha; de 80% a 99%, em cor de aviso,
"85% usado · renova dia 1"; em 100%, "Você usou tudo deste mês · volta dia 1". O primeiro pedido já conta 1% (nunca "0%" depois de usar).
No campo das abas aparece sempre no teste grátis e, no Plus, só a partir de 80%. Vale também no cartão Seu plano.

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
