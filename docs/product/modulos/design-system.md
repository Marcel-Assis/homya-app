# Design system (peças, tema, tokens) (`design-system`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: peça, componente, botão, janela, cartão, capa, lista, linha, grupo, fichas, segmentado, aviso, toast, cores, tokens, tema, fonte, ícone, gráfico, rosca, barras, anel, máscara. Consulta rápida: `npm run context -- design-system`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (3)

Catálogo: [design-system.yaml](../catalogos/funcionalidades/design-system.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| · `design-system.caderno` | Estilo Caderno (o padrão minimalista do Nivo, à escolha) | Cores e medidas em src/tema/seda.ts (EstiloVisual, ESTILOS, CADERNO, coresSeda com estilo); a escolha em src/tema/TemaProvider.tsx (estiloVisual, guardado no aparelho) e em src/components/eu/AparenciaSeda.tsx; as peças leem `caderno` de useSeda() | implementada (__tests__/seda.test.ts; prints 1-abas e 2-aparencia de project-files/tema-caderno aprovad…) | todos · todas |
| · `design-system.computador` | O Homya no computador (menu na lateral, coluna no meio) | Regra em src/tema/largura.ts (useComputador); menu em src/components/MenuLateral.tsx, ligado pelo MenuBrilho e pelo tabBarPosition das abas; janelas no meio em src/components/ui/NoMeio.tsx | implementada (__tests__/computador.test.ts; prints do app real aprovados pelo Gus em 10/12/2026 (projec…) | todos · web |
| · `design-system.seda` | Identidade Homya Seda (cores, luz do fundo e peças) | Peças em src/components/ui (FundoLuz, CartaoVidro, CampoIA, Pilula, LinhaAgenda, MenuVidro, TelaSeda); cores em src/tema/seda.ts; guia no design system Homya Seda | parcial (__tests__/seda.test.ts; prints v12 aprovados pelo Gus em 04/12/2026) | todos · todas |

### O que cada uma faz

- **Estilo Caderno (o padrão minimalista do Nivo, à escolha)** (`design-system.caderno`): Um segundo estilo de tela, à escolha em Você › Aparência › Estilo (DEC-M-243): o mesmo padrão minimalista do Nivo. Quase só texto, sem cartão, contorno nem sombra, fundo de papel (#F4F2EC no claro, #100F0C no escuro) e um destaque só, o marca-texto lima (#D7FF3C) no que avança ou foi escolhido. Os títulos usam a Bricolage Grotesque. O Seda segue o padrão; claro e escuro valem para os dois. _Também: caderno, estilo caderno, tema caderno, tema do nivo, minimalista, marca-texto, lima, papel, escolher estilo, estilo._
- **O Homya no computador (menu na lateral, coluna no meio)** (`design-system.computador`): Na web, a partir de 1024 px de largura (DEC-M-077), o menu de baixo vira um menu na lateral esquerda (o "homya.", o Criar, o Falar com a Mya e as abas com o Hoje primeiro), o conteúdo fica numa coluna de 720 px no meio e as janelas abrem no meio da tela. O app instalado e a web do celular não mudam. _Também: computador, desktop, notebook, tela larga, menu lateral, barra lateral, sidebar, atalhos do teclado, atalho, teclado, web larga._
- **Identidade Homya Seda (cores, luz do fundo e peças)** (`design-system.seda`): A identidade visual nova (DEC-M-020): escuro por padrão, cartões de vidro sobre uma luz difusa que vaza sem querer, cor só em status, categoria e morador, e quatro cores da casa. As telas passam para elas uma a uma, com prints e ok: o Hoje e o menu de vidro (Pessoal · Casa · Hoje · Compras · Dinheiro) foram os primeiros (04/12); depois o Dinheiro e a janela Avisos do sino. _Também: seda, homya seda, identidade nova, vidro, cartão de vidro, luz do fundo, papel de parede, fundo vidro, papel de parede vidro, campo da ia, menu de vidro, cor da casa._

### Regras

Estado das regras das 3 funcionalidades: 3 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- No Caderno não há cartão: CartaoVidro vira só o espaço, o BlocoResumo mostra o nome da parte como título grande com o link em cinza, a frase, o detalhe e as ações em negrito ("+ Tarefa", "Quem fez o quê →"); o fundo é o papel liso, sem luz nem Vidro; o campo da Mya é uma linha sem caixa. (`design-system.caderno`; evidência: `src/components/ui/BlocoResumo.tsx#BlocoResumo`)
- O marca-texto (Realce): no claro, a faixa lima atrás da palavra, de 60% a 96% da altura; no escuro, a palavra em lima. Só no que avança ou foi escolhido: o número do cartão principal, a aba ativa do menu, a escolha feita. (`design-system.caderno`; evidência: `src/components/ui/Seda.tsx#Realce`)
- Marcar é o círculo cheio de 44 px à direita, com um anel fino que dá 3:1 sobre o papel (o círculo sozinho dava 1,2:1); feito = círculo de tinta com o check. A faixa colorida sai e de onde a linha vem fica num ponto colorido antes do nome do setor. (`design-system.caderno`; evidência: `src/components/ui/Seda.tsx#LinhaAgenda`)
- O menu é o ícone pequeno e a palavra, sem vidro e sem o botão do meio (Gus 25/12/2026: ícones só no menu, porque 5 palavras soltas são difíceis de achar); a aba ativa leva o marca-texto. (`design-system.caderno`; evidência: `src/components/ui/Seda.tsx#MenuVidro`)
- As 4 cores da casa e o fundo Vidro são do Seda: no Caderno saem de Aparência e ficam guardados, e voltam como estavam quando a pessoa escolhe o Seda. A Mya ganha os tons de lima. Status (atrasado, pago), categorias e moradores seguem com as cores da Seda. (`design-system.caderno`; evidência: `src/components/eu/AparenciaSeda.tsx#AparenciaSeda`)
- Contraste AA no Caderno: texto 4,5:1 sobre o papel, a tinta sobre o lima e o lima sobre o papel escuro; o anel do círculo, as categorias e a Mya 3:1. (`design-system.caderno`; evidência: `__tests__/seda.test.ts`)
- É "computador" só na web e a partir de 1024 px de largura; o app instalado nunca muda, nem num tablet largo. (`design-system.computador`; evidência: `src/tema/largura.ts#ehComputador`)
- O menu da lateral tem o Criar (botão invertido) no alto e as abas com o Hoje primeiro (o Falar com a Mya saiu em 13/12/2026, DEC-M-171: a Mya e o campo dela ficam no alto da coluna do meio, como no celular); aparece também no chat e no Plus, e só o modo mercado fica sem ele. (`design-system.computador`; evidência: `src/components/MenuLateral.tsx#MenuLateral`)
- Atalhos: N abre o Criar e / abre a conversa com a Mya; não valem dentro de um campo de texto nem com Ctrl, Cmd ou Alt (o Ctrl+N do navegador continua dele). (`design-system.computador`; evidência: `src/tema/largura.ts#teclaDeAtalho`)
- As abas, as páginas, o chat e o modo mercado ficam numa coluna de 720 px no meio; o + flutuante não aparece (o Criar fica no menu da lateral), e a Mya e o campo dela ficam no alto da coluna, como no celular. (`design-system.computador`; evidência: `src/components/ui/TelaSeda.tsx#TelaSeda`)
- As janelas (JanelaSeda, Janela, a folha curta e o Criar) abrem no meio da tela, numa caixa de até 600 px, e fecham no X, no Esc ou clicando fora. (`design-system.computador`; evidência: `src/components/ui/NoMeio.tsx#JanelaNoMeio`)
- BlocoResumo (DEC-M-240): o bloco das abas que organizam: ícone, nome da parte e link no alto; a frase do estado e um detalhe; a barra quando há; os botões de organizar em pílulas numa linha só que rola para o lado. BotaoCriarOutra é a linha tracejada do fim da aba. O setor na linha do Hoje (LinhaAgenda setor) usa cores que passam 4,5:1. (`design-system.seda`; evidência: `src/components/ui/BlocoResumo.tsx#BlocoResumo`)
- Texto e texto suave passam 4,5:1 sobre o fundo, o cartão sólido e o vidro, nos dois temas e nas quatro cores da casa; pílula 4,5:1 sobre o fundo dela; faixa, check e barra 3:1. (`design-system.seda`; evidência: `__tests__/seda.test.ts`)
- Formulários simples (DEC-M-116): à vista só 1 ou 2 campos; o resto vem pronto em PilulasProntas (cada pílula abre só a sua escolha e fecha ao escolher; a que o texto mudou acende) e o raro fica em Mais detalhes (MaisOpcoes), fechado também ao mudar um item. (`design-system.seda`; evidência: `src/components/ui/PilulasProntas.tsx#PilulasProntas`)
- Quem vê no alto de todo formulário de criar, antes do nome (DEC-M-124): a chave ChaveQuemVe ("A casa \| Só eu") com a frase do que acontece embaixo, nunca numa pílula nem em Mais detalhes; o botão de criar repete a escolha ("Criar só para mim"). Conta, gasto e entrada usam a ChaveBolso ("De quem é": Casa, Pessoal, os bolsos criados), também morando sozinho; nas outras, morando sozinho, a chave some. (`design-system.seda`; evidência: `src/components/ui/ChaveQuemVe.tsx#ChaveQuemVe`)
- A luz do fundo não usa filtro de desfoque: brilho e sombra são traços empilhados, e uma vela do fundo esconde a luz antes da lista. (`design-system.seda`; evidência: `src/components/ui/FundoLuz.tsx#FundoLuz`)
- No Android o vidro vira cartão sólido (superficie), porque o desfoque é caro e falha em aparelhos antigos. (`design-system.seda`; evidência: `src/components/ui/Seda.tsx#CartaoVidro`)
- As sugestões do campo da IA trocam a cada 1,5 s e param com reduzir movimento. (`design-system.seda`; evidência: `src/components/ui/Seda.tsx#CampoIA`)
- Contorno neon do campo da IA (Gus pediu em 06/12/2026, "neon bem sutil, como o do Gemini"; prints em project-files/ia-chat-neon): um fio de 1 px em degradê azul, violeta e rosa (neon-1 a neon-3) por cima da borda, translúcido (65% no escuro, 55% no claro), no campo do alto das abas e no do chat, onde acende por inteiro com o foco. É enfeite: não muda o toque nem o leitor de tela. (`design-system.seda`; evidência: `src/components/ui/Seda.tsx#ContornoNeon`)
- Luz girando atrás do campo do chat da IA (Gus pediu em 06/12/2026, "a borda do chat da IA pode ter alguma animação constante?"; o brilho que corria pela borda pareceu "uma cobrinha", então virou "um brilho giratório atrás da caixa toda que sai apenas um pouco"; vídeos em project-files/ia-chat-neon/luz-girando): um degradê azul, violeta e rosa gira devagar atrás da caixa, uma volta a cada 8 s, e escapa até 10 px pelas bordas, em traços largos e transparentes que imitam um desfoque. Roda pela linha da interface (Reanimated). Só no campo do chat (vivo). Quem pediu menos movimento no aparelho vê a borda parada. (`design-system.seda`; evidência: `src/components/ui/Seda.tsx#ContornoNeon`)
- A luz do fundo fica parada atrás da rolagem, como papel de parede (Gus, 04/12/2026). (`design-system.seda`; evidência: `src/components/ui/TelaSeda.tsx#TelaSeda`)
- O liga/desliga das telas Seda é a ChaveSeda (pílula que fica invertida, como o botão, quando ligada), nunca o Switch do sistema. (`design-system.seda`; evidência: `src/components/ui/SedaLista.tsx#ChaveSeda`)
- Ícones do menu (Gus, 04/12/2026): pessoa (Pessoal), poltrona (Casa), linha do tempo (Hoje, ChartNoAxesGantt, parada; Gus escolheu às 15:41Z no lugar da órbita que girava), cesta (Compras) e pizza (Dinheiro). (`design-system.seda`; evidência: `src/components/ui/Seda.tsx#MenuVidro`)
- A cor da casa (Verde, Azul, Âmbar, Ametista) se escolhe em Aparência, no lugar da cor de destaque, e fica só no aparelho; quem tinha uma paleta do Suave começa na cor mais perto (Gus aprovou em 04/12/2026 às 15:58Z). (`design-system.seda`; evidência: `src/components/eu/AparenciaSeda.tsx#AparenciaSeda`)
- O fundo se escolhe em Aparência, logo abaixo da cor da casa (DEC-M-176, Gus 13/12/2026): Vidro (padrão) ou Luz. O Vidro é um papel de parede de planos de vidro com a luz embaixo, uma imagem por cor da casa (src/tema/papeis.ts), só no tema escuro; cobre a tela sem distorcer e corta só o alto (encaixeDoPapel). No claro fica a Luz. Fica só no aparelho. Curva e Dobra (DEC-M-044) saíram. (`design-system.seda`; evidência: `src/components/eu/EscolherFundo.tsx#EscolherFundo`)
- Ponte para a Seda (lote 1, Gus aprovou em 04/12/2026 às 16:06Z): as telas que ainda usam as classes do Suave ganham o fundo, os cartões, o botão invertido e as cores de estado da Seda; a cor de destaque segue a cor da casa. (`design-system.seda`; evidência: `src/tema/tokens.ts#coresDe`)
- As subpáginas (Tela) também têm a luz da Seda parada atrás; a luz desce até perto do menu e some devagar, sem parecer que acaba no meio (Gus, 04/12/2026). (`design-system.seda`; evidência: `src/components/ui/Tela.tsx#Tela`)
- Tamanho do app em 85% (Gus escolheu em 04/12/2026 às 18:24Z: "parece que está com zoom"): letras, espaços, caixas, ícones e menu passam por tam(); a área de toque fica em 44 px e a letra dos campos de texto em 16 px (o iPhone aproxima a tela abaixo disso). (`design-system.seda`; evidência: `src/tema/escala.ts#tam`)
- O círculo que conclui um item fica à direita da linha, na mão do polegar, em toda lista de itens (lote 4, Gus aprovou em 04/12/2026 às 19:56Z). (`design-system.seda`; evidência: `src/components/ui/LinhaItem.tsx#LinhaItem`)
- As subpáginas da Casa trocam o seletor em pílula pelas abas sublinhadas logo abaixo do título (Pontos, Quem fez o quê, Anotações, Para assistir); as Tarefas ficam com Hoje · Todas · Semana · Mês e "de quem" à direita, trocando a cada toque (Gus aprovou em 04/12/2026 às 19:56Z). (`design-system.seda`; evidência: `src/components/ui/SedaLista.tsx#AbasSeda`)
- As subpáginas do Dinheiro também usam as abas sublinhadas (Análises com os bolsos e "Ver o ano" à direita, Gastos, Histórico, Plano do mês com Pessoal · Casa · Tudo); o filtro do extrato é um texto à direita que troca Só o que saiu › Só o que entrou › Entrou e saiu (lote 5, Gus aprovou em 04/12/2026 às 20:16Z). (`design-system.seda`; evidência: `src/components/dinheiro/Janelas.tsx#Extrato`)
- No mercado: a escolha do mercado fica nas abas sublinhadas logo abaixo do título (lote 6, Gus aprovou em 04/12/2026 às 20:28Z). (`design-system.seda`; evidência: `src/components/ui/SedaLista.tsx#AbasSeda`)
- No Pessoal, Sua semana (Semana · Mês), cada hábito e cada projeto têm as seções nas abas sublinhadas logo abaixo do título, acima do cartão; escolha dentro de formulário segue no Segmentado (lote 7, Gus aprovou em 04/12/2026 às 20:37Z). (`design-system.seda`; evidência: `src/components/ui/SedaLista.tsx#AbasSeda`)
- Entrada na Seda, abertura v2 (Gus aprovou em 10/12/2026, DEC-M-067): a tela de entrar é o fechamento da abertura, com "homya.", "A casa em ordem. A cabeça mais leve.", o cartão do que a casa ganha (contas com aviso de quem pagou, o mês no lugar da planilha, tarefas que revezam, a lista de compras de todos e "de graça para a casa toda", com 14 dias de Plus sem cartão; Gus 12/12/2026), Apple, Google e Continuar com e-mail, as três promessas curtas e os termos; o formulário de e-mail abre depois do toque. (`design-system.seda`; evidência: `src/app/entrar.tsx#Entrar`)
- Com a IA liberada, a primeira vez no Hoje abre a janela "Peça à Mya", com a própria Mya no alto (do jeito que a pessoa deixou; Gus 10/12/2026) e três exemplos (tira dúvidas, monta estratégias, cria e lembra), uma vez por aparelho; as Novidades recomeçam em dezembro de 2026, com as antigas em "Versões anteriores". (`design-system.seda`; evidência: `src/components/entrada/PecaAoHomya.tsx#PecaAoHomya`)
- A abertura conta uma história em 5 telas com a mesma casa de exemplo (Bia e Léo): a cobrança no grupo da casa, Falta pagar, a divisão pelo tempo e a Mya montando a faxina; os exemplos são figuras (o leitor de tela lê uma frase só) em cartões sólidos. (`design-system.seda`; evidência: `src/components/entrada/Abertura.tsx#Abertura`)
- A abertura do app (web e splash das lojas) usa o fundo da Seda com a luz da cor da casa e um fio de luz no lugar do anel girando. (`design-system.seda`; evidência: `public/index.html`)
- A liga das casas abre pelo troféu ao lado do sino, no alto das 5 abas (DEC-M-099; antes ficava em destaque na Casa, DEC-M-029): liga do mês, lugar, quanto falta para subir e o ranking do grupo. (`design-system.seda`; evidência: `src/components/casa/Liga.tsx#PaginaDaLiga`)
- O anel de luz tem dez cores para escolher desde o começo e Cobre, Prata e Ouro pelo nível; sem escolha, segue o tom do nível (DEC-M-029). (`design-system.seda`; evidência: `src/components/bordas/anel.ts#anelDe`)

## Código (68 arquivos, 8435 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/ui/Seda.tsx` | 564 | As peças da identidade Homya Seda (Gus, 04/12/2026, DEC-M-020). | CartaoVidro, Realce, ContornoNeon, CampoIA, BotaoSeda, Pilula, LinhaAgenda, MenuVidro |
| `src/components/ui/mya/Mya.tsx` | 502 | A Mya, a cara da IA do Homya (Gus, 10/12/2026: | FORMAS_MYA, coresDoBrilho, misturarCor, useMenosMovimentoMya, Mya, Desenho |
| `src/components/ui/Graficos.tsx` | 426 | Gráficos de Finanças, como no PWA (js/charts.js): | corDaFatia, Rosca, Barras, PrecoNoTempo, Barra, ArcoQueEnche, Anel, BarraDividida |
| `src/components/ui/SedaLista.tsx` | 360 | Peças de lista da Homya Seda (Gus, 04/12/2026, DEC-M-020), nascidas com Finanças e para as próximas telas: | SecaoSeda, DivisorSeda, LinhaSeda, BotaoPilula, LinhaAtencao, LinhaRecolhida, BarraSeda, FichasSeda, AbasSeda, ChaveSeda |
| `src/components/ui/Tela.tsx` | 324 | Tela de seção: | Tela |
| `src/components/ui/Lista.tsx` | 304 | Lista agrupada, como nos Ajustes do iPhone: | Grupo, SecaoDoGrupo, Divisoria, AcaoNoPe, CaixaDoIcone, IconeTile, Linha, LinhaChave, Escolha, useAberta, QuemVe |
| `src/components/ui/TelaSeda.tsx` | 302 | A tela de aba na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): | useBalaoDaMya, TelaSeda |
| `src/tema/tokens.ts` | 282 | Tokens do design system do Homya: | PALETA_PADRAO, PALETAS, CORES, DEGRADE, COR_DO_ASSUNTO, CORES_DO_HABITO, corDoHabito, degradeDe, BRILHO_DO_BOTAO, NOMES_DO_HABITO, DALTONISMO, coresDe, FONTE, … |
| `src/components/ui/LinhaItem.tsx` | 271 | A linha de um item (itemRowHtml do PWA): | LinhaItem, CirculoDoItem |
| `src/tema/seda.ts` | 233 | Homya Seda: | COR_DA_CASA_PADRAO, FUNDO_SEDA_PADRAO, FUNDOS_SEDA, VERSAO_DO_FUNDO, MODO_SEDA_PADRAO, CORES_SEDA, ESTILO_PADRAO, ESTILOS, LIMA, CADERNO, CORES_DA_CASA, paleta… |
| `src/components/ui/Passeio.tsx` | 225 | O passeio da aba (Gus 12/12/2026, prints ambientar-abas: | AlvoPasseio, ondeEsta, Passeio |
| `src/components/ui/Comemorar.tsx` | 206 | O retorno de concluir (Gus 02/11: | vibrar, Estouro, ComemorarProvider, useComemorar |
| `src/components/ui/Previa.tsx` | 202 | A prévia da seção (Gus, 31/10): | Previa, usePrevia, BotaoComoFunciona |
| `src/components/ui/PortasSeda.tsx` | 185 | Peças da Finanças completa (Gus, 12/12/2026), na Homya Seda: | LinhaPorta, EtapasSeda, DeslizarSeda, VezesSeda |
| `src/components/ui/BlocoResumo.tsx` | 166 | O bloco de resumo das abas que organizam (Gus, 24/12/2026, DEC-M-240, print 2-telas de project-files/resumo-n… | BlocoResumo, BotaoCriarOutra |
| `src/components/ui/mya/pose.ts` | 165 | A Mya (Gus, 10/12/2026): | MOMENTOS_MYA, NOME_DO_MOMENTO, MISTURA_S, DURACAO_DO_PRONTO_S, suave, piscar, misturar, pose, PULINHO_S, comJeito, comHumor |
| `src/components/ui/Fichas.tsx` | 161 | Fichas de um toque, em pílula (as sugestões, os dias da semana, o que pesou): | Fichas, FiltroFichas, Atalhos |
| `src/components/ui/Cartao.tsx` | 157 | O cartão de número: | CORES_DO_CARTAO, corDoCartao, Cartao, CartaoNovo, Cartoes |
| `src/tema/TemaProvider.tsx` | 149 | Tema e paleta do app: | TemaProvider, corDaBarraDoSistema, estiloDe, TemaEscuro, useTemaOpcional, useTema, useSeda |
| `src/components/ui/Aviso.tsx` | 143 | Aviso curto no alto da tela, logo abaixo da barra de status, como os avisos do iPhone: | AvisoProvider, useAviso |
| `src/components/ui/ChaveQuemVe.tsx` | 132 | A chave do Quem vê no alto do formulário de criar (Gus, 12/12/2026, DEC-M-124): | EscolhaChave, ChaveQuemVe, ChaveQuemVeAntiga |
| `src/components/ui/JanelaSeda.tsx` | 131 | A janela da Homya Seda (Gus, 04/12/2026, DEC-M-020): | JanelaSeda, FolhaSeda |
| `src/components/ui/Ordenar.tsx` | 126 | Ordenar do jeito da pessoa, como no Lembretes do iPhone: | BotaoOrdenar, TituloComAcao, ListaOrdenar |
| `src/components/ui/Teclado.tsx` | 126 | "Concluir" no teclado, para guardar o teclado e continuar vendo o resto da tela (Gus 01/11). | useTecladoProps, BarraDoTeclado, ComBarraDoTeclado, BarraDaJanela, EntradaDeTexto, useMascara, SobeComTeclado, topoNoAndroid |
| `src/components/ui/mya/partes.ts` | 126 | A Mya é feita de partes trocáveis (Gus, 10/12/2026: | MYA_PADRAO, PARTES_MYA, GRUPOS_MYA, GRUPOS_SO_DO_PLUS, DICA_DO_MEXER, EXEMPLO_DA_FALA, PRONTAS_MYA, aplicarPronta, prontaDaAparencia, parteLiberada, parteDoPlu… |
| `src/components/ui/Janela.tsx` | 122 | Janela: | Janela, useNoTopo |
| `src/components/ui/Movimento.tsx` | 122 | O movimento do app: | MOV, useMenosMovimento, useAte, useAperto, Apertavel, Troca, Abre, abrindo, SetaQueGira |
| `src/components/ui/GuiaSeda.tsx` | 121 | O guia de uso na Homya Seda (Gus 06/12/2026): | GuiaSeda, BotaoGuia |
| `src/components/ui/Etapas.tsx` | 118 | A configuração em etapas (Gus, 31/10), como as boas-vindas: | Etapas, CabecaDoPasso, PeDoPasso |
| `src/components/ui/mya/aparencia.ts` | 114 | A aparência que a pessoa escolheu em Sua Mya (Pessoal › Aparência › Sua Mya), guardada neste aparelho como o … | useAparenciaMya, jeitoDeFalarDaMya, trocarAparenciaMya, definirMyaAcesa, useMyaAcesa, definirHumorMya, useHumorMya, pularMya, usePulosMya |
| `src/components/ui/rolagem.ts` | 105 | O + fica sempre à vista ao rolar, em todas as abas e páginas (Gus 11/12/2026: | VOLTA_AO_PARAR_MS, aoRolar, mostrarMais, aoDigitar, maisEscondido, useMaisEscondido, rolandoParaBaixo, useRolandoParaBaixo, irAoTopoDaAba, aoPedirTopo, recolhe… |
| `src/components/ui/FundoLuz.tsx` | 97 | O fundo da identidade Homya Seda. | FundoLuz |
| `src/components/ui/PilulasProntas.tsx` | 83 | As pílulas prontas (formulários simples, Gus 12/12/2026, DEC-M-116): | PilulasProntas |
| `src/components/ui/Botao.tsx` | 76 | Botão com o mesmo canto e o mesmo contorno do BotaoSeda (pente fino de consistência, Gus 13/12/2026: | Botao |
| `src/components/ui/Sol.tsx` | 72 | O sol da marca, como na capa do brand book da Ticto: | Sol, LuzDoAlto |
| `src/components/ui/Vazio.tsx` | 72 | Lista vazia que ensina (Gus 10/12/2026, redesenho etapa 2, print 21): | Vazio |
| `src/components/ui/CampoMya.tsx` | 70 | O campo da Mya no alto das 5 abas (Gus 13/12/2026, DEC-M-171, prints em project-files/mya-no-topo): | ALTURA_DO_CAMPO_MYA, CampoMya |
| `src/components/ui/VazioSeda.tsx` | 69 | A aba vazia que ensina o primeiro passo com um botão só (Gus 12/12/2026, prints ambientar-abas, 6-telas-vazia… | VazioSeda |
| `src/lib/mascaras.ts` | 69 | Máscaras dos campos de número (Gus 02/11): | decimalDosDigitos, noFormatoDecimal, tempoDosDigitos, horaDosDigitos, dataDosDigitos, aplicarMascara, tecladoDaMascara, tamanhoDaMascara |
| `src/components/ui/Seletores.tsx` | 68 | Escolher qualquer dia (Gus, 06/12/2026: | CalendarioDia |
| … | | +28 arquivos | |

## Testes

`__tests__/abrir-link.test.ts`, `__tests__/analise-detalhes.test.ts`, `__tests__/analise-habito.test.ts`, `__tests__/apertavel.test.tsx`, `__tests__/casa-pwa.test.ts`, `__tests__/computador.test.ts`, `__tests__/concluir.test.tsx`, `__tests__/cor-do-habito.test.ts`, `__tests__/dinheiro-pwa.test.ts`, `__tests__/dupla.test.ts`, `__tests__/energiaMya.test.ts`, `__tests__/escala.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/mascaras.test.ts`, `__tests__/mya-olhar.test.ts`, `__tests__/mya.test.ts`, `__tests__/rolagem.test.ts`, `__tests__/seda.test.ts`, `__tests__/tokens.test.ts`, `__tests__/widgets.test.ts`. Rodar: `npx jest __tests__/abrir-link.test.ts __tests__/analise-detalhes.test.ts __tests__/analise-habito.test.ts __tests__/apertavel.test.tsx __tests__/casa-pwa.test.ts __tests__/computador.test.ts __tests__/concluir.test.tsx __tests__/cor-do-habito.test.ts __tests__/dinheiro-pwa.test.ts __tests__/dupla.test.ts __tests__/energiaMya.test.ts __tests__/escala.test.ts __tests__/ligacoes.test.tsx __tests__/mascaras.test.ts __tests__/mya-olhar.test.ts __tests__/mya.test.ts __tests__/rolagem.test.ts __tests__/seda.test.ts __tests__/tokens.test.ts __tests__/widgets.test.ts`.

## Problemas conhecidos (15, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `PRB-001` | P0 | corrigido |  | No Android, o teclado cobre o campo tocado (entrar, janelas, boas-vindas, chat e telas das abas) |
| `PRB-006` | P0 | corrigido |  | No app instalado, as linhas das listas da Seda empilhavam ícone, nome, detalhe e › em vez de ficar numa linha só |
| `IA-090` | P1 | aberto | Pendente | IA-090 — P1 — Aviso.tsx 28–37 usa estado único, nova mensagem substitui a anterior e timeout 6s com ação/3,5s sem; gesto pausa temporizador, não há no trecho f… |
| `IA-093` | P1 | aberto | Pendente | IA-093 — P1 — Lista.tsx 153–183 exibe detalhe, mas label padrão do Pressable é título+valor, omite detalhe (pode conter prazo/status); rótulo customizado pode … |
| `IA-094` | P1 | aberto | Pendente | IA-094 — P1 validar — Janela.tsx 65–84 lados w-24 e título uma linha; Ordenar.tsx 12,109–111 altura 56 e título uma linha; MenuBrilho 164–187 altura 70 e micro… |
| `PRB-002` | P1 | corrigido |  | No Android, o título e o X das janelas podiam ficar embaixo da barra de status |
| `F-024` | P2 | corrigido | Risco condicional | Anúncio acima do cartão principal do Hoje |
| `IA-088` | P2 | aberto | Pendente | IA-088 — P2 — tokens.ts 98,111,118,127 e Campo.tsx 38,43: exemplo claro #86869A sobre card #F5F2F0 = 3,20:1; escuro #7A7F98 sobre #141C38 = 4,24:1. Texto corpo… |
| `IA-091` | P2 | aberto | Pendente | IA-091 — P2 — Ordenar.tsx 89–115 oferece ações subir/descer para leitor de tela (positivo), mas usuário de toque comum só alça PanResponder; não há botões visí… |
| `IA-092` | P2 | aberto | Pendente | IA-092 — P2 — Graficos.tsx 263–273 sobrepõe Pressables w-11 centrados em cada ponto; distâncias menores que 44 unidades geram sobreposição; Barras 164 distribu… |
| `IA-095` | P2 | aberto | Pendente | IA-095 — P2 — Previa.tsx 178–191 marca vista ao abrir, independentemente de conclusão; palco 162–172 oculto de acessibilidade (pode ser correto se decorativo, … |
| `IA-096` | P2 | aberto | Pendente | IA-096 — P2 — Botao.tsx 41–43 disabled semântico só !!disabled, funcional disabled — — enviando; Segmentado.tsx 46–49 radio usa selected em vez de checked e mi… |
| `PRB-007` | P2 | corrigido |  | No app instalado, três classes da web se perdiam (os passos da tarefa sem as linhas finas, o emoji da casa escolhido sem marca, a linha arrastada do Ordenar tr… |
| `F-035` | P3 | aberto | Pendente | Prévia "Como funciona" não apareceu no primeiro acesso sem internet |
| `F-042` | P3 | aberto | Pendente | Margem de 20 px fora da régua de espaço (107 lugares) |

## Oportunidades de evolução (19)

Estados: em análise 18, rejeitada 1. Nada aqui está aprovado só por estar listado. Arquivo: [design-system.yaml](../../evolution/oportunidades/design-system.yaml).

- `EVO-04AVEICULO-007` [em análise] - Veículo→manutenção→agenda/tarefa→registro realizado→dinheiro: um evento com ID estável, separado da…
- `EVO-05BUXDESIG-001` [em análise] Inspecionados trechos de app/_layout, app/(abas)/_layout, MenuBrilho, CriarJanela, regras/busca, tema/tokens…
- `EVO-05BUXDESIG-002` [em análise] Fórmula WCAG: (Lclara+0,05)/(Lescura+0,05), canais sRGB linearizados. Tokens base índigo: #14141A/#FEFCFB…
- `EVO-05BUXDESIG-006` [em análise] Preservar índigo e identidade atual como base; distinguir ação principal, conteúdo informativo e estado.…
- `EVO-05BUXDESIG-007` [em análise] Tela: safe area, título/retorno, posição/escopo, foco, scroll restore, deep link. Janela: título flexível,…
- `EVO-CDESIGNSYST-001` [em análise] 2.3.3 Movimento
- `EVO-CINVENTORY-002` [em análise] Aviso, Bloco, Botao, Brilho (LuzDoAlto), Campo, Capa, Cartao/Cartoes, Comemorar (Estouro, confete), Dica,…
- `EVO-CODEXHANDO-008` [em análise] COVERAGE-RESULTS.md: ID, caminho real, estado, método, versão, evidência, resultado e lacuna.…
- `EVO-F-024` [rejeitada; P2] Resolver F-024: Anúncio acima do cartão principal do Hoje
- `EVO-F-035` [em análise; P3] Resolver F-035: Prévia "Como funciona" não apareceu no primeiro acesso sem internet
- `EVO-F-042` [em análise; P3] Resolver F-042: Margem de 20 px fora da régua de espaço (107 lugares)
- `EVO-IA-088` [em análise; P2] Resolver IA-088: tokens.ts 98,111,118,127 e Campo.tsx 38,43: exemplo claro #86869A sobre card #F5F2F0 = 3,20:1; escuro #7A7F98 sobre…
- … +7 (veja o arquivo)

## Decisões do proprietário (26)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-003` Gus, 12/11/2026: cartão branco com contorno fino e sem sombra (Gus 12/11), um brilho pastel no alto de toda tela (`LuzDoAlto`, tokens `luz-1..3`), título em semi, saudação (main:CLAUDE.md#L17)
- `DEC-008` Gus, 12/11/2026: até 4 pelo que a pessoa mais abre pelo + no aparelho, depois `ORDEM_SUGERIDAS`, em `sugeridas`) e some ao rolar para baixo (`ui/rolagem.ts`), e ícones de traço do Lucide, a aba aberta (ícone e nome) na cor de destaque (Gus 12/11, o visual … (main:CLAUDE.md#L35)
- `DEC-009` Gus, 22/10/2026: Escolhas de uma janela em linhas (Gus 22/10), como nos Ajustes do iPhone: Dia, Hora, Repete, Quem vê, Quem faz… são `Escolha` (`ui/Lista.tsx`) (main:CLAUDE.md#L39)
- `DEC-010` Gus, 12/11/2026: Janela em dois níveis (projeto de UX, Gus 12/11): à vista só o essencial (o quê, quanto, quando); o resto mora em `MaisOpcoes` (`ui/MaisOpcoes.tsx`), (main:CLAUDE.md#L42)
- `DEC-022` Gus, 12/11/2026: com fio (Gus 12/11; `junto` força com uma linha só); pílulas soltas só para o que se marca. (main:CLAUDE.md#L90)
- `DEC-031` Gus, 31/10/2026: Prévia da seção (Gus, 31/10): a primeira vez numa seção abre "Como funciona" (`Previa`, `ui/Previa.tsx`): 3 passos com título, uma frase, o exemplo feito das peças de verdade num quadro cinza e, no último, o primeiro passo. (main:CLAUDE.md#L115)
- `DEC-034` Gus, 02/11/2026: Concluir dá retorno (Gus 02/11, `ui/Comemorar.tsx`): o círculo da `LinhaItem` estoura (anel e faíscas, `Estouro`) com uma vibração leve (`vibrar`, `expo-haptics`; (main:CLAUDE.md#L120)
- `DEC-036` Gus, 31/10/2026: O que vem antes do nome numa linha (ícone, foto, número; Gus 31/10) vai em `CaixaDoIcone` (`ui/Lista.tsx`; o `IconeTile` já usa): 44 px a partir de 8 px da borda, (main:CLAUDE.md#L126)
- `DEC-038` Gus, 01/11/2026: Teclado (Gus 01/11): nenhuma tela ou janela abre com o teclado (sem `autoFocus` ao abrir; a pessoa vê as opções e toca no campo). (main:CLAUDE.md#L132)
- `DEC-040` Gus, 01/11/2026: Aviso (`useAviso`) no alto da tela, abaixo da barra de status (Gus 01/11): embaixo ele cobria o botão. (main:CLAUDE.md#L136)
- `DEC-041` Gus, 01/11/2026: Tocar na aba aberta volta a tela para o alto (`irAoTopoDaAba` em `ui/rolagem.ts`; a `Tela` à vista rola), como no iPhone (Gus 01/11). (main:CLAUDE.md#L137)
- `DEC-043` Gus, 02/11/2026: Fichas numa linha só (Gus 02/11): toda fileira de fichas (`Fichas`, `FiltroFichas`, `Atalhos`) rola para o lado, de borda a borda, e nada cai para a linha de baixo (a pílula que sobrava sozinha embaixo parecia quebrada). (main:CLAUDE.md#L139)
- `DEC-068` Gus, 01/11/2026: Um tema só (Gus 01/11): a pessoa escolhe a cor de destaque, Índigo (padrão), Verde, Rosa, Azul, Violeta ou Grafite (`PALETAS` em `src/tema/tokens.ts`). (main:LEIA-ME.md#L291)
- `DEC-M-030` Gus, 04/12/2026: O + flutuante volta ao Hoje, à Casa, ao Pessoal, às Compras e ao Dinheiro: com a IA ligada, o campo do alto vai à IA e não sobrava jeito de criar à mão. O Criar passa à Seda (título à esquerda, as 4 da seção em ladrilhos de vidro, ícones n… (thread "Levar o Homya Seda a todas as telas" (projeto Homya), varredura de layout (ok às 22:37Z) e prints v44-botao-criar (opção B às 22:49Z))
- `DEC-M-033` Gus, 05/12/2026: O topo das cinco abas (Pessoal, Casa, Hoje, Compras, Dinheiro) fica enxuto: o "homya." com o sino e a foto, a linha pequena, o título menor e as abas; logo depois, o cartão principal. O campo da IA sai do alto e fica parado logo acima do m… (thread "Enxugar o topo das telas principais" (projeto Homya), pedido do Gus "muita informação em cima, antes do card principal", ideia dele do campo flutuante acima do menu ("pode subir o botão do +") e escolha da opção C às 07:37Z (prints em project-files/topo-enxuto))
- `DEC-M-077` Gus, 10/12/2026: O homya.app no computador: na web, a partir de 1024 px de largura, o menu de baixo vira um menu na lateral esquerda com o "homya.", o Criar (o +), o Falar com a Mya e as abas com o Hoje primeiro; o + e a Mya flutuantes saem. O conteúdo das… (thread "Adaptar o homya.app para computador" (projeto Homya), "ok siga" do Gus às 14:55Z aos prints (project-files/homya-computador))
- `DEC-M-079` Gus, 11/12/2026: Varredura de UX pelas heurísticas. Nas 5 abas, a Mya flutuante fica no canto do polegar, logo acima do menu (o lugar de antes do +), e o + fica menor (44 px), de vidro com contorno, logo acima dela, para dar ênfase à Mya sem perder o atalh… (thread "Varrer a experiência do usuário com heurísticas" (projeto Homya): "pode realizar as alterações menos de mudar a Mya flutuante de lugar, pode colocar ela na direita embaixo do + e o + menorzinho meio discreto" (00:49Z), sobre os prints em project-files/varredura-ux-heuristicas)
- `DEC-M-116` Gus, 12/12/2026: Formulários simples no app inteiro: à vista só 1 ou 2 campos; o resto vem pronto numa fileira de pílulas (PilulasProntas) e tocar numa abre só aquela escolha; o raro fica em "Mais detalhes", fechado também ao mudar um item; fluxo longo um … (thread "Simplificar os formulários do app" (projeto Homya): pedido do Gus às 12:01Z ("me dá gasto mental de ver vários campos pra preencher, digo isso em relação ao app inteiro"); prints em project-files/formularios-simples/ aprovados às 12:07Z ("ok"))
- `DEC-M-120` Gus, 12/12/2026: Telas enxutas nas 5 abas: o cartão principal reúne o que importa com 1 ou 2 números e as barras alternadas (uma por tarefa ou conta); o atrasado entra no Seu dia; a Casa mostra Tarefas da semana e o custo numa linha, sem filtro de pessoa n… (thread "Deixar as telas mais simples e enxutas" (projeto Homya): pedido do Gus às 18:19Z ("excesso de informacoes e carga cognitiva necessaria pro uso diario"); às 18:37Z pediu manter o cartão principal e as barras alternadas; prints v3 aprovados às 18:56Z ("ok pode seguir"); louros sem a parte apagada pedidos às 18:57Z)
- `DEC-M-124` Gus, 12/12/2026: Quem vê no alto de todo formulário de criar, antes do nome: uma chave grande "A casa \| Só eu" (ChaveQuemVe, ui/ChaveQuemVe.tsx) de um toque, com uma frase embaixo do que acontece; sai da fileira de pílulas e de Mais detalhes. O botão de cr… (thread "Deixar o Quem vê à mão ao criar" (projeto Homya): pedido do Gus às 19:09Z ("o Quem vê está meio distante e apagado... eu queria criar coisas pessoais mas automaticamente ia pra casa"); prints em project-files/quem-ve-a-mao/ aprovados às 19:13Z ("bem melhor, obrigado, pode aplicar"))
- `DEC-M-158` Gus, 13/12/2026: Uma versão só de cada peça no app todo. Janela: o nome à esquerda e o X à direita, sem "Salvar" no alto; Quem vê logo abaixo (A casa \| Só eu, também na conta, no gasto e na entrada); um botão cheio embaixo ("Criar" quando é novo, "Salvar" … (thread "Revisar a UX do app por heurísticas" (projeto Homya): regra do Gus às 11:13Z ("tudo precisa estar conciso, nada pode estar diferente de outra coisa por algum motivo"), prints 1 a 5 em project-files/pente-fino-ux, aprovados às 11:47Z ("ok aprovado"))
- `DEC-M-186` Gus, 14/12/2026: O cartão principal das 5 abas segue um molde só: rótulo em maiúsculas pequenas, o número grande com a palavra pequena ao lado (peça NumeroDoCartao, letra NUMERO_DO_CARTAO), a barra e uma linha. Hoje ("3 de 6 feitas") e Pessoal ("2 de 10 no… (thread "Melhorar a coerência do app inteiro" (projeto Homya), print 3 "O cartão do alto igual nas 5 abas" (project-files/coerencia-app/3-cartao.png) e mensagem do Gus às 10:18Z ("começe pelo A, mas ja faça as threads pro B, C e D"); aplicado na thread "Deixar as peças iguais no app todo", onde o Gus aprovou o print 3 às 10:35Z (cartão de decisão: "Aprovo o print 3"))
- `DEC-M-187` Gus, 14/12/2026: No máximo um botão preto cheio por tela, só para a ação principal (Começar compra, Informar a renda, Montar a casa). O resto vira pílula na linha, como "Pôr na lista": o acerto da Finanças é uma linha (quem deve e quanto, a quem e o mês) c… (thread "Melhorar a coerência do app inteiro" (projeto Homya), print 3 (a regra do botão preto) e print 5 ("Acerto vira linha com pílula, sem botão preto"), aprovado pelo Gus às 10:18Z ("Gostei do design proposto do menu"))
- `DEC-M-221` Marcel, 21/12/2026: Revisão geral pelas heurísticas de Nielsen: (1) o título das páginas usa o mesmo peso fino do título das abas; (2) o aviso de sem internet fica sempre logo abaixo do título, com o canto e o contorno dos cartões e numa linha só; (3) nas aba… (thread "Melhorar design geral do app" (projeto Homya): "Aprovado tudo, pode começar a fazer" às 21:33Z, sobre a página de prints antes e depois (artifact Homya: design geral, antes e depois); "Pode trocar o ícone do pessoal pra um que combine melhor com os outros?" às 21:35Z)
- `DEC-M-243` Gus, 25/12/2026: O Homya ganha um segundo estilo de tela, o Caderno, à escolha em Você › Aparência › Estilo: o mesmo padrão minimalista do Nivo (quase só texto, sem cartão, contorno nem sombra, fundo de papel, títulos na Bricolage Grotesque e um destaque s… (thread "Levar o tema minimalista do Nivo ao Homya" (projeto Homya): "queria que o homya tivesse esse mesmo tema para alternar" (04:30Z); "ok" aos prints 1-abas e 2-aparencia de project-files/tema-caderno e ao nome Caderno (04:34Z); ícones só no menu, combinados na mesma thread (04:35Z))
- `DEC-M-242` Gus, 25/12/2026: O + das 5 abas volta a ser o botão cheio e invertido (cor de ação: claro no escuro, preto no claro, com sombra), com 52 px, no lugar de sempre. Ele ficou de vidro com contorno na DEC-M-079 só para não competir com a Mya, que ficava ao lado… (thread "Devolver o destaque ao botão +" (projeto Homya): "o botao de + nao tem mais destaque" (04:47Z); print botao-mais/1-antes-e-proposta em project-files)
