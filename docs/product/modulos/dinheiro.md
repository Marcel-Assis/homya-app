# Dinheiro (`dinheiro`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: dinheiro, conta, contas, pagar, pagamento, boleto, gasto, gastos, despesa, renda, salário, entrada, bolso, bolsos, cartão, fatura, categoria, orçamento, verba, plano, sobra, análises, extrato, dividir, acerto, pix, guardar, objetivo, dívida, quitar, cotação, dólar, euro, banco, conferir, bills, expenses. Consulta rápida: `npm run context -- dinheiro`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Bolsos** (Gus 02/11): gasto, conta, entrada e compra dizem de qual bolso são (`EscolhaBolso`, no lugar do "Quem vê" em Dinheiro):
  Casa (`private` falso), Pessoal (`private` sem `pocket`) e os que a pessoa cria (`private` com `pocket`, v172). A tabela `pockets` (v174, `useBolsos` em `dados/bolsos.ts`) guarda o bolso criado, mesmo vazio, com a renda do mês (`income`) e o plano dele (`plan`, aberto pelo `PlanoDoBolso`); o item diz o bolso pelo nome:
  a lista sai dos itens (`bolsosDe`; nas telas, `useMeusBolsos`, que junta os de `pockets`, v174), e renomear ou excluir (volta para o Pessoal) muda item por item (`mudarBolso`, Dinheiro › Bolsos).
  Dinheiro e Análises filtram com `useFiltroDeBolso` (Pessoal · Casa · criados · Tudo, também morando sozinho(a)); a soma dos bolsos dá o Tudo
  (`__tests__/bolsos.test.ts`). Lugar novo que soma dinheiro: respeite o bolso (`dadosDoBolso`, `idasDaVista`).
<!-- /manual -->

## Funcionalidades (32)

