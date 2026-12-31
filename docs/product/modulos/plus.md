# Homya Plus, planos e anúncios (`plus`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: plus, assinatura, assinar, plano, planos, grátis, limite, premium, anúncio, anúncios, admob, vídeo premiado, revenuecat, trial, teste grátis, restaurar compra. Consulta rápida: `npm run context -- plus`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Sem anúncios e sem vídeo premiado** (Gus, 04/12/2026, limpeza do layout novo): o AdMob, os anúncios do Grátis e o vídeo
  premiado saíram do app (dependência, plugin e código). As decisões antigas (DEC-017, Gus 01/11) ficam só como histórico.
- **Surpresa do dia** (Gus 01/11): enche com o uso no Plus. No Grátis, sem o vídeo, ela não enche mais; o que fica no lugar sai na troca
  do perfil para a Seda (thread do design, item 4 da limpeza).
- **Acompanhamento e Plus** (Gus 25/10): tudo o que se faz é livre. Gráfico, média,
  evolução, comparação e o histórico mais antigo ficam atrás de `useTravas().graficos`, no lugar, nunca escondidos: o gráfico ou a seção de verdade dentro de `PreviaPlus`, sem borrar e sem diamante: o começo à vista, apagado, e a faixa "No Homya Plus" com "Experimentar 7 dias grátis" (DEC-M-041, 06/12/2026; antes, borrada, Gus 25/10); `LinhaPlus` só para os meses de antes (`histDesde`, `FRASE_HISTORICO`). No Grátis, o progresso do dia e da semana é livre, o histórico é o mês atual e há limite de 30 tarefas por fazer e 60 gastos por mês (`cheio`, `fraseDoLimite`). O que se repete é o empurrão para o Plus (Gus 02/11): no Grátis, até 3 contas e 3 tarefas se repetem, 3 hábitos e 1 lista além da do mercado (`PLAN_LIMITS`); passado o limite, a conta e a tarefa nova entram de uma vez (nunca ficam de fora: `deUmaVez` no Anotar), tocar em repetir abre o Plus, e o que já se repete continua.
- **Plus na web**: escondido e liberado (`planoNoAparelho`). As páginas do Plus ficam dentro de `SoComPlanos` (sem os planos, voltam para o
  Seu perfil); na busca, `parte: 'plus'`; na Ajuda, o que fala das moedas sai (`doPlus`).
