# Homya (app novo)

O app do Homya para iPhone, Android e web, feito em **Expo (React Native) com TypeScript**. Por enquanto usa um
banco de testes próprio (Supabase em São Paulo), com o mesmo formato do banco do PWA (homya.app, repositório
`casa-em-dia`): as contas e casas de lá não aparecem aqui até a troca final. O plano completo, com
as fases e o passo a passo, está no documento "Homya novo: plano da reconstrução e passo a passo".

## Rodar no seu celular

1. Instale o Node.js (versão LTS).
2. `npm install`
3. Copie `.env.example` para `.env` e preencha com o endereço e a **chave pública** do banco de testes.
   O `.env` nunca vai para o git.
4. `npx expo start -c` (o `-c` limpa a memória do Expo; use sempre que baixar uma versão nova).
5. No celular, no mesmo Wi-Fi do computador, abra no Safari ou no Chrome `http://IP-DO-COMPUTADOR:8081` (o endereço
   aparece no terminal, na linha Metro, trocando `exp://` por `http://`). O Expo Go da loja ainda não roda esta versão
   do Expo (SDK 58); o app de verdade no iPhone virá por TestFlight.
6. Na primeira vez, toque em "Criar agora" e crie um cadastro e uma casa de teste.

Comandos: `npm test` (testes), `npm run tipos` (confere os tipos), `npx expo export --platform web` (compila a web).

**Instalar pela web** (Gus, 01/11): no alto do Hoje, só no navegador do celular, "Instale o Homya" (no Android abre o Instalar app do Chrome num
toque; no iPhone, os passos do Safari) e, para quem abriu pelo ícone do PWA antigo no iPhone, "Troque pelo ícone novo" com os passos para
pôr o novo e apagar o antigo. O ícone novo abre em `/?icone=novo` (o `start_url` do `public/manifest.json`); sem a marca, é o antigo.
O X esconde por 30 dias (7 no do ícone), neste aparelho. Regras em `src/dados/regras/instalar.ts`.

## O que já tem (fase 0)

- Entrar com o cadastro de hoje: Apple e Google num toque, no alto (a sessão fica salva no aparelho), ou e-mail e senha; criar cadastro e esqueci a senha. No alto, Criar cadastro · Já tenho cadastro (abre em Criar para quem nunca entrou no aparelho); o erro do outro caminho oferece o outro com o mesmo e-mail, e o cadastro com confirmação de e-mail mostra Confira o seu e-mail.
- Escolher a casa quando a pessoa tem mais de uma (a escolha vale só neste aparelho, como no PWA).
- As cinco abas do conceito novo: Agora, Eu, Compras, Dinheiro e Casa (as telas chegam nas próximas fases).
- Eu: apelido, tema (Automático, Claro, Escuro) e as 6 cores, casa aberta e Sair.
- Fila de gravação: o que a pessoa muda aparece na hora e vai ao banco quando houver internet; sem internet, o selo
  "Sem internet · N mudanças guardadas" mostra o que está esperando.

## O que chegou na fase 1 (o Hoje com dados reais)

- **Hoje**: a capa Agora mostra uma coisa só (o que venceu, senão o próximo com hora, senão o primeiro do dia) com o botão
  Feito ou Pagar; embaixo, "Depois", o resto do dia numa lista (o que venceu, o que tem hora, o resto), até 8 linhas e
  "Ver mais", com o gasto do carro vencido ou de hoje (o círculo abre "feita", com o valor) e os hábitos que pedem algo hoje, com o toque do dia na linha (+ copo, Fiz hoje; o hábito cuja tarefa já está no Hoje não repete). Só o que é seu: a tarefa e a conta de outra pessoa ficam fora. O círculo conclui a tarefa (`complete_task`,
  o banco dá os pontos e cria a próxima) ou paga a conta (a que varia, em outra moeda ou dividida abre antes a janela de pagar); o aviso tem
  Desfazer. A tarefa com passos mostra os passos logo abaixo dela, aqui e na lista de Tarefas, cada um com o círculo (marca na hora, com Desfazer); só os seus e os de ninguém (o passo com "Quem faz" de outra pessoa fica com ela).
  No fim do Hoje (ou logo abaixo do Seu dia, em Personalizar › Hoje, que também escolhe os cartões e a ordem), o **Resumo** (Gus, 02/11), um cartão por seção com o que espera você ali hoje
  (Tarefas, Hábitos, Compras, Dinheiro, Metas, Casa e o que pede resposta; o atrasado em vermelho). No fim, "N feitas hoje", recolhido,
  e, em pílulas, a surpresa do dia e os resumos de uma vez (`src/dados/regras/resumo-hoje.ts`, `__tests__/resumo-hoje.test.ts`).
  As regras ficam em `src/dados/regras/hoje.ts` (testadas em `__tests__/hoje.test.ts`).
- **Anotar** (o + do menu): "leite, luz dia 10, lixo terça" vira compra, conta, compromisso e tarefa; "padaria 12,50" vira
  gasto do dia a dia em Dinheiro e, com carro cadastrado, "gasolina 200" vira abastecimento (o preço do litro vem dos litros
  escritos ou do último abastecimento); a pessoa vê o que foi entendido e toca no tipo para trocar. O que já está na lista ou em Dinheiro não é anotado de novo.
  "ideia: festa surpresa" (ou "nota:", "anotação:") vira anotação só sua; com o prefixo no começo, o texto inteiro é uma anotação só,
  e o aviso tem "Ver".
  No Grátis (com os planos ligados), a tarefa e o gasto que passam do limite (30 tarefas por fazer, 60 gastos no mês) aparecem com
  "Fica de fora: limite do Grátis" e não são gravados; se nada cabe, abre o Homya Plus com a frase do limite (`foraDoLimite`).
  As regras ficam em `src/dados/regras/anotar.ts` (testadas em `__tests__/anotar.test.ts`).
  O que se repete (Gus, 02/11): no Grátis, até 3 contas e 3 tarefas se repetem sozinhas, 3 hábitos ativos e 1 lista além da do mercado. Passado o limite, a conta nova entra só no mês dela e a tarefa, uma vez (no Anotar a linha já diz "Só este mês (Grátis)"); tocar em repetir abre o Homya Plus. Quem cadastra de novo uma conta do mês passado vê "No Homya Plus, ela se repete sozinha" no aviso, com Ver o Plus. O que já se repete continua.
- **Sino**: "Para você responder" (votações e convites chegam com a Casa) e "Na casa hoje", o que as outras pessoas fizeram;
  um ponto acende quando há novidade que você não viu.
- **Dados** (`src/dados/dados.tsx`): abre com a cópia do aparelho, relê do banco ao abrir, ao voltar para o app, quando
  alguém da casa muda algo (tempo real) e quando a fila termina de enviar. Relê só o que mudou, como o PWA: a leitura é feita
  de partes (`src/dados/partes.ts`), a fila anota as tabelas que mandou, o tempo real ignora o eco da própria gravação e a volta
  ao app pergunta ao banco quais tabelas mudaram (`house_revs`). Em segundo plano, o tempo real desliga depois de 30 s.
  Função nova do banco que a fila manda: uma linha em `RPC_TABELAS` (`src/dados/regras/leitura.ts`); sem ela, cada envio relê tudo.

## O que chegou na fase 2 (Compras, primeira parte)

- **Compras** (Casa › Compras): a capa diz quanto tem na lista, quanto deve dar (pelo último preço pago de cada item) e
  quanto sobra da verba (por ida, semana, quinzena ou mês, a mesma do PWA), com o botão Ir ao mercado. Logo abaixo, o campo
  "Anotar item" (escreve e Enter, sem janela; o mesmo item não entra duas vezes e o nome dos frequentes vale). A lista em
  grade, na ordem do corredor, com o desenho do produto (ou do corredor); tocar abre o item (nome, quantidade, último preço,
  Excluir com Desfazer; salva ao fechar). "Costuma acabar" põe na lista num toque. "Últimas compras" abre o que veio e
  "Repetir na lista".
- **Modo mercado** (sem o menu de baixo): a lista por corredor; o círculo põe no carrinho e o nome abre o preço (com o
  da última vez à vista). Embaixo, sempre à vista, o total, a verba e Finalizar, que grava pela mesma função do banco que o
  PWA usa (`finish_purchase`), no mesmo formato que o Histórico do PWA lê. Sem internet, fica guardada e vai depois.
- **Outras listas** (as fichas no alto de Compras: Mercado, Farmácia, Pet… e + para uma nova): sem carrinho nem verba; o
  círculo marca como comprado (com Desfazer), o item tem preço e link opcionais, o repetir (semanal ou mensal: o banco põe de
  volta na lista sozinho) e "Quem vê" (A casa | Só eu), que vale para a lista toda. Os comprados ficam recolhidos no fim.
  As listas Só eu moram também em Pessoal, em **Minhas listas** (`/eu/listas`, `minhasListas`; Gus 31/10): a lista nova de lá já vem em
  Só eu, e a página da lista volta para Minhas listas (`?de=eu`). Nome igual ao de uma lista com outro "Quem vê" pede outro nome,
  para o seu não se misturar com o da casa. O Mercado continua da casa (carrinho, verba e histórico de todos).
- **Histórico e preços** (Compras › Últimas compras › Histórico e preços): as compras por mês, com o que saiu, e os Preços,
  com a busca por produto; cada produto mostra cada vez que a casa comprou, o menor preço e a média.
- **Código de barras** (o botão no campo Anotar item): a câmera lê o código e o item entra com o nome que a casa já deu a ele
  (`shop_eans`, ou o que veio numa nota); sem nome, o das notas de outras casas (`ean_nome`); sem ele, a pessoa escreve uma vez.
