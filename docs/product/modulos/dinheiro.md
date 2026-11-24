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

## Funcionalidades (20)

Catálogo: [dinheiro.yaml](../catalogos/funcionalidades/dinheiro.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `dinheiro` | Dinheiro | aba Dinheiro (/dinheiro) | implementada | todos |
| · `dinheiro.analises` | Análises | Dinheiro › Análises (/analises) | implementada | Gráficos e meses anteriores no Plus (useTravas().graficos, PreviaPlus) |
| · `dinheiro.assinaturas` | Assinaturas nos gastos | — | implementada | todos |
| · `dinheiro.bolsos` | Bolsos | Dinheiro › filtro de bolsos; Dinheiro › Bolsos (/dinheiro/bolsos) | implementada | Grátis: Pessoal e Casa; Plus: bolsos criados |
| · `dinheiro.conferir` | Conferir com o banco | — | implementada | todos |
| · `dinheiro.contas` | Contas a pagar | Dinheiro › lista de contas; /conta/[id] | implementada | Grátis: até 3 contas que se repetem; passado o limite, entra de uma vez |
| · · `dinheiro.contas.atrasadas` | Contas atrasadas | — | implementada | todos |
| · · `dinheiro.contas.cartao` | Fatura do cartão | — | implementada | todos |
| · · `dinheiro.contas.dividir` | Dividir conta ou gasto entre moradores | /conta/[id] › Dividir; gasto › Dividir | implementada | todos |
| · · `dinheiro.contas.pagar` | Pagar conta | Dinheiro › círculo da conta; Hoje › linha da conta | implementada | todos |
| · · `dinheiro.contas.repetir` | Repetição da conta | — | implementada | todos |
| · `dinheiro.cotacoes` | Dólar e euro | — | implementada | todos |
| · `dinheiro.gastos` | Gastos do dia a dia | + › Gasto; Dinheiro › Gastos (/dinheiro/gastos); /dinheiro/categoria/[k] | implementada | Grátis: 60 gastos por mês |
| · `dinheiro.guardar` | Guardar e quitar (objetivos de dinheiro) | Dinheiro › Plano › Guardar e quitar; /dinheiro/objetivo/[id] | implementada | todos |
| · `dinheiro.mercado` | Mercado no mês (verba e previsão) | — | implementada | todos |
| · `dinheiro.montarmes` | Montar o seu mês | — | implementada | todos |
| · `dinheiro.plano` | Plano do mês | Dinheiro › Plano (/plano) | implementada | todos |
| · `dinheiro.renda` | Renda e entradas extras | — | implementada | todos |
| · `dinheiro.resumo` | Falta pagar e sobra do mês | — | implementada | todos |
| · `dinheiro.revisao` | Revisão do mês | — | implementada | todos |

### O que cada uma faz

- **Dinheiro** (`dinheiro`): Responde "quanto falta pagar e quanto sobra" no mês, por bolso (Pessoal, Casa, os criados, Tudo). _Também: finanças, financas, contas da casa._
- **Análises** (`dinheiro.analises`): Mês e ano por categoria, por pessoa e a evolução, só com o que já saiu (sem previsão, Gus 22/11).
- **Assinaturas nos gastos** (`dinheiro.assinaturas`): Reconhece gastos que são assinaturas (streaming, apps) para mostrar o total.
- **Bolsos** (`dinheiro.bolsos`): Cada gasto, conta, entrada e compra é de um bolso (Casa, Pessoal ou um criado, com renda e plano próprios); renomear ou excluir muda item por item. _Também: bolso, carteira, pessoal e casa._
- **Conferir com o banco** (`dinheiro.conferir`): Compara o saldo que a pessoa vê no banco com o que o Homya calcula e mostra a diferença.
- **Contas a pagar** (`dinheiro.contas`): Contas fixas, variáveis, parceladas e de cartão, com vencimento, quem paga e repetição. _Também: boleto, conta fixa, conta do mês._
- **Contas atrasadas** (`dinheiro.contas.atrasadas`): A conta vencida segue nos meses seguintes até pagar ou "Deixar no mês".
- **Fatura do cartão** (`dinheiro.contas.cartao`): Gastos no cartão somam na fatura do mês de fechamento.
- **Dividir conta ou gasto entre moradores** (`dinheiro.contas.dividir`): Divide em partes (iguais, %, valores), paga a parte de cada um, mostra quem deve a quem e o Pix para acertar. _Também: racha, dividir, acerto, quem deve._
- **Pagar conta** (`dinheiro.contas.pagar`): Paga o mês num toque (o valor de costume) ou pela janela de pagar (valor, quem pagou, dia); desfazer volta a conta para a pagar. _Também: financas.pagamento, pagamento, marcar como paga, alteração de pagamento._
- **Repetição da conta** (`dinheiro.contas.repetir`): Mensal, a cada N meses, parcelada até um mês; mudar a regra só vale daqui para a frente.
- **Dólar e euro** (`dinheiro.cotacoes`): Cotações buscadas fora do banco e guardadas no aparelho; conta em outra moeda.
- **Gastos do dia a dia** (`dinheiro.gastos`): Novo gasto (valor, categoria, dia, bolso, forma de pagar), a página de gastos com busca e o extrato do mês. _Também: despesa, gasto, novo gasto, extrato._
- **Guardar e quitar (objetivos de dinheiro)** (`dinheiro.guardar`): Objetivo de juntar ou quitar, com lançamentos, ritmo e prazo; contas ligadas contam no progresso. _Também: caixinha, juntar dinheiro, quitar dívida, objetivo._
- **Mercado no mês (verba e previsão)** (`dinheiro.mercado`): A verba do mercado vira linha do mês e a previsão do mercado entra no que falta pagar.
- **Montar o seu mês** (`dinheiro.montarmes`): Configuração em etapas (renda, contas fixas, verba do mercado) feita uma vez, gravada no fim com um Desfazer só.
- **Plano do mês** (`dinheiro.plano`): Divide a renda em partes (necessidades, desejos, guardar…) ou sem divisão, com limites por tipo de conta. _Também: orçamento, 50-30-20, limite por categoria._
- **Renda e entradas extras** (`dinheiro.renda`): A renda do mês (por pessoa ou bolso) e as entradas extras; a renda guarda o valor antigo nos meses passados.
- **Falta pagar e sobra do mês** (`dinheiro.resumo`): A capa com o que falta pagar, o que já saiu e o que sobra da renda; segue o bolso escolhido.
- **Revisão do mês** (`dinheiro.revisao`): Lembrete para revisar contas e gastos do mês que passou.

### Regras

- Pessoal, Casa e Todos não se renomeiam; renomear um bolso criado nunca some com as contas (Gus 02/11). (`dinheiro.bolsos`)
- No Grátis só Pessoal e Casa; bolso extra é do Plus. (`dinheiro.bolsos`)
- Atrasada segue até pagar; "Deixar no mês" para de seguir (v176). (`dinheiro.contas.pagar`)
- O valor de costume da conta que varia é o da última vez. (`dinheiro.contas.pagar`)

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

## Código (33 arquivos, 8743 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/dinheiro/Janelas.tsx` | 1649 | As janelas de Dinheiro: | JanelaConta, JanelaPagar, JanelaGastos, Extrato, JanelaGasto, JanelaRenda, JanelaEntrada, JanelaPix, JanelaCarroFeito |
| `src/dados/dinheiro.ts` | 908 | As gravações de Dinheiro: | paraDinheiro, useDadosDinheiro, CONTA_MAX, GASTO_MAX, repeteDe, extrasDaConta, useDinheiro |
| `src/app/(abas)/dinheiro.tsx` | 695 | Dinheiro: | Dinheiro |
| `src/dados/regras/dinheiro.ts` | 633 | Dinheiro, sem tela e sem rede (testado em __tests__/dinheiro.test.ts). | BOLSO_CASA, BOLSO_PESSOAL, bolsoDe, nomeDoBolso, bolsoParaGravar, bolsosDe, nomeDoBolsoNovo, marcaDoBolso, idasDaVista, semBolsosCriados, bolsoSugerido, dadosD… |
| `src/components/dinheiro/Dividir.tsx` | 581 | A conta dividida entre moradores (rateio do homya.app, js/bills.js): | CodigoParaPagar, divisaoDoForm, ajustarDivisao, divisaoParaGravar, PaginaDividir, PagarDividida, PaginaDividirGasto |
| `src/components/dinheiro/Guardar.tsx` | 507 | Guardar e quitar, em Dinheiro (caixinhasHtml em js/bills.js e a janela do objetivo em js/goals.js do PWA): | useGuardar, GrupoGuardar, JanelaObjetivo, Lancamentos, SemLancamentos, JanelaLancar, JanelaEditarObjetivo, FormObjetivo |
| `src/app/(abas)/plano.tsx` | 351 | Plano do mês (Dinheiro › Plano, js/plano.js do PWA): | Plano |
| `src/app/(abas)/analises.tsx` | 307 | Análises (Dinheiro › Análises): | Analises |
| `src/components/dinheiro/Plano.tsx` | 275 | As janelas do Plano do mês (js/plano.js do PWA): | usePlanoAtivo, PlanoDoBolso, nomeNoPlano, JanelaDivisao, JanelaParte, JanelaLimite |
| `src/components/dinheiro/MontarMes.tsx` | 259 | "Montar o seu mês" (Gus, 31/10): | MontarMes |
| `src/app/(abas)/conta/[id].tsx` | 229 | Uma conta, página dedicada (Gus, 25/10; Mobills e Organizze), em /conta/[id]?mes=AAAA-MM-01 (abre por Dinheir… |  |
| `src/components/dinheiro/Bolso.tsx` | 218 | De qual bolso é o gasto, a conta ou a entrada (v172): | useMeusBolsos, EscolhaBolso, notaDoBolso, useFiltroDeBolso, GrupoBolso, JanelaNovoBolso, JanelaRendaDoBolso |
| `src/app/(abas)/dinheiro/objetivo/[id].tsx` | 182 | Um objetivo de juntar dinheiro ou de quitar dívida, página dedicada (Gus, 25/10; YNAB e Mobills): |  |
| `src/components/dinheiro/Sobra.tsx` | 167 | A sobra do mês aberta: | JanelaSobra |
| `src/app/(abas)/dinheiro/bolsos.tsx` | 147 | Bolsos (Dinheiro › Bolsos, Gus 02/11): | PaginaBolsos |
| `src/app/(abas)/dinheiro/gastos.tsx` | 146 | Gastos do mês, página dedicada (Gus, 25/10; Mobills e YNAB): | PaginaGastos |
| `src/dados/regras/plano.ts` | 146 | O Plano do mês (js/plano.js do PWA), sem tela e sem rede (testado em __tests__/plano-pwa.test.ts): | semPlano, PARTES, DIVISOES, PADRAO, TIPOS_CONTA, tipoDaConta, divisaoOk, divisaoTxt, configDoPlano, parteDoTipo, limitesDoPlano, planoDoMes, fraseDoPlano, limi… |
| `src/dados/regras/analises.ts` | 139 | Análises de Dinheiro, sem tela (js/bills.js do PWA: | porcentagens, fatias, mesmoDiaAntes, saiuAte, analiseDoMes, porPessoa, anoDinheiro |
| `src/dados/regras/guardar.ts` | 130 | Guardar e quitar, sem tela (js/goals.js e caixinhasHtml em js/bills.js do PWA): | ehGuardar, guardarDaVista, quemPoe, podeLancar, historico, progresso, ritmo, prazos, guardarPorMes, pagamentosQueContam |
| `src/app/(abas)/dinheiro/categoria/[k].tsx` | 122 | Uma categoria dos gastos, página dedicada (Gus, 25/10): |  |
| `src/components/dinheiro/Paginas.tsx` | 118 | Peças das páginas dedicadas de Dinheiro (Gus, 25/10): | Maiuscula, mesCurto, MESES_DOS_GASTOS, CapaNumero, MesDaPagina, useDesdeDosGastos, EvolucaoDosGastos, CampoBusca |
| `src/dados/regras/paginasDinheiro.ts` | 110 | As páginas dedicadas de Dinheiro (Gus, 25/10), sem tela e sem rede (testado em __tests__/paginas-dinheiro.tes… | MESES_LIVRES, historicoDaConta, anoDaConta, saiuDoMes, linhasDaCategoria, diasContados, evolucaoDosGastos, saldoPorMes, quandoChega |
| `src/dados/cotacao.ts` | 107 | Dólar e euro em real (js/moedas.js do PWA): | juntarCotacao, useCotacao, PAINEL, lerPainel, usePainelCotacoes |
| `src/components/dinheiro/Banco.tsx` | 100 | Conferir com o banco (Gus 10/11): | JanelaBanco |
| `src/dados/bolsos.ts` | 98 | Os bolsos que a pessoa criou (pockets, v174, Gus 02/11): | useBolsos |
| `src/dados/regras/montarMes.ts` | 85 | "Montar o seu mês" (Gus, 31/10): | CONTAS_FIXAS, ETAPAS_DO_MES, contaDaFicha, lerReais, erroDaConta, formDaConta, verbaNoMes, sobraDoMes, outraEtapa |
| `src/dados/regras/dividirGasto.ts` | 73 | Dividir um gasto (bar, pizza, restaurante; gastoDiv* do PWA, js/gastos.js, como o Splitwise e o Tricount). | FORA_MAX, idCurto, divGastoDoForm, calcDivGasto, divGastoValor, divGastoParaGravar |
| `src/components/dinheiro/Cotacoes.tsx` | 64 | O painel de Cotações (fxBoxHtml do PWA), no fim das Análises: | PainelCotacoes |
| `src/components/dinheiro/iconesDosTipos.ts` | 60 | O ícone de cada tipo de gasto e de conta (Gus 25/10: | iconeDoTipo, iconeDaLinha |
| `src/components/dinheiro/Revisao.tsx` | 54 | A linha "Pedir para … ver" na janela do gasto e da conta, ou o estado do pedido (revRowHtml do PWA). | LinhaRevisao |
| `src/dados/regras/revisao.ts` | 46 | Pedir para outra pessoa ver um gasto ou uma conta (curadoria 18/10 do PWA, ideia 7, como o Monarch; money_rev… | revisaoDepois, tituloRev, estadoRev, pedidosRev |
| `src/dados/revisao.ts` | 24 | Pedir para outra pessoa ver um gasto ou uma conta: | useRevisao |
| `src/components/dinheiro/tipos.ts` | 13 | O ícone de cada tipo de conta ou gasto (o PWA usa emoji; o app novo, o traço do Lucide) e o nome sem o emoji … | iconeDoTipo, nomeDoTipo |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `bill_payments` (altera, exclui, insere), `bill_shares` (altera, exclui, insere), `bills` (altera, exclui, grava, insere), `car_items` (altera), `expenses` (altera, exclui, insere), `goal_entries` (exclui, insere), `goals` (altera, exclui, insere), `house_contribs` (exclui, insere), `households` (altera), `income_extras` (altera, exclui, insere), `incomes` (exclui, insere), `members` (altera), `pockets` (altera, exclui, insere), `purchases` (altera), `settlements` (exclui, insere).

Funções do banco: `money_review`, `set_house_fx`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/analises-real.test.ts`, `__tests__/assinaturas.test.ts`, `__tests__/bolsos.test.ts`, `__tests__/compras.test.ts`, `__tests__/cotacoes.test.ts`, `__tests__/dia-escolhido.test.ts`, `__tests__/dinheiro-gasto.test.ts`, `__tests__/dinheiro-pwa.test.ts`, `__tests__/dinheiro-sobra.test.ts`, `__tests__/dinheiro.test.ts`, `__tests__/guardar.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/montar-mes.test.ts`, `__tests__/paginas-dinheiro.test.ts`, `__tests__/plano-pwa.test.ts`, `__tests__/plano.test.ts`, `__tests__/revisao.test.ts`. Rodar: `npx jest __tests__/analises-real.test.ts __tests__/assinaturas.test.ts __tests__/bolsos.test.ts __tests__/compras.test.ts __tests__/cotacoes.test.ts __tests__/dia-escolhido.test.ts __tests__/dinheiro-gasto.test.ts __tests__/dinheiro-pwa.test.ts __tests__/dinheiro-sobra.test.ts __tests__/dinheiro.test.ts __tests__/guardar.test.ts __tests__/ligacoes.test.tsx __tests__/montar-mes.test.ts __tests__/paginas-dinheiro.test.ts __tests__/plano-pwa.test.ts __tests__/plano.test.ts __tests__/revisao.test.ts`.

## Problemas conhecidos (8, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-006` | P1 | aberto | Pendente | Números de Dinheiro mudam de uma página para outra sem dizer o filtro |
| `IA-015` | P1 | aberto | Pendente | IA-015 P1, extensão de F-006: gastos.tsx 26–53 não recebe bolso, usa vista (ou tudo) e calcula limites com 'tudo'; categoria/[k].tsx 23–47 idem; Banco.tsx 34–4… |
| `IA-064` | P1 | aberto | Pendente | IA-064 — P1, alta na regra, fluxo pendente — regras/guardar.ts 41–50 soma lançamentos manuais e pagamentos da conta vinculada sem associação para dedupe; Guard… |
| `F-014` | P2 | aberto | Bloqueado no backend | Dependente não consegue excluir o próprio gasto |
| `F-021` | P2 | aberto | Pendente | Análises inteiras borradas no Grátis: a pessoa não vê nem o próprio mês |
| `IA-021` | P2 | aberto | Pendente | IA-021 — P2 (P1 se cálculo incorreto no uso) — regras/dinheiro.ts 135–142 fixa fechamento cartão em 7 dias antes do vencimento; não localizado campo de fechame… |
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

## Decisões do proprietário (3)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-015` Gus, 02/11/2026: Bolsos (Gus 02/11): gasto, conta, entrada e compra dizem de qual bolso são (`EscolhaBolso`, no lugar do "Quem vê" em Dinheiro): (main:CLAUDE.md#L58)
- `DEC-074` Gus, 01/11/2026: objetivo cria aparece pelo nome do objetivo, com "guardar" no detalhe; "Mover para [Hoje] [Amanhã]" logo abaixo da última atrasada, já com uma (Gus 01/11); a meta (main:LEIA-ME.md#L495)
- `DEC-076` Gus, 01/11/2026: Sem plano do mês (Gus, 01/11): Plano do mês › Editar (ou a linha Divisão) tem a chave Dividir a renda. (main:LEIA-ME.md#L528)