- **Vender o resultado** (Gus 05/12/2026, estratégia em https://claude.ai/artifact/UYF2vrMD8Pep1iCudUwTUX): a tela do Plus abre com a
  promessa "Troque a planilha: o Homya fecha o mês por vocês" e as 5 linhas de `RESULTADO_DO_PLUS`, com o Anual já escolhido e o preço por
  pessoa. No Grátis, `CartaoDoResultado` no fim de cada aba mostra a prévia com os dados de verdade e os nomes (Gus 07:49Z: "não precisa
  borrar nada"): o mês da casa por categoria e o acerto, a semana de cada morador, o preço de um produto em cada mercado e a constância
  dos hábitos, mais o que se perde sem o Plus (o mês sai da tela no dia 1) e "Agora não" por 30 dias. A cota da IA vem de `PLAN_IA`.
- **Plus da casa toda** (Gus 05/12/2026: "um plano ativo libera plus pra casa toda"): `planoDe` vale para quem mora na casa de quem assinou.
  No banco (v197, aplicada 05/12/2026), `private.plus_de` vale para quem divide a casa com quem assinou e a cota da IA no Plus soma os
  pedidos da casa (`private.grupo_da_ia`, v198: o grupo parte de quem assinou, igual para todos da casa). O preço e a cota de 19,90 e 500 pedidos (DEC-M-036) foram trocados pelos dois planos da DEC-M-052 (Plus Casa R$ 24,90 com 300 pedidos; Plus Só Eu R$ 14,90 com 100), e a IA (a Mya) ficou só no Plus (DEC-M-062). A tela do Plus abre
  com `PreviaDaCasa` (o mês da casa de verdade, ou um exemplo quando ainda não há dados).
<!-- /manual -->

## Funcionalidades (4)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `plus` | Homya Plus (assinatura) | Seu perfil › Homya Plus (/eu/plus) | escondida | celular e web com flags.planos; compra só no celular |
| · `plus.anuncios` | Anúncios do Grátis | — | removida | celular |
| · `plus.limites` | Limites do Grátis e travas do Plus | — | implementada | todos |
| · `plus.video` | Vídeo premiado (surpresa) | — | removida | celular |

### O que cada uma faz

- **Homya Plus (assinatura)** (`plus`): Planos Grátis e Plus pelas lojas (RevenueCat); vale pelo login no celular e no site (no site não se compra). _Também: assinatura, premium, plano pago, revenuecat._
- **Anúncios do Grátis** (`plus.anuncios`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza). Sem anúncios no app; o SDK do AdMob saiu.
- **Limites do Grátis e travas do Plus** (`plus.limites`): 30 tarefas por fazer, 60 gastos por mês, 3 contas e 3 tarefas que se repetem, 3 hábitos, 1 lista extra; gráficos com o começo à vista, apagado, e a faixa "No Homya Plus" com o botão do convite (DEC-M-064). Toda análise é do Plus: no Grátis fica só o que a pessoa fez.
- **Vídeo premiado (surpresa)** (`plus.video`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza). A surpresa do perfil ainda mostra a barra antiga; a troca é da thread do design.

### Regras

Estado das regras das 4 funcionalidades: 2 lido-no-codigo, 2 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Nos 2 últimos dias do presente, o Hoje avisa a data em que volta ao Grátis e que nada é cobrado (DEC-M-082), o que o Plus fez nestes dias com os números da casa e o que muda no Grátis numa frase (DEC-M-163), com "Continuar com o Plus", "Deixar acabar" e o preço por dia do Casa no anual (DEC-M-164). Só quem está só no presente vê. (`plus`; evidência: `src/dados/regras/planos.ts#presenteAcabando`)
- Mya básica no Grátis (DEC-M-080): no chat, a frase passa pelo leitor do + e é anotada sem IA, dentro dos limites do Grátis e com Desfazer; pedido para pensar mostra "Essa eu monto no Plus" com um modelo fixo (tarefas, cardápio, dinheiro ou geral) e o convite. (`plus`; evidência: `src/dados/regras/myaBasica.ts#responderBasica`)
- O site valida o Plus pelo login, como o celular (DEC-M-090): vale o plano do cadastro. No site não se compra: o botão de assinar e o rodapé da tela do Plus dizem que a assinatura é feita no app do celular e vale no site pelo mesmo login. (`plus`; evidência: `src/dados/regras/planos.ts#FRASE_ASSINAR_NO_APP`)
- "Restaurar compras" traz de volta a assinatura feita com a mesma conta da loja. (`plus`; evidência: `src/dados/loja.ts#lojaRestaurar`)
- Um plano só à venda, o da casa (DEC-M-253): R$ 24,90 por mês ou R$ 219,90 por ano, com 300 pedidos à Mya para a casa. O Plus Só Eu saiu da venda (SO_EU_A_VENDA); quem já tiver um continua com ele. (`plus`; evidência: `src/dados/regras/planos.ts#PLAN_MONEY`)
- A tela do Plus é feita de cenas, como os prints das lojas (DEC-M-265): o alto ("Tire a casa da cabeça."), o antes e depois ("Chega de ser a memória da casa.") e uma cena por dor de quem mora junto, com a função do Plus que resolve: organizar tudo sozinho (Mya), para onde foi o dinheiro (limites), quem deve quanto (acerto), quem faz mais (Quem fez o quê), lançar tudo de novo (o que se repete) e o mercado caro (preços). Só entra função que é do Plus. Quem chega por uma trava vê primeiro a cena do que tocou. As cenas são iguais no claro e no escuro e mostram sempre a casa de exemplo (Bia, Rafa e Ana), dito embaixo delas. (`plus`; evidência: `src/components/eu/CenasDoPlus.tsx#ORDEM_DAS_CENAS`)
- A tela do Plus é a página principal do Plus (DEC-M-064, redesenhada na DEC-M-265): todo convite leva a ela. Depois das cenas vêm "Na sua casa, hoje" (até 3 números de verdade da casa: quanto saiu no mês, tarefas feitas, contas que entraram só neste mês, compras com preço; sem nenhum, a seção some; só no Grátis), os dois preços à vista, Combinar com a casa, o que tira o medo de assinar e, recolhidos, a comparação item por item e as perguntas. (`plus`; evidência: `src/dados/regras/resultadoPlus.ts#numerosDaCasa`)
- A faixa fixa embaixo, desde o topo (DEC-M-064, DEC-M-265), tem um botão só: "Assinar o Homya Plus", com o preço do período escolhido e "cancele quando quiser". Com o presente ligado (PRESENTE_LIGADO) e livre, volta a "Começar 14 dias de presente". Quem já tem o Plus não vê faixa, menos quem está só no presente de 14 dias, que vê a pílula "Você está no presente de 14 dias" (DEC-M-109). A página não tem o menu de baixo. (`plus`; evidência: `src/dados/regras/planos.ts#presenteLivre`)
- Depois de assinar, abrir o presente ou restaurar, a janela do Plus fecha e abre "Confirmando com a Apple…" (a Mya apagada, pagamento aceito, ligando o Plus), relendo o plano do servidor a cada 2,5 s; quando o plano desta compra chega (da loja, ou do presente), a Mya acende em "Pronto, a casa é Plus!" (ou "você é Plus", no Só Eu ou sozinho), com o plano e a data, o que abriu, quem da casa também ganhou, "Abrir Finanças" e "Ir para o Hoje". Passou de 1 minuto: diz que o Plus liga sozinho e nada é cobrado de novo (DEC-M-115). A compra conta pela loja ter passado, não pelo nome do direito no RevenueCat; restaurar aceita o direito plus/plus_casa ou qualquer assinatura ativa. (`plus`; evidência: `src/components/eu/BemVindoPlus.tsx#JanelaBemVindoPlus`)
- No Plus, o alto de Seu perfil mostra o cartão do plano numa linha, no molde do Sua Mya (DEC-M-178): a coroa, Plus Casa/Só Eu ou Presente do Plus, até quando (renova pela loja, presente até, até a data) e para quem, e a pílula Gerenciar para quem assinou pela loja (senão Ver, que abre o Plus); a Mya logo abaixo (DEC-M-115). (`plus`; evidência: `src/components/eu/CartaoDoPlus.tsx#CartaoDoPlus`)
- Todo botão de convite do Plus diz "Começar 14 dias de presente" (ou "Ver o Homya Plus" depois do presente); sai o "Experimentar 7 dias grátis" (DEC-M-064). Vale também para o cartão Seu plano, a semana com a Mya e as telas vazias de análise (DEC-M-163). O período grátis se chama sempre "presente" (nunca "teste grátis"). (`plus`; evidência: `src/dados/regras/planos.ts#textoDoConvite`)
- O Só Eu compra os pacotes eu_mes e eu_ano; o Casa, os pacotes padrão da oferta. (`plus`; evidência: `src/dados/regras/loja.ts#pacoteDe`)
- O Só Eu está à venda (SO_EU_A_VENDA, Gus 10/12/2026): a tela mostra Só Eu e Casa lado a lado, e a pergunta sobre os dois aparece. Compra de verdade depende dos pacotes eu_mes/eu_ano e do direito plus_casa só no Casa na RevenueCat. (`plus`; evidência: `src/dados/regras/planos.ts#TIPOS_A_VENDA`)
- O cartão "Seu plano" no alto de Seu perfil mostra o plano, o uso da IA no mês em % (DEC-M-064) e, no Grátis, quanto já usou das tarefas que se repetem, dos hábitos e das contas que se repetem (DEC-M-052). (`plus`; evidência: `src/dados/regras/planos.ts#resumoDoPlano`)
- Presente de 14 dias (DEC-M-052, v202): quem cria a casa no app da loja, com os planos ligados, ganha 14 dias de Plus Casa com 10 pedidos à IA, uma vez por pessoa e por casa, sem cartão; as boas-vindas mostram até quando vale. Na web não abre. (`plus`; evidência: `src/dados/boasvindas.ts#abrirPresente`)
- Fim do presente: uma vez, no Hoje, até 30 dias depois, para quem ficou no Grátis: "Em 14 dias, o Plus fez isto pela casa" (contas que voltam sozinhas, vezes que a Mya ajudou, tarefas no revezamento, contas pagas com aviso, o mês livre das dívidas; só o que aconteceu, DEC-M-163), o que muda no Grátis e o caminho para o Plus. Quando a loja tem a oferta de entrada paga do Plus Casa anual (C-04), mostra "R$ X no 1º ano" para quem assina pela primeira vez, sem prazo inventado. (`plus`; evidência: `src/dados/regras/presentePlus.ts#feitoPeloPlus`)
- O que o Plus fez (DEC-M-163) é uma lista só, igual no cartão do Plus (Seu perfil, no presente, com quantos dias faltam), no aviso de 2 dias e no fim do presente: cada linha com o número à direita e os nomes embaixo ("Aluguel, Luz, Internet e mais 2"); o zero some; as vezes da Mya vêm do uso do presente guardado no aparelho. (`plus`; evidência: `src/components/eu/FeitoDoPlus.tsx#ListaDoFeito`)
- A página do Plus abre pelo que a pessoa tocou (DEC-M-163): vinda de uma prévia (PreviaPlus) ou do cartão do resultado, "Você tocou em" com a prévia de verdade (os dados dela) no alto; vinda de uma trava sem prévia, o motivo no alto e, quando há um exemplo dessa porta (o que se repete, meses anteriores, quem fez o quê, preços), ele logo abaixo. (`plus`; evidência: `src/components/eu/Planos.tsx#JanelaPlanos`)
- Os dois períodos ficam à vista, o Anual já escolhido (DEC-M-265): o valor cobrado é o maior número; no anual, quanto dá por mês (R$ 18,33) e "Economize R$ 78,90", a conta certa contra 12 meses no mensal; essas contas somem quando a loja cobra outro preço ou moeda. Quando a loja tem preço de entrada no anual, "1º ano por R$ X para quem assina pela primeira vez". O preço por dia (DEC-M-164) fica só no aviso do presente. (`plus`; evidência: `src/dados/regras/resultadoPlus.ts#economiaEmReais`)
- Combinar com a casa (DEC-M-165): com mais de um morador e sem o Plus, a linha abaixo dos preços abre uma janela com a mensagem para quem mora junto (o que o Plus faz, quanto dá por mês para cada um no anual e o link) e manda pelo WhatsApp ou outro jeito. Quem assina paga pela loja; a divisão é combinada entre eles. (`plus`; evidência: `src/dados/regras/presentePlus.ts#mensagemDaCasa`)
- +50 pedidos à Mya (Gus 10/12/2026): no Plus pago, a partir de 80% do mês, o chat da Mya e o cartão Sua Mya mostram "Mais Mya neste mês · R$ 4,90" (sem número de pedidos, DEC-M-163), que compra o pacote pedidos_50 pela loja; o servidor soma os 50 no mês pelo webhook. Só no celular e só quando a oferta tem o pacote; no presente de 14 dias e no Grátis, não aparece. (`plus`; evidência: `src/dados/regras/loja.ts#mostraMaisPedidos`)
- O Plus Só Eu de outra pessoa da casa não libera o Plus para os outros (user_plans.casa = false). (`plus`; evidência: `src/dados/regras/planos.ts#planoDe`)
- No Grátis, cada aba (Dinheiro, Casa, Compras, Pessoal) tem um cartão do resultado com os números escondidos; "Agora não" esconde por 30 dias. No Dinheiro, o acerto, para onde foi, os últimos gastos e os limites ficam no cartão. (`plus`; evidência: `src/components/eu/CartaoDoResultado.tsx#CartaoDoResultado`)
- Todo convite ao Plus mostra o que a pessoa perde no Grátis, com os dados dela (DEC-M-051): a caixa "O que fica de fora no Grátis" no fim de Finanças no Grátis (o que já saiu no mês, quem deve, os meses fechados, as idas com preço, o mês que sai da tela e a IA), sem culpa. (`plus`; evidência: `src/dados/regras/resultadoPlus.ts#perdasDoGratis`)
- Análises fechadas no Grátis (DEC-M-064): na Casa, "Quem mais fez" sai do cartão da semana (fica "Até domingo"); em Compras, saem o total do mês, "Mais barato no …" e a troca do mercado da previsão. Finanças inteira já é do Plus. (`plus.limites`; evidência: `src/dados/regras/comprasSeda.ts#numerosDoMercado`)
- Grátis, por pessoa - 30 tarefas por fazer, 60 gastos por mês, 3 contas e 3 tarefas que se repetem, 3 hábitos ativos, 1 lista além da do mercado e nenhum bolso extra; o Plus não tem limite. (`plus.limites`; evidência: `src/dados/regras/planos.ts#PLAN_LIMITS`)
- O que passa do limite não se perde - a conta e a tarefa entram só no mês ou uma vez; a frase da janela diz isso. (`plus.limites`; evidência: `src/dados/regras/planos.ts#fraseDoLimite`)
- Gráficos e análises ficam trancados no Grátis com os planos ligados, e o histórico começa alguns meses atrás. (`plus.limites`; evidência: `src/components/eu/Plus.tsx#useTravas`)

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I28` | plus → transversal | existente | PLAN_LIMITS e useTravas no app, no celular e no site (pelo login, DEC-M-090); a assinatura vem do RevenueCat (user_plans), e cada aviso da loja fica em store_events. |
| `I32` | gamificacao → plus | removida | As moedas são contadas de madrugada no banco (coin_award, cron homya-moedas) e trocadas por coin_redeem; a tela e o código do app saíram na limpeza de 04/12/2026 (Gus); o banco fica até o ok do Gus o… |

## Código (19 arquivos, 2410 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/eu/Planos.tsx` | 532 | Homya Plus: | JanelaPlanos, usePlanos, FaixaFixa |
| `src/dados/regras/planos.ts` | 295 | Planos: | PLAN_NAME, PLAN_MONEY, NOME_DO_TIPO, PLAN_PITCH, PRESENTE_DIAS, PRESENTE_LIGADO, PLAN_HIST_MESES, FRASE_HISTORICO, PLAN_LIMITS, fraseDoLimite, PLAN_IA, TABELA_… |
| `src/dados/regras/resultadoPlus.ts` | 263 | A prévia do Plus em cada aba (estratégia do Plus, Gus 05/12/2026: | PROMESSA_DO_PLUS, textoDoCartao, precoEnquadrado, diasParaFecharOMes, textoGuardados, guardadoDaCasa, quemPagouNoMes, RISCO_ZERO, semanaDaCasa, mercadoDoMes, p… |
| `src/components/eu/Plus.tsx` | 158 | As travas do Homya Plus (chartsLocked, planHistOk e planFull do PWA): | FRASE_HABITOS, SoComPlanos, BrilhoPeloPlano, useTravas, useTextoDoConvite, useJanelaPlanos, SetaMesAnterior, LinhaPlus, VazioPlus, ALTURA_DA_PREVIA, PreviaPlus |
| `src/components/eu/BemVindoPlus.tsx` | 150 | "Pronto, a casa é Plus!" (Gus 12/12/2026, prints k1 e k2 em project-files/p0-avaliacao/plus-compra, ok "ok" à… | JanelaBemVindoPlus |
| `src/components/eu/Previas.tsx` | 144 | As peças da prévia do Plus (o resultado de verdade, com os nomes e sem borrar; Gus 05/12/2026, DEC-M-036): | CORES_DA_PREVIA, PreviaNumero, PreviaBarras, PreviaDivisao, PreviaAcerto, PreviaVariacoes |
| `src/components/eu/CartaoDoResultado.tsx` | 115 | A prévia do Plus no fim de cada aba (estratégia do Plus, Gus 05/12/2026): | CartaoDoResultado |
| `src/dados/loja.ts` | 97 | A compra dentro do app (RevenueCat, sobre o StoreKit e o Play Billing). | lojaDisponivel, lojaEntrar, lojaPacotes, lojaComprar, lojaRestaurar, lojaGerenciar |
| `src/dados/regras/myaBasica.ts` | 91 | A Mya básica do Grátis (Gus, 11/12/2026, C-01 da estratégia comercial, DEC-M-080), sem tela, sem rede e sem I… | pedeOPlus, modeloDoPedido, responderBasica, textoDoAnotado, textoDoForaDoLimite |
| `src/components/eu/PreviaDaCasa.tsx` | 88 | O alto da tela do Plus (Gus, 05/12/2026: | PreviaDaCasa |
| `src/components/eu/CartaoDoPlus.tsx` | 85 | Ajustes › o cartão do Plus, no alto, para quem já tem (Gus 12/12/2026, print k3 em project-files/p0-avaliacao… | CartaoDoPlus |
| `src/dados/regras/presentePlus.ts` | 77 | O que o Plus fez pela casa durante o presente de 14 dias (pente fino comercial do Plus, Gus 13/12/2026, DEC-M… | listaCurta, revezaEntreVoces, feitoPeloPlus, FRASE_NO_GRATIS, porDia, anoNoMensal, mensagemDaCasa |
| `src/components/eu/AvisoDoPresente.tsx` | 72 | O aviso honesto antes do fim do presente (Gus 11/12/2026, C-03 da estratégia comercial, DEC-M-082, print 3): | AvisoDoPresente |
| `src/dados/regras/loja.ts` | 54 | A assinatura pelas lojas, sem tela: | PACOTE, PACOTE_EU, PACOTE_RC, PACOTE_PEDIDOS, pacoteDe, pacoteDePedidos, mostraMaisPedidos, temTeste, precoDeEntrada, precoDaLoja, nivelDaLoja |
| `src/components/eu/FeitoDoPlus.tsx` | 52 | O que o Plus fez pela casa no presente de 14 dias (pente fino comercial, Gus 13/12/2026, DEC-M-163; prints pl… | useFeitoDoPlus, ListaDoFeito |
| `src/dados/regras/assinaturas.ts` | 44 | Assinaturas achadas nos gastos (como o Rocket Money e o Mobills): | assinaturasNosGastos |
| `src/dados/bemVindoPlus.ts` | 36 | Depois de assinar, abrir o presente ou restaurar (Gus 12/12/2026: | abrirBemVindoPlus, useBemVindoPlus, ESPERA_DO_PLUS_MS, RELER_O_PLUS_MS, chegouOPlus |
| `src/app/(abas)/eu/plus.tsx` | 30 | Ajustes › Homya Plus: | Rota |
| `src/dados/loja.web.ts` | 27 | Na web não há loja (a assinatura é feita no celular e vale no site pelo login): | lojaDisponivel, lojaEntrar, lojaPacotes, lojaComprar, lojaRestaurar, lojaGerenciar |

## Testes

`__tests__/assinaturas.test.ts`, `__tests__/dupla.test.ts`, `__tests__/ficha-lojas.test.ts`, `__tests__/loja.test.ts`, `__tests__/mcp-casa.test.ts`, `__tests__/mya-basica.test.ts`, `__tests__/perfil.test.ts`, `__tests__/plus-dois-planos.test.ts`, `__tests__/presente-acabando.test.ts`, `__tests__/presente-plus.test.ts`, `__tests__/remedios.test.ts`, `__tests__/resultado-plus.test.ts`, `__tests__/uso.test.ts`. Rodar: `npx jest __tests__/assinaturas.test.ts __tests__/dupla.test.ts __tests__/ficha-lojas.test.ts __tests__/loja.test.ts __tests__/mcp-casa.test.ts __tests__/mya-basica.test.ts __tests__/perfil.test.ts __tests__/plus-dois-planos.test.ts __tests__/presente-acabando.test.ts __tests__/presente-plus.test.ts __tests__/remedios.test.ts __tests__/resultado-plus.test.ts __tests__/uso.test.ts`.

## Problemas conhecidos (13, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-003` | P0 | corrigido | Confirmado em parte · P0 condicional | IA-003 — P0 condicional — Confirmada inconsistência documental; F-003 — lojas/ficha.md anuncia ausência de SDK e Anotar, embora app.json e src/dados/anuncios.t… |
| `IA-098` | P0 | parcial | Confirmado no predicado/consumidor · P0 condicional | IA-098 — P0 se assinatura ativa; extensão IA-004 — regras/loja.ts 25–26 verifica existência de oferta introdutória, não elegibilidade do usuário nem duração; P… |
| `F-004` | P1 | corrigido | Confirmado na configuração · Android | Android com o ID de exemplo do AdMob na configuração |
| `F-007` | P1 | corrigido | Confirmado em parte · P1 | Textos do Plus prometem o que o app não faz (aviso 2 dias antes; cancelar no site) |
| `F-008` | P1 | corrigido | Confirmado no plano efetivo · decisão de produto | Na web todo mundo é Plus de graça; precisa de decisão para o lançamento |
| `IA-004` | P1 | parcial | Confirmado em parte · P1 | IA-004 — P1 — Confirmado texto; F-007 — src/dados/regras/planos.ts promete aviso 2 dias antes, cancelamento web, trial universal; validar elegibilidade real de… |
| `IA-007` | P1 | corrigido | Limitado ao código · P1 | IA-007 — P1 (P0 se não conforme) — Novo: privacidade dos SDKs / publicidade — src/components/AnuncioNativo.tsx usa requestNonPersonalizedAdsOnly e keywords; re… |
| `IA-008` | P1 | aberto | Pendente | IA-008 — P1 — Novo: mensagem de compra pode ser falsa em erro ambíguo — src/dados/loja.ts captura erro não cancelado com 'Nada foi cobrado'; falha de rede após… |
| `IA-099` | P1 | aberto | Confirmado no consumidor · P1 | IA-099 — P1 — Planos.tsx 97,114–122 usa priceString da loja no total mas PLAN_MONEY fixo no equivalente anual e desconto; pode misturar preços e moeda. Calcula… |
| `IA-100` | P1 | corrigido | Confirmado no consumidor · P1 condicional | IA-100 — P1 se recurso ativo — Plus.tsx 116 onPress={() => {}} no CTA de vídeo; existe hook useVideoPremiado em admob.ts, não conectado nesse componente. Ocult… |
| `IA-101` | P1 | aberto | Risco condicional · P1 | IA-101 — P1 investigação — Planos.tsx 50–57 e 68–79 reconsulta perfil imediatamente e 4s depois, fecha e diz Plus ativo baseado no entitlement SDK, enquanto pl… |
| `IA-106` | P2 | aberto | Confirmado no plano efetivo · decisão de produto | IA-106 — P2 hipótese comercial — planos.ts 16–19,24–32,48–63 trava meses anteriores e limita 3 hábitos, 3 recorrências, 60 gastos. planoNoAparelho 122–124 web … |
| `F-038` | P3 | corrigido | Confirmado estático | Comentário de `anuncios.ts` diz que o SDK não entrou (entrou) |

## Oportunidades de evolução (21)

Estados: em análise 16, rejeitada 4, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [plus.yaml](../../evolution/oportunidades/plus.yaml).

- `EVO-04BGAMIFIC-002` [em análise] - Apple https://developer.apple.com/app-store/review/guidelines/ : 3.1.1 odds de itens virtuais aleatórios…
- `EVO-05BUXDESIG-015` [em análise] Lote 5C: retenção, onboarding, posicionamento, comportamento, métricas e monetização (Plus, paywalls, preço,…
- `EVO-CDESIGNSYST-003` [em análise] 1. Acrescentar a `Barra` um `sentido` (meta ou limite) e um teste de cor (F-005).
- `EVO-CFINALREPOR-002` [em análise] 4. Mostrar no Grátis o valor do mês antes de pedir o Plus (Análises do mês abertas).
- `EVO-CUSERJOURNE-005` [em análise] Grátis
- `EVO-F-004` [rejeitada; P1] Resolver F-004: Android com o ID de exemplo do AdMob na configuração
- `EVO-F-007` [em análise; P1] Resolver F-007: Textos do Plus prometem o que o app não faz (aviso 2 dias antes; cancelar no site)
- `EVO-F-008` [em análise; P1] Resolver F-008: Na web todo mundo é Plus de graça; precisa de decisão para o lançamento
- `EVO-F-038` [rejeitada; P3] Resolver F-038: Comentário de `anuncios.ts` diz que o SDK não entrou (entrou)
- `EVO-IA-003` [em análise; P0] Resolver IA-003: lojas/ficha.md anuncia ausência de SDK e Anotar, embora app.json e src/dados/anuncios.ts incluam AdMob e…
- `EVO-IA-004` [em análise; P1] Resolver IA-004: src/dados/regras/planos.ts promete aviso 2 dias antes, cancelamento web, trial universal; validar elegibilidade real de…
- `EVO-IA-007` [rejeitada; P1] Resolver IA-007: src/components/AnuncioNativo.tsx usa requestNonPersonalizedAdsOnly e keywords; regras/anuncios.ts inclui…
- … +9 (veja o arquivo)

## Decisões do proprietário (19)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-017` Gus, 01/11/2026: Anúncios do Grátis (Gus 01/11): um anúncio nativo de uma linha e altura fixa no alto de toda seção e página, logo abaixo do título (main:CLAUDE.md#L70)
- `DEC-021` Gus, 01/11/2026: Vídeo premiado (Gus 01/11): a surpresa do dia (Seu perfil › Bordas) enche com o uso só no Plus; no Grátis, só com vídeos (main:CLAUDE.md#L83)
- `DEC-055` Gus, 25/10/2026: Acompanhamento e Plus (Gus 25/10): tudo o que se faz é livre. (main:CLAUDE.md#L170)
- `DEC-M-028` Gus, 04/12/2026, 05/12/2026: A versão 1.0 das lojas sai grátis, sem compras dentro do app (flags.planos desligado) e com a IA só para quem tem a flag de testes. O Plus, a cota de pedidos da IA, o RevenueCat e a função que confirma a compra entram numa atualização depo… (thread "Preparar o Homya para as lojas" (projeto Homya), cartão "Como o Homya entra nas lojas na primeira versão?", opção "Grátis agora, Plus numa atualização"; mudança pedida pelo Gus na mesma thread em 05/12/2026)
- `DEC-M-036` Gus, 05/12/2026: O Plus é da casa: uma assinatura libera o Plus para todos que dividem a casa com quem assinou (private.plus_de, v197). Preço R$ 19,90 por mês ou R$ 179,90 por ano, até 6 moradores, com 500 pedidos de IA por mês somados pela casa (no Grátis… (thread "Levar a tela do Plus para a Seda" (projeto Homya), mensagens do Gus das 07:36Z, 07:49Z ("um plano ativo libera plus pra casa toda", "não precisa borrar nada") e 08:02Z, e o cartão "R$ 19,90, 500 pedidos da casa")
- `DEC-M-041` Gus, 06/12/2026: Lote 1 da varredura de UX e do Plus: as travas do Plus (PreviaPlus) não borram nem mostram o diamante; mostram o começo da análise de verdade, apagado, com a faixa "No Homya Plus" e o botão "Experimentar 7 dias grátis", o mesmo dos cartões… (thread "Melhorar a experiência e vender o Plus" (projeto Homya), prints em project-files/ux-plus/v1 e "ok pode seguir com o lote 1" às 13:33Z)
- `DEC-M-043` Gus, 06/12/2026: Finanças inteira é do Homya Plus: no Grátis a aba mostra a prévia do módulo todo (o que falta pagar, para onde foi, quem deve para quem, o mercado contra o combinado, o que sobra), com os dados da casa quando há e exemplo quando não há, e … (thread "Melhorar a experiência e vender o Plus" (projeto Homya), mensagens das 13:43Z ("ainda prefiro que o dinheiro seja todo bloqueado"), 13:56Z ("é isso mesmo") e cartão das 13:58Z ("Todas, de A a F"); prints em project-files/ux-plus/v2)
- `DEC-M-051` Gus, 06/12/2026: A tela do Plus e o fim de Finanças no Grátis mostram a caixa "O que fica de fora no Grátis", com até 3 perdas tiradas dos dados da pessoa (o que já saiu no mês sem ver para onde foi, quem deve na casa, os meses anotados que ficam fechados,… (thread "Fazer a IA do Homya mexer no app todo" (projeto Homya), mensagem do Gus às 20:02Z ("sempre que for sugerir no app o plus, mostre o que o usuario pode estar perdendo"), repassada a esta thread; prints em project-files/ux-plus/v4; ok em "Melhorar a experiência e vender o Plus" às 20:56Z ("aprovado, pode seguir com o restante tambem"))
- `DEC-M-052` Gus, 06/12/2026: O Homya Plus passa a ter dois planos, pensados no custo da IA: Plus Casa a R$ 24,90 por mês ou R$ 219,90 por ano, com 300 pedidos à IA por mês para a casa, e Plus Só Eu a R$ 14,90 por mês ou R$ 129,90 por ano, com 100 pedidos só da pessoa.… (thread "Repensar o Homya Plus para vender mais" (projeto Homya), mensagem do Gus às 20:28Z ("os planos novos eu aprovo", "reavalie o valor mensal dos planos pensando no uso da IA"), cartão dos preços às 20:32Z ("Sim, como proposto") e ok dos prints às 21:35Z ("otimo"); plano em https://claude.ai/artifact/CwUsFtH2GMnk1yLjhdgZyw)
- `DEC-M-064` Gus, 10/12/2026: A tela do Plus vira a página principal do Plus, e todo convite leva a ela: abre com o resultado, mostra um exemplo real para cada recurso (nunca mais de um), a tabela Grátis ou Plus em linguagem de leigo, sem número de pedidos, e os preços… (thread da estratégia (projeto Homya), "ficou bom" às 02:34Z (tela de comparação), "ok" às 04:00Z (botão flutuante e a contagem do dia); thread das métricas às 02:50Z (toda análise só no Plus))
- `DEC-M-082` Gus, 11/12/2026: Aviso honesto antes do fim do presente (C-03): nos 2 últimos dias do presente de 14 dias, o Hoje mostra a data em que volta ao Grátis, que nada é cobrado e o que para, com "Escolher um plano" e "Deixar acabar" (fecha até o fim). Só para qu… (thread "Definir a estratégia comercial do Plus" (projeto Homya), cartão "Aprovar tudo (C-01 a C-08)" do Gus às 00:43Z, sobre o doc "Homya Plus: estratégia comercial" e os prints em project-files/estrategia-comercial/v1)
- `DEC-M-090` Gus, 12/12/2026: O site (homya.app) valida o Plus pelo login, como o celular: vale o plano gravado no cadastro, e quem quer assinar no site é levado ao app do celular. A ficha das lojas passa a dizer o que o app faz: Plus Casa R$ 24,90 por mês ou R$ 219,90… (thread "Resumir o roteiro P0 a P3 da avaliação" (projeto Homya), mensagem do Gus às 10:00Z ("pode fazer uma thread pra resolver todo o P0, exceto a parte de esconder o Pessoal"); avaliação em https://claude.ai/artifact/LToCBFd2on1LAU7b92XBvE; planos e preços mantidos pelo Gus às 09:32Z)
- `DEC-M-096` Gus, 12/12/2026: Os testadores ficam com o Plus só durante o teste da Play: as 43 contas que ganharam Plus Casa até 31/03/2027 passam a ter o Plus até o fim de 31/12/2026 (horário de Brasília). As contas vitalícias (a de revisão das lojas e as marcadas pel… (thread "Resolver os P1 da avaliação" (projeto Homya): mensagem do Gus às 10:03Z ("testadores terão apenas durante o período de teste da play") e cartão "Até quando os testadores ficam com o Plus?", opção "Até 31/12/2026", às 10:05Z; SQL v214 colado por ele às 10:09Z)
- `DEC-M-163` Gus, 13/12/2026: Pente fino comercial do Plus com vieses verdadeiros: a página do Plus abre pelo que a pessoa tocou (a prévia de verdade ou o exemplo da porta); o que o Plus fez pela casa no presente (contas que voltam sozinhas, vezes que a Mya ajudou, tar… (thread "Vender mais o Plus com vieses" (projeto Homya): cartão "Aprovar as 7 propostas para vender o Plus?", opção "Todas como estão" às 11:25Z; prints em project-files/plus-vieses/v1)
- `DEC-M-164` Gus, 13/12/2026: O preço por dia ("Dá R$ 0,60 por dia para a casa toda") e o anual com o mesmo ano no mensal riscado aparecem só no cartão de cada plano e no aviso de 2 dias do presente; o resto do app segue com um jeito só (por mês e por pessoa). (thread "Vender mais o Plus com vieses" (projeto Homya): cartão das 11:25Z, opção "Todas como estão" (com a alternativa "Todas, menos o preço por dia" recusada))
- `DEC-M-165` Gus, 13/12/2026: Combinar com a casa: com mais de um morador e sem o Plus, a página do Plus oferece mandar a quem mora junto uma mensagem com quanto dá por mês para cada um no anual (e o presente, se livre), pelo WhatsApp ou outro jeito. Quem assina paga p… (thread "Vender mais o Plus com vieses" (projeto Homya): cartão das 11:25Z, opção "Todas como estão"; print p2-combinar-com-a-casa)
- `DEC-M-253` Gus, 30/12/2026: O Homya vende um plano só, o Plus da casa (R$ 24,90 por mês ou R$ 219,90 por ano). O Plus Só Eu sai da venda, sem mudar preço; quem já tiver um continua com ele. A tela do Plus só promete o que o app da casa tem: no alto, o limite de cada … (thread "Publicar o Homya nas lojas" (projeto Homya), 21:45Z: prompt de continuidade enviado pelo Marcel ("Plano: Grátis (com Finanças básica) e Plus por casa (R$ 24,90/mês ou R$ 219,90/ano, cota de pedidos da Mya). Não quero mudar preço"; a ficha e o questionário "ainda citam aba Pessoal, hábitos e saúde e o Plus Só Eu"))
- `DEC-M-263` Marcel, 31/12/2026: O presente automático de 14 dias do Plus fica desligado (suspende a parte do presente das DEC-M-052, DEC-M-064, DEC-M-082 e DEC-M-163). O Plus vem só da loja ou do painel do admin. O app, os termos e a ficha das lojas deixam de oferecer os… (thread "Dar o Plus pelo painel de administração" (projeto Homya), 31/12/2026: "Quero tirar o plus de todos os usuários e dar através o meu painel de adm" e "Desligar o presente", no cartão de decisão)
- `DEC-M-265` Marcel, 31/12/2026: A tela do Plus é refeita para vender pelo que se perde e se ganha (revê a ordem e o alto das DEC-M-064, DEC-M-117, DEC-M-164 e DEC-M-165): cenas coloridas como os prints das lojas, cada uma com uma dor da casa e a função do Plus que resolv… (thread "Redesenhar a tela de vendas do Plus" (projeto Homya), 31/12/2026: "quero que ela venda, seja apelativa dentro da ética, mas o design precisa ser fenomenal pra mostrar o que o usuario esta perdendo e o que ele pode ganhar com o plus"; sobre a 1ª versão (a casa que acende): "eu queria algo mais marketing visual, igual as telas das lojas" e "mostre bem que resolverá as maiores dores dos usuarios com as funçoes do plus"; aprovada às 19:46 (São Paulo), depois dos prints da versão em cenas: "prints ok")