- **O que faltava do PWA (frente de Compras, 25/10):** com 4 itens ou mais, a lista se divide pelas seções do mercado, com
  "Ordenar" no título da primeira; enquanto digita no Anotar item, os frequentes que batem aparecem com a quantidade de costume;
  anotar o que já está na lista oferece "Somar" no aviso; deslizar a linha exclui, com Desfazer; "Pode estar acabando" vem pelo
  ritmo das compras ("há 16 dias") e pelos marcados Acabando em Em casa; a sugestão "Vocês compram X a cada N dias" (Repetir ou
  Agora não, que grava `repeat_ask`). No mercado, "Pegou algo fora da lista?" põe direto no carrinho e abre o preço, − e + mudam a
  quantidade no carrinho (o total acompanha) e, ao finalizar, o resumo: mais caros, mais baratos, sem valor, a economia e os pontos.
- **Lista colada e a busca completa (26/10):** colar no "Anotar item" uma lista do WhatsApp (a de outro app ou a que o Homya
  envia) põe um item por linha, com a quantidade; o que já está na lista e o que veio riscado ficam de fora (`linhasColadas` em
  `dados/regras/compras.ts`, `anotarColada` em `dados/compras.ts`). O Buscar no Homya (o campo do +) ganhou o resto do `BUSCA_FN`
  do PWA: Em casa, verba, nota fiscal, dividir a conta, acerto, guardar e quitar, faxina, remédio, Respirar, Sua semana, regras,
  liga, convidar e o resto; o que mora numa janela abre direto nela (`?abrir=` em Compras, Tarefas, Casa e Pessoal; `?periodo=ano` nas Análises).
- **Registrar compra (01/11):** atalho em Compras (`components/compras/Registrar.tsx`), uma janela para a compra que a pessoa já
  sabe quanto foi. Item por item: marca o que comprou na lista (o preço vem do último daquele mercado, `precosPorLoja`) e põe o que
  veio fora dela. Só o total: uma linha `TOTAL_DA_COMPRA` com o valor e, sem preço, os itens tirados da lista. A linha do total não é
  produto (`deProduto`: fica fora de preços, comparação, ritmo e repetir); pôr preço num item dessa compra no Histórico desconta da
  linha do total (`totalQueSobra`). Grava pela `finish_purchase` (`useCompras().registrar`), sem mudar o banco, com Desfazer.
- **Preço por mercado (01/11):** com 2 mercados ou mais com preço de 3 produtos (`lojasParaComparar`), a capa de Compras troca entre os
  dois mais frequentes e prevê por cada um (`previsaoNaLoja`), a linha diz o preço ali ou "mais barato no X" (`precoDoItemNaLoja`), a
  janela do item lista o último em cada mercado na mesma medida (`precoPorLoja`) e o No mercado escolhe o mercado no alto (`?loja=`).
  A capa mostra "previsto no X ›", que abre todos os mercados com o previsto de cada um, e "Mais barato no Y".
- **Preço visto (01/11, v168):** na janela do item, "Anotar um preço que você viu" grava em `store_prices` (uma linha por produto e
  mercado, `chavesDoVisto`; `useCompras().anotarPreco`, com Desfazer). Não é gasto. `precosPorLoja` junta o visto com o pago (o mais
  novo vale) e `lojasParaComparar` conta o mercado só de preços vistos.
- **Nota fiscal pelo celular (01/11):** desde 30/10 a Sefaz de SP corta a conexão do servidor e a do RJ bloqueia o endereço dele;
  do celular da pessoa a página abre. O Leitor pede a página da nota no próprio aparelho (`notaPeloCelular` em
  `dados/regras/paginaDaNota.ts`, o mesmo leitor de `supabase/functions/nfce/ler.mjs` do PWA) e só chama a função `nfce` se não der
  (e na web, onde o navegador não deixa ler outro site). Desde 12/11 o primeiro caminho é a página aberta no app, escondida, como no
  Safari (`NotaNaPagina`, uma WebView: o pedido simples não trazia os itens do RJ no TestFlight, e o Safari do mesmo celular abria);
  a página de bloqueio da Sefaz (RJ: IP "listado em catálogos"; SP: "Request Rejected") vira o aviso "A Sefaz bloqueou a conexão desta rede". Lida no celular, a nota não entra na base comum de preços (`precos_nota`).
  O campo da janela aceita o link do QR ou o texto copiado da página da nota, sem esperar o erro (`lerColado`): o texto precisa da
  chave de acesso (vem na página) e o endereço da página que abriu depois do QR, que não tem a chave, explica como copiar o texto.
- **Histórico e preços (frente de Compras, 25/10):** o cartão "Mercado em outubro" mostra o que saiu, a comparação com o mês
  anterior até o mesmo dia e as barras dos últimos 4 meses com a média; "Ver mais" abre a rosca "Para onde foi o dinheiro" dos
  últimos 30 dias, por produto ou por seção. Em Preços, a busca acha por palavras em qualquer ordem, pela marca e pelo mercado,
  sem acento e com uma letra trocada; sem busca, a lista vem pelos mais comprados, com ↑/↓ do último preço. "Parece o mesmo
  produto?" junta nomes parecidos (`merge_item_titles`). A página do produto tem a medida (quando há mais de uma), a variação
  desde a compra anterior e desde a primeira, menor, maior e média, por mercado e o gráfico do preço no tempo (`PrecoNoTempo`).
- **Outras listas (frente de Compras, 25/10):** o item tem cômodo (`shop_others.room`, o id de `households.rooms`): "espelho pro
  banheiro" no campo já separa (`comodoNoTexto`), e a janela do item tem a linha Cômodo. Com algum item num cômodo, a lista se
  separa pelos cômodos da casa, e o resto vai em "Outros". Marcar como comprado um item com preço cria um gasto do dia a dia
  (`expenses`, tipo pelo nome da lista e do item, mesmo "Quem vê"); desmarcar tira o gasto. Dependente e quem desligou Dinheiro não criam gasto.
- As regras ficam em `src/dados/regras/compras.ts` (testadas em `__tests__/compras.test.ts`) e as gravações em
  `src/dados/compras.ts`; as peças da área em `src/components/compras/`.

## O que chegou na fase 5b (o resto da Casa)

As linhas da Casa que abrem uma página (`MaisDaCasa`, em `src/components/casa/Mais.tsx`), como as linhas da Casa do PWA:
- **Anotações**: A casa | Só eu, busca, pastas, fixadas, "Vencem logo", modelos de um toque e arquivadas no fim. Na anotação:
  título, texto, lista com caixinhas, Quem vê, lembrete, Vence em, pasta e fixar; transforma em tarefa ou item de compra,
  envia uma cópia, arquiva e exclui com Desfazer. A de outra pessoa abre só para ler (`notes`).
  A página mora na raiz (`/notas`, `/nota/[id]`): a aba Pessoal (o cartão Anotações, o primeiro depois da capa:
  quantas são só suas e a mais importante agora, com o + da Nova anotação; `components/eu/CartaoNotas.tsx`) e a Casa abrem, e o voltar
  e a aba acesa seguem de onde a pessoa veio (`de`).
- **Pontos e prêmios**: a liga do mês (`house_ranking`), a missão em dupla, a sequência e a loja de prêmios (`reward_shop`).
- **A liga do mês** (v169, só no banco do app novo): a liga sai da média de pontos válidos por morador que pontuou no mês. Marcas:
  Prata 40 · Ouro 100 · Esmeralda 180 · Safira 280 · Rubi 400 · Ametista 540 · Diamante 700 · Obsidiana 850 · Lenda 1000. Passou da
  marca, a casa sobe na hora (`house_ranking` grava a liga, a data em `league_reached` e a melhor em `league_best`); ninguém cai no mês.
  O ranking mostra até 20 casas da mesma liga (só com Participar do ranking ligado). No dia 1 às 0h05 (São Paulo), `close_house_month`
  guarda o mês em `house_seasons` (liga, lugar, média, destaque), dá as molduras de pódio (3 casas ou mais na liga), a faixa Oceano
  (Esmeralda), a moldura Lenda e o título Dinastia (Lenda 3 meses seguidos), e volta todas as casas para o Bronze. O app mostra o
  fechamento uma vez nos 7 primeiros dias do mês.
- **Mural**: regras da casa e comunicados.
- **Para assistir** (era Filmes até 10/11; serve para filme, série, anime, teatro; a rota e as chaves continuam `filmes`): o campo "Anotar o que quer assistir"
  (o nome, e o ano no fim se quiser: "Duna 2021"; o Tipo (Filme, Série, Novela, Anime, Desenho, Teatro, Show, Outro; `movies.kind`, v177, sem tipo = filme) e o Gênero na página do item; sem busca de fora, o TMDB saiu em 25/10), Na fila | Histórico. Na fila: a sessão com quem vai e o resto. Histórico: os assistidos por mês, com a média da casa e a sua
  nota (1 a 5 estrelas); anotar ali entra como visto hoje e abre para a nota (`movies`, `movie_people`).
- **Quem fez o quê**: Casa em dia, Harmonia, quem fez cada tarefa e as semanas da casa.
- **Quem não abre o app há 2 dias** (`house_parados`): na casa que só você usa, um pedido de uma vez no Hoje (Chamar ou Agora não);
  em Quem mora, "2 dias sem abrir"; no morador, "Chamar de volta" com a regra (a votação vale sem esse voto depois de 1 dia);
  em Tarefas, as de hoje com a pessoa, para "Passar para mim" ou "Deixar".
