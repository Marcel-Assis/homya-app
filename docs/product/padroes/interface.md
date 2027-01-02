# Padrões de interface do app

> Vieram do CLAUDE.md em 24/11/2026, **sem mudança de conteúdo** (cada item é o texto original, com quem decidiu e quando).
> Leia antes de mexer em qualquer tela, janela ou peça. As regras globais (tokens, contraste, ok do Gus para layout) estão no [AGENTS.md](../../../AGENTS.md);
> as de um módulo, na página dele ([modulos/](../modulos/)). Mudou um padrão? Atualize aqui no mesmo PR e registre a decisão em [decisoes.yaml](../catalogos/decisoes.yaml).

Peças: `src/components/ui/` (lista em `ui/index.ts`). Tokens: `src/tema/seda.ts` (Homya Seda, a identidade nova) e `src/tema/tokens.ts` (Suave, até cada tela mudar). Resumo de onde está cada coisa: [design-system.md](../design-system.md).

## Homya Seda: a identidade nova (Gus, 04/12/2026, DEC-M-020)

> **Seda mais limpa e enxuta (Gus, 27 e 28/12/2026, DEC-M-249 a DEC-M-252).**
> - As 5 abas não têm título: o menu de baixo diz onde a pessoa está (Finanças fica só com o mês e as setas). Páginas de dentro mantêm o título.
> - No alto: "homya." à esquerda; o troféu, o sino e a foto (abre Você) à direita. A Mya é a 5ª aba do menu de baixo.
> - Menu de baixo: Casa · Compras · Hoje · Finanças · Mya, todos iguais; cada ícone sempre na cor da área (Casa `cat-casa`, Compras `cat-compras`,
>   Finanças `alerta`, Hoje `texto`, Mya `anel-rosa`); a aba aberta tem uma pílula suave da cor atrás do ícone e o nome em negrito na cor.
> - **Hoje, Casa e Compras não têm cartão no alto** (Marcel, 31/12/2026, DEC-M-260): depois da Mya vem a própria lista (o dia, os cômodos, o que comprar). O cartão principal é só de Finanças; onde este guia fala dele nas outras abas, vale esta regra.
> - **Compras tem um campo só no alto, o Anotar item** (Marcel, 02/01/2027, DEC-M-269), no lugar do campo da Mya. A lista aparece de um jeito só, marcar é um toque e o preço só é perguntado no modo mercado.
> - O campo da Mya fica no alto (em Finanças, logo abaixo do cartão principal), com a borda translúcida que gira (`BordaQueGira`, sem comer os cantos: raio interno = externo − borda).
> - Listas: só a bolinha de marcar em cada linha (a conta marcada é o Paguei, com Desfazer) e, na tarefa de hoje ou atrasada, no Plus, a do cronômetro antes dela (`BolinhaDoTempo`, DEC-M-259); tocar na linha abre o resto. Título 18, linha de baixo 14, mais espaço.
> - A ideia da Mya é uma linha simples, sem neon nem caixa. O fundo é liso, com um brilho leve no canto de baixo.
> - A sugestão do campo convida para o que levaria vários passos à mão ou para uma conclusão tirada dos dados; nunca o que a tela já mostra nem um toque só.

