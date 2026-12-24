# Compras (`compras`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: compras, compra, lista, mercado, supermercado, carrinho, item, produto, preço, preços, nota fiscal, nfc-e, qr, cupom, código de barras, ean, verba, finalizar, histórico, em casa, despensa, outras listas, farmácia, cardápio, receita, receitas, cozinhar. Consulta rápida: `npm run context -- compras`.

## Notas (escritas à mão)

<!-- manual -->
- Cardápio da semana (DEC-M-130 a DEC-M-133, v228): mora em Compras porque o que produz é a lista do mercado; nada de catálogo de receitas nem fotos. "Tem em casa" é um palpite (Em casa, compras dos últimos 10 dias, básicos): por isso a marca se troca com um toque na receita. O custo só aparece com preço de todo o que vai, para não enganar. "Comi isto" grava no "fora do plano" da dieta (sem tabela nova). A Mya mexe pelos blocos salvar_receita e por_no_cardapio (Plus). O prato de hoje também aparece no Hoje numa linha que abre a receita (DEC-M-169); o cardápio continua só em Compras.
<!-- /manual -->

## Funcionalidades (27)

Catálogo: [compras.yaml](../catalogos/funcionalidades/compras.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `compras` | Compras | aba Compras (/compras) | implementada | todos · todas |
| · `compras.cardapio` | Cardápio da semana | Compras › Mais do mercado › Cardápio da semana (/compras/cardapio) | implementada (__tests__/cardapio.test.ts; supabase/tests/49_cardapio.test.sql; prints em project-files/…) | todos (a Mya é do Plus) |
| · · `compras.cardapio.detalhes` | Receita completa (favoritas, categorias, dicas e detalhe dos passos) | Cardápio da semana › receita; Editar › Mais detalhes; Cozinhar passo a passo | implementada (__tests__/mcp-mais.test.ts (paridade de infoCasada com o conector); prints em project-fil…) | todos |
| · · `compras.cardapio.passos` | Cozinhar passo a passo | Receita › Cozinhar passo a passo (/compras/cardapio/passos/[id]) | implementada (__tests__/cardapio.test.ts) | todos |
| · · `compras.cardapio.receita` | Receita | Cardápio da semana › uma receita (/compras/cardapio/[id]) | implementada (__tests__/cardapio.test.ts) | todos |
| · `compras.codigodebarras` | Código de barras | — | implementada | todos |
| · `compras.finalizar` | Finalizar compra | /mercado › Finalizar | implementada | todos |
| · `compras.historico` | Histórico de compras | Compras › Histórico (/historico) › /compras/compra/[id] | implementada | Grátis: mês atual; Plus: meses anteriores (histDesde) |
| · `compras.lista` | Lista do mercado | Compras | implementada | todos |
| · · `compras.lista.anotar` | Anotar item | Compras › campo "Anotar item" | implementada | todos |
| · · `compras.lista.emcasa` | Em casa (estoque) | Compras › Em casa | implementada | todos |
| · · `compras.lista.frequentes` | Costuma acabar | — | implementada | todos |
| · · `compras.lista.item` | Janela do item | Compras › tocar no nome do item | implementada (F-001/IA-001 corrigido (24/11): a janela abre com e sem preço e com e sem histórico; regr…) | todos |
| · · `compras.lista.juntar` | Juntar nomes parecidos | — | implementada | todos |
| · · `compras.lista.previsao` | Previsão e verba do mercado | — | implementada | todos |
| · · `compras.lista.repetir` | Item que volta sozinho | — | implementada | todos |
| · `compras.mercado` | No mercado (carrinho) | Compras › carrinho (botão flutuante, /mercado) | implementada | todos |
| · · `compras.mercado.escolher` | Escolher o mercado | — | implementada | todos |
| · · `compras.mercado.preco` | Preço no carrinho | — | implementada | todos |
| · `compras.notafiscal` | Nota fiscal (NFC-e) | — | parcial (Busca pelo celular (RJ em http) ainda sem teste num build novo do TestFlight (memória do …) | celular: itens; web: só o total (Sefaz RJ e SP bloqueiam servidores desde ~30/10) |
| · `compras.outras` | Outras listas | Compras › outra lista (/compras/lista/[k]); Pessoal › Minhas listas (/eu/listas) | implementada | Grátis: 1 lista extra (PLAN_LIMITS); Plus: sem limite |
| · `compras.precos` | Preços por produto e por mercado | /compras/produto/[k]; /compras/mercado-da-casa | implementada | todos |
| · · `compras.precos.compartilhar` | Compartilhar preços com outras casas | — | implementada | todos |
| · · `compras.precos.desde-a-ultima` | Preços desde a última vez | Compras (Preços desde a última vez); Compras › cartão O mercado, no Plus | implementada | Plus; no Grátis, só a prévia no cartão do resultado |
| · `compras.registrar` | Registrar compra feita | Compras › Registrar compra | implementada | todos |
| · `compras.ritmo` | De quanto em quanto tempo | Compras › Mais do mercado › De quanto em quanto tempo (/compras/ritmo; /compras/ritmo/[k]) | implementada | todos |
| · `compras.seda` | Compras na Homya Seda (Mercado) | aba Compras (/compras) | implementada (__tests__/compras-seda.test.ts; prints v22-compras (layout aprovado pelo Gus em 04/12/202…) | todos |

### O que cada uma faz

- **Compras** (`compras`): Lista do mercado da casa, outras listas, carrinho no mercado, histórico de compras e preços por produto e por mercado.
- **Cardápio da semana** (`compras.cardapio`): O que a casa vai comer em cada dia (café, almoço, jantar, lanche), com as receitas da casa ou só suas. O cartão diz quantos dias já têm prato (a barra dos 7 dias) e põe na lista só o que falta em casa para a semana; o check do dia marca que comeram (Gus 13/12/2026, DEC-M-130). _Também: cardápio, receitas, receita, o que vamos comer, jantar da semana, plano de refeições._
- **Receita completa (favoritas, categorias, dicas e detalhe dos passos)** (`compras.cardapio.detalhes`): O resto da receita (v234, recipes.info; Gus 14/12/2026, DEC-M-203): estrela de favorita (de cada pessoa), categorias, dificuldade, tempos de preparo e de fogo, utensílios, dicas, erros comuns, notas, links e a foto por link; cada ingrediente com nota, "se quiser" e a receita do molho ou da base que entra nele; cada passo com tempo, fogo, temperatura, utensílio, técnica, "está pronto quando" e dica. Na lista, pílulas filtram por Favoritas e pelas categorias. O conector e a Mya mudam tudo um a um (mudar_receita). _Também: favorita, receita favorita, categorias da receita, dificuldade, dicas, erros comuns, molho, base, temperatura, fogo, utensílio, link da receita, foto da receita._
- **Cozinhar passo a passo** (`compras.cardapio.passos`): Um passo por tela, em letra grande, com Voltar e Próximo, a barra dos passos e o que vai recolhido embaixo; quando o passo diz um tempo ("por 20 minutos"), o botão marca o tempo e avisa quando acaba (Gus 13/12/2026, DEC-M-133). _Também: modo de preparo, como fazer, passo a passo, cozinhar._
- **Receita** (`compras.cardapio.receita`): A receita mostra o que vai com "tem em casa", "falta" ou "na lista", quanto custa (só quando todo o que vai tem preço registrado), "Comi isto" (as kcal no Calorias de hoje), pôr no cardápio e pedir à Mya para trocar um ingrediente. Nova e Editar usam o mesmo formulário: Quem vê, nome e o que vai à vista; porções, tempo, kcal e o dia do cardápio em pílulas; o passo a passo em Mais detalhes (DEC-M-131, DEC-M-132). _Também: nova receita, editar receita, ingredientes, o que vai, quanto custa a receita._
- **Código de barras** (`compras.codigodebarras`): Lê o EAN pela câmera e põe o produto com o nome que a casa já usou (shop_eans).
- **Finalizar compra** (`compras.finalizar`): Grava a ida (purchases e purchase_items), tira os itens do carrinho, mostra o resumo (o que subiu, a economia e os pontos) e permite ler a nota fiscal. _Também: fechar compra, terminar compra, erro ao finalizar compra._
- **Histórico de compras** (`compras.historico`): As idas ao mercado, com total, itens e quem foi; abre a compra para corrigir.
- **Lista do mercado** (`compras.lista`): A lista da casa por seção do mercado, com o que costuma acabar, a previsão do gasto e a verba.
- **Anotar item** (`compras.lista.anotar`): Campo no alto da lista; separa vários itens por vírgula ou linha, lê quantidade e medida e não repete o que já está na lista. Fino como o campo do alto (DEC-M-189): a pílula de 48 px, o + à esquerda, o botão de pôr só com texto e, dentro, o botão de ler a nota fiscal (a leitura por código de barras saiu). _Também: adicionar item, colar lista._
- **Em casa (estoque)** (`compras.lista.emcasa`): Marca o que ainda tem em casa e tira do estoque ao acabar.
- **Costuma acabar** (`compras.lista.frequentes`): Sugere o que a casa compra com frequência e ainda não está na lista; dá para não sugerir mais.
- **Janela do item** (`compras.lista.item`): Nome, quantidade, medida, seção, quem vê e os preços por mercado do produto.
- **Juntar nomes parecidos** (`compras.lista.juntar`): Junta itens com nomes diferentes que são o mesmo produto, para o histórico e os preços.
- **Previsão e verba do mercado** (`compras.lista.previsao`): Soma os últimos preços dos itens da lista e compara com a verba do período. _Também: verba do mercado, quanto vou gastar._
- **Item que volta sozinho** (`compras.lista.repetir`): Item que se repete a cada N dias volta para a lista (cron casa-compras-repetir no banco).
- **No mercado (carrinho)** (`compras.mercado`): Página de quem está no mercado; o círculo põe no carrinho, tocar no nome abre o preço; total, verba e Finalizar sempre à vista.
- **Escolher o mercado** (`compras.mercado.escolher`): O mercado da ida; os preços da última vez e o total seguem esse mercado.
- **Preço no carrinho** (`compras.mercado.preco`): Escreve o preço (por unidade, kg ou pacote) e compara com a última vez.
- **Nota fiscal (NFC-e)** (`compras.notafiscal`): Lê o QR da nota; no celular busca os itens direto da Sefaz (função nfce no banco como apoio); na web registra só o total. _Também: qr code da nota, sefaz, cupom fiscal._
- **Outras listas** (`compras.outras`): Listas fora do mercado (farmácia, presentes…), da casa ou só suas; no Grátis, 1 lista além da do mercado. _Também: lista de farmácia, lista pessoal, minhas listas._
- **Preços por produto e por mercado** (`compras.precos`): Página do produto com os preços por mercado e a evolução; Mercado da casa compara os mercados. _Também: comparar preços, store_prices._
- **Compartilhar preços com outras casas** (`compras.precos.compartilhar`): A pessoa escolhe se manda os preços das notas (anônimos) para a comparação entre casas. Vem como pergunta na confirmação da primeira nota (v182, DEC-M-002) e muda em Ajustes.
- **Preços desde a última vez** (`compras.precos.desde-a-ultima`): No Plus, a tela de Compras mostra, abaixo da lista, quanto o preço de cada item mudou desde a compra anterior (antes › agora e a pílula +8% ou −5%); o toque abre o gráfico do produto e Ver todos abre Histórico › Preços. No Grátis, o cartão do mercado mostra os 3 primeiros como prévia (Gus 05/12/2026, DEC-M-036). _Também: variação de preço, histórico de preços, subiu, baixou._
- **Registrar compra feita** (`compras.registrar`): Anota uma compra feita sem usar o carrinho (total ou itens), no bolso escolhido.
- **De quanto em quanto tempo** (`compras.ritmo`): Página com o intervalo médio entre as compras de cada produto, o que deve acabar esta semana e a página do produto com as datas das compras. _Também: frequência de compra, ritmo de compra, quanto dura cada coisa._
- **Compras na Homya Seda (Mercado)** (`compras.seda`): Desde a DEC-M-240 (Gus, 24/12/2026: as abas organizam, o Hoje executa) o Mercado é uma pilha de blocos de resumo: Lista do mercado (itens, previsão, limite com barra; + Item, Mudar o limite, Enviar a lista; "Ver lista" abre a lista com o Anotar item na própria aba), Acabando (Pôr os N na lista, com um Desfazer só), Cardápio da semana (Montar a semana), Outras listas e Mercados (onde a lista sai mais barata, no Plus), e "Criar outra lista". O Começar compra mudou para o Hoje (linha "Ir ao mercado"); uma compra já começada continua com "Voltar à compra" no bloco. Antes: a aba na identidade Seda (DEC-M-020 e DEC-M-022): as listas em abas sublinhadas, o campo da IA, o cartão Para comprar (previsão, mercado, verba com barra e pílula e, embaixo, o carrinho, a última compra e o mês, sem botão), o carrinho no botão flutuante, a lista com o campo Anotar item no alto e o check à direita por seção do corredor, Pode estar acabando numa linha só e Mais do mercado no lugar da fileira de atalhos. _Também: para comprar, compras seda, mais do mercado._

### Regras

Estado das regras das 27 funcionalidades: 1 nos-filhos, 22 lido-no-codigo, 2 nao-verificado, 2 parcial (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Mora em Compras porque o que produz é a lista do mercado; a linha de Mais do mercado mostra o prato de hoje e quantos itens faltam. (`compras.cardapio`; evidência: `src/components/compras/Cardapio.tsx#useResumoDoCardapio`)
- O prato de hoje também aparece no Hoje, uma linha por refeição escolhida (na hora da refeição, 8h, 12h, 16h ou 20h; "Jantar" e, embaixo, o prato e quantos ingredientes faltam, numa linha só; quem faz vai no rosto), para todos da casa; com a refeição da dieta de mesmo nome, uma linha só, na hora da dieta, e o check marca as duas; o check marca que comeram (e a linha sai do Hoje) e o toque abre a receita; sem prato, nada aparece (DEC-M-169). (`compras.cardapio`; evidência: `src/components/compras/Cardapio.tsx#useCardapioDeHoje`)
- Cada linha do que vai fica "na lista" (sem riscar na lista), "tem em casa" (Em casa diz que tem, comprado nos últimos 10 dias ou básico, como sal e óleo) ou "falta"; o que Em casa diz que acabou falta. O fim do nome não conta ("creme de leite" não é "leite"). (`compras.cardapio`; evidência: `src/dados/regras/cardapio.ts#estadoDoIngrediente`)
- O que falta para a semana soma só os pratos com receita, de hoje até 6 dias, que ainda não comeram, sem repetir o produto; "Pôr na lista" não repete o que já está. (`compras.cardapio`; evidência: `src/dados/regras/cardapio.ts#faltaDaSemana`)
- Escolher o prato de um dia troca o que já estava naquela refeição; quem cozinha começa em quem escolheu; tudo com Desfazer e sem internet (pela fila). (`compras.cardapio`; evidência: `src/dados/cardapio.ts#useCardapio.escolherPrato`)
- A receita só sua (Só eu) não aparece para os outros; o banco não deixa o dia apontar para a receita só de outra pessoa nem de outra casa (meal_recipe_ok, v228). (`compras.cardapio`; evidência: `src/dados/cardapio.ts#useCardapio.salvarReceita`)
- items e steps seguem sendo o que vai e o passo a passo; cada linha casa com o seu id e os seus detalhes pelo texto, e a linha mudada à mão ganha id novo, para o app e o conector não se pisarem. (`compras.cardapio.detalhes`; evidência: `src/dados/regras/receitaCompleta.ts#infoCasada`)
- A favorita é de cada pessoa (info.fav guarda quem marcou); marcar ou tirar só mexe na da própria pessoa. (`compras.cardapio.detalhes`; evidência: `src/dados/regras/receitaCompleta.ts#comFavorita`)
- A linha que é outra receita (um molho, uma base) abre a receita dela e não entra na lista nem no custo. (`compras.cardapio.detalhes`; evidência: `src/components/compras/Cardapio.tsx#PaginaReceita`)
- Foto e links só por endereço https (o banco recusa outro); até 5 links e 8 categorias. (`compras.cardapio.detalhes`; evidência: `src/components/compras/Cardapio.tsx#JanelaReceita`)
- O como fazer vira um passo por linha, sem o número que a pessoa ou a Mya escreveu na frente; até 40 passos. (`compras.cardapio.passos`; evidência: `src/dados/regras/cardapio.ts#passosDe`)
- O tempo do passo (1 a 600 minutos) vira o botão "Marcar N min"; trocar de passo para o tempo. (`compras.cardapio.passos`; evidência: `src/dados/regras/cardapio.ts#minutosDoPasso`)
- O que vai é uma linha por item, com a quantidade na frente; "1 vidro de champignon" é champignon e "2 dentes de alho" é alho (a medida de cozinha e a embalagem ficam na quantidade). (`compras.cardapio.receita`; evidência: `src/dados/regras/cardapio.ts#lerIngrediente`)
- Tocar em "falta" troca por "tem em casa" (e volta), só naquela visita; o botão põe na lista só o que ficou faltando. (`compras.cardapio.receita`; evidência: `src/components/compras/Cardapio.tsx#PaginaReceita`)
- O custo usa o último preço de cada item nas compras registradas: com a medida, a parte pelo preço por kg, L ou un; sem medida ou com embalagem ("1 vidro"), o pacote inteiro. O básico e o que vai às colheres não contam. Sem preço de algum item, não mostra total e diz qual falta (Gus 13/12/2026). (`compras.cardapio.receita`; evidência: `src/dados/regras/cardapio.ts#custoDaReceita`)
- As kcal da porção saem dos alimentos que a dieta conhece quando o que vai diz quanto; a pessoa pode escrever outro número. (`compras.cardapio.receita`; evidência: `src/dados/regras/cardapio.ts#kcalPelosIngredientes`)
- "Comi isto" escolhe ½, 1, 1½ ou 2 porções, ou quantos gramas (quando o peso da porção é conhecido), e anota kcal, proteína, carboidrato e gordura no "fora do plano" de hoje da dieta da pessoa (até 10 por dia), contados pelos alimentos da dieta (embalagem comum, como 1 creme de leite = 200 g; sem quantidade, a porção comum de cada pessoa); o que o app não conhece aparece em "Sem contar". Sem dieta, leva ao Pessoal (Gus 13/12). (`compras.cardapio.receita`; evidência: `src/dados/cardapio.ts#useCardapio.comiIsto`)
- Apagar a receita deixa os dias do cardápio com o nome do prato; o Desfazer devolve a receita e a ligação. (`compras.cardapio.receita`; evidência: `src/dados/cardapio.ts#useCardapio.excluirReceita`)
- O nome que a casa deu a um código vale para todos da casa (shop_eans, por casa e código). (`compras.codigodebarras`; evidência: `src/dados/compras.ts#useCompras.lembrarEan`)
- Sem nome na casa, busca o nome que saiu nas notas de outras casas (função ean_nome, só com internet) e guarda na casa. (`compras.codigodebarras`; evidência: `src/dados/compras.ts#useCompras.buscarEan`)
- Só vale código com o dígito verificador certo; o UPC de 12 números vira EAN de 13. (`compras.codigodebarras`; evidência: `src/dados/regras/compras.ts#eanNorm`)
- Finalizar grava a compra pela função finish_purchase do banco com o carrinho daquela hora e o código da compra; sem internet, a compra aparece no Histórico na hora e o banco registra quando der. (`compras.finalizar`; evidência: `src/dados/compras.ts#useCompras.finalizar`)
- O total da compra soma só os itens com preço (o mesmo da barra do carrinho), e a compra guarda quantos itens têm preço. (`compras.finalizar`; evidência: `src/dados/compras.ts#useCompras.finalizar`)
- A compra entra no bolso escolhido (Casa por padrão); de outro bolso, sai do mercado da casa. (`compras.finalizar`; evidência: `src/dados/compras.ts#useCompras.finalizar`)
- A seção de um item é a que a casa escolheu para aquele produto; sem escolha, a palavra mais longa do dicionário que bate com o nome; sem nenhuma, Outros. (`compras.lista`; evidência: `src/dados/regras/compras.ts#secaoDe`)
- Trocar a seção de um produto vale para a casa toda (shop_aisles, por casa e produto). (`compras.lista`; evidência: `src/dados/compras.ts#useCompras.escolherSecao`)
- A lista aparece por seção, na ordem do corredor do mercado escolhido (sem ordem, a do app), só com as seções que têm item. (`compras.lista`; evidência: `src/dados/regras/compras.ts#porSecao`)
- Enviar a lista (revisão do produto, ok do Gus 22/12/2026, DEC-M-226): a casa com convite escolhe entre Só a lista (o texto, sem o convite; quem recebe não entra na casa) e Chamar para morar na casa (o texto com o convite, que abre a casa inteira). Antes, o texto levava sempre o convite da casa. (`compras.lista`; evidência: `src/dados/regras/compras.ts#textoDaLista`)
- O mesmo produto não entra duas vezes na lista: a comparação ignora acento, maiúscula e plural, e devolve o que já está. (`compras.lista.anotar`; evidência: `src/dados/regras/compras.ts#jaNaLista`)
- Se o produto já é um frequente da casa, entra com o nome do frequente ("ovo" entra como "Ovos"). (`compras.lista.anotar`; evidência: `src/dados/regras/compras.ts#nomeDoFrequente`)
- O nome é cortado em 80 caracteres; anotar conta um uso no frequente (alimenta o Costuma acabar). (`compras.lista.anotar`; evidência: `src/dados/compras.ts#useCompras.anotarItem`)
- Lista colada com duas linhas ou mais vira um item por linha; o que já está na lista e o que veio riscado ficam de fora. (`compras.lista.anotar`; evidência: `src/dados/compras.ts#useCompras.anotarColada`)
- No mercado, "Adicionar item" põe direto no carrinho, com 1 un quando não há quantidade. (`compras.lista.anotar`; evidência: `src/dados/compras.ts#useCompras.anotarItem`)
- Em casa tem três níveis: tem, acabando e acabou; marcar "Acabou" já põe o produto na lista (se não está), e o Desfazer tira os dois. (`compras.lista.emcasa`; evidência: `src/dados/compras.ts#useCompras.marcarEstoque`)
- Tirar de Em casa apaga o frequente; o Histórico continua. (`compras.lista.emcasa`; evidência: `src/dados/compras.ts#useCompras.tirarDeEmCasa`)
- Costuma acabar mostra até 6 frequentes que não estão na lista nem no carrinho, dos mais usados para os menos. (`compras.lista.frequentes`; evidência: `src/dados/regras/compras.ts#costumaAcabar`)
- O frequente que só guarda o "Agora não" da sugestão de repetir (nunca anotado) não aparece como produto da casa. (`compras.lista.frequentes`; evidência: `src/dados/regras/compras.ts#soResposta`)
- O "Agora não" vale para a casa toda (repeat_ask falso no frequente) e tem Desfazer. (`compras.lista.frequentes`; evidência: `src/dados/compras.ts#useCompras.naoSugerirRepetir`)
- Excluir tira da lista na hora; o Desfazer devolve a mesma linha, com o mesmo id. (`compras.lista.item`; evidência: `src/dados/compras.ts#useCompras.excluir`)
- Mudar nome ou quantidade grava na fila e tem Desfazer com os valores de antes. (`compras.lista.item`; evidência: `src/dados/compras.ts#useCompras.mudarItem`)
- O grupo Preço por mercado aparece quando a casa já fez alguma compra, mesmo sem preço do item; com preço em 2 mercados ou mais compara, com menos mostra o Último preço, e sempre oferece Anotar um preço que você viu. (`compras.lista.item`; evidência: `src/components/compras/Item.tsx#JanelaItem`)
- Juntar troca o nome antigo pelo que fica no histórico, na lista e nos frequentes pela função merge_item_titles do banco. (`compras.lista.juntar`; evidência: `src/dados/compras.ts#useCompras.juntarNomes`)
- Os códigos de barras e os alimentos das suas dietas que apontavam para o nome antigo passam para o que fica (a dieta de outra pessoa não muda: só quem criou pode). (`compras.lista.juntar`; evidência: `src/dados/compras.ts#useCompras.juntarNomes`)
- A previsão soma o último preço pago de cada item da lista que tem preço conhecido e diz quantos de quantos têm preço. (`compras.lista.previsao`; evidência: `src/dados/regras/compras.ts#previsao`)
- O último preço vai para a quantidade da lista quando as medidas se comparam (1 kg por R$ 10 e a lista pede 2 kg: R$ 20; kg com g, litro com ml, unidade com unidade). Sem quantidade, ou com medidas que não se comparam, fica o preço da última vez. O Registrar compra sugere o preço do mesmo jeito (IA-018, P1 da avaliação, 12/12/2026). (`compras.lista.previsao`; evidência: `src/dados/regras/compras.ts#precoNaQtd`)
- O último preço é o da compra mais recente do produto (pelo nome normalizado). (`compras.lista.previsao`; evidência: `src/dados/regras/compras.ts#ultimosPrecos`)
- A verba vale por ida (padrão), semana (segunda a domingo), quinzena (1 a 15 e 16 ao fim) ou mês; no período, as compras já feitas nele mais o carrinho contam como usado. (`compras.lista.previsao`; evidência: `src/dados/regras/compras.ts#sobraDaVerba`)
- O limite só desta ida soma à verba no período em que foi dado e acaba ao finalizar a compra. (`compras.lista.previsao`; evidência: `src/dados/compras.ts#useCompras.finalizar`)
- A frase é "Sobram R$ X da verba até ..." ou "Passou R$ X da verba ...", na capa de Compras e no mercado. (`compras.lista.previsao`; evidência: `src/dados/regras/compras.ts#fraseVerba`)
- A verba do mercado também aparece em Dinheiro (previsão do mercado no mês). (`compras.lista.previsao`; evidência: `src/dados/dinheiro.ts#useDinheiro.usarComoVerba`)
- O prazo sugerido é o ritmo da casa (média dos intervalos com 2 compras ou mais); sem ritmo, a tabela do quanto dura para 1 pessoa dividida pelos moradores, nunca menos de 3 dias. (`compras.lista.repetir`; evidência: `src/dados/regras/compras.ts#sugestaoRepetir`)
- Se o prazo já passou ao ligar, o item entra na lista na hora (se ainda não está), com a quantidade da última compra. (`compras.lista.repetir`; evidência: `src/dados/compras.ts#useCompras.repetirNaLista`)
- Repetir uma compra do Histórico põe de volta só o que dela não está na lista. (`compras.lista.repetir`; evidência: `src/dados/compras.ts#useCompras.repetir`)
- Quem devolve o item à lista no dia certo é o cron casa-compras-repetir do banco (não lido neste trabalho; ver docs/product/banco.md). (`compras.lista.repetir`; sem evidência)
- O círculo põe no carrinho (sem quantidade, vale 1 un); de novo, volta para a lista; os dois com Desfazer. (`compras.mercado`; evidência: `src/dados/compras.ts#useCompras.alternar`)
- O total do carrinho soma só os itens com preço. (`compras.mercado`; evidência: `src/dados/regras/compras.ts#totalCarrinho`)
- Pôr preço também põe o item no carrinho. (`compras.mercado.preco`; evidência: `src/dados/compras.ts#useCompras.precificar`)
- O campo mostra o preço de uma embalagem, do kg ou o total, conforme a medida; kg redondo de pacote fechado vem pelo pacote, carne e hortifrúti pelo kg. (`compras.mercado.preco`; evidência: `src/dados/regras/compras.ts#soTotalDe`)
- A comparação com a última vez é na mesma medida do campo, em % (ou em reais abaixo de 1%); igual a menos de meio centavo é "Mesmo preço". (`compras.mercado.preco`; evidência: `src/dados/regras/compras.ts#comparaUltimo`)
- No celular, a página da nota é pedida no próprio aparelho, só no gov.br, com até 2 páginas curtas no caminho e 10 s no total; sem itens, devolve nada. (`compras.notafiscal`; evidência: `src/dados/regras/paginaDaNota.ts#notaPeloCelular`)
- Na web, a nota registra só o total (Sefaz RJ e SP recusam servidores desde ~30/10; decisão do Gus de 02/11 na memória do projeto, não lida no código da tela). (`compras.notafiscal`; sem evidência)
- O item novo segue o "Quem vê" da lista; mudar o "Quem vê" vale para a lista toda (os itens seus dela). (`compras.outras`; evidência: `src/dados/compras.ts#useCompras.anotarOutro`)
- A lista escrita vale com o nome que a casa já usa ("farmacia" entra em "Farmácia"), até 24 caracteres. (`compras.outras`; evidência: `src/dados/regras/compras.ts#nomeDaLista`)
- Comprado com preço vira um gasto do dia a dia em Dinheiro (quem usa Dinheiro e não é dependente); desmarcar tira o gasto. (`compras.outras`; evidência: `src/dados/compras.ts#useCompras.comprarOutro`)
- O comprado que repete volta sozinho N dias depois; depois da data "até", não volta mais. (`compras.outras`; evidência: `src/dados/regras/compras.ts#voltaEm`)
- No Grátis, 1 lista além da do mercado. (`compras.outras`; evidência: `src/dados/regras/planos.ts#PLAN_LIMITS`)
- Listas prontas (Gus 10/12/2026, v209): a lista existe mesmo vazia (shop_lists). Quem entra numa casa ganha Farmácia (a casa vê, uma só por casa) e a sua Pessoal (só a pessoa vê); quem já usava ganhou as duas. O item anotado na Pessoal nasce só da pessoa. Sem a tabela no banco, a leitura fica vazia em vez de falhar. (`compras.outras`; evidência: `src/dados/regras/compras.ts#listasOutras`)
- Levar a lista para outra casa onde a pessoa também mora (v209, mudar_de_casa): Mover leva os itens e tira o nome daqui (só quando todos os itens são de quem move); Copiar leva os que faltam comprar. (`compras.outras`; evidência: `src/components/casa/LevarParaCasa.tsx#BotaoLevarParaCasa`)
- A busca de produtos acha pelo começo de qualquer palavra, sem acento; cada produto mostra o menor preço e a média das vezes. (`compras.precos`; evidência: `src/dados/regras/compras.ts#produtos`)
- Anotar preço visto guarda uma linha por produto e mercado (anotar de novo troca); não é gasto; o Desfazer devolve o que estava. (`compras.precos`; evidência: `src/dados/compras.ts#useCompras.anotarPreco`)
- Sem resposta (share_prices nulo), nada é compartilhado e a confirmação da próxima nota pergunta, com "Compartilhar e registrar" e "Registrar sem compartilhar"; a resposta grava pela fila (set_share_prices). (`compras.precos.compartilhar`; evidência: `src/dados/equipe.ts#useCompartilharPrecos`)
- O "sim" também compartilha os preços da nota da pergunta (a função nfce de novo, com compartilhar = true, que só lê a preferência; vale com o sim ou enquanto ele não chegou pela fila, e um não gravado depois ganha). (`compras.precos.compartilhar`; evidência: `src/components/compras/NotaFiscal.tsx#JanelaNota`)
- O que get_prefs devolve vira sim, não ou ainda sem resposta. (`compras.precos.compartilhar`; evidência: `src/dados/regras/compras.ts#estadoDosPrecos`)
- Compara o último preço com o anterior na mesma medida; comprado no mesmo tamanho, compara o pacote como foi pago; mudança menor que 1% não aparece; a compra mais nova vem primeiro, até 5 itens. (`compras.precos.desde-a-ultima`; evidência: `src/dados/regras/compras.ts#variacoesDePreco`)
- Registrar usa a mesma finish_purchase; o item que veio da lista sai dela, e o Desfazer apaga a compra e devolve os itens à lista. (`compras.registrar`; evidência: `src/dados/compras.ts#useCompras.registrar`)
- O ritmo é a média dos intervalos entre os dias diferentes em que o produto foi comprado (pelo nome normalizado); precisa de 2 dias de compra, e com 1 o produto fica em "Ainda aprendendo". A linha "Total da compra" fica fora. (`compras.ritmo`; evidência: `src/dados/regras/ritmo.ts#ritmoDeCompra`)
- Deve acabar logo quando já passou 85% do intervalo médio (o mesmo corte do "Pode estar acabando"); esses vêm primeiro, o mais atrasado no alto, e o cartão do alto põe na lista os que não estão nela nem voltam sozinhos. (`compras.ritmo`; evidência: `src/dados/regras/ritmo.ts#ritmoDeCompra`)
- "Bem certinho" quando há 2 intervalos ou mais e eles variam até 25% da média. (`compras.ritmo`; evidência: `src/dados/regras/ritmo.ts#ritmoDeCompra`)
- A página do produto mostra as últimas 5 compras numa linha, a próxima prevista, a última compra, quem mais compra e oferece o Repetir na lista no prazo do ritmo. (`compras.ritmo`; evidência: `src/components/compras/Ritmo.tsx#PaginaRitmoItem`)
- É do Plus (DEC-M-083); no Grátis, o primeiro produto aparece de verdade e o resto fica borrado com a prévia do Plus. Na web tudo fica liberado, como o resto do Plus. (`compras.ritmo`; evidência: `src/components/compras/Ritmo.tsx#PaginaRitmo`)
- O cartão Para comprar não tem botão (Gus 06/12/2026); embaixo, três números: o carrinho (itens e o total com preço), a última compra (quanto, há quanto tempo e onde) e o mercado do mês (só com compra no mês). (`compras.seda`; evidência: `src/dados/regras/comprasSeda.ts#numerosDoMercado`)
- Em Compras, o botão flutuante é o carrinho (no lugar do +), sempre lá com o número de itens no balão, no mesmo lugar do + das outras abas (acima do campo da IA, DEC-M-058); abre o No mercado. (`compras.seda`; evidência: `src/components/MenuBrilho.tsx#MenuBrilho`)
- O check do item abre Pôr no carrinho com o preço, a quantidade, a marca e as embalagens iguais à vista; Pular põe no carrinho como está, com Desfazer. (`compras.seda`; evidência: `src/components/compras/Preco.tsx#JanelaPreco`)
- Com o foco no Anotar item, o botão flutuante e o campo da IA somem até o campo perder o foco, para não cobrirem o campo nem as sugestões. (`compras.seda`; evidência: `src/components/ui/rolagem.ts#aoDigitar`)
- A pílula do cartão diz se a previsão cabe na verba (ok) ou passa (erro); sem verba não há pílula; lista vazia mostra Lista em dia. (`compras.seda`; evidência: `src/dados/regras/comprasSeda.ts#cartaoDoMercado`)
- Sem fileira de atalhos; Registrar compra, Histórico e preços, Nota fiscal, Enviar a lista e Mercado da casa ficam em Mais do mercado; Excluir o item fica na janela do item. (`compras.seda`; evidência: `src/app/(abas)/compras.tsx#Compras`)
- Com a lista vazia, o "Começar compra" some (não há o que comprar) e a lista diz o que fazer: escrever no campo ou tocar num item comum (Leite, Pão, Ovos…), ou, quando há, num de "Pode estar acabando" (DEC-M-079). (`compras.seda`; evidência: `src/app/(abas)/compras.tsx#Compras`)

## Personalizações (2)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-COMPRAS-BLOCOS` | O que aparece no Mercado (dia do mercado, verba, previsão, sugestões de repetir) | todos ligados (BLOCOS_COMPRAS) | banco, set_tela (tela "compras") | pessoa | sim |
| `P-COMPARTILHAR-PRECOS` | Compartilhar preços com outras casas | — | banco, função set_share_prices | casa | sim |

## Integrações (8)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I01` | habitos.dieta → compras | existente | A lista do período da dieta (listaDaDieta) soma cada alimento por dia × dias × pessoas e o botão põe na lista do mercado pelo anotarItem. |
| `I02` | compras → dinheiro | existente | finish_purchase grava a ida (purchases); Dinheiro lê as idas do mês no bolso delas (idasDaVista) como o que saiu no mercado. |
| `I03` | compras → compras | existente | Cada item comprado guarda o preço por mercado (store_prices) e a última vez; Em casa marca estoque. |
| `I04` | compras → habitos.dieta | existente | O preço de cada alimento sai da última compra do mesmo produto (precoDoAlimento) e o gasto real só conta a parte que a dieta come (gastoReal). |
| `I05` | compras → dinheiro | existente | Comprar numa outra lista grava o valor como gasto (comprarOutro). |
| `I13` | remedios → compras | proposta | reposição só se a pessoa quiser; despesa só com compra real; nome privado |
| `I35` | dinheiro → compras | existente | Gasto, conta, entrada e compra levam private e pocket; useFiltroDeBolso filtra Dinheiro e Análises; a soma dos bolsos dá o Tudo. |
| `I41` | compras → operacao | existente | No celular, a página da nota é lida direto (notaPeloCelular); a função nfce do banco é o apoio. Na web, só o total. |

## Código (44 arquivos, 8821 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/compras.ts` | 1262 | Compras, sem tela e sem rede (testado em __tests__/compras.test.ts). | SECOES, secaoDe, emojiDe, porSecao, posicaoDaSecao, ultimosPrecos, precoNaQtd, previsao, totalCarrinho, periodo, sobraDaVerba, fraseVerba, jaNaLista, nomeDoFre… |
| `src/components/compras/Cardapio.tsx` | 1019 | Compras › Cardápio da semana (Gus 13/12/2026, prints aprovados em project-files/cardapio-semana, DEC-M-130 a … | PaginaCardapio, JanelaReceita, PaginaReceita, PaginaPassos, usePratoDeHoje, useResumoDoCardapio, useCardapioDeHoje |
| `src/app/(abas)/compras.tsx` | 570 | Compras na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022). | Compras |
| `src/dados/compras.ts` | 513 | As gravações de Compras, como no PWA (addShop, toggleShop, savePrice, deleteShop e finalizePurchase em js/sho… | useCompras |
| `src/app/(abas)/mercado.tsx` | 417 | Modo mercado: | Mercado |
| `src/components/compras/Ritmo.tsx` | 361 | Compras › De quanto em quanto tempo (Gus 11/12/2026, prints aprovados em project-files/ritmo-de-compra): | useRitmos, LinhaRitmo, PaginaRitmo, PaginaRitmoItem |
| `src/dados/regras/cardapio.ts` | 351 | O cardápio da semana com receitas (Gus 13/12/2026, prints aprovados em project-files/cardapio-semana, DEC-M-1… | REFEICOES, NOME_REFEICAO, ITENS_MAX, DIAS_SEMANA, refeicaoDaHora, HORA_DA_REFEICAO, lugarNaLista, diasDaSemana, siglaDoDia, textoDaSemana, pratoDe, pratosDeHoj… |
| `src/components/compras/Outras.tsx` | 331 | Outras listas, fora do mercado (como no PWA, shop-outras.js): | ListaOutra, JanelaNovaLista |
| `src/components/compras/Registrar.tsx` | 318 | Registrar compra (Gus 01/11): | JanelaRegistrar, PilulasDaCompra |
| `src/components/compras/Mercado.tsx` | 295 | O mercado da casa (SHEETS.market, budget, tripbud e aisleord do PWA), numa janela com páginas: | JanelaMercado |
| `src/app/(abas)/historico.tsx` | 282 | Histórico (Compras › Histórico e preços): | Historico |
| `src/components/compras/NotaFiscal.tsx` | 278 | Nota fiscal pelo QR (SHEETS.nfce do PWA): | JanelaNota |
| `src/components/compras/Item.tsx` | 232 | O item da lista (SHEETS.shopedit do PWA): | JanelaItem |
| `src/components/compras/UmaCompra.tsx` | 229 | Uma compra do Histórico (SHEETS.purchase do PWA): | PaginaCompra |
| `src/components/compras/Preco.tsx` | 216 | O preço no mercado (SHEETS.price do PWA): | JanelaPreco |
| `src/dados/cardapio.ts` | 197 | As gravações do cardápio da semana (v228): | useSabeDaCasa, useCardapio |
| `src/components/compras/CampoAnotar.tsx` | 191 | O campo "Anotar item" de Compras: | CampoAnotar |
| `src/dados/idas.ts` | 169 | Corrigir uma compra do Histórico e registrar pela nota fiscal, como no PWA (js/shop-history.js e js/shop-comp… | useIdas |
| `src/components/compras/EmCasa.tsx` | 155 | Em casa (o estoque, viewShopBank do PWA): | JanelaEmCasa |
| `src/components/compras/CameraLeitora.web.tsx` | 137 | A câmera que lê o QR da nota e o código de barras, na web (como o leitor do PWA, que lia bem no iPhone). | CameraLeitora |
| `src/components/compras/pecas.tsx` | 134 | Peças das janelas de Compras: | Rotulo, Erro, Quantidade, CampoDinheiro, valorEscrito, Pacotes |
| `src/components/compras/CodigoDeBarras.tsx` | 125 | Adicionar pelo código de barras (como no PWA, shop-mercado.js): | JanelaCodigo |
| `src/dados/regras/ritmo.ts` | 122 | De quanto em quanto tempo a casa compra cada coisa (Gus 11/12/2026: | PARTE_DO_LOGO, ritmoDeCompra, fraseDoRitmo, fraseDoHa, juntarNomes |
| `src/dados/regras/medidas.ts` | 113 | Medidas das compras (js/precos.js e js/shop.js do PWA), sem tela: | DIM_NOME, lerMedida, paraComparar, fmtQ, comEmbalagens, juntarQtd |
| `src/components/compras/Produto.tsx` | 109 | A página de um produto (priceDetail do PWA; Gus, 25/10: | PaginaProduto |
| `src/dados/mercado.ts` | 107 | As gravações do mercado da casa, como no PWA (saveBudget, saveMarketDay, saveMarketRepeat e aisleOrdSave em j… | useMercado, mudarLimiteIda, useLimiteIda, escolherLojaDaCapa, lojaEscolhidaNaCapa |
| `src/components/IconeProduto.tsx` | 104 | O ícone de um item de compra (no lugar do emoji, Gus 21/10): | iconeDoProduto, iconeDaSecao, IconeProduto |
| `src/dados/regras/receitaCompleta.ts` | 90 | A receita completa (v234, Gus 14/12/2026, DEC-M-203): | DIFICULDADE, FOGO, CATEGORIAS_MAX, idCurto, casarLinhas, infoCasada, resumoDosDetalhes, detalheDoPasso, ehFavorita, comFavorita |
| `src/dados/regras/comprasSeda.ts` | 76 | Compras na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): | cartaoDoMercado, fraseDoLimite, numerosDoMercado, sugestoesDasCompras |
| `src/components/compras/NotaNaPagina.tsx` | 65 | A página da nota aberta no app, escondida, como no Safari (Gus 12/11: | NotaNaPagina |
| `src/components/compras/MercadoDaCasa.tsx` | 57 | Compras › Mercado da casa (curadoria de espaço, Gus 01/11: | PaginaMercadoDaCasa |
| `src/app/(abas)/compras/lista/[k].tsx` | 38 | A página de uma outra lista (Farmácia, Pet, Decoração…), pelo nome dela: |  |
| `src/app/(abas)/compras/compra/[id].tsx` | 32 | A página de uma compra do Histórico (Gus, 25/10: |  |
| `src/app/(abas)/compras/produto/[k].tsx` | 31 | A página de um produto e do preço dele (Compras › Histórico › Preços), pela chave do produto |  |
| `src/lib/leitorDeCodigos.web.ts` | 21 | Na web, o expo-camera lê o QR da nota e o código de barras pelo BarcodeDetector do navegador. | ENDERECO_DO_LEITOR, prepararLeitorDeCodigos |
| `src/app/(abas)/compras/cardapio/[id].tsx` | 13 | Compras › Cardápio da semana › uma receita (src/components/compras/Cardapio.tsx) |  |
| `src/app/(abas)/compras/cardapio/passos/[id].tsx` | 13 | Compras › Cardápio da semana › uma receita › o passo a passo para cozinhar (src/components/compras/Cardapio.t… |  |
| `src/app/(abas)/compras/ritmo/[k].tsx` | 13 | Compras › De quanto em quanto tempo › um produto, pela chave do produto (src/components/compras/Ritmo.tsx) |  |
| `src/components/compras/CameraLeitora.tsx` | 10 | A câmera que lê o QR da nota e o código de barras. | CameraLeitora |
| `src/components/compras/NotaNaPagina.web.tsx` | 7 | Na web o navegador não deixa o Homya abrir a página da Sefaz por dentro: | NotaNaPagina |
| … | | +4 arquivos | |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `expenses` (exclui, insere), `goals` (altera), `households` (altera), `meals` (altera, exclui, insere), `purchases` (altera, exclui), `recipes` (altera, exclui, insere), `shop_aisles` (insere), `shop_eans` (insere), `shop_lists` (altera), `shop_others` (altera, exclui, insere), `shopping_items` (altera, exclui, insere), `shopping_templates` (altera, exclui, insere), `store_prices` (exclui, insere).

Funções do banco: `delete_purchase_item`, `ean_nome`, `finish_purchase`, `merge_item_titles`, `save_purchase_item`, `set_purchase_discount`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/cardapio.test.ts`, `__tests__/compras-registrar.test.ts`, `__tests__/compras-seda.test.ts`, `__tests__/compras.test.ts`, `__tests__/dieta-compra.test.ts`, `__tests__/gasto-repetido.test.ts`, `__tests__/item-compras.test.tsx`, `__tests__/ligacoes.test.tsx`, `__tests__/mascaras.test.ts`, `__tests__/mcp-casa.test.ts`, `__tests__/mcp-mais.test.ts`, `__tests__/mcp-receitas.test.ts`, `__tests__/p1-somas.test.ts`, `__tests__/precos-perguntar.test.ts`, `__tests__/ritmo-compra.test.ts`. Rodar: `npx jest __tests__/cardapio.test.ts __tests__/compras-registrar.test.ts __tests__/compras-seda.test.ts __tests__/compras.test.ts __tests__/dieta-compra.test.ts __tests__/gasto-repetido.test.ts __tests__/item-compras.test.tsx __tests__/ligacoes.test.tsx __tests__/mascaras.test.ts __tests__/mcp-casa.test.ts __tests__/mcp-mais.test.ts __tests__/mcp-receitas.test.ts __tests__/p1-somas.test.ts __tests__/precos-perguntar.test.ts __tests__/ritmo-compra.test.ts`.

## Problemas conhecidos (12, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-001` | P0 | corrigido | Reproduzido em componente · P0 | Abrir um item das Compras sem preço por mercado quebra a tela (em produção desde 02/11) |
| `IA-001` | P0 | corrigido | Reproduzido em componente · P0 | IA-001 — P0 — Confirmado no código; F-001 — src/components/compras/Item.tsx: grupo renderiza quando lojas.length OU dados.idas.length e acessa lojas[0].suf. Te… |
| `F-005` | P1 | parcial | Pendente | Barra que passa de 100% fica verde (verba estourada parece "tudo certo") |
| `IA-010` | P1 | aberto | Pendente | IA-010 P1, risco de produto comprovado no desenho: mercado.tsx 232–290 avisa preço ausente fora do total e permite finalizar; compras.ts 130–161 persiste soma … |
| `IA-014` | P1 | aberto | Pendente | IA-014 P1 hipótese de precisão: regras/compras.ts 672–683 compara totais com fallback de preço geral e sem usar quantidade nessa função; compras.tsx 140–142 el… |
| `IA-016` | P1 | aberto | Pendente | IA-016 — P1 — idas.ts 136–148: registrarNota retira todos checked, mesmo não correspondendo a nota; UI avisa e undo devolve apenas carrinho. Comportamento inte… |
| `IA-017` | P1 | aberto | Pendente | IA-017 — P1 — idas.ts 117–146 não recebe bolso; compra manual compras.ts 132–186 aceita. NotaFiscal.tsx 128–144 só encaminha nota, lida e loja. Risco de classi… |
| `IA-018` | P1 | corrigido | Pendente | IA-018 — P1 — regras/compras.ts 92–116: último preço contém qtd mas previsao soma preco sem ajustar. Registrar.tsx 55–81 preenche preço histórico sem ajustar q… |
| `IA-019` | P1 | aberto | Reproduzido na regra · P1 | IA-019 — P1 — compras.ts 270–328/331–343 e regras/compras.ts 1140–1151: outra lista cria expense sem referência ao item; ao desmarcar procura primeiro gasto co… |
| `IA-022` | P1 | aberto | Reproduzido com nota sintética · P1 investigação | IA-022 — P1 investigação — NotaFiscal.tsx 153 usa pagoNaNota (regras/compras.ts 736 prioriza paid); idas.ts 130–134 persiste soma itens menos desconto. Se valo… |
| `IA-083` | P1 | aberto | Confirmado em parte · P1 | IA-083 — P1 — compras.ts 130–158 e 166–186 finish_purchase seguido de patch bolso em operação separada; idas.ts 119–148 nota+desconto+remoção carrinho em opera… |
| `F-030` | P3 | corrigido | Pendente | Rodapé translúcido do Mercado sobre a lista |

## Oportunidades de evolução (49)

Estados: em análise 44, em implementação 2, planejada 3. Nada aqui está aprovado só por estar listado. Arquivo: [compras.yaml](../../evolution/oportunidades/compras.yaml).

- `EVO-01BCOBERTU-002` [em análise] - IA-018: mapa com Frango {preco:20,qtd:'1 kg'}, lista 3 kg; previsao retorna total 20, esperado proporcional…
- `EVO-01BCOBERTU-005` [em análise] Importar ou começar vazio → escolher módulos (sem cadastro repetido) → registrar comida sem planejamento…
- `EVO-01COMPRASD-001` [em análise; P2] Lista rápida, colagem, quantidades, seções, compartilhamento
- `EVO-01COMPRASD-002` [em análise; P2] Sugestões frequentes, repetição, estoque qualitativo
- `EVO-01COMPRASD-003` [em análise; P1] Modo mercado e carrinho, verba
- `EVO-01COMPRASD-004` [em análise; P1] Código de barras e nota fiscal
- `EVO-01COMPRASD-005` [em análise; P1] Corrigir compra, desconto, repetir, excluir
- `EVO-01COMPRASD-010` [em análise] Alterar/excluir plano
- `EVO-01COMPRASD-011` [em análise] Corrigir, desconto, excluir, desfazer
- `EVO-01COMPRASD-012` [em análise] Importar nota fiscal
- `EVO-01COMPRASD-013` [em análise] - Free: lista compartilhada, registro básico nutricional/financeiro, resumo do mês e uma demonstração útil da…
- `EVO-01COMPRASD-014` [em análise] - Ativação: oferecer importar planilha/lista, primeira compra conciliada, primeiro plano→lista, primeiro…
- … +37 (veja o arquivo)

## Decisões do proprietário (15)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-056` Gus, 25/10/2026: o gráfico ou a seção de verdade dentro de `PreviaPlus`, borrada com o convite por cima (Gus 25/10); `LinhaPlus` só para os meses de antes (`histDesde`, `FRASE_HISTORICO`). (main:CLAUDE.md#L171)
- `DEC-063` Gus, 02/11/2026: O que se repete (Gus, 02/11): no Grátis, até 3 contas e 3 tarefas se repetem sozinhas, 3 hábitos ativos e 1 lista além da do mercado. (main:LEIA-ME.md#L57)
- `DEC-077` Gus, 01/11/2026: O Plus no navegador fica escondido e liberado para todos (Gus, 01/11): sem compra pelo site, o homya.app serve de teste do Plus (main:LEIA-ME.md#L558)
- `DEC-M-002` Gus, 24/11/2026: Compartilhar preços das notas (F-022): o app pergunta uma vez, na primeira nota fiscal, se a pessoa quer compartilhar os preços (anônimos, só aparecem com 2 casas ou mais), em vez de vir ligado sem perguntar. Tela nova: prints antes, aplic… (PR)
- `DEC-M-038` Gus, 06/12/2026: Em Compras, o botão flutuante é o carrinho, no lugar do +: sempre lá, com o número de itens num balão, na mesma linha do campo da IA, e abre o No mercado. O cartão Para comprar não tem botão de ir ao mercado; embaixo mostra o carrinho, a ú… (thread "Melhorar o carrinho de Compras" (projeto Homya), retornos de teste do Gus de 06/12 e "ok" às 12:52Z aos prints em project-files/compras-carrinho (PR)
- `DEC-M-042` Gus, 06/12/2026: O app todo, guias inclusive, se escreve para quem é leigo: frases curtas, dizendo onde tocar e o que acontece, sem termo técnico. Vocabulário: "limite" no lugar de "verba" (mercado, combustível, dieta), "anotar" no lugar de "lançar", "inte… (thread "Simplificar a linguagem do app todo" (projeto Homya), cartão de decisão respondido às 13:21Z ("Aprovar e mesclar") ao antes e depois do PR)
- `DEC-M-058` Gus, 08/12/2026: Em Compras, o carrinho fica exatamente onde o + fica nas outras abas: acima do campo da IA, à direita, e não mais ao lado do campo na mesma linha (muda a posição da DEC-M-038). O campo da IA volta a ocupar a largura toda, como nas outras a… (thread "Pôr o carrinho no lugar do + em Compras" (projeto Homya), mensagem do Gus às 11:02Z com print do Android ("nao deveria ficar no lugar do +, ja que na sessao compras ele nao aparece?"))
- `DEC-M-075` Gus, 10/12/2026: As listas de Compras existem mesmo vazias: toda casa tem o Mercado (a principal) e a Farmácia (a casa vê), e cada pessoa tem a sua Pessoal (só ela vê). Quem mora em mais de uma casa pode levar uma tarefa, conta, hábito ou lista para outra … (thread "Corrigir retornos do teste da Mya" (projeto Homya), "aprovado" do Gus às 11:05Z ao print retornos-mya/5-6-listas-e-mudar-de-casa.png; SQL v209 colado por ele às 11:28Z; PR #433)
- `DEC-M-083` Gus, 11/12/2026: Compras ganha a página "De quanto em quanto tempo" (em Mais do mercado): cada coisa que a casa compra com "a cada 32 dias", há quanto tempo foi a última compra e quando deve acabar; no alto, o que deve acabar esta semana com "Pôr na lista"… (thread "Mostrar de quanto em quanto tempo compro cada coisa" (projeto Homya), "ok" do Gus às 00:44Z aos prints (project-files/ritmo-de-compra) e escolha "Plus, com prévia no Grátis" no cartão de decisão)
- `DEC-M-130` Gus, 13/12/2026: O Homya ganha o Cardápio da semana, pequeno e ligado ao que já existe: mora em Compras (a primeira linha de Mais do mercado), cada casa salva as próprias receitas (da casa ou só suas) e escolhe o prato de cada dia e refeição; com um toque,… (thread "Criar o cardápio da semana com receitas" (projeto Homya): pergunta do Gus às 08:33Z ("acha uma boa ideia ter um modulo de receitas no homya linkado com a lista de compras e dieta?"), prints em project-files/cardapio-semana aprovados às 08:38Z ("perfeito"))
- `DEC-M-132` Gus, 13/12/2026: A receita se edita (o mesmo formulário da nova, com o que vai escrito) e mostra quanto custa pelo último preço de cada item nas compras registradas, só quando todo o que vai tem preço (o básico, como sal e óleo, e o que vai às colheres não… (thread "Criar o cardápio da semana com receitas" (projeto Homya): mensagens do Gus às 08:45Z ("a receita deve ter a possibilidade de alterar os ingredientes caso seja necessario") e 08:46Z ("e mostre quanto aquela receita irá custar (se houver registros de compra com preço de todos os ingredientes)"))
- `DEC-M-133` Gus, 13/12/2026: A receita com como fazer abre o Cozinhar passo a passo: um passo por tela em letra grande, Voltar e Próximo, e o tempo do passo vira um botão que marca e avisa quando acaba. (thread "Criar o cardápio da semana com receitas" (projeto Homya): mensagem do Gus às 08:44Z ("que tenha um passo a passo pra eu seguir tambem"))
- `DEC-M-180` Gus, 14/12/2026: Número e palavra batem em todo lugar. Compras: com limite e previsão, a linha do cartão diz o que já foi no período e o total com a lista ("Já foi R$ 700 · com a lista, R$ 845 de R$ 800"), e a sugestão da Mya usa a mesma palavra do cartão … (thread "Melhorar a coerência do app inteiro" (projeto Homya), pedido do Gus às 10:03Z ("pense fora da caixinha pra tudo no app e me traga sugestoes de melhoria e coerencia") e ok às 10:18Z ("começe pelo A"), sobre o print 1-numeros da avaliação (project-files/coerencia-app))
- `DEC-M-203` Gus, 14/12/2026: A receita guarda o resto em recipes.info (v234): categorias, dificuldade, tempos de preparo e de fogo, utensílios, dicas, erros comuns, notas, até 5 links e a foto só por link https; a favorita é de cada pessoa (info.fav); cada ingrediente… (thread "Igualar o MCP do Homya ao app": a mesma escolha de 14:34Z ("Seguir os 4 lotes", com a foto da receita só por link e a tela da receita em prints antes); prints em project-files/mcp-paridade)
- `DEC-M-226` Gus, 22/12/2026: Enviar a lista de compras não leva mais o convite da casa sem a pessoa escolher: Só a lista (sem convite) ou Chamar para morar na casa (com o convite, que abre a casa inteira). O link que deixa só marcar os itens da lista, sem entrar na ca… (thread "Revisar o produto e a experiência mobile" (projeto Homya): "ok" do Gus em 22/12/2026 às 00:48Z ao resto do lote de confiança da revisão (prévias p3 e p4 em project-files/revisao-produto/simulacoes))