- **Propor tirar a tarefa** (na tarefa de outra pessoa): vira votação dos responsáveis (`start_vote` com `task`).
- **A liga no fim do mês**: a até 60 pts da próxima liga, um aviso no sino nos 3 últimos dias do mês e inteiro no Hoje no último.
- **Casa criada!**: logo depois de criar a casa (quem mora junto), a janela pede o convite uma vez: link, copiar ou o código.
- **Editar casa**: emoji, nome, título e borda da casa (só os liberados: `my_house_titles` e `house_unlocks`) e a chave das
  ligas. As bordas da casa (`src/components/bordas/casa.ts`) aparecem no avatar da casa (`AvatarCasa`), também na liga.
- As regras ficam em `src/dados/regras/` (`ligas.ts`, `pontos.ts`, `notas.ts`, `filmes.ts`, `editarCasa.ts`), testadas em
  `__tests__/`, e as gravações em `src/dados/` (`pontos.ts`, `notas.ts`, `filmes.ts`, `editarCasa.ts`).

## Seu perfil (ajuda, casas e conta)

- **Seu perfil** (`app/(abas)/voce.tsx`, Gus 30/10): abre pela sua foto, no alto de toda aba (`VoceTopo`), como o "Seu perfil" do PWA.
  Tem o cartão do perfil, Bordas, Homya Plus, Ajustes, Aparência, a ajuda e Sua conta. As páginas continuam em `/eu/...` e voltam para
  ele; nenhuma acende a aba Pessoal, que fica só com o que é seu no dia a dia (hábitos, as suas anotações, Sua semana, Seu mês, Minhas listas, Respirar).

- **Ajuda** (Seu perfil › Ajuda): uma busca só, "Como faço…" (o caminho até lá e o Abrir) e as perguntas por assunto, que abrem na própria
  linha. Os textos são do app novo (os do PWA apontam para abas que aqui não existem) e moram em `src/dados/regras/ajuda.ts`; a busca
  é a do PWA (cada palavra, sem acento, com os sinônimos simples). No fim, "Não achou? Fale com a gente".
- **Novidades**: os avisos da equipe (`announcements`, os mesmos do site, sem os limitados à versão do site) e o que mudou em cada
  versão do app (`NOVIDADES`). Um ponto acende na linha quando há versão ou aviso novo desde a última visita (guardado no aparelho).
- **Fale com a gente** e **Mensagens da equipe**: a mensagem vai pela fila para `feedback` (com a versão e o aparelho); as respostas
  aparecem em Mensagens da equipe, com o número das não vistas (`feedback_seen`).
- **Avaliar o Homya** (Gus 01/11): a linha em Seu perfil abre a loja em escrever a avaliação (`StoreReview.storeUrl()`, que lê (ID Apple 6828663701)
  `ios.appStoreUrl` e `android.playStoreUrl` do `app.json`; sem eles, a janela de estrelas do sistema). Sozinha, a janela de estrelas
  (`expo-store-review`) aparece 2 s depois de a pessoa marcar uma tarefa feita hoje, com 3 dias de uso e 5 tarefas feitas neste aparelho,
  no máximo a cada 120 dias e 3 vezes por ano; nunca na web nem para dependente, e não se a tarefa foi desfeita (`regras/avaliar.ts`,
  `dados/avaliar.ts`; guardado no aparelho em `homya-avaliar`). No TestFlight e no Expo Go a janela não aparece (regra da Apple).
- **Minhas casas**: trocar a casa aberta, criar outra ou entrar com código (até 3, `create_household` e `join_household`, a mesma peça
  `NovaCasa` da tela de quem ainda não tem casa) e sair da casa (`leave_household`, com a página que diz o que acontece).
- **Alterar senha** (só quem entra com e-mail e senha) e **Compartilhar os preços das notas** (Seu perfil › Ajustes › Compras, `set_share_prices`).

## Boas-vindas e cores para daltonismo

- **Boas-vindas** (`components/eu/BoasVindas.tsx`, regras em `dados/regras/boasvindas.ts`): quem ainda não tem casa vê uma pergunta por tela,
  como no homya.app. "Começar" pergunta o apelido, com quem mora, o nome da casa (sozinho(a) pula e a casa ganha um nome pronto),
  "O que você quer resolver agora?" e mostra o resumo com uma chave para cada coisa. "Recebi um convite" pede o código e o apelido.
  Ao terminar (`dados/boasvindas.ts`): cria a casa e grava pela fila morar sozinho(a) (`lives_alone`), Sem pontos (`set_hide`, que já vem
  desligado para quem mora sozinho(a)), os blocos do Hoje que a pessoa desligou (`set_tela`), as 3 tarefas prontas de quem quer dividir
  e as necessidades escolhidas no aparelho (`homya-metas-<casa>`), para os primeiros passos do Hoje.
- **Cores para daltonismo** (Seu perfil › Aparência): troca só as cores de estado (`coresDe(modo, paleta, cvd)` em `tema/tokens.ts`). Vermelho e verde:
  feito azul, atrasado magenta. Azul e amarelo: atenção roxo, feito verde-azulado. Fica no aparelho, com o tema e a paleta.

## Para as lojas (fase 6)

O que já está pronto, sem as contas da Apple e do Google:

- **Builds** (`eas.json`): `teste` (para instalar direto: APK no Android e, no iPhone, os aparelhos cadastrados) e `producao`
  (o pacote das lojas, com o número de versão contado pelo EAS). As variáveis `EXPO_PUBLIC_*` do `.env` vão no EAS, em
  Environment variables (`preview` para o teste, `production` para as lojas), nunca no repositório.
- **Notificações**: Seu perfil › Ajustes › Notificações liga os avisos neste celular (`src/dados/avisos.ts`). O aparelho grava o código da
  Expo pela fila (`save_app_push`, migração v156 do `casa-em-dia`) e a função `push` do banco manda a ele os mesmos avisos do site,
  com as mesmas regras. Tocar no aviso abre a aba e a casa dele (`src/dados/regras/avisos.ts`). Ao sair, o aparelho para de receber.
  Desligadas sem a pessoa ter escolhido (Gus, 12/11): um aviso no alto do Hoje (o X esconde 14 dias) e do Seu perfil liga num toque
  ("Ligar"); bloqueadas, mostra onde liberar; no iPhone pelo Safari, o aviso de instalar diz que é para receber as notificações
  (`pedidoDeAvisos`, `src/components/hoje/LigarAvisos.tsx`). Quem desligou na chave não vê.
  Na web (homya.app), a mesma chave inscreve o navegador no Web Push pelo `sw.js` (`save_push_subscription`, a chave pública
  `CHAVE_DO_PUSH_WEB`, a mesma do PWA e do cofre do banco); no iPhone, só com o Homya aberto pela Tela de Início (fora dela, a linha
  diz "Na Tela de Início" e explica como pôr). No simulador, "Indisponível".
- **Privacidade e excluir o cadastro**: Seu perfil › Sua conta tem Privacidade, Termos de uso e Excluir cadastro (a mesma função `account`
  do PWA; precisa de internet). O Google também pede o link https://homya.app/excluir-conta.html.
- **Ficha das lojas**: os textos, o questionário de privacidade e a nota para a revisão em `lojas/ficha.md`.

Quando as contas existirem, nesta ordem:

1. Feito (25/10): o projeto `homya` da Expo existe e o `extra.eas.projectId` está no `app.json`
   (sem ele, as notificações ficam em "Indisponível").
2. Android: criar o projeto no Firebase com o pacote `app.homya`, baixar o `google-services.json` (pôr em `android.googleServicesFile`)
   e subir a chave de conta de serviço do FCM v1 em `npx eas-cli credentials`. iPhone: o EAS cria a chave de avisos (APNs) sozinho
   no primeiro build, com o login da conta da Apple.
   O Team ID da Apple (conta individual "Marcel Assis") é `7TM5LPN2KV`: está no `app.json` (`ios.appleTeamId`) e no envio
   do `eas.json`. O link de convite (homya.app/?convite=CÓDIGO) abre o app no iPhone pelo
   `public/.well-known/apple-app-site-association` (vai junto no `expo export` da web, que é o que fica no homya.app quando o
   app novo lançar; `ios.associatedDomains`); as boas-vindas já abrem em "Recebi um convite" com o código (`src/dados/conviteLink.ts`).
3. Aplicar a migração v156 nos dois projetos do Supabase e publicar a função `push` (com o "pode aplicar" do Marcel ou do Gus).
4. `npx eas-cli build --profile teste --platform android` para o primeiro teste; depois `--profile producao` e
   `npx eas-cli submit --profile producao` (no Android vai como rascunho na faixa de teste interno).

## Assinatura pelas lojas (Homya Plus, pelo RevenueCat)

No celular, a tela dos planos (Seu perfil › Homya Plus) compra pela loja: a Apple e a Play cobram, o RevenueCat confirma, e a função
`revenuecat` do `casa-em-dia` grava o plano em `user_plans` (`tier` `plus`, fonte `apple` ou `play`). Desde 25/10 há um plano
pago só, o Homya Plus (R$ 14,90 por mês ou R$ 119,90 por ano, 7 dias grátis). É por pessoa (Gus, 25/10): vale só para quem assinou,
em todas as casas dela (até 3); quem mora junto e quer as análises assina o seu. O plano fica no cadastro, então vale no site e no outro celular. O que o admin deu (Fundador, cortesia) não é apagado pela loja. Os preços na tela vêm da loja; embaixo ficam
Restaurar compras, Gerenciar assinatura, a frase da renovação, Termos e Privacidade, como a Apple e a Play pedem. Sem a chave do
RevenueCat (web, Expo Go), o botão continua só anotando o interesse. Os limites só valem com `flags.planos` ligado no admin.