Catálogo: [dinheiro.yaml](../catalogos/funcionalidades/dinheiro.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `dinheiro` | Finanças | aba Finanças (/financas) | implementada | todos |
| · `dinheiro.analises` | Análises | Finanças › Análises (/analises) | implementada | Gráficos e meses anteriores no Plus (useTravas().graficos, PreviaPlus) |
| · `dinheiro.assinaturas` | Assinaturas nos gastos | — | implementada | todos |
| · `dinheiro.bolsos` | Bolsos | Dinheiro › filtro de bolsos; Dinheiro › Bolsos (/dinheiro/bolsos) | implementada | Grátis: Pessoal e Casa; Plus: bolsos criados |
| · `dinheiro.caminho` | Seu caminho e as portas de Finanças | aba Finanças; Finanças › Objetivos (/financas/objetivos) | implementada | todos |
| · `dinheiro.checkup` | Check-up do dinheiro, trilha e o momento quitei | Finanças › Seu caminho › Check-up (/financas/checkup); Finanças › Dívidas › (dívida) e /financas/quitei | implementada | todos |
| · `dinheiro.coach-negociar` | Sair das dívidas com a Mya e Negociar dívida | Finanças › Dívidas › Sair das dívidas com a Mya (/financas/coach); Finanças › Dívidas › (dívida) › Negociar esta dívida (/financas/negociar?id=) | implementada | todos |
| · `dinheiro.conferir` | Conferir com o banco | — | implementada | todos |
| · `dinheiro.contas` | Contas a pagar | Dinheiro › lista de contas; /conta/[id] | implementada | Grátis: até 3 contas que se repetem; passado o limite, entra de uma vez |
| · · `dinheiro.contas.atrasadas` | Contas atrasadas | — | implementada | todos |
| · · `dinheiro.contas.cartao` | Fatura do cartão | — | implementada | todos |
| · · `dinheiro.contas.dividir` | Dividir conta ou gasto entre moradores | /conta/[id] › Dividir; gasto › Dividir | implementada | todos |
| · · `dinheiro.contas.pagar` | Pagar conta | Dinheiro › círculo da conta; Hoje › linha da conta | implementada | todos |
| · · `dinheiro.contas.repetir` | Repetição da conta | — | implementada | todos |
| · `dinheiro.cotacoes` | Dólar e euro | — | implementada | todos |
| · `dinheiro.dividas-rota` | Dívidas com juros, ordem e data de ficar livre | Finanças › Dívidas (/financas/dividas) | implementada | todos |
| · `dinheiro.gastos` | Gastos do dia a dia | + › Gasto; Dinheiro › Gastos (/dinheiro/gastos); /dinheiro/categoria/[k] | implementada | Grátis: 60 gastos por mês |
| · `dinheiro.guardar` | Guardar e quitar (objetivos de dinheiro) | Finanças › Guardar e quitar e o cartão do topo; /financas/objetivo/[id] | implementada | todos |
| · `dinheiro.limites-por-area` | Limites do mês por área e Seu plano | Finanças › Seu plano › ajustar (/financas/limites); Check-up › Seus limites | implementada | todos |
| · `dinheiro.mercado` | Mercado no mês (verba e previsão) | — | implementada | todos |
| · `dinheiro.mes` | O mês numa tela e o mês que fechou | aba Dinheiro › O mês; alto da aba nos dias 1 a 3 | implementada | todos |
| · `dinheiro.mes-flexivel` | Imprevisto, Calendário do dinheiro e Virada do mês | Finanças › Quanto vai sobrar?; Finanças › Aconteceu um imprevisto (/financas/imprevisto); Finanças › Calendário do dinheiro (/financas/calendario); Finanças › (mês fechou) › Preparar <mês> (/financas/virada) | implementada | todos |
| · `dinheiro.montarmes` | Montar o seu mês | — | implementada | todos |
| · `dinheiro.parcelas-cartao` | Compras parceladas e Parcelas no cartão | Novo gasto (Finanças, o +); Finanças › Dívidas › Parcelas no cartão (/financas/parcelas) | implementada | todos |
| · `dinheiro.planilha` | Levar para a planilha e colar o extrato | aba Dinheiro › Mais de Finanças | implementada | todos |
| · `dinheiro.plano` | Plano do mês | Dinheiro › Plano (/plano) | implementada | todos |
| · `dinheiro.plus` | Finanças básica no Grátis (o resto no Plus) | aba Finanças no Grátis | implementada | todos |
| · `dinheiro.renda` | Renda e entradas extras | — | implementada | todos |
| · `dinheiro.renda-fontes` | Sua renda em fontes e partes | Finanças › Mais de Finanças › Entradas › Sua renda (/financas/renda) | implementada | todos |
| · `dinheiro.resumo` | Falta pagar e sobra do mês | — | implementada | todos |
| · `dinheiro.revisao` | Revisão do mês | — | implementada | todos |
| · `dinheiro.seda` | Dinheiro na Homya Seda (cartão do mês e acerto) | aba Dinheiro (/dinheiro) | implementada (__tests__/dinheiro-seda.test.ts; prints v18 (design aprovado pelo Gus em 04/12/2026, DEC-…) | todos |

### O que cada uma faz

- **Finanças** (`dinheiro`): Responde "quanto falta pagar e quanto sobra" no mês, por bolso (Pessoal, Casa, os criados, Tudo). Até 06/12/2026 a aba se chamava Dinheiro; os endereços antigos (/dinheiro…) levam para /financas (DEC-M-043). _Também: dinheiro, financas, contas da casa._
- **Análises** (`dinheiro.analises`): Mês e ano em detalhe, só com o que já saiu (sem previsão, Gus 22/11), na Seda e sem repetir o cartão do mês de Finanças (DEC-M-050): a comparação com o mês passado, para onde foi com cada item de cada tipo, fixas e dia a dia, as maiores saídas, as contas que mudaram, o mercado, os 6 meses, por bolso e por pessoa; no ano, o que mais subiu, onde mais foi dinheiro (o mesmo nome junto) e o mercado. As sugestões da IA (mês e ano) gastam 1 pedido e ficam guardadas no aparelho.
- **Assinaturas nos gastos** (`dinheiro.assinaturas`): Reconhece gastos que são assinaturas (streaming, apps) para mostrar o total.
- **Bolsos** (`dinheiro.bolsos`): Cada gasto, conta, entrada e compra é de um bolso (Casa, Pessoal ou um criado, com renda e plano próprios); renomear ou excluir muda item por item. _Também: bolso, carteira, pessoal e casa._
- **Seu caminho e as portas de Finanças** (`dinheiro.caminho`): No alto de Finanças, a etapa (sair do vermelho, montar a reserva de 3 meses, planejar o mês, juntar para um objetivo) com o próximo passo numa frase; abaixo, as portas O mês, Pra onde foi, Dívidas e Objetivos na lista do app, com faixa de cor, número e seta (opção A, Gus 12/12/2026 09:56Z, DEC-M-086). _Também: seu caminho, etapa, portas, o mês, pra onde foi, objetivos, reserva de emergência._
- **Check-up do dinheiro, trilha e o momento quitei** (`dinheiro.checkup`): Só no Plus (Gus 12/12/2026 10:43Z): 5 perguntas de um toque (o objetivo, como fecha o mês, dívida com juros, imprevisto, se anota) e o resultado com o anel do estado (no vermelho, apertado, no controle), a frase grande e os 3 próximos passos; sem dívida, a trilha (sair do vermelho, reserva, planejar o mês). A dívida tem Quem vê (Só eu ou A casa) e "Quitei esta dívida"; quando uma dívida sua chega a zero, abre uma vez a tela "<nome> quitado!" com para onde vai o dinheiro dela (telas v2-1, v2-2, v3-1, v3-2 e v3-3, DEC-M-088). _Também: check-up, checkup, onboarding de finanças, objetivo, trilha, quitei, dívida quitada, só eu, compromisso pessoal._
- **Sair das dívidas com a Mya e Negociar dívida** (`dinheiro.coach-negociar`): Lote 4 da Finanças completa (telas m1, m2 e n4, Gus 12/12/2026, DEC-M-110). Sair das dívidas com a Mya (Plus) - conversa de toques que pergunta do rotativo (e mostra quanto custam R$ 100 em 1 ano), se o banco ofereceu parcelar a fatura, quanto dá por mês e se entra dinheiro extra; depois mostra a rota mês a mês com "livres em" e o efeito do extra. Negociar - as 3 perguntas antes de aceitar e até 4 propostas (em vezes ou à vista), com os selos melhor, mais cara e não dá e a frase da diferença. _Também: coach, mya coach, rota das dívidas, sair das dívidas, negociar, negociar dívida, propostas, rotativo, parcelar a fatura, aceitei a proposta._
- **Conferir com o banco** (`dinheiro.conferir`): Compara o saldo que a pessoa vê no banco com o que o Homya calcula e mostra a diferença.
- **Contas a pagar** (`dinheiro.contas`): Contas fixas, variáveis, parceladas e de cartão, com vencimento, quem paga e repetição. _Também: boleto, conta fixa, conta do mês._
- **Contas atrasadas** (`dinheiro.contas.atrasadas`): A conta vencida segue nos meses seguintes até pagar ou "Deixar no mês".
- **Fatura do cartão** (`dinheiro.contas.cartao`): Gastos no cartão somam na fatura do mês de fechamento.
- **Dividir conta ou gasto entre moradores** (`dinheiro.contas.dividir`): Divide em partes (iguais, %, valores), paga a parte de cada um, mostra quem deve a quem e o Pix para acertar. _Também: racha, dividir, acerto, quem deve._
- **Pagar conta** (`dinheiro.contas.pagar`): Paga o mês num toque (o valor de costume) ou pela janela de pagar (valor, quem pagou, dia); desfazer volta a conta para a pagar. _Também: financas.pagamento, pagamento, marcar como paga, alteração de pagamento._
- **Repetição da conta** (`dinheiro.contas.repetir`): Mensal, a cada N meses, parcelada até um mês; mudar a regra só vale daqui para a frente.
- **Dólar e euro** (`dinheiro.cotacoes`): Cotações buscadas fora do banco e guardadas no aparelho; conta em outra moeda.
- **Dívidas com juros, ordem e data de ficar livre** (`dinheiro.dividas-rota`): Cada dívida com quanto falta, juros por mês, parcela mínima e dia; o controle deslizante de quanto dá para pagar por mês muda ao vivo o mês em que a pessoa fica livre, quanto adianta e quanto economiza de juros contra pagar só as mínimas. Tudo por conta, sem a Mya e sem indicar banco, empréstimo ou investimento (DEC-M-086). _Também: sair das dívidas, quitar dívidas, juros mais altos primeiro, menor primeiro, bola de neve, avalanche, livre das dívidas._
- **Gastos do dia a dia** (`dinheiro.gastos`): Novo gasto (valor, categoria, dia, bolso, forma de pagar), a página de gastos com busca e o extrato do mês. _Também: despesa, gasto, novo gasto, extrato._
- **Guardar e quitar (objetivos de dinheiro)** (`dinheiro.guardar`): Objetivo de juntar ou quitar, com lançamentos, ritmo e prazo; contas ligadas contam no progresso. A dívida ativa aparece também no cartão do topo de Finanças. _Também: caixinha, juntar dinheiro, quitar dívida, objetivo._
- **Limites do mês por área e Seu plano** (`dinheiro.limites-por-area`): A renda dividida (50/30/20, 60/30/10 ou 70/20/10, cada uma com o porquê; a sugerida pelo peso das contas fixas) e um limite para cada área do dia a dia (comer fora, lazer, transporte…), começando pela média dos últimos 3 meses. Mexeu numa parte ou área, em valor ou em %, as outras se ajustam. Aparece em /financas/limites, como último passo do check-up e, no início de Finanças, como "Seu plano" (as 3 partes e as áreas com quanto ainda dá). Só Plus, como toda Finanças (Gus 12/12/2026 13:15Z a 13:20Z). _Também: limites, verbas, verba por área, 50/30/20, 60/30/10, 70/20/10, divisão da renda, seu plano, remanejar._
- **Mercado no mês (verba e previsão)** (`dinheiro.mercado`): A verba do mercado vira linha do mês e a previsão do mercado entra no que falta pagar.
- **O mês numa tela e o mês que fechou** (`dinheiro.mes`): Cada tipo com o que saiu e o previsto (ou o limite), a barra, o previsto para sair e a sobra prevista; nos dias 1 a 3, o cartão do mês que fechou (DEC-M-043). _Também: o mês, previsto e real, orçamento do mês, mês fechou._
- **Imprevisto, Calendário do dinheiro e Virada do mês** (`dinheiro.mes-flexivel`): O mês flexível (telas c2, c3 e c4, Gus 12/12/2026, DEC-M-089). Imprevisto - o que foi e quanto; de onde tirar na ordem que menos dói (cortar os limites dos desejos, usar a reserva, pausar o extra da dívida só neste mês), cada um com uma chave, e "Ajustar o mês" faz tudo com um Desfazer. Calendário - o saldo do mês dia a dia com as partes da renda e as contas no vencimento, o dia que aperta e a ideia de mudar o vencimento. Virada - do dia 1 ao 3, pelo resumo do mês que fechou, como cada limite fechou e os limites sugeridos para o mês novo, sem mudar o total. _Também: posso comprar, reserva mínima, entradas futuras, quanto vai sobrar, previsão pessoal, saldo por data, imprevisto, aconteceu um imprevisto, ajustar o mês, calendário do dinheiro, dia que aperta, vencimento, virada do mês, mês fechou, limites sugeridos, pausar o extra._
- **Montar o seu mês** (`dinheiro.montarmes`): Configuração em etapas (renda, contas fixas, verba do mercado) feita uma vez, gravada no fim com um Desfazer só.
- **Compras parceladas e Parcelas no cartão** (`dinheiro.parcelas-cartao`): Ao anotar um gasto, Como pagou (Pix, Débito ou Cartão); no Cartão, as vezes são livres (− e + ou escrever, até 120) e o valor de cada parcela pode ser escrito para quem paga com juros. Antes de anotar, o efeito: o mês que vem passa a ter quanto de parcelas. A página Parcelas no cartão mostra quanto dos próximos meses já tem dono, as barras mês a mês, o aviso do mês mais pesado e cada compra com quanto falta (tela n1/n2, Gus 12/12/2026 10:15Z, DEC-M-087). _Também: parcelado, parcelas, compra em vezes, 10x, cartão parcelado, pix, débito, cartão, já tem dono._
- **Levar para a planilha e colar o extrato** (`dinheiro.planilha`): Leva o mês num CSV para Excel ou Google Planilhas e transforma as linhas coladas do extrato do banco em gastos, conferidos antes de anotar (DEC-M-043). _Também: exportar csv, planilha, excel, google planilhas, colar extrato, importar extrato._
- **Plano do mês** (`dinheiro.plano`): Divide a renda em partes (necessidades, desejos, guardar…) ou sem divisão, com limites por tipo de conta. _Também: orçamento, 50-30-20, limite por categoria._
- **Finanças básica no Grátis (o resto no Plus)** (`dinheiro.plus`): A Finanças básica é de todos (Gus 21/12/2026, DEC-M-216, no lugar de "Finanças inteira no Plus" de 06/12/2026): contas, gastos, pagar, o total do mês e os meses de antes. No Grátis, o plano do mês e os limites, as dívidas, os objetivos, o check-up, o imprevisto, a previsão do que sobra, as análises, conferir com o banco, colar o extrato e levar para a planilha mostram "Plus" e abrem a janela do Plus com o motivo; o cartão "Seu próximo passo", o "Seu plano" e o do mês que fechou ficam de fora. _Também: finanças no plus, finanças grátis, trava de finanças, finanças básica._
- **Renda e entradas extras** (`dinheiro.renda`): A renda do mês (por pessoa ou bolso) e as entradas extras; a renda guarda o valor antigo nos meses passados.
- **Sua renda em fontes e partes** (`dinheiro.renda-fontes`): A renda em várias fontes (Salário, Aluguel do quarto, Freelas), cada uma recebida uma vez, em partes (dois ou mais dias com o valor de cada um) ou quando cair; a que varia prevê pela média dos últimos 3 meses e pergunta "caiu quanto?" (Gus 12/12/2026, DEC-M-086). _Também: renda em partes, salário em partes, fontes de renda, freela, caiu quanto, recebo duas vezes._
- **Falta pagar e sobra do mês** (`dinheiro.resumo`): A capa com o que falta pagar, o que já saiu e o que sobra da renda; segue o bolso escolhido.
- **Revisão do mês** (`dinheiro.revisao`): Lembrete para revisar contas e gastos do mês que passou.
- **Dinheiro na Homya Seda (cartão do mês e acerto)** (`dinheiro.seda`): A aba na identidade Seda (DEC-M-020, Gus 04/12/2026: "o mês e o acerto ficam no Dinheiro"): o mês no título com setas, o campo da IA, os bolsos em fichas, o cartão do mês (falta pagar, pílula, contas pagas, saiu e sobra), o acerto do mês morando junto e A pagar na lista da agenda com o check à direita. _Também: cartão do mês, acerto do mês, dinheiro seda._

### Regras

Estado das regras das 32 funcionalidades: 1 nos-filhos, 25 lido-no-codigo, 6 parcial (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- As Análises mostram só o que já saiu até o dia, sem previsão e sem o Guardar (Gus 22/11). (`dinheiro.analises`; evidência: `src/dados/regras/analises.ts#saiuAte`)
- Conta dividida entra pelas partes pagas até o dia; gasto no cartão não conta de novo; o "só eu" de outra pessoa não entra. (`dinheiro.analises`; evidência: `src/dados/regras/analises.ts#saiuAte`)
- Os itens de cada tipo somam o tipo e os tipos somam o total (os mesmos valores do mês); a conta que mudou é a de todo mês paga com diferença de 10% e R$ 5 contra a média dos até 3 meses antes. (`dinheiro.analises`; evidência: `src/dados/regras/analisesMais.ts#itensQueSairam`)
- A IA recebe o mês ou o ano já somado, sem nomes de pessoas, e devolve só sugestões (até 4); gasta 1 pedido da cota pela rota /chat com { avaliar } e não lê o banco. (`dinheiro.analises`; evidência: `supabase/functions/homya-mcp/sugestoes.ts#lerSugestoes`)
- Se a resposta da IA vier sem JSON, lê uma sugestão por linha; se o JSON vier cortado, aproveita só as frases completas. Erro do servidor aparece como "A IA não respondeu direito desta vez", não como falta de internet (PR (`dinheiro.analises`; evidência: `src/dados/avaliarFinancas.ts#avaliarMes`)
- É assinatura o seu gasto com o mesmo nome uma vez por mês, em 2 dos últimos 4 meses ou mais (um deles este ou o passado), com valor até 20% da mediana, que ainda não é conta; mostra até 3, do maior valor. (`dinheiro.assinaturas`; evidência: `src/dados/regras/assinaturas.ts#assinaturasNosGastos`)
- O bolso fica no item; o que não é "só eu" é da Casa, e o "só eu" sem nome de bolso é Pessoal. (`dinheiro.bolsos`; evidência: `src/dados/regras/dinheiro.ts#bolsoDe`)
- Nome de bolso criado tem até 30 caracteres. (`dinheiro.bolsos`; evidência: `src/dados/regras/dinheiro.ts#bolsoParaGravar`)
- Renomear um bolso muda item por item (contas, gastos, entradas e compras). (`dinheiro.bolsos`; evidência: `src/dados/dinheiro.ts#useDinheiro.mudarBolso`)
- No Grátis, nenhum bolso além de Pessoal e Casa; bolso extra é do Plus. (`dinheiro.bolsos`; evidência: `src/dados/regras/planos.ts#PLAN_LIMITS`)
- Pessoal, Casa e Todos não se renomeiam; renomear um bolso criado nunca some com as contas (Gus 02/11, memória do projeto; a trava na tela não foi lida). (`dinheiro.bolsos`; sem evidência)
- Com dívida com saldo, a etapa é 1 e o passo é a parcela do mês da primeira da ordem; sem dívida, a reserva até cobrir 3 meses das contas; depois os limites do Plano; depois um objetivo. (`dinheiro.caminho`; evidência: `src/dados/regras/caminho.ts#caminho`)
- Na aba, um cartão só "Seu próximo passo · N de 4" (DEC-M-188) mostra o próximo passo nesta ordem: a parcela da dívida (some quando já foi paga no mês), montar os limites (com renda e sem limites), o check-up (ainda não feito) e depois o passo do caminho. As ações em pílulas: Feito/Montar/Começar/Guardar e Ver o caminho. (`dinheiro.caminho`; evidência: `src/dados/regras/caminho.ts#proximoPasso`)
- "Para onde foi" e "Guardar e quitar" saíram do meio da aba e viraram as portas Pra onde foi (Análises), Dívidas e Objetivos; as dívidas saíram de dentro do cartão do mês. (`dinheiro.caminho`; evidência: `src/app/(abas)/financas.tsx#Financas`)
- As respostas ficam no plano pessoal (money_coach.data.checkup), só a pessoa lê; "Refazer o check-up" muda tudo, com Desfazer. (`dinheiro.checkup`; evidência: `src/app/(abas)/financas/checkup.tsx#PaginaCheckup`)
- Estado - usar cartão ou cheque no fim do mês, ou ter dívida e não aguentar um imprevisto, é no vermelho; qualquer dívida, mês no zero ou sem reserva é apertado; o resto, no controle. (`dinheiro.checkup`; evidência: `src/dados/regras/checkup.ts#estadoDe`)
- No Grátis a página mostra o que o check-up faria e o convite do Plus; o Seu caminho segue só pelos dados. (`dinheiro.checkup`; evidência: `src/app/(abas)/financas/checkup.tsx#PaginaCheckup`)
- O quitei abre só para dívidas que a página Dívidas já viu com saldo (money_coach.data.abertas), uma vez; as quitadas de antes não pulam na tela. (`dinheiro.checkup`; evidência: `src/app/(abas)/financas/dividas.tsx#PaginaDividas`)
- A pergunta do rotativo só aparece se há dívida com juros de 8% ao mês ou mais; com rotativo, a ordem é juros mais altos primeiro e o 1º passo é perguntar o juro de parcelar a fatura e comparar o total. Os valores por mês em um toque partem das mínimas (1,2x, 1,5x, 2x, de 50 em 50) e do valor já salvo. (`dinheiro.coach-negociar`; evidência: `src/dados/regras/coach.ts#rotaDaMya`)
- "Usar esta rota" grava porMes e ordem no money_coach com Desfazer; "Mudar algo" refaz as perguntas. A Mya só conversa por regra (sem pedido à IA) e nunca indica banco, empréstimo ou investimento. No Grátis, um exemplo da conversa e o convite do Plus. (`dinheiro.coach-negociar`; evidência: `src/app/(abas)/financas/coach.tsx#PaginaCoach`)
- Proposta em vezes cabe se a parcela for até a parcela de hoje mais a sobra do mês (com sinal: no vermelho, a folga encolhe); à vista cabe se a reserva (em que a pessoa pode lançar) cobre. A melhor é a de menor total entre as que cabem; a mais cara, a de maior total entre as outras que cabem. (`dinheiro.coach-negociar`; evidência: `src/dados/regras/coach.ts#avaliarPropostas`)
- As perguntas marcadas e as propostas ficam em goals.cfg.neg da dívida (sem migração). "Aceitei a X" muda a dívida para quanto falta = o total da proposta, parcela = a da proposta (à vista: o valor), sem juros, e limpa as propostas, com Desfazer. Dívida ligada a uma conta (Gus 12/12 14:37Z): a conta muda junto - a antiga encerra (os meses pagos ficam no histórico) e nasce a do acordo no primeiro mês sem pagamento (em vezes ou uma vez); a dívida passa a contar a conta nova, com o alvo = o pago fora da conta + o total; o Desfazer volta as duas. Na Mya, "Outro valor" deixa escrever quanto por mês (a partir da soma das mínimas). (`dinheiro.coach-negociar`; evidência: `src/app/(abas)/financas/negociar.tsx#PaginaNegociar`)
- O Homya espera ter o saldo do começo do mês mais o que entrou menos o que já saiu; a diferença com o banco vira um gasto (banco com menos) ou uma entrada (banco com mais); abaixo de 1 centavo é igual. (`dinheiro.conferir`; evidência: `src/dados/regras/dinheiro.ts#conferirBanco`)
- As contas do mês vêm ordenadas pelo dia do vencimento; a "só eu" de outra pessoa o banco já não entrega. (`dinheiro.contas`; evidência: `src/dados/regras/dinheiro.ts#contasDoMes`)
- A linha da conta mostra o estado (atrasada, vence hoje ou amanhã, vence dia N, paga) e uma coisa só: quem paga, dividida, a parcela ou o valor que falta anotar. (`dinheiro.contas`; evidência: `src/dados/regras/dinheiro.ts#linhaDaConta`)
- Mudar o valor fixo não muda os meses passados ainda sem pagamento (guardam o valor antigo, até 36 trocas). (`dinheiro.contas`; evidência: `src/dados/regras/dinheiro.ts#guardarValorAntigo`)
- Editar a conta sem mexer em "Desde quando" nem na repetição deixa o mês dela como estava (o mesmo que a lista lê: a "uma vez" pelo mês, as outras pelo start_month ou pelo mês em que foi criada). Se a mudança tira a conta do mês aberto, o aviso diz em que mês ela começa (Gus 10/12/2026: mudou o valor do aluguel e a conta sumiu). (`dinheiro.contas`; evidência: `src/dados/regras/hoje.ts#inicioDaConta`)
- As contas do mês têm duas fichas no alto da lista, "A pagar N" e "Pagas N": as pagas ficam a um toque e, sem nada a pagar, a lista já abre nelas (Gus 10/12/2026: "as contas que já foram pagas precisam estar de fácil acesso"). (`dinheiro.contas`; evidência: `src/app/(abas)/financas.tsx#Financas`)
- A atrasada acompanha a pessoa em todo mês, do atual em diante, até ser paga ou deixada no mês dela; olha até 12 meses para trás. (`dinheiro.contas.atrasadas`; evidência: `src/dados/regras/dinheiro.ts#atrasadas`)
- Só conta como atrasada o que já venceu, depois de a conta ser cadastrada, e só nos meses em que a casa já marcava contas no Homya (o mês atual sempre). (`dinheiro.contas.atrasadas`; evidência: `src/dados/regras/dinheiro.ts#atrasadas`)
- Deixar o mês cria ou marca o lançamento como não pago e deixado (left_unpaid); deixar de novo como falso volta a lembrar. (`dinheiro.contas.atrasadas`; evidência: `src/dados/dinheiro.ts#useDinheiro.deixarMes`)
- A conta deixada sem pagar fica na lista do mês dela com "deixada sem pagar", sem faltar (fora do Falta pagar, da pílula e das barras) e sem atrasar, como no Hoje (pente fino, 13/12/2026). (`dinheiro.contas.atrasadas`; evidência: `src/dados/regras/dinheiro.ts#aPagarDoMes`)
- "Só o que saiu" (Pra onde foi, Análises, extrato) conta a conta só quando está paga: o lançamento só com o valor anotado ou deixado sem pagar (paid falso) não entra. (`dinheiro.contas.atrasadas`; evidência: `src/dados/regras/dinheiro.ts#mesDinheiro`)
- O gasto pago com um cartão soma na fatura do mês que fecha 7 dias antes do vencimento (olha até 3 meses à frente). (`dinheiro.contas.cartao`; evidência: `src/dados/regras/dinheiro.ts#faturaDe`)
- O cartão pode ter o dia em que a fatura fecha (bills.close_day, v215, campo "A fatura fecha no dia" na conta do tipo Cartão): fecha nesse dia, no mesmo mês do vencimento quando vem antes dele, senão no mês anterior; o gasto do dia do fechamento ainda entra. Sem o dia, 7 dias antes do vencimento (IA-021, 12/12/2026). (`dinheiro.contas.cartao`; evidência: `src/dados/regras/dinheiro.ts#faturaFecha`)
- Só entram cartões (tipo Cartão) que repetem, não parcelados, ativos, e os "só eu" de quem anota. (`dinheiro.contas.cartao`; evidência: `src/dados/regras/dinheiro.ts#cartoesDaFatura`)
- O gasto no cartão não conta de novo no que já saiu (entra pela fatura). (`dinheiro.contas.cartao`; evidência: `src/dados/regras/analises.ts#saiuAte`)
- Os acertos olham os últimos 12 meses: contas divididas cobertas, gastos divididos e, se a casa ligou, o mercado dividido entre os responsáveis, menos o que já foi acertado. (`dinheiro.contas.dividir`; evidência: `src/dados/regras/dinheiro.ts#quemDeve`)
- Gasto dividido sem partes escritas divide igual entre os responsáveis (dependente não entra). (`dinheiro.contas.dividir`; evidência: `src/dados/regras/dinheiro.ts#quemDeve`)
- O centavo que sobra na divisão igual de um gasto fica com quem pagou (comentário de PaginaDividirGasto; o cálculo de calcDivGasto não foi lido). (`dinheiro.contas.dividir`; sem evidência)
- Em % ou R$, "Dividir pela renda de cada um" preenche a parte pela renda anotada (só em real); precisa de pelo menos duas rendas (DEC-M-043). (`dinheiro.contas.dividir`; evidência: `src/dados/regras/dividirGasto.ts#pctPelaRenda`)
- Pagar num toque só quando o valor é certo (fixo, em reais, sem divisão); o resto abre a janela de pagar. (`dinheiro.contas.pagar`; evidência: `src/dados/regras/dinheiro.ts#pagaNumToque`)
- Pagar grava quem pagou e o dia (sem escolher, você e hoje); o Desfazer volta o lançamento de antes ou apaga o novo. (`dinheiro.contas.pagar`; evidência: `src/dados/dinheiro.ts#useDinheiro.pagarMes`)
- Atrasada segue até pagar; "Deixar no mês" para de seguir (v176). (`dinheiro.contas.pagar`; evidência: `src/dados/dinheiro.ts#useDinheiro.deixarMes`)
- O valor de costume da conta que varia é o da última vez (memória do projeto, PR #191; o cálculo não foi lido). (`dinheiro.contas.pagar`; sem evidência)
- Mudar a repetição de uma conta com pagamento encerra a antiga (fica nos meses pagos) e cria uma nova a partir do primeiro mês sem pagamento; nenhum mês fica com as duas. (`dinheiro.contas.repetir`; evidência: `src/dados/regras/dinheiro.ts#novaRegra`)
- A parcela do mês conta os meses desde o início da conta. (`dinheiro.contas.repetir`; evidência: `src/dados/regras/dinheiro.ts#parcelaNo`)
- Conta nova com o mesmo nome e o mesmo bolso de outra que já vale naquele mês é reconhecida como repetida. (`dinheiro.contas.repetir`; evidência: `src/dados/regras/dinheiro.ts#contaRepetida`)
- A cotação só é buscada quando há conta, renda ou entrada em outra moeda e a guardada passou da validade; sem internet, fica a última. (`dinheiro.cotacoes`; evidência: `src/dados/cotacao.ts#useCotacao`)
- A cotação nova fica no aparelho e é oferecida à casa (set_house_fx; o banco só aceita a cada 6 horas). (`dinheiro.cotacoes`; evidência: `src/dados/cotacao.ts#useCotacao`)
- Mês a mês, cada dívida cresce pelos juros; pagam-se as mínimas de todas e o resto do valor por mês vai para a primeira da ordem (juros mais altos ou a menor); quando uma acaba, o dela passa para a próxima. (`dinheiro.dividas-rota`; evidência: `src/dados/regras/dividas.ts#simular`)
- Sem mínima escrita, conta 3% do saldo (pelo menos R$ 20); o deslizar começa na soma das mínimas. (`dinheiro.dividas-rota`; evidência: `src/dados/regras/dividas.ts#minimaDe`)
- Quanto vai por mês é o mesmo em toda tela (Dívidas, Seu caminho, check-up, quitei, resumo do Plus) — o escolhido no deslizar ou, antes de escolher, o sugerido (30% acima das mínimas, no passo do deslizar). (`dinheiro.dividas-rota`; evidência: `src/dados/regras/dividas.ts#porMesDaRota`)
- Quando os juros do mês são do tamanho da mínima, a dívida "nunca acaba" pagando só ela, e a página avisa com o porquê. (`dinheiro.dividas-rota`; evidência: `src/dados/regras/dividas.ts#nuncaAcaba`)
- Os juros, a mínima e o dia moram em goals.cfg; o valor por mês e a ordem, no plano pessoal (money_coach, v217, só a própria pessoa lê). A dívida nova nasce Só eu. (`dinheiro.dividas-rota`; evidência: `src/dados/financas.ts#useDividas`)
- O tipo do gasto vem do nome quando a pessoa não escolhe. (`dinheiro.gastos`; evidência: `src/dados/regras/dinheiro.ts#GASTO_TIPOS`)
- No Grátis, até 60 gastos por mês. (`dinheiro.gastos`; evidência: `src/dados/regras/planos.ts#PLAN_LIMITS`)
- A busca da página de gastos ignora acento e maiúscula (comentário do Extrato; não lido o filtro). (`dinheiro.gastos`; sem evidência)
- Nota fiscal pelo gasto (Gus 21/12/2026, print 4 aprovado, DEC-M-213): o Novo gasto, venha de Finanças ou do +, tem "Ler a nota fiscal", que abre a leitura da nota; a compra da nota entra como mercado e aparece na lista do que foi pago no mês, em Finanças, com a loja, o valor e os itens. (`dinheiro.gastos`; evidência: `src/dados/regras/dinheiro.ts#notasDoMes`)
- Parece repetido (revisão do produto, ok do Gus 22/12/2026, DEC-M-224): o seu gasto dos últimos 14 dias com o mesmo valor de uma compra do mercado (até 1 centavo, no máximo 2 dias de distância) aparece em Finanças, logo abaixo da ideia da Mya, com a pergunta "É a mesma compra?". É a mesma: o gasto sai (com Desfazer) e a compra fica, com os itens. É outra compra: as duas contam e a pergunta não volta (guardado no aparelho). Um de cada vez; cada compra casa com um gasto só. (`dinheiro.gastos`; evidência: `src/dados/regras/gastoRepetido.ts#gastosRepetidos`)
- O progresso soma os lançamentos (e as parcelas pagas da conta ligada); "quitada!" na dívida e "batido!" no juntar quando chega ao alvo; dívida parcelada diz quantas parcelas faltam. (`dinheiro.guardar`; evidência: `src/dados/regras/guardar.ts#progresso`)
- O mesmo pagamento anotado nos dois lugares conta uma vez (IA-064, 12/12/2026): um "Paguei" no objetivo com o mesmo valor de uma parcela paga da conta ligada, no mesmo mês, fica no histórico ("igual à parcela paga, não soma de novo", dá para desfazer) e sai da soma. (`dinheiro.guardar`; evidência: `src/dados/regras/guardar.ts#historico`)
- Com prazo, na primeira semana só diz quanto dá por mês; depois compara com o esperado até hoje (adiantado acima de 110%, no ritmo de 95%, atrás abaixo); prazo vencido é atrasado. (`dinheiro.guardar`; evidência: `src/dados/regras/guardar.ts#ritmo`)
- A dívida no cartão do topo de Finanças (Gus 10/12/2026, EST-27, DEC-M-060): só com dívida ativa, uma linha fina com o nome, a barrinha, "6 de 12" (parcelas pagas da conta parcelada; sem ela, a porcentagem) e "faltam R$ X"; com mais de uma, a mais perto de acabar e "+N dívidas". Tocar abre a dívida. (`dinheiro.guardar`; evidência: `src/dados/regras/guardar.ts#dividaDoTopo`)
- A IA cria a dívida por frase (EST-28): criar_meta com tipo divida, alvo = quanto ainda deve; com por_mes cria a conta da parcela que se repete (parcelada até acabar, de 2 a 120 vezes; fora disso, sem fim) ligada à dívida, e cada pagamento abate; com conta_id liga a uma conta que já existe. O Desfazer apaga a dívida e a conta criada, se ela ainda não tem pagamento. (`dinheiro.guardar`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerNovaMeta`)
- As áreas são os tipos de gasto do dia a dia; contas fixas, Outros, Guardar, mercado (verba em Compras) e carro ficam fora. Com gastos, a média dos meses fechados com gasto (de 50 em 50); sem, um ponto de partida pela renda. (`dinheiro.limites-por-area`; evidência: `src/dados/regras/mesFlexivel.ts#limitesParaAreas`)
- Mexeu num valor, os outros da mesma soma se ajustam na proporção (a soma não muda); mudar a divisão leva as áreas junto, na proporção do que sobra para elas. (`dinheiro.limites-por-area`; evidência: `src/dados/regras/mesFlexivel.ts#rebalancear`)
- "Usar estes limites" grava a divisão e os limites no Plano (money_plan), com Desfazer; tudo pode ser mudado depois. (`dinheiro.limites-por-area`; evidência: `src/components/dinheiro/MontarLimites.tsx#MontarLimites`)
- O mercado previsto usa só as compras da casa (a de outro bolso não se repete todo mês) e a casa pode desligar a previsão. (`dinheiro.mercado`; evidência: `src/dados/regras/dinheiro.ts#totalDoMes`)
- Dividir o mercado entre os responsáveis entra nos acertos de quem deve a quem. (`dinheiro.mercado`; evidência: `src/dados/regras/dinheiro.ts#quemDeve`)
- O previsto de cada tipo é o maior entre o que já saiu, o previsto do mês e o limite do Plano; a sobra é a renda menos o previsto. (`dinheiro.mes`; evidência: `src/dados/regras/dinheiroSeda.ts#mesNumaTela`)
- O cartão do mês que fechou só aparece nos dias 1 a 3 e quando o mês anterior teve gasto; o X o esconde de vez para aquele mês. (`dinheiro.mes`; evidência: `src/dados/regras/dinheiroSeda.ts#mesQueFechou`)
- A previsão pessoal de 7, 30, 90 dias ou data em até 365 dias parte do saldo confirmado hoje. Mostra saldo final, menor saldo antes dos recebimentos, resultado e fechamento por mês. Histórico de até 30 registros, reserva mínima, dia do salário sem fonte explícita e entradas avulsas ficam no aparelho por pessoa e casa, apagados ao sair. Não muda o extrato. (`dinheiro.mes-flexivel`; evidência: `src/components/dinheiro/PrevisaoPessoal.tsx#JanelaPrevisao`)
- Posso comprar simula o valor total em até 12 parcelas, procura uma data entre hoje e 90 dias e protege a reserva até pelo menos o fim do mês da última parcela e 90 dias após a primeira. Não lança uma compra. (`dinheiro.mes-flexivel`; evidência: `src/dados/regras/previsaoPessoal.ts#testarCompra`)
- Considera renda fixa com dia explícito após hoje, contas ainda em aberto (na dividida, só a parte da pessoa), atrasadas hoje e gastos futuros fora do cartão. Não soma outros bolsos nem renda sem data. (`dinheiro.mes-flexivel`; evidência: `src/dados/regras/previsaoPessoal.ts#movimentosPessoais`)
- Imprevisto - cada limite dos desejos pode perder até metade do que ainda sobra nele (de 10 em 10), do maior para o menor; depois a reserva; depois o extra da dívida (o que passa das mínimas). As chaves começam ligadas só até cobrir, e a última usa só o que falta. (`dinheiro.mes-flexivel`; evidência: `src/dados/regras/mesFlexivel.ts#deOndeTirar`)
- "Ajustar o mês" anota o gasto (Casa, hoje), baixa os limites ligados, tira da reserva e pausa o extra (money_coach.data.pausa = o mês); um Desfazer volta tudo. Com o extra pausado, a data de ficar livre anda 1 mês e Dívidas mostra "Voltar o extra". (`dinheiro.mes-flexivel`; evidência: `src/app/(abas)/financas/imprevisto.tsx#PaginaImprevisto`)
- Calendário - o saldo começa em zero no dia 1 (o que já tinha na conta não entra); a fonte que cai quando cai fica fora (não tem dia); entra o que falta da sua parte e o que você já pagou (na dividida, as suas partes); a parte dos outros moradores nunca entra. No imprevisto, só a reserva em que a pessoa pode lançar. (`dinheiro.mes-flexivel`; evidência: `src/dados/financas.ts#useCalendario`)
- O calendário conta também o mercado que a pessoa comprou, o carro que ela pagou e a manutenção do carro que vence no mês (Gus 13/12/2026). (`dinheiro.mes-flexivel`; evidência: `src/dados/financas.ts#useCalendario`)
- O dia que aperta é o primeiro com o saldo abaixo de zero; a ideia aparece quando há uma entrada depois dele (mudar o vencimento para esse dia ou depois). (`dinheiro.mes-flexivel`; evidência: `src/dados/regras/mesFlexivel.ts#diaQueAperta`)
- Virada - o limite que passou sobe para perto do real (de 50 em 50, até 1,5 vez o limite) e os que sobraram cobrem a diferença; o total nunca muda e, sem de onde cobrir, sobe só o que dá. "Usar estes limites" grava todos com Desfazer. (`dinheiro.mes-flexivel`; evidência: `src/dados/regras/mesFlexivel.ts#limitesSugeridos`)
- As etapas são renda, contas que chegam todo mês, quanto e quando vence cada uma, verba do mercado e pronto. (`dinheiro.montarmes`; evidência: `src/dados/regras/montarMes.ts#ETAPAS_DO_MES`)
- As contas sugeridas trazem se variam todo mês e o dia de costume (Luz e Água variam). (`dinheiro.montarmes`; evidência: `src/dados/regras/montarMes.ts#CONTAS_FIXAS`)
- As contas começam no mês que está sendo montado, mesmo com o dia já passado (antes iam para o mês seguinte e o Dinheiro pulava para ele; Marcel 07/12/2026). A que já venceu se resolve com "Já paguei". (`dinheiro.montarmes`; evidência: `src/dados/regras/montarMes.ts#formDaConta`)
- Tudo é gravado no fim, com um Desfazer só (descrição da funcionalidade; a gravação em MontarMes não foi lida). (`dinheiro.montarmes`; sem evidência)
- A compra em n vezes vira n gastos, um por mês no dia da compra (o último dia no mês mais curto), com expenses.parcela = {g, i, n} (v217) e o nome com "(i/n)"; pago com o cartão, cada parcela entra na fatura do mês dela. (`dinheiro.parcelas-cartao`; evidência: `src/dados/financas.ts#useParcelas`)
- No cartão, cada parcela pesa no mês da fatura dela (a compra depois do fechamento cai na fatura seguinte), nas barras, no aviso e no efeito antes de anotar. (`dinheiro.parcelas-cartao`; evidência: `src/dados/regras/parcelas.ts#mesDaFatura`)
- Sem valor de parcela escrito, o total é dividido e os centavos que sobram vão na primeira; com valor escrito (juros), todas têm esse valor e a janela mostra o total e quanto passa do à vista. (`dinheiro.parcelas-cartao`; evidência: `src/dados/regras/parcelas.ts#valoresDasParcelas`)
- Tudo pode ser mudado depois (DEC-M-086) - cada parcela abre como qualquer gasto; a compra muda o nome de todas e o valor das que faltam, ou apaga as que faltam, com Desfazer. Compra parcelada não se divide na janela (para dividir, anota à vista). (`dinheiro.parcelas-cartao`; evidência: `src/app/(abas)/financas/parcelas.tsx#PaginaParcelas`)
- Pix e Débito gravam igual (na hora); só o Cartão guarda o cartão e as vezes. (`dinheiro.parcelas-cartao`; evidência: `src/components/dinheiro/Janelas.tsx#FormGasto`)
- O CSV usa ponto e vírgula, vírgula nos centavos e data dd/mm/aaaa, com BOM para o Excel abrir os acentos. (`dinheiro.planilha`; evidência: `src/dados/regras/planilha.ts#csvDoMes`)
- Do extrato, as entradas ficam de fora por padrão; cada gasto passa pela fila e um só Desfazer tira todos. (`dinheiro.planilha`; evidência: `src/dados/regras/extrato.ts#lerExtrato`)
- O alvo de cada parte é a renda vezes a porcentagem dela; o que já vai nela são as contas do mês (com a estimativa das que variam), o mercado previsto e o Guardar. (`dinheiro.plano`; evidência: `src/dados/regras/plano.ts#planoDoMes`)
- A conta com parte própria sai do tipo e entra na parte escolhida, com o nome dela. (`dinheiro.plano`; evidência: `src/dados/regras/plano.ts#planoDoMes`)
- A sugestão de guardar por mês é o que falta para o alvo, no máximo o que sobra, em dezenas (no mínimo 10); a verba do mercado sugerida é o essencial menos as contas fixas, em dezenas. (`dinheiro.plano`; evidência: `src/dados/regras/plano.ts#planoDoMes`)
- Tipo sem parte escolhida usa a do padrão; tipo criado pela pessoa vai para Desejos. (`dinheiro.plano`; evidência: `src/dados/regras/plano.ts#parteDoTipo`)
- A conta sem tipo (o nome não lembrou nenhum) é conta fixa e vai para Essencial com o nome dela, não para Desejos (Gus 13/12/2026). (`dinheiro.plano`; evidência: `src/dados/regras/plano.ts#planoDoMes`)
- Finanças fica ligada para todos; só a escolha de esconder as contas em Personalizar tira as contas e os gastos do Hoje, do + e dos primeiros passos. (`dinheiro.plus`; evidência: `src/dados/regras/planos.ts#financasLiberadas`)
- A renda do mês usa o valor daquele mês quando foi mudado só nele; senão, o valor de sempre, convertido pela cotação quando é em outra moeda. (`dinheiro.renda`; evidência: `src/dados/regras/dinheiro.ts#rendaDoMes`)
- As fontes moram em incomes.sources (v217); incomes.amount guarda só a soma das fontes de valor certo, e o que cai de uma fonte que varia vira uma entrada com source (aparece no extrato), para não contar duas vezes. (`dinheiro.renda-fontes`; evidência: `src/dados/regras/renda.ts#rendaCerta`)
- A previsão da fonte que varia é a média dos 3 meses antes em que caiu algo; sem histórico, o valor escrito. (`dinheiro.renda-fontes`; evidência: `src/dados/regras/renda.ts#mediaDe3Meses`)
- Com "Dia útil", o dia que cai no sábado ou no domingo conta na sexta antes; o dia 31 num mês curto vira o último dia. (`dinheiro.renda-fontes`; evidência: `src/dados/regras/renda.ts#diaDaParte`)
- "Freelas caiu?" aparece para a fonte que varia e ainda não caiu no mês, depois do dia dela; "Ainda não" esconde no mês (no aparelho). (`dinheiro.renda-fontes`; evidência: `src/dados/regras/renda.ts#perguntaDoCaiu`)
- Escrever outro total na janela antiga da renda (ou no Montar o mês) tira as fontes; só mudar quem vê ou o que põe na casa as mantém. (`dinheiro.renda-fontes`; evidência: `src/dados/dinheiro.ts#useDinheiro`)
- Falta pagar soma as contas do mês sem pagamento (na dividida, o que falta dela), as atrasadas de meses anteriores e o gasto do carro que vence. (`dinheiro.resumo`; evidência: `src/dados/regras/dinheiro.ts#faltaPagar`)
- Em "Seu", entram também as contas da casa que são suas de pagar (sem ninguém escolhido, para você, ou a sua parte da dividida). (`dinheiro.resumo`; evidência: `src/dados/regras/dinheiro.ts#aPagarDoMes`)
- No mês atual, o mercado conta ao menos o deste mês até agora e o do mês passado (previsão que a casa pode desligar); no mês que passou, só o anotado. (`dinheiro.resumo`; evidência: `src/dados/regras/dinheiro.ts#totalDoMes`)
- O Guardar não entra no que saiu (não é gasto). (`dinheiro.resumo`; evidência: `src/dados/regras/dinheiro.ts#totalDoMes`)
- Pedir para outra pessoa ver vale para gasto e conta da casa; o que é "Só eu" não entra no sino nem no Hoje. (`dinheiro.revisao`; evidência: `src/dados/regras/revisao.ts#pedidosRev`)
- Quem recebe responde "Está certo" ou comenta (até 200 caracteres); quem pediu vê a resposta e dá Ok, e o pedido some. (`dinheiro.revisao`; evidência: `src/dados/regras/revisao.ts#revisaoDepois`)
- A pílula do cartão do mês mostra as atrasadas antes de tudo (erro), depois tudo pago (ok), depois sem valor (alerta), senão em dia; no mês que passou não mostra atrasada. (`dinheiro.seda`; evidência: `src/dados/regras/dinheiroSeda.ts#cartaoDoMes`)
- Os bolsos são abas sublinhadas e não há fileira de atalhos; Para onde foi abre as Análises (o tipo tocado abre a página dele), Últimos gastos abre o Extrato e Limites do mês abre o Plano (DEC-M-022). (`dinheiro.seda`; evidência: `src/app/(abas)/financas.tsx#Financas`)
- Excluir e "Deixar no mês" saíram do deslizar da lista; ficam dentro da conta e na janela de pagar. (`dinheiro.seda`; evidência: `src/app/(abas)/financas.tsx#Financas`)
- O gasto do carro que vence no mês (troca de óleo, revisão) entra na contagem e na pílula do cartão, não só no valor que falta: o cartão não diz mais "tudo pago" com valor faltando; com uma só faltando, a frase diz qual ("7 de 8 contas pagas · falta: Troca de óleo") (DEC-M-079). (`dinheiro.seda`; evidência: `src/dados/regras/dinheiroSeda.ts#fraseDasPagas`)
- "Mais de Finanças" tem 5 linhas: Gastos e análises, Plano do mês (renda e limites), Dívidas e objetivos, Calendário do dinheiro e Ajuda com as contas (check-up, imprevisto, acerto da casa, banco, extrato, planilha, ordem das contas); as que juntam mais de uma coisa abrem uma janela curta com as opções (DEC-M-188, antes DEC-M-079). (`dinheiro.seda`; evidência: `src/app/(abas)/financas.tsx#Financas`)
- No Grátis, a tela de Finanças tira o + (não há o que criar e o botão do presente fica embaixo) e o texto do que está guardado põe cada grupo com o seu possessivo ("Sua conta e seus 5 gastos") (DEC-M-079). (`dinheiro.seda`; evidência: `src/dados/regras/resultadoPlus.ts#textoGuardados`)

## Personalizações (1)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-ATALHOS-DINHEIRO` | Atalhos do alto do Dinheiro (Análises, Gastos, Plano…) | — | banco, set_tela (tela "hoje", com prefixo) | pessoa | sim |

## Integrações (8)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I02` | compras → dinheiro | existente | finish_purchase grava a ida (purchases); Dinheiro lê as idas do mês no bolso delas (idasDaVista) como o que saiu no mercado. |
| `I05` | compras → dinheiro | existente | Comprar numa outra lista grava o valor como gasto (comprarOutro). |
| `I08` | projetos → dinheiro | proposta | orçamento e gasto vinculados, sem contar duas vezes |
| `I17` | carro → dinheiro | existente | Abastecimentos e gastos do carro entram no mês (carroNoMes); o gasto vencido aparece no Hoje e "feito" grava pelo carroFeito. |
| `I22` | dinheiro → dinheiro | existente | Os pagamentos da conta ligada contam no progresso do objetivo (pagamentosQueContam). |
| `I23` | habitos.saude → dinheiro | existente | O hábito "Parar de…" calcula a economia potencial (economia) só na tela do hábito; não lança nada em Dinheiro. |
| `I35` | dinheiro → compras | existente | Gasto, conta, entrada e compra levam private e pocket; useFiltroDeBolso filtra Dinheiro e Análises; a soma dos bolsos dá o Tudo. |
| `I39` | habitos.dieta → dinheiro | existente | gastoReal calcula só a parte das compras que a dieta usa no período; mostrado na dieta, não lançado de novo em Dinheiro. |

## Código (66 arquivos, 15287 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/dinheiro/Janelas.tsx` | 1831 | As janelas de Finanças: | JanelaConta, JanelaPagar, JanelaGastos, Extrato, JanelaGasto, JanelaRenda, JanelaEntrada, JanelaPix, JanelaCarroFeito |
| `src/app/(abas)/financas.tsx` | 1089 | Finanças, na Homya Seda (Gus, 04/12/2026, DEC-M-020: | Financas |
| `src/dados/dinheiro.ts` | 926 | As gravações de Finanças: | paraDinheiro, useDadosDinheiro, CONTA_MAX, GASTO_MAX, repeteDe, extrasDaConta, useDinheiro |
| `src/dados/regras/dinheiro.ts` | 652 | Finanças, sem tela e sem rede (testado em __tests__/dinheiro.test.ts). | BOLSO_CASA, BOLSO_PESSOAL, bolsoDe, nomeDoBolso, bolsoParaGravar, bolsosDe, nomeDoBolsoNovo, marcaDoBolso, idasDaVista, notasDoMes, semBolsosCriados, bolsoSuge… |
| `src/app/(abas)/analises.tsx` | 608 | Análises (Finanças › Análises), na Homya Seda e mais completas (Gus 06/12/2026: | Analises |
| `src/components/dinheiro/Dividir.tsx` | 599 | A conta dividida entre moradores (rateio do homya.app, js/bills.js): | CodigoParaPagar, divisaoDoForm, ajustarDivisao, divisaoParaGravar, PaginaDividir, PagarDividida, PaginaDividirGasto |
| `src/components/dinheiro/Guardar.tsx` | 505 | Guardar e quitar, em Finanças (caixinhasHtml em js/bills.js e a janela do objetivo em js/goals.js do PWA): | useGuardar, GrupoGuardar, JanelaObjetivo, Lancamentos, SemLancamentos, JanelaLancar, JanelaEditarObjetivo, FormObjetivo |
| `src/components/dinheiro/PrevisaoPessoal.tsx` | 442 |  | JanelaPrevisao |
| `src/app/(abas)/financas/dividas.tsx` | 391 | Dívidas (Finanças completa, lote 1, Gus 12/12/2026: | PaginaDividas |
| `src/app/(abas)/plano.tsx` | 353 | Plano do mês (Finanças › Plano, js/plano.js do PWA): | Plano |
| `src/dados/financas.ts` | 342 | Finanças completa (lote 1, Gus 12/12/2026): | useFontes, useCoach, useDividas, useParcelas, useCalendario |
| `src/app/(abas)/financas/renda.tsx` | 335 | Sua renda (Finanças completa, lote 1, Gus 12/12/2026: | PaginaRenda |
| `src/app/(abas)/financas/coach.tsx` | 298 | Sair das dívidas com a Mya (Finanças completa, lote 4; telas m1 e m2 aprovadas pelo Gus em 12/12/2026 09:50Z). | PaginaCoach |
| `src/app/(abas)/financas/checkup.tsx` | 283 | O check-up do dinheiro (Finanças completa, lote 2; telas v2-1, v2-2 e v3-2 aprovadas pelo Gus em 12/12/2026). | PaginaCheckup |
| `src/app/(abas)/financas/negociar.tsx` | 278 | Negociar uma dívida (Finanças completa, lote 4; tela n4 aprovada pelo Gus em 12/12/2026 10:15Z). | PaginaNegociar |
| `src/components/dinheiro/Plano.tsx` | 275 | As janelas do Plano do mês (js/plano.js do PWA): | usePlanoAtivo, PlanoDoBolso, nomeNoPlano, JanelaDivisao, JanelaParte, JanelaLimite |
| `src/components/dinheiro/Bolso.tsx` | 262 | De qual bolso é o gasto, a conta ou a entrada (v172): | useMeusBolsos, EscolhaBolso, ChaveBolso, notaDoBolso, useFiltroDeBolso, GrupoBolso, JanelaNovoBolso, JanelaRendaDoBolso |
| `src/components/dinheiro/MontarMes.tsx` | 259 | "Montar o seu mês" (Gus, 31/10): | MontarMes |
| `src/components/dinheiro/MontarLimites.tsx` | 249 | Montar os limites (Gus 12/12/2026 13:15Z a 13:19Z: | MontarLimites |
| `src/app/(abas)/conta/[id].tsx` | 232 | Uma conta, página dedicada (Gus, 25/10; Mobills e Organizze), em /conta/[id]?mes=AAAA-MM-01 (abre por Finança… |  |
| `src/components/dinheiro/ResumoDoPlus.tsx` | 230 | O dinheiro da pessoa como vitrine do Plus (Gus 12/12/2026 11:42, prints v4-pagina-do-plus e v5-financas-no-gr… | EXEMPLO_DO_DINHEIRO, useResumoDoDinheiro, CartaoLivreDasDividas, CartaoSeuPlano, BlocoDoDinheiroNoPlus, useLivreDasDividas, MarcaDeExemplo |
| `src/dados/regras/dinheiroSeda.ts` | 206 | As regras sem tela de Finanças na Homya Seda (Gus, 04/12/2026, DEC-M-020: | colunaDaConta, cartaoDoMes, fraseDoAcerto, linhaDoAcerto, sugestoesDoDinheiro, partDoLimite, quandoFoi, mesNumaTela, mesQueFechou, destaqueDoMes, pilulaDoMes, … |
| `src/dados/regras/analisesMais.ts` | 201 | As Análises detalhadas (Gus 06/12/2026: | tipoNaLinha, itensQueSairam, itensDaFatia, fixasEDiaADia, ritmo, contasQueMudaram, mercadoDoMes, resumoParaIA, agrupar, anoEmDetalhe, contasQueSubiramNoAno, re… |
| `src/app/(abas)/financas/imprevisto.tsx` | 188 | Aconteceu um imprevisto (Finanças completa, lote 3, tela c2 aprovada pelo Gus em 12/12/2026). | PaginaImprevisto |
| `src/app/(abas)/financas/objetivo/[id].tsx` | 183 | Um objetivo de juntar dinheiro ou de quitar dívida, página dedicada (Gus, 25/10; YNAB e Mobills): |  |
| `src/dados/regras/mesFlexivel.ts` | 181 | Finanças completa, lote 3 (telas c2, c3 e c4 aprovadas pelo Gus em 12/12/2026): | deOndeTirar, ligadasAteCobrir, usoAoLigar, coberto, diaADia, diaQueAperta, arred50, limitesSugeridos, FORA_DAS_AREAS, PONTO_DE_PARTIDA, MAX_AREAS, limitesParaA… |
| `src/components/dinheiro/Sobra.tsx` | 167 | A sobra do mês aberta: | JanelaSobra |
| `src/app/(abas)/financas/parcelas.tsx` | 163 | Parcelas no cartão (Finanças completa, lote 1b, tela n1 aprovada pelo Gus em 12/12/2026 10:15Z). | PaginaParcelas |
| `src/dados/regras/previsaoPessoal.ts` | 163 | Saldo informado agora, não a renda do mês. | movimentosPessoais, preverSaldo, atualizarPrevisao, fontesParaPrevisao, parcelasSimuladas, fimDoTeste, testarCompra |
| `src/dados/regras/guardar.ts` | 162 | Guardar e quitar, sem tela (js/goals.js e caixinhasHtml em js/bills.js do PWA): | ehGuardar, guardarDaVista, quemPoe, podeLancar, historico, progresso, ritmo, prazos, guardarPorMes, pagamentosQueContam, dividaDoTopo |
| `src/app/(abas)/financas/virada.tsx` | 161 | Virada do mês (Finanças completa, lote 3, tela c4 aprovada pelo Gus em 12/12/2026). | PaginaVirada |
| `src/app/(abas)/financas/gastos.tsx` | 155 | Gastos do mês, página dedicada (Gus, 25/10; Mobills e YNAB): | PaginaGastos |
| `src/dados/regras/renda.ts` | 151 | A renda em fontes e partes (Finanças completa, lote 1, Gus 12/12/2026: | MAX_FONTES, MAX_PARTES, lerFontes, fontesDaRendaAntiga, variavel, somaDasPartes, mediaDe3Meses, previsaoDaFonte, caiuNoMes, deveEntrar, rendaCerta, diaDaParte,… |
| `src/app/(abas)/financas/calendario.tsx` | 150 | Calendário do dinheiro (Finanças completa, lote 3, tela c3 aprovada pelo Gus em 12/12/2026). | PaginaCalendario |
| `src/dados/regras/plano.ts` | 148 | O Plano do mês (js/plano.js do PWA), sem tela e sem rede (testado em __tests__/plano-pwa.test.ts): | semPlano, PARTES, DIVISOES, PADRAO, TIPOS_CONTA, tipoDaConta, divisaoOk, divisaoTxt, configDoPlano, parteDoTipo, limitesDoPlano, planoDoMes, fraseDoPlano, limi… |
| `src/app/(abas)/financas/bolsos.tsx` | 145 | Bolsos (Finanças › Bolsos, Gus 02/11): | PaginaBolsos |
| `src/components/dinheiro/Planilha.tsx` | 143 | O que a planilha fazia, dentro de Finanças (Gus, 06/12/2026, "Finanças à altura do nome"): | useLevarParaPlanilha, JanelaColarExtrato |
| `src/dados/regras/analises.ts` | 139 | Análises de Finanças, sem tela (js/bills.js do PWA: | porcentagens, fatias, mesmoDiaAntes, saiuAte, analiseDoMes, porPessoa, anoDinheiro |
| `src/dados/regras/dividas.ts` | 128 | O caminho para sair das dívidas (Finanças completa, lote 1, Gus 12/12/2026: | ordenar, minimaDe, somaDasMinimas, simular, ganhoSobreAMinima, nuncaAcaba, mesLivre, nomeDoMesLivre, mesLivreCurto, faixaDoDeslizar, porMesDaRota, cfgDaDivida,… |
| `src/app/(abas)/financas/categoria/[k].tsx` | 126 | Uma categoria dos gastos, página dedicada (Gus, 25/10): |  |
| … | | +26 arquivos | |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `bill_payments` (altera, exclui, insere), `bill_shares` (altera, exclui, insere), `bills` (altera, exclui, grava, insere), `car_items` (altera), `expenses` (altera, exclui, insere), `goal_entries` (exclui, insere), `goals` (altera, exclui, insere), `house_contribs` (exclui, insere), `households` (altera), `income_extras` (altera, exclui, insere), `incomes` (exclui, insere), `members` (altera), `money_coach` (insere), `pockets` (altera, exclui, insere), `purchases` (altera), `settlements` (exclui, insere).

Funções do banco: `money_review`, `set_house_fx`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/analises-detalhe.test.ts`, `__tests__/analises-real.test.ts`, `__tests__/assinaturas.test.ts`, `__tests__/bolsos.test.ts`, `__tests__/checkup.test.ts`, `__tests__/coach.test.ts`, `__tests__/compras.test.ts`, `__tests__/cotacoes.test.ts`, `__tests__/dinheiro-gasto.test.ts`, `__tests__/dinheiro-pwa.test.ts`, `__tests__/dinheiro-seda.test.ts`, `__tests__/dinheiro-sobra.test.ts`, `__tests__/dinheiro.test.ts`, `__tests__/dividas-rota.test.ts`, `__tests__/gasto-repetido.test.ts`, `__tests__/guardar.test.ts`, `__tests__/homya2-blocos.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/mcp-casa.test.ts`, `__tests__/mcp-mais.test.ts`, `__tests__/mcp-novidades.test.ts`, `__tests__/mes-flexivel.test.ts`, `__tests__/montar-mes.test.ts`, `__tests__/p1-somas.test.ts`, `__tests__/paginas-dinheiro.test.ts`, `__tests__/parcelas.test.ts`, `__tests__/pecas-iguais.test.ts`, `__tests__/plano-pwa.test.ts`, `__tests__/plano.test.ts`, `__tests__/redesenho-etapa1.test.ts`, `__tests__/renda-fontes.test.ts`, `__tests__/revisao.test.ts`. Rodar: `npx jest __tests__/analises-detalhe.test.ts __tests__/analises-real.test.ts __tests__/assinaturas.test.ts __tests__/bolsos.test.ts __tests__/checkup.test.ts __tests__/coach.test.ts __tests__/compras.test.ts __tests__/cotacoes.test.ts __tests__/dinheiro-gasto.test.ts __tests__/dinheiro-pwa.test.ts __tests__/dinheiro-seda.test.ts __tests__/dinheiro-sobra.test.ts __tests__/dinheiro.test.ts __tests__/dividas-rota.test.ts __tests__/gasto-repetido.test.ts __tests__/guardar.test.ts __tests__/homya2-blocos.test.ts __tests__/ligacoes.test.tsx __tests__/mcp-casa.test.ts __tests__/mcp-mais.test.ts __tests__/mcp-novidades.test.ts __tests__/mes-flexivel.test.ts __tests__/montar-mes.test.ts __tests__/p1-somas.test.ts __tests__/paginas-dinheiro.test.ts __tests__/parcelas.test.ts __tests__/pecas-iguais.test.ts __tests__/plano-pwa.test.ts __tests__/plano.test.ts __tests__/redesenho-etapa1.test.ts __tests__/renda-fontes.test.ts __tests__/revisao.test.ts`.

## Problemas conhecidos (8, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-006` | P1 | aberto | Pendente | Números de Dinheiro mudam de uma página para outra sem dizer o filtro |
| `IA-015` | P1 | aberto | Pendente | IA-015 P1, extensão de F-006: gastos.tsx 26–53 não recebe bolso, usa vista (ou tudo) e calcula limites com 'tudo'; categoria/[k].tsx 23–47 idem; Banco.tsx 34–4… |
| `IA-064` | P1 | corrigido | Pendente | IA-064 — P1, alta na regra, fluxo pendente — regras/guardar.ts 41–50 soma lançamentos manuais e pagamentos da conta vinculada sem associação para dedupe; Guard… |
| `F-014` | P2 | aberto | Bloqueado no backend | Dependente não consegue excluir o próprio gasto |
| `F-021` | P2 | aberto | Pendente | Análises inteiras borradas no Grátis: a pessoa não vê nem o próprio mês |
| `IA-021` | P2 | corrigido | Pendente | IA-021 — P2 (P1 se cálculo incorreto no uso) — regras/dinheiro.ts 135–142 fixa fechamento cartão em 7 dias antes do vencimento; não localizado campo de fechame… |
| `F-032` | P3 | aberto | Pendente | Página Bolsos não cria bolso |
| `F-036` | P3 | aberto | Pendente | Análises vazias pedem "use a seta" |

## Oportunidades de evolução (36)

Estados: em análise 35, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [dinheiro.yaml](../../evolution/oportunidades/dinheiro.yaml).

- `EVO-01BCOBERTU-004` [em análise] - YNAB: arquivo bancário pode casar lançamentos manuais, transferências e pagamentos de cartão são tratados…
- `EVO-01COMPRASD-008` [em análise; P2] Exportar/Importar CSV/XLSX e migração de planilha
- `EVO-01COMPRASD-009` [em análise; P1] Metas de poupança, limites por categoria, gráficos
- `EVO-01COMPRASD-015` [em análise] - UX: cartão único de orçamento alimentar com 3 números (estimativa consumo, compra prevista, compra paga) e…
- `EVO-01COMPRASD-017` [em análise] - Planilhas https://excel.cloud.microsoft/create/en/personal-budget-planner/ : previsto/real, renda, despesa…
- `EVO-04AVEICULO-005` [em análise] Metas financeiras: prazo, contribuições, conta vinculada, retirada, dívida
- `EVO-04AVEICULO-009` [em análise] - Meta de vida→projeto, hábito, compromisso, orçamento: múltiplas métricas separadas, sem porcentagem…
- `EVO-04BGAMIFIC-006` [em análise] Onboarding: escolher objetivo → primeira ação relevante → feedback e primeira integração → convite opcional.…
- `EVO-05CPOSICIO-002` [em análise] Preservar escolhas de morar sozinho/compartilhado, objetivos, primeiros passos e possibilidade de dispensar;…
- `EVO-05CPOSICIO-007` [em análise] Atual código: R$14,90/mês, R$119,90/ano (equivale R$9,99/mês, 32,94% desconto sobre 12 mensais,…
- `EVO-05CPOSICIO-014` [em análise; P0] Antes de lançamento: P0/P1 críticos e segurança, trial e preço reais, restore/cancelar, entitlement e…
- `EVO-CBENCHMARK-008` [em análise] - **Como resolvem**: Organizze e Mobills importam do banco (Open Finance) e mostram limite por categoria;…
- … +24 (veja o arquivo)

## Decisões do proprietário (19)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-015` Gus, 02/11/2026: Bolsos (Gus 02/11): gasto, conta, entrada e compra dizem de qual bolso são (`EscolhaBolso`, no lugar do "Quem vê" em Dinheiro): (main:CLAUDE.md#L58)
- `DEC-074` Gus, 01/11/2026: objetivo cria aparece pelo nome do objetivo, com "guardar" no detalhe; "Mover para [Hoje] [Amanhã]" logo abaixo da última atrasada, já com uma (Gus 01/11); a meta (main:LEIA-ME.md#L495)
- `DEC-076` Gus, 01/11/2026: Sem plano do mês (Gus, 01/11): Plano do mês › Editar (ou a linha Divisão) tem a chave Dividir a renda. (main:LEIA-ME.md#L528)
- `DEC-M-050` Gus, 06/12/2026: As Análises passam para a Seda e ficam detalhadas, sem repetir o cartão do mês de Finanças (o que saiu, a renda, a sobra e os limites ficam lá). Mês: a comparação com o mês passado, quanto da renda e por dia; as sugestões da IA; para onde … (thread "Melhorar a experiência e vender o Plus" (projeto Homya), mensagens do Gus às 20:30Z ("eu acho a pagina de analises muito simples pra podermos esconder ... mais detalhada e exata ... pode incluir uma IA pra avaliar e sugerir melhorias nas financas"), 20:43Z ("algumas informaçoes nao ja tem no proprio card do mes ... a IA consegue sugerir inves de pontuar ... a IA tambem funciona pra analise do ano? o ano esta com pouca informacao") e 20:56Z ("aprovado, pode seguir com o restante tambem"); prints em project-files/analises-v3)
- `DEC-M-053` Gus, 06/12/2026: Finanças continua só no Plus (DEC-M-043 fica). No Grátis, a aba explica em linguagem simples o que o Homya faz sozinho (contas que se repetem, aviso de quem pagou, quem deve para quem, o mês que fecha no dia 1), compara a planilha com o Ho… (thread "Repensar o Homya Plus para vender mais" (projeto Homya), mensagem do Gus às 20:28Z ("nao quero que a finanças seja aberta no gratis, mas que fique claro pro usuario como funciona e como pode facilitar o dia a dia dele com as automatizacoes e organizacao visual") e ok dos prints às 21:35Z)
- `DEC-M-060` Gus, 10/12/2026: Com dívida ativa, o cartão do topo de Finanças ganha uma linha fina com a dívida mais perto de acabar ("Cartão · faltam R$ 2.300 · 6 de 12", com a barrinha) e "+N" quando há mais; tocar abre a dívida. Não vai para o Hoje. A IA cria "quitar… (thread da estratégia (projeto Homya), mensagem do Gus às 01:18Z ("aprovo"), respondendo à sugestão da linha fina da dívida no topo de Finanças e da IA criando dívida por frase)
- `DEC-M-070` Gus, 10/12/2026: No cartão do mês de Finanças, o número grande é sempre "Falta pagar" no mês aberto e nos que vêm, mesmo com todas as contas pagas (fica R$ 0,00 com a pílula "tudo pago"); "Vai sobrar no fim do mês" fica sempre na segunda linha. Corrige a p… (thread "Pôr o Falta pagar em destaque em Finanças" (projeto Homya), cartão de decisão respondido às 11:24Z ("Sempre Falta pagar"))
- `DEC-M-081` Gus, 11/12/2026: Finanças guardada depois do presente (C-02): no Grátis, com algo anotado, a aba diz que o dinheiro da casa continua lá, fechado e inteiro ("Nada foi apagado"), com três números da casa (contas guardadas, valor anotado, contas pagas) e um e… (thread "Definir a estratégia comercial do Plus" (projeto Homya), cartão "Aprovar tudo (C-01 a C-08)" do Gus às 00:43Z, sobre o doc "Homya Plus: estratégia comercial" e os prints em project-files/estrategia-comercial/v1)
- `DEC-M-086` Gus, 12/12/2026: Finanças completa, em 4 lotes: (1) a renda em fontes e partes (uma vez, em partes ou quando cair; a que varia pela média de 3 meses e "caiu quanto?"), as dívidas com juros, ordem (juros mais altos ou a menor primeiro), data de ficar livre … (thread "Montar estratégia comercial independente do Homya" (projeto Homya), 09:35Z a 09:56Z: "queria que a sessão de finanças fosse bastante completa, interativa e fácil"; "eu recebo 2x no mês, e ainda tenho outras fontes de renda"; "ficou bom, isso aí, não esquece de deixar disponível pro usuário alterar depois qualquer coisa errada que ele colocar"; escolheu a opção A dos cartões às 09:56Z)
- `DEC-M-087` Gus, 12/12/2026: Finanças ganha compras parceladas no cartão (cada parcela um gasto no mês dela, a página Parcelas no cartão com o que já tem dono nos próximos meses), o anotar com Pix, Débito ou Cartão (vezes livres, valor da parcela editável para juros, … (thread "Montar estratégia comercial independente do Homya" (projeto Homya), 10:15Z: aprovou as telas n1 a n4 ("de resto ok"), com o número de vezes livre (− e + e digitar, sem opções prontas))
- `DEC-M-088` Gus, 12/12/2026: O check-up do dinheiro (o onboarding de Finanças, que pergunta o objetivo) é só do Plus; no Grátis, o Seu caminho segue pelos dados, sem perguntas, e o convite mostra o que se perde. Falta pagar continua como o número principal de Finanças… (thread "Implementar a Finanças completa" (projeto Homya), 10:43Z: "nas finanças terá um onboarding pra sabermos o objetivo do usuário? apenas quando tiver o plus habilitado"; 10:41Z: "não quero o pode gastar hoje, quero o quanto falta pagar")
- `DEC-M-089` Gus, 12/12/2026: O mês flexível de Finanças: "Aconteceu um imprevisto" tira o valor dos limites dos desejos, da reserva ou pausando o extra da dívida só no mês (chaves, um Desfazer); o Calendário do dinheiro mostra o saldo do mês dia a dia e o dia que aper… (thread "Implementar a Finanças completa" (projeto Homya), 12:44Z: "sim" a seguir para o lote 3; telas c2, c3 e c4 aprovadas às 09:50Z ("os prints ficaram muito bons") e a proposta às 09:53Z)
- `DEC-M-110` Gus, 12/12/2026: A Mya como coach das dívidas (só no Plus): uma conversa de toques (rotativo, parcelar a fatura, quanto por mês, dinheiro extra) monta a rota mês a mês até o mês de ficar livre; "Usar esta rota" grava o valor por mês e a ordem. Negociar dív… (thread "Implementar a Finanças completa" (projeto Homya), 13:51Z: "sim" para começar o lote 4; telas m1 e m2 aprovadas às 09:50Z ("os prints ficaram muito bons"), n4 às 10:15Z ("de resto ok") e a proposta às 09:53Z)
- `DEC-M-109` Gus, 12/12/2026: Finanças no Grátis mostra primeiro a prévia com os gráficos e depois o cartão "O que o Homya faz sozinho". Quem está só no presente de 14 dias pode assinar o Plus pela tela do Plus, sem esperar o presente acabar. (thread "Resolver os P0 da avaliação" (projeto Homya): print da tela de Finanças no Grátis ("Quero esse card do que o homya faz sozinho mais pra baixo, deixe os gráficos do financeiro como primeiro") e "nao tem essa opcao" (assinar com o presente aberto))
- `DEC-M-152` Gus, 13/12/2026: Os números da Finanças têm um sentido só: a página de gastos diz "vai sobrar" com a mesma sobra do cartão; o resumo do mês que fechou não conta o guardado como sobra; a conta sem tipo vai para Essencial no plano e nos limites; o Calendário… (thread "Passar o pente fino na Finanças" (projeto Homya): Gus escolheu "Aplicar as 4" no cartão de decisão às 11:49Z)
- `DEC-M-188` Gus, 14/12/2026: A Finanças tinha 5 entradas sobre arrumar as contas (Seu caminho, Montar os limites, check-up, imprevisto e a Mya das dívidas) em 4 jeitos de cartão. Fica um cartão "Seu próximo passo · N de 4" que mostra só o próximo, nesta ordem: a parce… (thread "Melhorar a coerência do app inteiro" (projeto Homya), print 5 "Finanças: um próximo passo por vez" (project-files/coerencia-app/5-financas.png), aprovado pelo Gus às 10:18Z ("Gostei do design proposto do menu"))
- `DEC-M-216` Gus, 21/12/2026: A Finanças básica é do Grátis: contas, gastos, pagar, o total do mês e os meses de antes. O plano do mês e os limites, as dívidas, os objetivos, o check-up, o imprevisto, a previsão do que sobra, as análises, conferir com o banco, colar o … (thread "Revisar o produto e a experiência mobile": cartão "Deixar a Finanças básica grátis (contas, gastos, pagar, total e histórico)?", opção "Sim, básico grátis" às 07:29Z)
- `DEC-M-224` Gus, 22/12/2026: Gasto que parece a compra do mercado: Finanças pergunta "É a mesma compra?" quando um gasto seu tem o mesmo valor de uma compra do mercado, até 2 dias de distância. A mesma: o gasto sai e a compra fica; outra: as duas contam e a pergunta n… (thread "Revisar o produto e a experiência mobile" (projeto Homya): "ok" do Gus em 22/12/2026 às 00:48Z ao resto do lote de confiança da revisão (prévias p3 e p4 em project-files/revisao-produto/simulacoes))
- `DEC-M-225` Gus, 22/12/2026: No Gasto do +, o nome de uma conta do mês ainda não paga ("paguei a luz", 180) marca a conta como paga com esse valor, no lugar de anotar um gasto que somaria com ela. (thread "Revisar o produto e a experiência mobile" (projeto Homya): "ok" do Gus em 22/12/2026 às 00:48Z ao resto do lote de confiança da revisão (prévias p3 e p4 em project-files/revisao-produto/simulacoes))