> **Vale para toda tela nova ou redesenhada.** O guia completo, com as prévias de cada peça, é o design system
> [Homya Seda](https://claude.ai/artifact/5KguJ1Af3G3fhkGKGbCmTd). As telas passam do Suave (abaixo) para a Seda **uma a uma, com prints e o ok
> do Gus ou do Marcel**; até lá, o que está abaixo segue valendo nas telas que ainda não mudaram.

- **Cores** em `src/tema/seda.ts` (`coresSeda`, pelo `useSeda()` do `TemaProvider`); nada de cor fixa. Escuro é o padrão. O teste
  `__tests__/seda.test.ts` confere o AA de cada par nos dois temas e nas quatro cores da casa; cor nova entra lá.
- **Escuro e calmo**: fundo quase preto com a luz difusa (`FundoLuz`): duas dobras quase pretas e um trecho curto de brilho que vaza pela borda de
  um cartão, "sem querer". Sem fio fino nas bordas. A luz some antes da lista (`MASCARA_DO_FUNDO`). No claro, a mesma ideia em quase branco.
- **Vidro, não caixa**: todo bloco de informação é um `CartaoVidro` (vidro desfocado, contorno `borda`, fio de `brilho` no topo, raio 22).
  No Android, ou com `solido`, vira `superficie`.
- **Cor com significado**: o botão é invertido (`acao`/`acao-texto`), nunca verde. Cor só em status (`Pilula`: ok, alerta, erro), na faixa da
  categoria (`cat-casa`, `cat-limpeza`, `cat-compras`, `cat-servicos`, `cat-transporte`, `cat-saude`, `cat-lazer`, `cat-outros`) e na foto do
  morador (`morador-1`, `morador-2`). A cor da casa (verde, azul, âmbar, ametista; `CORES_DA_CASA`) pinta só a luz do fundo e o ponto do "homya." (na abertura e no menu da lateral; no alto das abas a foto ficou no lugar dele, DEC-M-245).
  O fundo padrão é o papel de parede Vidro, uma imagem por cor da casa e por tema (`EscolherFundo`, `src/tema/papeis.ts`, DEC-M-176,
  no lugar da Curva e da Dobra; a versão clara, perolada, é a DEC-M-195); a pessoa pode voltar à Luz. A imagem cobre a tela sem distorcer e só corta o alto (`encaixeDoPapel`).
  Papel novo entra nas quatro cores e nos dois temas, com o texto suave 4,5:1 sobre a imagem mesmo na luz de baixo (no escuro, teto de luminância; no claro, piso).
  Conta e gasto levam a cor do tipo (`corDoTipo` em `regras/hojeSeda.ts`, por família: moradia verde, consumo âmbar, mercado azul,
  transporte ciano, saúde rosa, lazer e educação lima, o resto cinza), a mesma na faixa da lista e na barra de "Para onde foi"; tarefa é
  ametista (`cat-limpeza`), que nenhum gasto usa (Gus 06/12/2026).
- **Foco do campo**: na web, o contorno azul do navegador sai só onde o foco aparece de outro jeito (`EntradaDeTexto semContorno`,
  `Campo`): na borda do campo inteiro, no `texto-suave` (3:1). Sem um indicador no lugar, o contorno fica.
- **A Mya é a cara da IA** (Gus, 10/12/2026, DEC-M-069): onde a IA aparece, aparece a peça `Mya` (`src/components/ui/mya`), nunca a faísca.
  O degradê dela (`mya-1..3`, três tons da cor da casa) é só dela e do campo da IA. Guia completo, partes trocáveis e como liberar uma nova: [mya.md](mya.md).
- **A Mya no alto e o campo dela** (Gus, 13/12/2026, DEC-M-171; substitui a Mya flutuante da DEC-M-073, DEC-M-079 e DEC-M-098): nas
  5 abas, a `TelaSeda` (`ia`) põe a Mya pequena num botão redondo no alto, ao lado do troféu e do sino (`MyaDoAlto`); ela mostra o humor do
  momento sozinha (a peça `Mya`), fica apagada no Grátis e abre a conversa, como o campo (DEC-M-222; no Grátis, Sua Mya). Sua Mya (`/eu/mya`: o estado e a aparência) mora em Pessoal › Mais do Pessoal. Logo abaixo do título fica o
  **campo da Mya** (`CampoMya`): uma linha fina de 48 px, de pílula, com a Mya pequena à esquerda (`MarcaIA`, DEC-M-215), sem convite fixo, só as sugestões da aba montadas com o que a casa já tem (DEC-M-177), uma de cada vez:
  a frase não troca sozinha, muda a cada vez que a aba ou a página abre, e só entram as que cabem numa linha (`frasesDoCampo` e `CABE_NO_CAMPO` em `dados/regras/myaDasPaginas.ts`; DEC-M-221), e o microfone à direita quando o aparelho transcreve a fala. O campo rola junto
  com a tela. O toque abre o chat já pronto para escrever (`pedirFocoNoChat`); o microfone abre o chat já ouvindo (`pedirFalaNoChat`); a
  última conversa continua se foi há menos de 1 hora, senão começa uma nova. Não há botão de IA no menu. O `CampoIA` segue como peça
  (guias e prévias). No computador fica igual, no alto da coluna do meio, e o atalho / abre o chat (o "Falar com a Mya" saiu do menu da
  lateral). O + fica embaixo à direita, logo acima do menu (`ALTURA_DO_MENU_COM_FOLGA`), cheio e invertido (cor `acao`, com sombra; DEC-M-242), com 52 px
  (`TAMANHO_DO_MAIS`), sempre à vista ao rolar (DEC-M-085; só sai enquanto um campo tem o foco, `aoDigitar`); o fim de cada aba rola até
  acima dele (`ALTURA_DOS_FLUTUANTES`). Nas outras páginas o + segue redondo e cheio, logo acima do menu; uma tela sem o que criar e com
  botão próprio embaixo tira o + com `tirarOMais` (`ui/rolagem.ts`).
- **Topo enxuto** (DEC-M-033): no alto da aba só a sua foto à esquerda (abre os Ajustes, DEC-M-245; no lugar do "homya.") e o troféu, o sino e a Mya à direita, o título (30) com a linha pequena ao lado, em cinza, na mesma fileira (DEC-M-221), o campo
  da Mya e as abas (`abas` da `TelaSeda`); logo depois, o cartão principal. Avisos e sugestões da IA vêm abaixo do cartão principal, nunca antes.
- **Onde fica cada coisa** (Marcel 21/12/2026, DEC-M-222): uma ideia da Mya só por aba (`CartaoSugestaoIA todos`, logo abaixo do cartão principal); o que pede a
  resposta da pessoa (o acerto que é seu em Finanças, o convite para um hábito junto no Pessoal) fica logo abaixo do cartão; aba com campo próprio de escrever no
  alto (Compras, o Anotar item) tira o da Mya (`ia.semCampo`); as tarefas da casa moram em Casa › Tarefas (eram "Próximas").
- **Sem internet** (`SeloRede`, DEC-M-221): o aviso fica sempre logo abaixo do título, nas abas e nas páginas, com o canto e o contorno dos cartões e numa
  linha só ("Sem internet · 3 mudanças esperam a conexão"). Toda mensagem de erro diz o que fazer em seguida (heurística 9).
- **Valor e status na mesma linha** (a pílula ao lado do número, alinhada pela base); a pílula de status nunca quebra em duas linhas. As pílulas de escolha dos formulários (`PilulasProntas`, `PilulasEscolha`, `Fichas` com `sobreCartao`) quebram de linha,
  para nenhuma opção ficar escondida na borda (DEC-M-255). As `PilulasProntas` ficam em duas colunas da mesma largura; a que sobra ocupa a linha (DEC-M-256).
- **Valor em destaque** num campo: sempre `<Campo grande>`, nunca um tamanho de letra na classe. No celular, a letra que não cabe na altura do campo aparece
  cortada, e na web não se vê (DEC-M-256; barrado em `__tests__/nativo-classes.test.ts`).
- **Agenda** (`LinhaAgenda`): data à esquerda, faixa de 3 px da categoria, nome e detalhe, e o check à direita, onde o polegar alcança.
- **Menu** (`MenuVidro`): Casa · Compras · Hoje · Finanças · Pessoal (DEC-M-179, 14/12/2026; Finanças era Dinheiro até 06/12/2026), ícones poltrona, cesta, linha do tempo, carteira e a pessoa sem círculo (`UserRound`, DEC-M-221), flutuante, de vidro, com o Hoje no meio num botão redondo que sobe.
  Ícones Lucide de contorno, traço 2 (os ícones cheios do Suave saem); aba ligada em `texto`, as outras em `texto-suave`.
- **Letras**: Hanken Grotesk; saudação e números grandes leves (300); campo com 17 px; rótulo de cartão em maiúsculas espaçadas, `texto-suave`.
- **Cada aba mostra o que é dela** (Gus 04/12): o Hoje mostra só o dia (cartão "Hoje na casa", resumo da IA do dia, agenda Hoje e Amanhã com a hora à
  esquerda; detalhe em [modulos/hoje.md](../modulos/hoje.md)); o mês, o gasto e o acerto ficam em Finanças; a semana e a agenda inteira, na Casa. Nada de
  cartão de outra aba "só para preencher".
- **Filtro em abas sublinhadas** (Gus 04/12, DEC-M-022): quando a tela troca o que mostra (Pessoal · Casa · Tudo, os bolsos), é a `AbasSeda`
  logo abaixo do título, nunca uma fileira de pílulas; o + no fim cria e o texto à direita abre a página de cuidar delas.
  Vale também nas subpáginas (lote 4, Gus 04/12 19:56Z): Pontos, Quem fez o quê, Anotações, Para assistir e Tarefas (Hoje · Todas · Semana · Mês;
  "de quem" é o texto à direita, que troca Só as suas › As da casa › De todos). O `Segmentado` fica só para escolha dentro de formulário.
  No Dinheiro (lote 5, Gus 04/12 20:16Z): Análises (bolsos nas abas, "Ver o ano" à direita), Gastos, Histórico e Plano do mês (Pessoal · Casa · Tudo);
  o filtro do extrato é um texto à direita que troca a cada toque.
- **Cena de apresentação** (Marcel 31/12/2026, DEC-M-266): só na tela de entrar, o alto é a cena verde dos prints das lojas (`FundoCena`, cores em
  `CENA_SEDA`), nos dois temas, com o título em dois tons e cartões claros levemente inclinados; os botões ficam numa folha com cantos de 28 na cor do fundo.
  As telas de dentro do app seguem na Seda lisa.
- **Entrada** (lote 8, Gus 04/12 21:06Z; o desenho atual é o da DEC-M-266, acima): a tela inicial mostra a frase "A casa em ordem. Peça e o Homya monta.", um exemplo do que a IA faz
  (`ExemploDaIa`, nunca com nome de pessoa: quem entra pode ter qualquer nome) e só Apple, Google e "Entrar com e-mail"; o e-mail abre o formulário com
  `AbasSeda` (Criar cadastro · Já tenho cadastro, "Voltar" à direita). Com a IA liberada, a 1ª vez no Hoje abre a janela "Peça ao Homya" (`PecaAoHomya`).
- **Liga e anel** (DEC-M-029, Gus 04/12 21:28Z): a liga das casas tem cartão próprio na Casa (`CartaoDaLiga`), abaixo de "A casa na semana";
  o anel de luz do avatar tem dez cores livres e Cobre, Prata e Ouro pelo nível (`bordas/anel.ts`), escolhidas em Bordas e títulos.
- **Check à direita**: o círculo que conclui da `LinhaItem` fica no fim da linha, na mão do polegar (Gus 04/12).
- **Sem fileira de atalhos**: cada página abre pelo bloco que fala dela (o título da seção leva a ela, como "Para onde foi › Análises",
  "Últimos gastos › Extrato", "Limites do mês › Plano"); o número tocado leva ao detalhe. Seções com `SecaoSeda`, linhas de valor com `LinhaSeda`,
  barras com `BarraSeda`. Janela que sobe: `JanelaSeda`. Liga/desliga: `ChaveSeda` (nunca o Switch do sistema, que destoa).
- **Telas enxutas para o uso diário** (Gus 12/12/2026 18:56Z, DEC-M-120: menos informação e carga mental, sem perder o importante):
  1. O **cartão principal fica** e reúne o que importa da aba, com **1 ou 2 números** e as **barras alternadas** (`segmentos`, uma por tarefa/conta): Hoje = Seu dia
     (o atrasado entra no cartão); Casa = Tarefas da semana; Finanças = Falta pagar (uma barra por conta) com
     "Contas a pagar" logo abaixo; Compras e Pessoal no mesmo jeito.
  2. Linha sem frase de baixo quando o título já diz; o feito e o pago recolhem (`LinhaRecolhida`); o que é raro vai para "Mais de <aba>" ou para dentro da
     tela onde se usa (Nota fiscal em Registrar compra, check-up/imprevisto/calendário em Mais de Finanças, os acertos dos outros em "Ver todos os acertos").
  3. **Cada informação e cada botão num lugar só** (Marcel, 31/12/2026, DEC-M-255): o que já aparece em outra aba, no alto da tela ou no + não ganha outro bloco. O campo da Mya fica só nas 5 abas.
  4. Nada de frase repetindo o número, filtro de pessoa na Casa ou "Personalizar esta tela" no corpo da aba.
- **A ordem comum das abas** (redesenho etapa 1, Gus 10/12/2026 03:37Z, DEC-M-066): título (contexto em letra normal, sem maiúsculas), o cartão
  principal que responde uma pergunta, a ideia da Mya numa linha (`CartaoSugestaoIA` jeito `linha`: marca, frase, um botão e o X), "Precisa da sua
  atenção" só quando há (`LinhaAtencao`, com a ação na linha), a lista e "Mais de <aba>". O feito recolhe numa `LinhaRecolhida`; as contas pagas de Finanças recolhem em "N pagas" no fim de "Contas a pagar" (DEC-M-120). A ação da
  linha é uma pílula (`BotaoPilula`, ou `LinhaAgenda` com `acao`). O + é o botão redondo flutuante; nas cinco abas, de vidro, embaixo à direita, e a Mya fica no alto, com o campo dela abaixo do título (DEC-M-171); o ? e o calendário saem do alto (o guia abre sozinho na 1ª vez); o aviso de notificações vira o ponto do sino e
  o pedido fica na janela Avisos. A marca da IA é sempre a `MarcaIA` (a Mya entra no lugar dela, por dentro). A frase do campo muda a cada vez que a aba abre (DEC-M-221).
  Pessoal = "Seu espaço" (registro rápido na linha: `LinhaDoEspaco`, folhas `JanelaComida`, `JanelaLeitura`); Compras abre o modo
  mercado em "Começar compra"; Finanças põe "Falta pagar" em destaque; Casa põe o estado e a liga no cartão do alto e o mural logo abaixo.
- **A luz do fundo fica parada** atrás da rolagem, como papel de parede (Gus 04/12).
- **Ícones do menu** (Gus 04/12): pessoa (Pessoal), poltrona (Casa), linha do tempo parada (Hoje; Gus 04/12 15:41Z, no lugar da órbita que girava), cesta (Compras)
  e barras subindo sem eixos (Finanças; Gus 06/12/2026, DEC-M-043, no lugar da pizza).
- **No computador** (Gus 10/12/2026, DEC-M-077): na web a partir de 1024 px (`useComputador`, `src/tema/largura.ts`), o menu vira o `MenuLateral`
  (o "homya.", Criar, Falar com a Mya e as abas com o Hoje primeiro; atalhos N e /), o conteúdo fica numa coluna de 720 px no meio (`TelaSeda`, `Tela`,
  o chat e o modo mercado) e as janelas abrem no meio da tela (`JanelaNoMeio`, `ui/NoMeio.tsx`). Tela nova com layout próprio (fora da `TelaSeda`/`Tela`)
  limita a largura com `LARGURA_DO_CONTEUDO` ou `margemDaColuna`; botão flutuante novo some no computador (o menu da lateral faz o papel dele).
  O app instalado e a web estreita não mudam. Texto que diz onde algo fica ("no canto de baixo") muda no computador ("no menu da esquerda").

## Estilo Caderno: o padrão do Nivo, à escolha (Gus, 25/12/2026, DEC-M-243)
> **Saiu no enxugamento (Gus, 27/12/2026, DEC-M-249).** O Homya fica só na Seda; a Aparência tem só o Tema. Os ramos `caderno` das
> peças ainda estão no código até serem limpos; peça nova não precisa dizer o que vira no Caderno. O texto abaixo fica como histórico.

O segundo estilo de tela, escolhido em Você › Aparência › Estilo (Caderno ou Seda; o Seda segue o padrão). Prints aprovados em
project-files/tema-caderno. Toda tela feita com as peças da Seda já funciona no Caderno: as peças leem `caderno` de `useSeda()`.
- Quase só texto: sem cartão, contorno nem sombra (CartaoVidro vira só o espaço). A hierarquia vem do tamanho, do peso e do espaço.
- Papel e tinta: fundo #F4F2EC e texto #15140F no claro, #100F0C e #F2F0E8 no escuro (`coresSeda(modo, cor, 'caderno')`). Sem luz nem Vidro.
- Um destaque só, o marca-texto lima (`Realce`): no claro a faixa atrás da palavra, no escuro a palavra em lima. Só no que avança ou foi escolhido.
- Títulos na Bricolage Grotesque (`CADERNO.fonteTitulo`); o resto segue na Hanken Grotesk.
- Blocos: o nome da parte é o título (22), o link em cinza à direita, a frase, o detalhe e as ações em negrito com + (cria) ou → (abre).
- Marcar: círculo cheio de 44 px com anel fino de 3:1. De onde a linha vem: ponto colorido antes do nome do setor, no lugar da faixa.
- Menu: ícone pequeno e palavra, sem vidro; a ativa com o marca-texto. Ícones só no menu.
- Cor da casa e fundo Vidro são do Seda: no Caderno somem de Aparência e ficam guardados. Status, categorias e moradores mantêm as cores.
- Peça nova: se ela desenha cartão, borda, vidro ou pílula, decida o que ela vira no Caderno (normalmente, só o texto).

## Uma versão só de cada peça (Gus, 13/12/2026, DEC-M-158 a DEC-M-162)
Regra do Gus: "tudo precisa estar conciso, nada pode estar diferente de outra coisa por algum motivo". A mesma peça é igual no app todo; a mudança se faz na peça de `src/components/ui`, não tela por tela.
- **Janela** (`Janela`, `JanelaSeda`): nome à esquerda, X redondo à direita, sem "Salvar" no alto (o `aoSalvar` vira o botão fixo embaixo). Quem vê logo abaixo, sempre "A casa | Só eu" (`ChaveQuemVe`; na conta, no gasto e na entrada, `ChaveBolso` com os bolsos depois). Um botão cheio: "Criar" no novo, "Salvar" ao mudar.
- **Botões**: cheio (um por tela), contorno (só a borda, o mesmo canto do `BotaoSeda`) ou texto. Sem caixa cinza, tracejado ou texto verde. Adicionar é a última linha da lista, com o +. Excluir é "Excluir <coisa>" em `tipo="perigo"`: o `Botao` põe a lixeira sozinho.
- **Alternar a vista**: `AbasSeda`. **Escolha única**: pílulas numa linha (`PilulasEscolha`; o `Segmentado` antigo já desenha pílulas).
- **Cartão e seção**: rótulo do cartão principal em `ROTULO_DO_CARTAO` (maiúsculas pequenas, cinza). Título de seção em letra normal, quantidade depois de " · ", ação à direita cinza e com " ›". Ícone de linha sempre cinza (o `Icone` pinta "destaque" de cinza).
- **Status**: atrasado sempre na cor de erro (`LinhaAgenda atrasado`); o check sempre à direita.
- **Vazio**: título, uma frase e no máximo um botão; sem pílulas de exemplo embaixo.
- **Abas**: título = nome do menu (o Hoje fica com a saudação); a linha de cima diz de quem é (a casa, "Só você vê", o mês). O fim é "Mais de <aba>" com as linhas à vista. Nada antes do cartão principal. O + só onde há o que criar (`SEM_MAIS` em MenuBrilho).
- **Nomes e medidas**: Ajustes (a lista) e Seu perfil (nível, título, bordas); Para onde foi; Sua renda / Renda da casa; Gastos; Contas a pagar; recado; semana passada; 1ª aba do hábito = Registrar; "Ana fez: Lavar o box"; datas por extenso; água em copos; dieta em "restam X kcal"; peso em kg; o número uma vez por tela; Quando, Mercado e Bolso da compra em `PilulasDaCompra`.
- **"Em dia" da Casa**: tarefas da casa feitas nesta semana sobre as da semana (`semanaDoComodo`, `cartaoDaSemana`).
- **Cartão principal das 5 abas** (DEC-M-186): rótulo em `ROTULO_DO_CARTAO`, o número grande com a palavra pequena ao lado (`NumeroDoCartao`, letra `NUMERO_DO_CARTAO`: "3 de 6 feitas", "2 de 10 no alvo"), a barra (6 px, vão de 3 px, 16 px acima) e uma linha sobre o mesmo assunto do número. Sem número, a frase no lugar (nunca um "0" solto). Nada de número pequeno no canto.
- **Botão preto: um por tela** (DEC-M-187): só a ação principal (Começar compra, Informar a renda, Montar a casa). O resto é `BotaoPilula` na linha, como "Pôr na lista": Acertar/Recebi no acerto, Paguei/Ainda não, Preparar o mês, Repetir item.
- **Um próximo passo por vez** (DEC-M-188): quando uma aba tem várias portas para o mesmo objetivo (arrumar as contas), um cartão "Seu próximo passo · N de 4" mostra só o próximo, com as ações em pílulas; o resto mora em "Mais de <aba>", em no máximo 5 linhas.

## Identidade, cores e tema (Suave, até cada tela passar para a Seda)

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
- **Aparência** (Gus 01/11): o tema (Automático, Claro ou Escuro), a cor de destaque (`EscolherPaleta`) e as Cores do Plus; o daltonismo segue desligado (`TemaProvider`).
- **Um tema só** (Gus 01/11): Pôr do sol e Noite calma saíram. A pessoa troca só a cor de destaque (`PALETAS`), e `coresDe` refaz o app
  inteiro na família dela (`FAMILIAS`, a receita do Índigo, que o Gus aprovou): a de destaque no botão, no +, na aba aberta, no nome do alto, nas
  tarefas e no primeiro cartão; as outras 3 do gráfico vizinhas dela no OKLCH (a conta sempre azul); a luz do alto com o creme no meio.
  Fundos e cores de estado (`success`, `warning`, `destructive`) são iguais em todas; o teste confere. Paleta nova = uma entrada em `PALETAS`,
  `TROCAS`, `FAMILIAS`, `NOMES_DO_HABITO` e `BRILHO_DO_BOTAO` (hoje: Índigo, Verde, Rosa, Azul, Violeta e Grafite), com o AA conferido em `__tests__/tokens.test.ts`.

## Janelas, escolhas e páginas

- **Escolhas de uma janela em linhas** (Gus 22/10), como nos Ajustes do iPhone: Dia, Hora, Repete, Quem vê, Quem faz… são `Escolha` (`ui/Lista.tsx`)
  dentro de um `Grupo`, com o valor à direita; o toque abre as opções ali mesmo, com o ✓, e `useAberta` deixa uma aberta por vez. Dia e hora juntos:
  `LinhasDiaHora` (`casa/Quando.tsx`). Fichas ficam para escolher várias (dias da semana, a ordem da vez) e para atalhos de um toque.
- **Janela em dois níveis** (projeto de UX, Gus 12/11): à vista só o essencial (o quê, quanto, quando); o resto mora em `MaisOpcoes` (`ui/MaisOpcoes.tsx`),
  uma linha ("Mais detalhes") com o resumo do que dá para mudar e, à direita, o que já foi escolhido fora do padrão; abre ali mesmo.
  Opção nova que nem todo mundo usa entra dentro dela, nunca à vista.
- **Formulários simples** (Gus 12/12/2026, DEC-M-116: "formulário com vários campos à vista dá gasto mental", no app inteiro):
  1. À vista, **só 1 ou 2 campos** (o quê; o valor quando houver).
  2. O resto **vem pronto numa fileira de pílulas** (`PilulasProntas`, `ui/PilulasProntas.tsx`): cada pílula diz o que acontece se a pessoa só
     salvar ("Hoje", "Não repete", "Você paga", "Casa"); tocar numa abre só aquela escolha, ali embaixo, numa linha (`PilulasEscolha`), e
     escolher fecha. A pílula que o texto escrito mudou ("lavar o carro sexta 18h") acende com o contorno da cor da casa.
  3. O raro mora em **Mais detalhes** (`MaisOpcoes`), **fechado também ao abrir um item para mudar**; abre sozinho só quando o erro é de um campo dali.
  4. Fluxo longo **um passo por vez**, com o valor pronto: o hábito escolhe o tipo e depois mostra só o essencial dele; Registrar compra pergunta só
     "Quanto foi" (o preço item por item saiu daqui, DEC-M-269).
  5. **Quem vê no alto, antes do nome** (Gus 12/12/2026, DEC-M-124): a chave `ChaveQuemVe` ("A casa | Só eu", `ui/ChaveQuemVe.tsx`) com a
     frase do que acontece embaixo; nunca numa pílula nem em Mais detalhes. O botão de criar repete a escolha (`paraQuem`: "Criar só para mim").
     Conta, gasto e entrada usam `ChaveBolso` ("De quem é": Casa · Pessoal · bolsos criados, `dinheiro/Bolso.tsx`, botão com `paraOBolso`),
     também morando sozinho; nas outras, morando sozinho, a chave some. Até 3 opções dividem a largura; mais que isso, a fileira rola.
  Hoje: Nova tarefa, Nova conta, Novo gasto, Sua renda, Nova entrada, Novo hábito, Registrar compra, item da compra, Abastecer e o gasto do carro;
  Remédio e Compromisso com Mais detalhes fechado. A dívida da Finanças segue a mesma regra na thread dela.
- **Página ou janela** (Gus 25/10; o padrão completo no documento "Páginas dedicadas: proposta para o app novo"): o que a pessoa
  acompanha e a que volta (um hábito, um projeto, uma conta, Pontos, Para assistir) é uma página, rota própria em `src/app/(abas)` com a
  `Tela` (`voltar` com o nome de onde a pessoa veio, que recua pelo histórico; `aba` acende a aba onde a página mora; `direita` com
  "Editar"), a capa, até 4 seções no `Segmentado` e, no fim, o Acompanhamento. Janela fica para criar, mudar, pagar ou confirmar num
  passo. Rotas com o nome da coisa, no singular, dentro da aba quando só ela abre (`/eu/ajustes`), na raiz quando várias abrem (`/habito/[id]`).
  Página nova = uma linha `Tabs.Screen` em `src/app/(abas)/_layout.tsx` (sem ela, o endereço aberto na web cai no Hoje); com item (`/habito/[id]`), `export default porItem(Pagina, 'id')` (`src/lib/porItem.tsx`), para o estado não passar de um item para outro; nunca `getId` nas abas (a chave nova deixava a velha no caminho e o voltar do Android saía de tudo, Gus 02/11).
- **Janela que fecha** fica montada com `aberta={false}` (como `JanelaTarefa`), em vez de sumir com `return null`: no iPhone o X da página do passo não fechava (Gus 01/11).
- **Excluir o que tem coisas ligadas** (Gus, 31/10): sem nada ligado, exclui direto, com Desfazer. Com algo ligado (as tarefas que o hábito
  pôs em Tarefas), pergunta antes com `JanelaExcluir` (numa página) ou `EscolhaExcluir`
  (no lugar do botão, dentro de uma janela já aberta): o que está ligado, onde mora, o que fica e por quê; o Desfazer continua no aviso.
- **Uma porta só para personalizar** (projeto de UX, Gus 12/11): toda seção termina com "Personalizar esta tela" (`PersonalizarTela`, `comum/Personalizar.tsx`),
  que abre `/eu/personalizar/[secao]`; Seu perfil › Ajustes › Personalizar junta a Aparência, cada tela e O que você usa. Nada de "Editar" solto numa
  tela nem janela de editar: seção nova que a pessoa ajusta = uma entrada em `SECOES_PERSONALIZAR` e o conteúdo em `[secao].tsx`.

## Cartões, espaço e letras

- **Cartão de número, um só para toda seção** (Gus 31/10): hábito, cômodo, meta, os números de Dinheiro e os blocos das páginas usam `Cartao`
  (`ui/Cartao.tsx`; o `Bloco` já desenha por ele) dentro de `Cartoes`: dois por fileira (o que sobra sozinho fica largo), 132 px no mínimo,
  na ordem ícone e nome → número grande na cor do cartão com a unidade em cinza (o toque do dia no canto) → detalhe e barra no pé. Cores em
  sequência por `corDoCartao(i)`. A `Capa` leva o rótulo em maiúsculas no alto pela prop `rotulo`. Nada de cartão desenhado à mão numa tela.
- **Compacto onde a tela rola** (Gus 13-14/12/2026, DEC-M-178): sem vão vazio sem motivo nem informação repetida; na Seda, título de seção só com a altura do texto e 8 px até o conteúdo (a ação ao lado ganha os 44 px pelo hitSlop), linha de lista com 4 px em cima e embaixo (toque de 44 px), cartão com 16 px de respiro e 16 px entre blocos. Tela curta fica como está.
- **Espaço** (curadoria 01/11, Gus): régua 4 · 8 · 12 · 16 · 24 · 32 (dentro da linha · entre pílulas e título→conteúdo · cartões e
  controles empilhados · margem e título da tela→1º bloco · entre blocos · antes do raro). Título de bloco é sempre a `Divisoria`, com a ação
  à direita (`acao`: texto, ou `icone`); a `Capa` leva o `rotulo` em maiúsculas. `Grupo` com mais de uma linha vira um cartão
  com fio (Gus 12/11; `junto` força com uma linha só); pílulas soltas só para o que se marca. Toda tela tem a barra fina de 44 pt ao rolar (`Tela`, nome em
  `tituloBarra` quando difere do título), translúcida com desfoque e fio fino, como a do iPhone; na web, a barra de status do celular segue o tema do app (`corDaBarraDoSistema`). Linha "Novo X" só com a lista vazia. Página de acompanhar entra em `SEM_MAIS` (o + cobria o valor
  à direita). Tela que passa de duas rolagens ganha página: Casa › Quem fez o quê (`/casa/quem-fez`, com o bloco Na casa), Casa › Quem mora (`/casa/moradores`),
  Compras › Mercado da casa (`/compras/mercado-da-casa`); a Aparência mora em Ajustes e Minhas casas no alto do Seu perfil.
- **Tamanhos de letra, um por papel** (Gus 16/11: "algumas páginas estão com a fonte maior que outras"): o título de toda aba e página é `tituloGrande` (34, regular, o mesmo peso fino nas abas e nas páginas, DEC-M-221; a saudação do Hoje também);
  o número grande de toda `Capa` é `numero` (28), em todas as seções e páginas; o do `Cartao` também (diminui sozinho só quando é longo). `tituloGrande` nunca dentro de capa ou cartão.
- **O que vem antes do nome numa linha** (ícone, foto, número; Gus 31/10) vai em `CaixaDoIcone` (`ui/Lista.tsx`; o `IconeTile` já usa): 44 px a partir de 8 px da borda,
  como o círculo da `LinhaItem`, para o ícone e o nome ficarem na mesma coluna em todo cartão; o fio entre as linhas começa no nome (`ml-16`). Nada de `w-6` solto.

## Criar, atalhos e fichas

- **Um caminho para criar por tela** (curadoria 01/11, Gus): tela com o campo de anotar no alto (Compras, outra lista, Para assistir) e o Seu
  perfil com os ajustes ficam sem o + flutuante (`SEM_MAIS` em `MenuBrilho.tsx`); o + abre o Criar com os blocos da seção onde a pessoa
  está primeiro (`gruposDaSecao`, Gus 01/11; no Hoje, o de acesso rápido). Nas 5 abas da Seda o + fica (DEC-M-030): o campo do alto pede à IA e o + cria à mão.
  O Criar na Seda: título à esquerda, as 4 da seção em ladrilhos de vidro e as outras todas à vista numa grade de duas colunas.
- **Título de seção à esquerda** (Gus, 04/12, DEC-M-030): o `Divisoria` (e o rótulo do `Grupo`) segue o título das telas Seda, à esquerda e sem os fios; a ação fica à direita em texto suave.
- **Sem espaço sobrando** (Gus, 04/12, DEC-M-030): cartão do tamanho do conteúdo (nada de altura mínima que abre vão), sem texto que repete o número ou o rótulo; cartão largo com pouca informação ganha o anel ou a barra à direita em vez de ficar vazio. A linha "Novo X" só
  aparece com a lista vazia, e o vazio não repete o que a capa já diz. Exceção (Gus 14/12/2026, DEC-M-201): em O que você acompanha, do Pessoal,
  a última linha é sempre Novo hábito, porque ali criar outro é a ação da lista e ela não tinha outro caminho à vista.
- **Ladrilhos de criar** (`Ladrilho` e `GradeLadrilhos`, `ui/Ladrilho.tsx`, DEC-M-201): o quadradinho com ícone, nome e exemplo, de dois em dois.
  É o mesmo no + (Criar) e no Novo hábito; `aceso` dá o contorno da cor da casa quando o que a pessoa escreveu bate com ele. No Pessoal, o + troca a Conta pelo Hábito no 1º quadrado (`principaisDoCriar`).
- **Atalhos** (`Atalhos`, `ui/Fichas.tsx`): o que se abre de vez em quando numa seção (Análises, Extrato, Plano no Dinheiro) vira uma
  fileira de fichas com ícone logo abaixo do resumo, no lugar de linhas de menu no fim. Ficha dentro de uma pílula do `Grupo`: `Fichas sobreCartao`.
  A fileira é editável (Gus 02/11, como a da Casa): `AtalhosEditaveis` (`components/comum`) com a ficha "Editar" no fim, que abre Personalizar da seção; quais aparecem e a ordem
  por pessoa (`EscolherAtalhosDaSecao`); ficha só com contorno, sem fundo (Gus 12/11); seção nova = uma `Secao` em `regras/atalhos.ts` (prefixo próprio na tela "hoje" de `set_tela`, que só aceita hoje, casa e compras).
  Linha que só leva a outra página vira ficha, não linha da seção.
- **Atalhos: até 4 à vista** (Gus 16/11, lei de Hick): `Atalhos` com `aVista={4}` mostra 4 e um "Mais", que abre o resto ali mesmo (o "Editar"
  aparece depois). Uma coisa num lugar só: o que já é aba do menu não é atalho padrão de outra seção (Compras na Casa, Mercado no Dinheiro).
- **Fichas numa linha só** (Gus 02/11): toda fileira de fichas (`Fichas`, `FiltroFichas`, `Atalhos`) rola para o lado, de borda a borda, e nada cai para a linha de baixo (a pílula que sobrava sozinha embaixo parecia quebrada). Não há mais o `rolar`: é sempre assim.

## Textos, datas e campos

- **Linguagem simples** (Gus 06/12/2026, sempre): todo texto do app, guias inclusive, se escreve para quem é leigo. Frases curtas, uma ideia por frase,
  dizendo onde tocar e o que acontece. Sem termo técnico nem de banco: "internet" (não "conexão" nem "rede"), "sair" (não "encerrar a sessão"),
  "anotar" (não "lançar"), "limite" (não "verba"), "aproximado" (não "estimativa"), "site da nota fiscal" (não "Sefaz"), "aparelho" ou "celular"
  (não "dispositivo"), "tente de novo" (não "tente novamente a operação"). Palavra que a pessoa pode não conhecer (pomodoro, 16:8) vem explicada na primeira vez.
- **O mesmo nome sempre** (Gus 13/12/2026, DEC-M-141: "nada pode estar diferente de outra coisa por algum motivo"): a mesma coisa tem o mesmo nome e o mesmo tom
  no app, na Ajuda, nas Novidades e na Mya (o prompt e os cartões de `homya-mcp/chat.ts`). Lista fixa: "Excluir" (tirar algo), "Chamar alguém para a casa", "Excluir meu cadastro"
  (não "conta", que é a de pagar), "Preços e histórico", "Começar compra", "Para assistir", "Finanças" (não "Dinheiro"), o uso da Mya em % (sem número de pedidos).
  A Ajuda (`regras/ajuda.ts`) só aponta para o que está na tela hoje: tela que muda de lugar atualiza a Ajuda no mesmo PR.
- **Datas e horas num formato** (curadoria 01/11): o que venceu é "venceu ontem" ou "venceu 18/10" (`textoVenceu`), a hora é "19h" ou
  "15h30" (`hora` de `lib/datas`); "Excluir" para tirar algo, "Apagar" só para o registro de um dia.
- **Campos de número** (Gus 02/11): ninguém digita vírgula, dois-pontos nem barra. `Campo` e `EntradaDeTexto` levam `mascara` (`src/lib/mascaras.ts`), que abre o teclado de números:
  `decimal` (dinheiro e medida: km, kg, litros) enche da direita para a esquerda com duas casas (5 2 0 → 5,20) e, se a pessoa toca a vírgula, fica livre (5,2);
  `tempo` (32 = minutos, 3230 → 32:30, 10500 → 1:05:00), `hora` (730 → 7:30) e `data` (1503 → 15/03, com o ano se vier). Contagem (páginas, rounds, dias, %, quantidade) fica sem máscara, no `number-pad` ou no `decimal-pad`.
- **Teclado** (Gus 01/11): nenhuma tela ou janela abre com o teclado (sem `autoFocus` ao abrir; a pessoa vê as opções e toca no campo).
  `autoFocus` só no campo que aparece por um toque (o "Outro", a "Data final", o comentário). Todo campo tem o "Concluir": o `Campo` já põe;
  `TextInput` solto é `EntradaDeTexto` (`ui/Teclado.tsx`; no iPhone a barra acima do teclado: nas abas o InputAccessoryView, na janela um View comum no pé, `BarraDaJanela`, nunca o InputAccessoryView dentro do Modal; no Android a tecla ✓ nos campos de uma linha).
  **Android de ponta a ponta** (varredura do app instalado, 05/12/2026, PRB-001 e PRB-002): a janela do Android não encolhe com o teclado.
  Todo `KeyboardAvoidingView` usa `behavior="padding"` nas duas plataformas, e a tela nova que rola com campo dentro passa pelo `SobeComTeclado`
  (a `Tela` e a `TelaSeda` já passam). Todo `Modal` leva `statusBarTranslucent` e `navigationBarTranslucent`, e a folha cheia desce o topo com `topoNoAndroid(insets.top)`.

## Movimento, gestos e avisos
- **Pedir na hora em que faz sentido** (Gus 12/12/2026, DEC-M-104): permissão e aceite não aparecem na entrada. Os avisos são pedidos depois do 1º "pagou", com o exemplo do aviso que a casa recebe; o aceite de dados de saúde, ao abrir o primeiro ciclo, humor ou remédio. A entrada tem 3 telas (entrar · o que resolver e o que a casa tem · a casa pronta); cor, avisos e o presente ficam para depois.
- **Convite com motivo e sem dados** (Gus 12/12/2026): "Chamar alguém" diz por quê ("para dividir a luz"); a mensagem leva só quem chama, o código e o link, nunca valores ou contas.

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
- **A rolagem vem antes do arrastar** (Gus 02/11): gesto para o lado numa lista só começa com 16 px para o lado e desiste se o dedo subir ou descer 10 px antes (`activeOffsetX`, `failOffsetY`), e leva `touchAction: 'pan-y'` no próprio gesto, para a web rolar a partir dele (no `GestureDetector` ele se perde; foi por isso que o `ReanimatedSwipeable` saiu da `LinhaItem`).
- **Aviso** (`useAviso`) no alto da tela, abaixo da barra de status (Gus 01/11): embaixo ele cobria o botão. Arrastar para cima tira o aviso; o gesto é do `react-native-gesture-handler` (`Gesture.Pan`), nunca `PanResponder`, que no iPhone perde o arrasto.
- **Tocar na aba aberta** volta a tela para o alto (`irAoTopoDaAba` em `ui/rolagem.ts`; a `Tela` à vista rola), como no iPhone (Gus 01/11).
- **Passeio da aba** (Gus, 12/12/2026, DEC-M-105): na primeira visita a uma das 5 abas, a tela de verdade escurece e só o ponto explicado acende (anel na cor da casa), com um balão que diz onde tocar e o que acontece: 2 ou 3 passos, "CASA · 1 DE 3", X, Pular/Voltar, Próximo e Entendi (`Passeio`, `ui/Passeio.tsx`; os textos em `PASSEIOS`, `dados/regras/passeios.ts`). Cada ponto fica em `<AlvoPasseio nome="aba.ponto">`; passo sem o ponto na tela é pulado, e lista comprida acende só o começo. Mudou o lugar de um ponto: leve o `AlvoPasseio` junto. Aba vazia: `VazioSeda` (ícone, título, uma frase, um botão só e "Ou peça à Mya"), que some ao criar a primeira coisa.
- **Prévia da seção** (Gus, 31/10, só nas telas do Suave): a primeira vez numa seção abre "Como funciona" (`Previa`, `ui/Previa.tsx`): 3 passos com título, uma frase, o exemplo feito das peças de verdade num quadro cinza e, no último, o primeiro passo. É uma janela por cima da seção escurecida, com o passo no alto ("Pessoal · 1 de 3"), X, Voltar e Próximo (Gus 02/11: o leigo achou que já era a seção); fica vista assim que abre, e o ? no alto da seção reabre (`useComoFunciona` + `ajuda` da `Tela`). Seção nova: uma entrada em `PREVIAS` (`components/previas/Previas.tsx`), com chave curta (conta para o limite de 100 de `perfil.guias`), e o `ajuda` na `Tela`. Configuração em etapas (`Etapas`, `ui/Etapas.tsx`; a primeira é Montar o seu mês, em Dinheiro) só quando há 4 ou mais decisões feitas uma vez: grava tudo no fim, com um Desfazer só; o que se cria todo dia fica numa janela de um passo.
- **Tela que quebra** não deixa o branco sem menu: o `ErrorBoundary` das abas (`ErroDaTela`) mostra Tentar de novo e Ir para o Hoje; na web, o pedaço de uma página que saiu do site com a versão nova recarrega sozinho, já na nova (`dados/versaoNova.ts`, tira a cópia da página do service worker antes).