- App: `src/dados/loja.ts` (o SDK `react-native-purchases`, ligado em `sessao.tsx` com o id do cadastro) e `src/dados/regras/loja.ts`.
- Nomes que o app procura no RevenueCat: o direito (entitlement) `plus`; na oferta atual, os pacotes padrão `$rc_monthly` e `$rc_annual` (ou `plus_mes` e `plus_ano`, que vencem quando há os dois). O vitalício dos amigos é o Fundador do painel, de graça: não há produto vitalício na loja.
  O teste de 7 dias é a oferta de entrada de cada produto na loja (sem ela, o botão vira "Assinar o Plus").

Para ligar, nesta ordem:

1. **Lojas:** na Play (Monetizar › Assinaturas) e na Apple (App Store Connect › Assinaturas, um grupo "Homya"), criar as 2
   assinaturas (mensal e anual) com os preços acima e o teste de 7 dias. Na Apple, assinar o contrato de apps pagos e se inscrever no
   Programa para Pequenas Empresas (15% em vez de 30%).
2. **RevenueCat** (app.revenuecat.com, grátis até US$ 2.500 por mês): um projeto com o app da Apple (`app.homya`, chave da API
   da App Store) e o da Play (`app.homya`, conta de serviço do Google Cloud com acesso ao Play Console). Criar o direito `plus`, ligar
   os dois produtos a ele, e a oferta `default` com os 2 pacotes acima.
3. **Webhook:** em Integrations › Webhooks, o endereço `https://SEU-PROJETO.supabase.co/functions/v1/revenuecat` e, em
   Authorization header, uma senha aleatória no formato `Bearer …`. No Supabase (Edge Functions › Secrets), `REVENUECAT_WEBHOOK_AUTH`
   com o mesmo valor (com o `Bearer `) e `REVENUECAT_SECRET_KEY` com a chave secreta da API v1 (`sk_…`). Publicar a função.
4. **App:** as chaves públicas `EXPO_PUBLIC_REVENUECAT_IOS` (`appl_…`) e `EXPO_PUBLIC_REVENUECAT_ANDROID` (`goog_…`) no `.env` e
   no EAS. A compra só funciona num build (`eas build`), não no Expo Go. Para testar: na Play, testadores de licença; na Apple,
   uma conta Sandbox.
5. **Ligar os planos** no admin (`flags.planos`).

## Para entrar com a Apple e o Google

O código já está pronto (`src/dados/entrar.ts`): no iPhone, a folha da Apple (`expo-apple-authentication`) e a janela do Google
(`@react-native-google-signin/google-signin`) mandam o token ao Supabase (`signInWithIdToken`); no Android e na web, a Apple
entra pelo navegador. Sem os IDs do Google no `.env`, o Google também entra pelo navegador, como antes. Falta ligar (mudanças no
projeto de produção do Supabase: só com o ok do Marcel ou do Gus):

1. **Supabase › Authentication › URL Configuration › Redirect URLs**: adicione `homya://**`. Sem isso, o navegador volta para o
   homya.app em vez do app.
   Para testar: `http://localhost:8081/**` (o app na web, `npm run web`) e `exp://**` (o Expo Go). Endereço fora da lista faz o
   Supabase voltar para o homya.app, e a pessoa entra no site em vez do app.
2. **Apple** (precisa da conta de desenvolvedor aprovada): em Certificates, Identifiers & Profiles, ligar "Sign in with Apple" no
   App ID `app.homya`; criar um Services ID (ex.: `app.homya.entrar`) com o domínio do Supabase e a volta
   `https://<projeto>.supabase.co/auth/v1/callback`; criar uma chave (Keys) com Sign in with Apple e baixar o `.p8`. No Supabase ›
   Providers › Apple: ligar, Client IDs `app.homya,app.homya.entrar` e o segredo gerado com a chave (vale 6 meses: renovar).
3. **Google** (Google Cloud › Credenciais, com a tela de consentimento publicada): o cliente "Web" (já é o do Supabase), um "iOS"
   (`app.homya`) e um "Android" (`app.homya` com o SHA-1 da assinatura da Play e o do EAS). No Supabase › Providers › Google, os
   três IDs em Client IDs (o Web primeiro) e "Skip nonce check" ligado (o iPhone precisa). No `.env` e no ambiente do EAS:
   `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` e `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (o `app.config.ts` só liga o plugin do Google com ele).
4. Novo build (`eas build`): a Apple e o Google nativos não funcionam no Expo Go.

## Captcha das telas de entrar

O mesmo Cloudflare Turnstile do homya.app (`src/components/Captcha.tsx`, e `.web.tsx` na web). A chave do site é pública:
sem `EXPO_PUBLIC_TURNSTILE_SITE_KEY` no `.env`, vale a do `config.js` do homya.app (`captcha-comum.ts`). No celular, o teste roda
numa WebView com o endereço do homya.app; na web, no endereço aberto, que precisa estar na lista da chave (Cloudflare › Turnstile ›
o widget do Homya › Hostnames; para testar, `localhost`). Fora da lista, o teste mostra "não vale neste endereço". Cada tentativa
gasta o token, e o teste volta novo depois de cada envio.

## Cor de destaque (Seu perfil › Ajustes › Aparência)
- Um tema só (Gus 01/11): a pessoa escolhe a cor de destaque, Índigo (padrão), Verde, Rosa, Azul, Violeta ou Grafite (`PALETAS` em `src/tema/tokens.ts`).
  Cada uma traz a sua família (`FAMILIAS`): Verde com lavanda, azul e ciano; Rosa com ameixa, azul-lavanda e framboesa; Azul com lavanda, ciano e índigo; Violeta com rosa, azul e índigo; Grafite com rosa, azul e lavanda em tons calmos; a luz do alto
  muda junto. O fundo (branco #FEFCFB no claro, Prussian Blue #0A1128 no escuro) e as cores de estado (feito, atenção, atrasado) não mudam.
  Os temas Pôr do sol e Noite calma saíram; quem tinha escolhido volta ao padrão. Fica só no aparelho.

## Ícone do app (Seu perfil › Ajustes › Aparência)
- A grade **Ícone do app** fica abaixo do Tema: Preto (o padrão do `app.json`, Gus 01/11), Branco, as 6 cores de destaque no branco quente com o brilho do alto (Índigo claro…), as mesmas lisas e a Noite (lilás, azul e violeta),
  todos com o H da marca sem nada dentro. Preto e Branco são livres; os coloridos, no Grátis com os planos ligados, levam o selo do
  Plus e abrem o convite (Gus, 26/10). Quem sai do Plus continua com o ícone que já tinha.
- A lista é `ICONES_APP` (`src/dados/regras/icone.ts`); o `id` é o `name` do plugin `expo-alternate-app-icons` no `app.json`
  (`__tests__/icone.test.ts` confere). A troca é `trocarIcone` (`src/dados/icone.ts`), só no build das lojas: na web e no Expo Go o
  grupo não aparece. No iPhone o sistema mostra um aviso; no Android o app fecha e abre de novo.
- Os desenhos saem de `python3 lojas/icones.py` (Pillow e numpy) em `assets/images/icones/`: o do iPhone, a frente e o fundo do
  Android e a prévia da grade. Ícone novo: uma linha no script, uma em `ICONES_APP`, uma no `app.json` e um build novo das lojas.

## Widgets na tela inicial (31/10)
- Quatro widgets, no iPhone e no Android (`expo-widgets` com o Expo UI): **Hoje** (pequeno: a capa com quantas coisas faltam;
  médio e grande: o mesmo "Para hoje" do app), **Hábitos** (o anel do que falta hoje; no médio, até 3), **Compras** (a lista do
  mercado) e **Dinheiro** (quanto falta pagar e a conta que vence primeiro). No iPhone, os quatro também vão na tela bloqueada.
- O app monta a "foto" de cada um com as mesmas regras das abas (`src/widgets/fotos.ts`, testado em `__tests__/widgets.test.ts`) e
  manda quando ela muda (`src/widgets/Widgets.tsx`, no layout das abas). O widget roda sem o app: o que outra pessoa faz chega na
  próxima vez que o app abrir. À meia-noite, o Hoje do iPhone vira "Abra o Homya" para não mostrar o dia de ontem.
- Os desenhos: `src/widgets/ios.tsx` (SwiftUI) e `src/widgets/android.tsx` (Glance). A função com `'widget'` vira texto e roda
  separada do app: só as peças do Expo UI e a foto (as cores vêm nela, dos tokens do tema da pessoa). No Android só algumas peças
  funcionam (sem degradê nem desfoque); o teste confere.
- Tocar abre o app no lugar: `widgetURL` no iPhone; no Android, o widget é um botão com o endereço, e `plugins/widgets-abrem-o-app.js`
  abre o app (o `expo-widgets` sozinho não abre). Marcar no próprio widget fica para depois (quem grava no banco é o app).
- "Mostrar valores no widget" (Seu perfil › Ajustes › Widgets, só neste aparelho): desligado, o Dinheiro mostra R$ •••.
- Widget novo: uma foto em `fotos.ts`, o desenho nos dois arquivos, uma linha no `expo-widgets` do `app.json` (e no plugin) e um
  build novo das lojas (não vai pela atualização automática).

## Como funciona: a prévia de cada seção (31/10)

Na primeira vez que a pessoa abre **Pessoal, Casa, Dinheiro ou Compras**, abre a janela "Como funciona" por cima da seção (a seção
aparece escurecida atrás, para ninguém achar que já é a tela; Gus 02/11), com 3 passos que deslizam para os lados (Voltar e
Próximo à vista, o passo no alto: "Pessoal · 1 de 3", e o X). Cada passo traz o título, uma frase e, embaixo, um quadro cinza
"Exemplo" feito das peças de verdade (o cartão padrão, a capa, a linha de item) com dados de mentira; o último leva ao primeiro passo da
seção ("Criar o primeiro hábito", "Adicionar a primeira conta", "Convidar quem mora com você") ou "Agora não".
Aparece uma vez só: a chave (`pveu`, `pvcasa`, `pvdin`, `pvcompras`) vai para a conta (`perfil.guias`, a mesma lista das dicas,
que o banco limita a 100 por pessoa, e fica também no aparelho) e é marcada assim que a janela abre, não só ao fechar.
Rever: o ? no alto da seção (`ajuda` da `Tela`, `useComoFunciona`) ou Seu perfil › Ajuda › Como funciona cada seção. Metas segue igual, com o ? também.
A peça é `Previa`/`usePrevia` (`src/components/ui/Previa.tsx`); as páginas moram em `src/components/previas/Previas.tsx`
(seção nova: uma entrada em `PREVIAS`). O Hoje fica de fora (as boas-vindas já cobrem). Testes: `__tests__/previas.test.tsx`.

## Dinheiro: Bolsos (02/11)
- Cada gasto, conta, entrada e compra (Registrar compra e Finalizar do Mercado) tem a linha **Bolso**: Pessoal, Casa ou um bolso criado (Empresa, Viagem…), que nasce no + ao lado das fichas do alto de Dinheiro (só o nome; vazio, fica guardado em `pockets`) ou em "Novo bolso…". Com um bolso aberto nas fichas, o Novo gasto, a Nova conta e a entrada já vêm nele. Cada bolso criado tem a renda do mês e o plano dele (tabela `pockets`, v174, só a pessoa vê): "Informar a renda do bolso" na capa e Dinheiro › Bolsos › o bolso (nome, renda, Plano do bolso). No Grátis só há Pessoal e Casa; criar outro bolso abre o Plus (`PLAN_LIMITS` bolsos).
- Casa é o que a casa vê; Pessoal e os bolsos criados só a pessoa vê (a compra de outro bolso também some do Histórico dos outros). Morando sozinho(a), o gasto novo vem em Casa quando o tipo é da casa (Mercado, Casa, Pet), senão em Pessoal; a conta nova vem em Casa.
- Dinheiro e Análises: fichas Pessoal · Casa · bolsos criados · Tudo. Num bolso criado, a renda é o que entrou nele; no Pessoal de quem mora sozinho(a), é a que sobra depois da Casa. Em Tudo, as Análises mostram "Por bolso".
- Dinheiro › Bolsos: renomear e excluir (tudo volta para o Pessoal, com Desfazer).
- Banco: coluna `pocket` em expenses, bills, income_extras e purchases, e `purchases.private` com a RLS (v172).

## Dinheiro: Montar o seu mês (31/10)

Com o Dinheiro vazio (nenhuma conta e sem renda), o botão da capa troca "Informar a renda" por **Montar o seu mês**, e a última
página da prévia do Dinheiro leva para lá. É a primeira configuração em etapas (a peça `Etapas`, `ui/Etapas.tsx`, como as
boas-vindas: uma pergunta por página, a barra "N de 5", voltar e "Pular esta etapa" no que é opcional): renda (e quem vê,
morando junto) → as contas que chegam todo mês, em fichas, ou outra → o valor e o dia de cada uma ("Varia" para luz e água) →
a verba do mercado e o período → "Seu mês está pronto", com quanto deve sobrar. Nada é gravado até "Salvar o meu mês"; aí tudo
entra pela fila (as mesmas funções da Nova conta, da renda e da verba) com um Desfazer só. A conta cujo dia já passou começa no
mês que vem (não nasce atrasada) e a tela vai até o mês da primeira. Regras em `src/dados/regras/montarMes.ts`
(`__tests__/montar-mes.test.ts`).

## Dieta nova em etapas (31/10)

A dieta nova (Pessoal › Novo hábito › Dieta) vai em 5 passos dentro da própria janela (`CabecaDoPasso` e `PeDoPasso`, em `ui/Etapas.tsx`):
as refeições → os dias e quantas pessoas comem → o alvo de kcal (pode pular) → a compra e a verba (pode pular) → o que o anel mostra,
e Começar. Continuar confere só até o passo de agora; o erro de um passo que já passou volta para ele (`passoDoErro`, `PASSOS_DIETA`
em `regras/habitos/dieta.ts`). Editar continua numa página só. O Treino fica numa página: o modelo (AB, ABC…) já monta os treinos.

## Casa: Montar a casa (31/10)

Com a Casa sem nenhuma tarefa e nada feito, a capa do alto leva a Montar a casa (`components/casa/MontarCasa.tsx`, peça `Etapas`), e a
prévia da Casa termina nele. Cômodos (fichas e "Outro") → tarefas de cada cômodo (as `IDEIAS`, as de até uma vez por semana marcadas, as
que a casa já tem como "já tem") → quem faz (só morando junto) → prêmio da semana (só com pontos; pode pular) → resumo e Salvar a casa.
Grava no fim, pelas funções de sempre (`salvarComodos`, `criarLinhas`, `salvarMeta`, que pode virar votação), com um Desfazer só. As de
toda semana se espalham pelos dias a partir de hoje; no Grátis, o passo das tarefas avisa quando passa do limite. Regras em
`regras/montarCasa.ts`.

## Carro: Cadastrar em etapas (31/10)

O carro ou a moto novos (Dinheiro › Carro ou moto › Cadastrar) vão em 5 passos (`components/dinheiro/CadastrarCarro.tsx`, peça `Etapas`):
qual é (tipo, nome, quem vê) → km do painel (pode pular) → verba do combustível (período, litros ou reais; pode pular) → lembretes
(troca de óleo e revisão marcadas, meses e km de costume) → resumo e Cadastrar. Grava no fim (`cadastrar` com a verba, `anotarKm`,
`novoItem`) com um Desfazer só. Mudar depois continua na janela de um passo (`JanelaCadastro`). Regras em `regras/cadastrarCarro.ts`.

## Moedas do Plus (Seu perfil › Recompensas, 01/11)
Quem paga o Plus junta moedas por usar o app: dia ativo 5, semana completa 15, Desafio da semana 20, 1.000 pts da casa no mês 50,
sequência de 30, 100 e 365 dias 100, 300 e 1.000. Teto de 400 por mês, a liberar por 7 dias, validade de 12 meses. Troca por cupons
de parceiros, doação e vales (estoque por mês, um vale a cada 3 meses). A conta mora no banco (v170): a madrugada conta o dia de
ontem e a troca confere o saldo; o app só mostra (`dados/moedas.ts`, `regras/moedas.ts`). O admin do app cadastra os benefícios em
Seu perfil › Só para o admin › Benefícios (`/eu/beneficios`, v171): cria o item, cola os códigos do parceiro (um por linha, até 500
por vez, o repetido não entra) e liga "Aparece em Recompensas". A linha no Seu perfil acende com
`MOEDAS_LIGADAS`, depois da v170 aplicada.

## Concluir com retorno (02/11)
Marcar algo feito agora dá retorno na hora, para dar vontade de concluir mais: o círculo estoura (um anel e faíscas na cor da paleta),
o celular vibra de leve e a linha fica riscada por meio segundo antes de sair, como no Lembretes. O anel do Seu dia, no alto do Hoje,
dá um pulinho quando enche. A última tarefa do dia fecha o dia: caem confetes e aparece o cartão "Dia fechado", com uma vibração de sucesso;
o Desfazer continua no aviso. Com "reduzir movimento" ligado no aparelho, nada se mexe. A vibração usa o `expo-haptics` (entra num build novo das lojas).

## Pastas

| Pasta | O que tem |
|---|---|
| `src/app/` | as telas (Expo Router): `entrar`, `casas` e as abas em `(abas)/` |
| `src/components/ui/` | as peças do design system: `Texto`, `Botao`, `Icone`, `Grupo` e `Linha`, `Segmentado`, `Campo`, `Janela`, `Aviso`, `Vazio`, `Tela` |
| `src/tema/` | os tokens do design system (`tokens.ts`) e o `TemaProvider` (tema e paleta) |
| `src/dados/` | Supabase, sessão e casas, entrar, e a fila de gravação (`fila.ts` e as regras em `fila-regras.ts`) |
| `__tests__/` | testes (Jest) |

## Dinheiro: Plano, entradas extras, moeda, repetição e Ordenar

- **Plano do mês** (Dinheiro › Plano do mês, `src/app/(abas)/plano.tsx`): a renda em Essencial, Desejos e Guardar (50/30/20,
  60/30/10, 70/20/10 ou outra), a parte de cada tipo, a conta com parte própria, os limites por tipo ("ainda dá"), "Guardar R$ X
  por mês" (abre o objetivo de juntar dinheiro já preenchido) e "Usar R$ X como verba do mercado". Grava em `households.money_plan`,
  como o PWA. As regras em `src/dados/regras/plano.ts`, conferidas valor a valor com o PWA em `__tests__/plano-pwa.test.ts`.
- **Tipo da conta**: a janela da conta tem o Tipo (sem escolher, vem do nome, como no PWA) e a Parte no plano. O Anotar também
  grava o tipo pelo nome. O Novo gasto mostra quanto ainda dá no limite do tipo.
- **Entradas extras**: em Dinheiro › Entrou, cada entrada do mês e "Adicionar entrada" (só neste mês ou todo mês, em real, dólar ou
  euro, A casa | Só eu), com Desfazer.
- **Renda**: em real, dólar ou euro (convertida pela cotação do dia) e um valor só do mês aberto, se foi diferente.
- **Mudar a repetição de uma conta já paga**: os meses pagos ficam como estavam; a conta antiga é encerrada e entra uma nova a
  partir do primeiro mês sem pagamento (`novaRegra`, o `billNewRule` do PWA).
- **Ordenar** (`src/components/ui/Ordenar.tsx` e `src/dados/ordem.ts`): "Ordenar" no título de A pagar; arrastar pela alça grava
  a ordem por pessoa (`get_orders`/`set_order`, as mesmas do PWA). A peça serve para outras listas com as chaves que o banco aceita.

## O que veio dos apps líderes (22/10)

- **Deslizar a tarefa** (Todoist, Lembretes): no Hoje e em Tarefas, deslizar a linha para a esquerda mostra Amanhã (passa para o
  dia seguinte), Pular (só na que se repete) e Excluir, cada um com Desfazer. A peça é `acoes` em `LinhaItem` (`ui/LinhaItem.tsx`);
  as ações da tarefa em `src/components/tarefas/acoes.ts`.
- **Calendário do hábito** (Loop, Streaks): na janela do hábito, o mês em grade com os dias feitos (`eu/Calendario.tsx`). No hábito
  de marcar, tocar num dia que passou marca ou desmarca aquele dia.
- **Parar de…** (Quit Genius, Smoke Free): hábito pronto `quit` (`regras/habitos/parar.ts`, migração v158 no `casa-em-dia`). Os dias
  sem, o recorde, quanto sobrou no bolso pelo custo por dia, "Guardar R$ X" num objetivo de juntar dinheiro (a ligação com Dinheiro)
  e "Tive uma recaída" (um registro em `goal_entries`). Nasce Só eu. O PWA não mostra esse tipo.
- **Treino série a série** (Hevy, Strong): na janela do treino (`eu/Registrar.tsx`, regras em `regras/habitos/treino.ts`), cada série
  com peso e repetições e a última vez ao lado; o círculo marca a série e começa o descanso (60 s, 90 s ou 2 min, `cfg.rest`), que vibra
  no fim. Cada exercício é um registro do dia (`anotarExercicio`, pela nota `exercício|…`). A evolução mostra o maior peso de cada treino
  e o recorde. Em Pessoal, o segundo hábito de Mover (o treino, quando há corrida) ganha cartão.
- **Hábitos e Tarefas se marcam** (kitTaskDone e goalTasksDone do PWA, `regras/habitos/tarefas.ts`): concluir "Treino de pernas"
  marca o dia do treino (registro `@id do treino` com 0), a tarefa de luta marca o treino do dia e o tempo do cronômetro de
  "Estudar Inglês" (ou do "Ciclo de estudos", na matéria da vez) vai para a matéria; desfazer tira. E o contrário: anotar hoje o
  treino, a corrida, o estudo ou a luta conclui a tarefa dele que vence hoje ou já passou (sem tempo, para nada somar duas vezes).
- **Dieta com custo e kcal** (MyFitnessPal, Yazio): a janela da dieta tem as kcal e a proteína de hoje contra o alvo, quanto custa no
  período contra a verba, o que mais pesa e o que comprar, com a troca mais barata. O alvo (`cfg.kt` ou `cfg.body`, em
  `regras/habitos/energia.ts`) vem do corpo (Mifflin-St Jeor, perder −500, ganhar +300) ou é escrito; o treino e a corrida do dia
  somam a ele. As refeições com horário entram no Hoje (`refeicoesNoHoje`), e o círculo marca que comeu.
- **Medidas caseiras na dieta** (DIET_MED do PWA): no alimento, "medida" e quantas (colher, xícara, copo, concha, escumadeira,
  fatia, pedaço, scoop). Salvar guarda o peso em `q` e a medida em `m`/`mq` (`MEDIDAS`, `pesoDaMedida` em `regras/habitos/dieta.ts`).
- **Base de alimentos e macros** (Gus, 25/10): `regras/habitos/alimentos.ts` tem uns 270 alimentos como se comem (kcal, proteína,
  carboidrato e gordura por 100 g ou por unidade). Ao digitar o alimento, `SugestoesAlimento` (`eu/Alimentos.tsx`) sugere; a linha das
  kcal pela quantidade tem "Mudar kcal" (`kc`). A janela da dieta mostra as barras de proteína, carboidrato e gordura contra
  `alvoMacros` (`energia.ts`: proteína 1,6 a 2 g/kg, gordura 25%, carboidrato o resto).
- **Fora do plano na dieta**: o que comeu além das refeições (barra, whey) fica no registro do dia, em `info.x` (até 10, `extras`,
  `infoDoDia` em `dieta.ts`), e soma nas kcal e nos macros de hoje.
- **Compra da dieta em unidade ou a granel**: leite comprado em caixas vira "2 un" e pão francês comprado a granel vira "cerca de
  350 g" (`listaDaDieta`, `aGranel`), sem "compra 1 de 12 un".
- **Treino na agenda** (kitAgenda do PWA): "Pôr em Tarefas" no treino, corrida, luta e estudo cria uma tarefa só sua por dia da
  semana (`regras/habitos/agenda.ts`, `useAgendaDoHabito` em `dados/agendaHabito.ts`); mudar os dias renomeia ou tira, com Desfazer.
- **Jejum intermitente** (Zero, Fastic): hábito pronto `fast` (`regras/habitos/jejum.ts`, migração v159 do `casa-em-dia`). `cfg = { h, on }`:
  a janela em horas e quando começou; o relógio no hábito conta e diz a que horas termina, e Encerrar grava as horas no dia
  (`jejumEncerrado`, `info = { s, e }`). O alvo é de dias na semana que bateram a janela (`diasBatidos`). Sempre Só eu.
- **Pedido "Como foi sua semana?"**: no dia de marcar, o sino pede a nota da semana (`k: 'semana'` em `regras/pedidos.ts`) e abre a
  janela da semana em Pessoal.
- **Pausar por uns dias** (SHEETS.away do PWA, v140): Seu perfil › Ajustes. Grava `set_away` (a sequência lê `perfil.pausas`) e pausa os seus
  hábitos ativos até a data (`PausarDias` em `eu/Ajustes.tsx`, regras `novaPausa`/`pausaDeAgora` em `regras/pontos.ts`).
- **Personalizar Compras** (listaedit do PWA, as mesmas chaves em `telas.compras`): em Personalizar › Compras (o "Personalizar esta tela" no fim do Mercado), esconde o dia do mercado, a verba na
  linha, a previsão e as sugestões (`BLOCOS_COMPRAS`).
- **Código de suporte** (`eu/Suporte.tsx`): Seu perfil › Ajuda › Código de suporte (`create_support_code`, vale 24 horas).
- **Outras listas**: repetir também a cada 15 dias.
- **Pomodoro do estudo** (pomo e studyend do PWA): `dados/pomodoro.ts` guarda no aparelho e conta pelo relógio (`estadoPomodoro`);
  no celular marca o aviso da próxima troca de fase. Parar soma os minutos no dia em que começou e abre o "Como foi" (assunto e
  questões em `info` do registro, por `mudarRegistro`).
- **Tempo de cada passo** (subTimed do PWA): com o cronômetro da tarefa ligado, marcar um passo guarda `s` e `at` (`marcarComTempo`).
- **Pedir para alguém ver** (money_review, v143): `components/dinheiro/Revisao.tsx` na janela do gasto e da conta; o pedido e a
  resposta entram no sino (`pedidosRev`, k `revisao`), com Está certo · Comentar · Ok na linha.
- **Baixar meus dados** (exportData do PWA): Seu perfil › Sua conta; no site baixa o .json, no celular abre o Compartilhar (`meusDados`).
- **Todo mês nos seus gastos** (Mobills, Rocket Money): em Dinheiro, o gasto que se repete por 2 meses ou mais com valor parecido
  vira sugestão de conta (`regras/assinaturas.ts`); "Não é" esconde neste aparelho.
- **Limites do mês** (YNAB): com o Plano feito, Dinheiro mostra quanto ainda dá em cada tipo, e o Novo gasto diz "ainda dá R$ X".

## Metas (30/10)
- **Metas**, à esquerda no menu de baixo (o Hoje ficou no meio e continua sendo a página inicial): uma meta grande ("Morar fora",
  "Chegar ao peso ideal") feita de partes. Cada parte usa algo que você já tem no Homya (um hábito, um projeto, um objetivo de
  juntar dinheiro) ou cria o novo na aba dele; um marco ("Passaporte") mora só na meta. O que você registra em qualquer aba soma na meta.
- **Modelos** por área da vida (Saúde, Mente, Finanças, Carreira, Aprendizado, Relações, Casa, Lazer), com 3 sugeridos pelo que você
  já usa. No modelo dá para ligar ou desligar cada parte e adicionar parte (primeiro o tipo: dinheiro, tarefa, projeto, marco, um
  hábito pronto ou do seu jeito). "Do meu jeito" começa sem partes.
- **A página da parte** (curadoria 31/10): no alto, "Na meta" (o que ela usa, como conta, com as medidas do assunto, e o alvo com a
  unidade já escrita, como "Chegar a correr (km)"); embaixo, o formulário completo do tipo, o mesmo da aba dele (o Parar de… com os
  dias e o quanto gastava, o objetivo com o "Guardar todo mês", a tarefa com dia, hora, repete e passos, as etapas do projeto). Tudo
  é criado junto ao tocar em "Criar meta", com um Desfazer só. Duas partes do mesmo hábito pronto (Dias sem e O que sobrou no bolso,
  Treino e Carga máxima) usam um hábito só. O bolso é o quanto gastava por dia vezes os dias sem.
- **A trilha** (Gus, 31/10): a meta é um passo a passo. Cada passo (`cfg.passos`, em ordem) junta o que leva até ele: tarefas,
  contas a pagar, hábitos, objetivos de Dinheiro, projetos e marcos (cada parte diz o passo dela em `passo`). O passo é a média dos
  itens dele (sem itens, a pessoa marca); a meta é a média dos passos. "Você está aqui" fica no primeiro passo que falta, com os
  itens dele à vista; o passo feito antes de um que vem antes fica com o ✓ e "Feito antes da hora", e o caminho só fica verde até
  o primeiro que falta. Tocar num passo abre a página dele (adicionar item, marcar, tirar o passo); em Editar, a ordem dos passos se
  arrasta e cada item escolhe o passo. Os modelos já vêm em passos (`PASSOS_DO_MODELO`); a meta antiga, sem passos, mostra cada
  parte como um passo.
- **Página da meta** (31/10, ideias do Strides, do YNAB e do Griply): a capa com o %, a barra com o traço de onde deveria estar hoje
  (o ideal é uma reta do dia em que a meta nasceu até a data), o estado em palavras (Adiantada, No ritmo, Atrás do ritmo em amarelo,
  Concluída) e "Como chegamos a X%", que abre a conta parte por parte. Trilha e Ritmo (por parte; o gráfico semana a semana, a
  comparação com o ideal e a previsão de chegada são do Plus). Cada item mostra o passo até a data ("3 dias por semana", "R$ 420
  por mês") e o traço do ritmo na barra, e tem "Vale na meta": Mais importante (2×), Normal ou Menos importante (½).
- **Prévia e criação em páginas** (Gus, 31/10): na primeira vez que a pessoa abre Metas, a janela "Como funciona" mostra uma meta de
  exemplo (chave de dica `previametas`); ela volta pela linha "Como funciona uma meta". Criar é sempre em 5 páginas, como as
  boas-vindas: o nome (com 3 modelos sugeridos e Todos os modelos; o modelo preenche as próximas), até quando (3, 6, 12, 24 meses,
  sem data ou "Escolher a data", escrita como 15/07/2027, `lerDataFinal`), os passos em ordem, o que leva a cada passo e a revisão
  com a trilha desenhada (`TrilhaDesenho`). Com passos, a meta pode nascer sem itens.
- **Lista de metas**: cada cartão com o anel, a data, o estado e o passo de agora ("Passo 2 de 5: Pegar o ritmo"). "Nova meta" abre a criação em páginas. Editar muda o
  nome, a data, quem vê, o porquê e as partes; tirar uma parte ou excluir a meta não apaga o que ela usa.
- **O + flutuante** abre o Criar: o campo de escrever e todas as opções num toque (Organizar, Você, Dinheiro, Planejar). Some ao rolar
  para baixo e volta ao subir.
- Banco: o tipo 'meta' em `goals` vem da migração v162 do `casa-em-dia`.

## Excluir com o que está ligado (31/10)

- **Meta:** Editar › Excluir meta abre uma janela com os itens da meta (hábito, projeto, objetivo, tarefa, conta) e onde moram.
  "Excluir a meta e os itens" tira tudo; "Excluir só a meta" deixa os itens nas abas deles. O que outra meta usa, ou outra pessoa
  criou, fica (a linha diz por quê). Meta só com marcos exclui direto. Um Desfazer traz tudo de volta (`itensDaMeta`, `excluirMeta`).
- **Hábito:** se ele pôs tarefas em Tarefas, ou faz parte de uma meta, a escolha aparece no lugar do botão Excluir: com as tarefas ou
  só o hábito, e de que meta ele sai.
- **Projeto, objetivo, tarefa e conta** que fazem parte de uma meta dizem no aviso de que meta saíram; a página da conta mostra
  "Faz parte de", como o hábito, o projeto e o objetivo.
- **Fila:** quando o servidor está ocupado ou fora do ar, a fila espera mais a cada falha (15 s, 30 s, 1 min… até 5 min, com uma
  variação por aparelho) em vez de todos tentarem a cada 15 s ao mesmo tempo (`esperaDaFila`).

## Curadoria de 01/11 (aprovada pelo Gus)
- **Hoje:** a mesma conta atrasada em mais de um mês vira uma linha ("Academia · 2 meses atrasados", com a soma); a conta que o
  objetivo cria aparece pelo nome do objetivo, com "guardar" no detalhe; "Mover para [Hoje] [Amanhã]" logo abaixo da última atrasada, já com uma (Gus 01/11); a meta
  mais atrás do ritmo entra no fim de "Para hoje" com a próxima ação (`metaNoHoje`, uma só, fora da conta do Seu dia); com o dia leve
  (até 3 linhas), o Próximo passo fica logo abaixo do Seu dia.
- **Telas:** o anel Hábitos de Pessoal mostra o número; em Dinheiro, o Plus mora no cadeado da seta do mês anterior (`SetaMesAnterior`) e o
  cartão do mês aberto diz "Previsto no mês" (o que já saiu fica em Gastos); sem o + flutuante em Compras, listas, Para assistir e no Seu
  perfil; o + abre o Criar com os blocos da seção primeiro (em Metas, metas e projetos; em Pessoal, hábitos, anotações e tarefas; na Casa,
  tarefas e compras; em Dinheiro, gastos e contas; no Hoje, tarefa, anotação e gasto); Metas sem a linha "Nova meta" quando já há metas; Tarefas e Compras vazias sem repetir a capa; a tarefa diz de que meta faz
  parte; na trilha da meta, tarefa, conta e marco sem "0%"; o erro do teste de robô só depois do primeiro toque em Entrar.
- **Primeiros dias:** quem quer gastar menos no mercado começa com 5 itens comuns na lista (chave no resumo das boas-vindas); no dia
  seguinte às 10h, um aviso só, marcado no aparelho (só com os avisos já permitidos); Enviar a lista leva no fim o link do convite da casa.
- **Textos:** Novidades com os lugares de agora (Seu perfil), "Você" no lugar de "Eu" nas escolhas de quem paga, "Dividir a conta" nas
  duas janelas, Dieta com a hora de exemplo de cada refeição, Água com "Tomei um copo".

## Espaço e páginas novas (curadoria de 01/11, à noite)
- **Régua de espaço:** 4 (dentro da linha) · 8 (entre pílulas, título do bloco → conteúdo) · 12 (cartões e controles empilhados) ·
  16 (margem e título da tela → primeiro bloco) · 24 (entre blocos) · 32 (antes do que é raro).
- **Um título de bloco só:** a `Divisoria` (nome no meio), com a ação à direita quando há (Adicionar, Ordenar, Ver tudo, Dispensar).
- **Menus num cartão:** grupo só de linhas que abrem algo (`Linha`, `LinhaChave`, `Escolha`) vira um cartão com fio entre as linhas;
  as pílulas soltas ficam para o que se marca (tarefa, item, hábito).
- **Barra fina ao rolar:** em toda tela, depois que o título grande sai, aparece uma barra de 44 pt com o nome no meio (no Hoje,
  "Hoje · dom 1"), o voltar ou o sino e a foto; tocar no nome volta ao alto.
- **Casa:** a capa é o resumo (`ResumoDaCasa`, Gus 02/11): a casa com quem mora, "Em dia" (a média dos cômodos, `numerosDaCasa`) e a
  liga do mês ao lado (sem o placar, "Hoje"); o desafio da semana fica em Pontos e prêmios. Depois os atalhos (Compras, Tarefas, Faxina), os cômodos em cartões pequenos, 3 por fileira, "Na casa" com as
  2 últimas e "Ver tudo" (página Casa › Na casa) e a linha "Quem mora" (página Casa › Quem mora: moradores, convite, código, Editar casa).
- **Compras:** a capa junta o previsto e a verba lado a lado, com a barra; atalhos Histórico, Nota fiscal e Enviar; o dia, a verba,
  Em casa, a ordem das seções e as últimas compras moram em Compras › Mercado da casa.
- **Seu perfil:** Minhas casas no alto; a Aparência virou a primeira linha de Ajustes.
- **Tarefas:** depois de Hoje e Amanhã, "Próximos dias" junta os 5 dias seguintes, com o dia no detalhe.
- **Linhas "Novo X"** só com a lista vazia (Pessoal, Dinheiro, Guardar, Tarefas): com a lista cheia, o + basta.
- **Hábito:** a aba do dia se chama "Registrar". **Metas:** o cartão diz o estado ("35% adiantada"), o passo e "Pessoal · até mai/2027".

## Plano sem divisão, meses passados e outro dia no Hoje (01/11)

- **Sem plano do mês** (Gus, 01/11): Plano do mês › Editar (ou a linha Divisão) tem a chave Dividir a renda. Desligada, grava
  `money_plan.sem = true` (sem migração; a divisão e as partes ficam guardadas para quando voltar), a página mostra "Sem plano do mês",
  a linha em Dinheiro diz "Nenhum" e a conta deixa de mostrar Parte no plano. Os limites por tipo continuam (`semPlano`, `comSemPlano`).
- **Preencher meses passados**: em Dinheiro num mês que passou, a capa leva a "Quanto entrou em X" (a renda daquele mês vem
  primeiro, já ligada), o Novo gasto começa no último dia do mês (`diaDoGastoNovo`) e a Nova conta vem como Uma vez e "Já paga em X"
  (grava o pagamento no dia do vencimento, com um Desfazer só). No Grátis, os meses antes de `histDesde` seguem no Plus.
- **Outro dia no Hoje**: os dias da semana do alto se tocam; deslizar troca de semana (4 para cada lado). O dia que passou mostra
  o que você fez (tarefas, contas que você pagou, hábitos) e o que ficou para fazer; o que vem mostra tarefas (com a próxima vez das
  que se repetem), compromissos, sessões do Para assistir e as suas contas que vencem, com Nova tarefa e Novo compromisso naquele dia. Regras em
  `src/dados/regras/diaEscolhido.ts`, tela em `src/components/hoje/DiaEscolhido.tsx`.

## A web no lugar do PWA em homya.app (01/11)

Até sair nas lojas, quem usa o PWA passa a usar o app novo pelo navegador, no mesmo endereço (homya.app). O que vai no site sai de
`public/` no `expo export --platform web`:
- `index.html` (o modelo da página: pt-BR, `manifest.json`, ícone do iPhone, tela cheia) e `manifest.json` com o mesmo `id` do PWA:
  no Android, o ícone que a pessoa já tinha instalado passa a abrir o app novo; no iPhone, o ícone antigo abre o mesmo endereço.
- `sw.js` no mesmo endereço do service worker do PWA: o navegador troca um pelo outro sozinho, e o novo apaga as cópias do PWA.
  Abre sem internet (a página da rede primeiro, com no máximo 3 s de espera; os arquivos com hash da cópia) e mostra os avisos do
  Web Push de quem já recebia no navegador, abrindo a aba certa (a lista `ABAS` repete a de `src/dados/regras/avisos.ts`, e
  `__tests__/pwa.test.ts` confere). Ligar os avisos do navegador: Seu perfil › Ajustes › Notificações (`src/dados/avisos.ts`).
- `_headers` (segurança e cache) e as páginas que as lojas pedem: `privacidade.html`, `termos.html`, `excluir-conta.html`.
- O registro do service worker fica em `src/dados/pwa.ts` (só no site publicado, nunca no `expo start`).

Publicar: `wrangler.jsonc` (Workers com arquivos estáticos, a pasta `dist`, endereço que não é arquivo abre o `index.html`).
No Cloudflare (Workers Builds ligado a este repositório): build `npm run build:web` (o `expo export` com os source maps, que vão ao Sentry com o segredo `SENTRY_AUTH_TOKEN` e saem da `dist`), deploy `npx wrangler deploy`,
e as variáveis `EXPO_PUBLIC_*` do `.env` (só as públicas). O domínio homya.app sai do Worker `casa-em-dia` e entra neste.

No navegador funciona igual: telas, animações (Reanimated) e gestos. Não tem: widgets, câmera do código de barras,
anúncios, avaliar na loja e trocar o ícone (essas linhas nem aparecem).
O Plus no navegador fica escondido e liberado para todos (Gus, 01/11): sem compra pelo site, o homya.app serve de teste do Plus
(`planoNoAparelho` em `src/dados/regras/planos.ts`).

## Dinheiro: contas atrasadas e a que varia (04/11, como Mobills, Organizze, Monarch e Copilot)
- **A atrasada acompanha até ser paga:** a conta que venceu sem pagar aparece em "De outubro" (ou "De meses anteriores"), no alto
  de Dinheiro, em todo mês do atual em diante, e no Hoje, até 12 meses para trás (`atrasadas` com o mês aberto, `MESES_ATRASADA`).
  Antes, só no mês atual e até 3 meses. Continua valendo só nos meses em que a casa já marcava contas e depois do cadastro da conta.
- **Deixar no mês dela:** "Deixar em outubro sem pagar" na janela de pagar, ou deslizar a linha da atrasada ("Deixar em out"):
  o lançamento do mês fica com `left_unpaid` (v176) e a conta para de seguir; no mês dela continua sem pagar. "Voltar a lembrar desta
  conta" desfaz. Pagar depois também vale.
- **O valor de costume fica:** a conta que varia guarda o valor escrito ao cadastrar (`bills.amount`) e o usa como estimativa ("~")
  até anotar o valor do mês ou pagar; sem ele, o do mês anterior. A página da conta mostra "cerca de R$ X".
- Pagar pelo Hoje um mês que já tinha o valor anotado agora muda esse lançamento, em vez de gravar outro (`bill_id` e `month` são únicos).

## Dinheiro: renda, contas pagas e previsão do mercado (10/11)
- **Sua renda × Entra na casa:** no Pessoal, a linha da renda é "Sua renda"; na Casa e no Tudo, morando junto, é "Entra na casa"
  (a renda que a casa vê e, na renda só sua, o que você põe, com "você põe R$ X" no detalhe). A Sobra do mês usa os mesmos nomes.
- **Contas pagas:** o grupo recolhido do fim chama "Contas pagas" (só contas; os gastos ficam em Gastos).
- **Prever o mercado do mês:** a chave na Sobra (tocar em "Previsto no mês"), no mês atual e na Casa ou no Tudo. Ligada (o padrão),
  o mercado conta pelo menos o do mês passado; desligada, só o já comprado. Vale para a casa toda (`households.money_plan.sp`,
  sem migração: o `money_plan` aceita qualquer chave), `useDinheiro().preverMercado` e `previsaoMercado` em `totalDoMes`.
- **Conta repetida:** ao criar uma conta com o nome de outra do mesmo bolso que já vale no mês em que a nova começa, o campo Nome
  avisa (`contaRepetida`), para não ficar com duas Luz no mesmo mês.
- Os campos de renda (Montar o seu mês, renda do bolso), valores das contas e verbas (mercado, carro) põem a vírgula sozinhos (`mascara="decimal"`).

## Painel do admin (homya.app/admin.html, 10/11)
O painel do PWA veio para o app novo em `public/admin.html` (com `public/vendor`: o supabase-js e a fonte), ligado ao banco novo.
Entra com o login do app (a mesma sessão do site) e só abre para quem está em `app_admins` (`is_app_admin`); as funções `admin_*`
são as do banco copiado do PWA. O endereço e a chave pública vêm de `/config.js`, gravado no build da web por
`scripts/config-do-painel.js` (das `EXPO_PUBLIC_SUPABASE_*`), para a chave não ficar no git. A página Notas das versões não veio.
- **Conferir com o banco** (Dinheiro › Gastos, no mês atual, logo abaixo da capa): a pessoa escreve o saldo do banco agora (e o do dia 1º,
  se tinha); a janela (`components/dinheiro/Banco.tsx`) mostra Entrou, Já saiu (o Extrato do mês) e "Deveria ter", e a diferença
  (`conferirBanco`) se lança num toque como gasto ou entrada "Diferença com o banco", no bolso da vista (Casa ou Pessoal), com Desfazer.

## Rotina: a escala e o dia do acordar ao dormir (12/11)
Em Pessoal › Rotina (o atalho Rotina, a busca e o Criar levam até lá). A rotina é um `goals` de kind `rotina` (Só eu, v178) com tudo em `cfg` (`src/dados/regras/rotina.ts`); as coisas marcadas no dia são `goal_entries` (nota = a coisa, `info.b` = o bloco).
- **Montar a rotina** (`MontarRotina`, em etapas): primeiro "Um dia normal" (um tipo só, "Meu dia", do acordar ao dormir, sem trabalho); para quem alterna dias, as escalas (12x36, 24x48, 6x1, 5x2 ou a sua), quando começa e os horários de cada tipo. No Hoje não há selo de tipo nem de escala: só o "Mudar".
- **Tipos de dia** (`/eu/rotina/[tipo]`): a linha do tempo com os blocos (Acordar, o turno, Antes de dormir, Dormir e os que a pessoa põe). Cada bloco tem hora, quanto dura, coisas para marcar e pode mostrar algo do app (`rotinaLigas.ts`: o treino com os exercícios do dia, o estudo com a matéria, uma tarefa com os passos, o próximo passo de uma meta, a lista do mercado). A chave "Tarefas sem hora vêm para cá" junta nesse bloco as tarefas sem horário; sem ela, ficam no momento de agora.
- **No Hoje**: com rotina, a capa mostra o agora e o depois e, à noite, a hora de dormir, o Antes de dormir e o amanhã (`CapaDaRotina`); o Para hoje fica por momento do dia (`ParaHojeNaRotina`).
- **Imprevistos** (`JanelaMudarDia`, na etiqueta do dia no Hoje e em cada dia da escala): outro tipo ou Dia livre só naquele dia (`trocas`), trocar com outro dia, Atrasei (`atrasos`: o resto anda, a hora de dormir fica) e passar as tarefas para amanhã; um Desfazer só.
- **Com foco (TDAH, Gus 12/11)**: cada coisa do bloco pode ter minutos (`Coisa.min`); o bloco de agora ganha "Começar" no Hoje e abre um passo por vez, com o tempo esvaziando (`FazerBloco`, regras em `regras/rotinaFoco.ts`). Em Mais opções do bloco: começa depois de (a deixa), avisar antes, o mínimo para o Dia difícil e a recompensa no fim. O Dia difícil é o id `dificil` em `trocas`: o dia segue o tipo da escala só com os mínimos (`tipoDificil`). O aviso antes ainda não toca.
- **Sem perder o passado**: trocar a escala grava uma escala nova com `desde`; os dias de antes seguem a antiga, e os tipos que saem vão para Rotinas antigas (`arq`), com tudo dentro.

## Personalizar (projeto de UX, 12/11)
- Toda seção (Hoje, Pessoal, Casa, Compras, Dinheiro) termina com "Personalizar esta tela", que abre a página da seção: blocos, atalhos, linhas e o Resumo do Hoje. A ficha Editar dos atalhos leva à mesma página.
- Seu perfil › Ajustes › Personalizar junta a Aparência, a página de cada tela e O que você usa.
- Nas janelas de criar (tarefa, conta, gasto, compromisso), o que nem todo mundo usa fica em "Mais opções", com o resumo do que dá para mudar e o que já foi escolhido à direita.
