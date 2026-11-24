# Compras (`compras`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: compras, compra, lista, mercado, supermercado, carrinho, item, produto, preço, preços, nota fiscal, nfc-e, qr, cupom, código de barras, ean, verba, finalizar, histórico, em casa, despensa, outras listas, farmácia. Consulta rápida: `npm run context -- compras`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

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

## Código (32 arquivos, 6092 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/compras.ts` | 1211 | Compras, sem tela e sem rede (testado em __tests__/compras.test.ts). | SECOES, secaoDe, emojiDe, porSecao, posicaoDaSecao, ultimosPrecos, previsao, totalCarrinho, periodo, sobraDaVerba, fraseVerba, jaNaLista, nomeDoFrequente, soRe… |
| `src/dados/compras.ts` | 503 | As gravações de Compras, como no PWA (addShop, toggleShop, savePrice, deleteShop e finalizePurchase em js/sho… | useCompras |
| `src/app/(abas)/compras.tsx` | 407 | Compras: | Compras |
| `src/app/(abas)/mercado.tsx` | 356 | Modo mercado: | Mercado |
| `src/components/compras/Outras.tsx` | 335 | Outras listas, fora do mercado (como no PWA, shop-outras.js): | ListaOutra, JanelaNovaLista |
| `src/components/compras/Mercado.tsx` | 295 | O mercado da casa (SHEETS.market, budget, tripbud e aisleord do PWA), numa janela com páginas: | JanelaMercado |
| `src/components/compras/NotaFiscal.tsx` | 275 | Nota fiscal pelo QR (SHEETS.nfce do PWA): | JanelaNota |
| `src/app/(abas)/historico.tsx` | 274 | Histórico (Compras › Histórico e preços): | Historico |
| `src/components/compras/Registrar.tsx` | 268 | Registrar compra (Gus 01/11): | JanelaRegistrar |
| `src/components/compras/Item.tsx` | 232 | O item da lista (SHEETS.shopedit do PWA): | JanelaItem |
| `src/components/compras/UmaCompra.tsx` | 226 | Uma compra do Histórico (SHEETS.purchase do PWA): | PaginaCompra |
| `src/components/compras/Preco.tsx` | 194 | O preço no mercado (SHEETS.price do PWA): | JanelaPreco |
| `src/dados/idas.ts` | 169 | Corrigir uma compra do Histórico e registrar pela nota fiscal, como no PWA (js/shop-history.js e js/shop-comp… | useIdas |
| `src/components/compras/EmCasa.tsx` | 154 | Em casa (o estoque, viewShopBank do PWA): | JanelaEmCasa |
| `src/components/compras/CameraLeitora.web.tsx` | 137 | A câmera que lê o QR da nota e o código de barras, na web (como o leitor do PWA, que lia bem no iPhone). | CameraLeitora |
| `src/components/compras/pecas.tsx` | 134 | Peças das janelas de Compras: | Rotulo, Erro, Quantidade, CampoDinheiro, valorEscrito, Pacotes |
| `src/components/compras/CodigoDeBarras.tsx` | 125 | Adicionar pelo código de barras (como no PWA, shop-mercado.js): | JanelaCodigo |
| `src/dados/regras/medidas.ts` | 113 | Medidas das compras (js/precos.js e js/shop.js do PWA), sem tela: | DIM_NOME, lerMedida, paraComparar, fmtQ, comEmbalagens, juntarQtd |
| `src/components/compras/CampoAnotar.tsx` | 112 | O campo "Anotar item" de Compras: | CampoAnotar |
| `src/components/compras/Produto.tsx` | 108 | A página de um produto (priceDetail do PWA; Gus, 25/10: | PaginaProduto |
| `src/components/IconeProduto.tsx` | 104 | O ícone de um item de compra (no lugar do emoji, Gus 21/10): | iconeDoProduto, iconeDaSecao, IconeProduto |
| `src/dados/mercado.ts` | 99 | As gravações do mercado da casa, como no PWA (saveBudget, saveMarketDay, saveMarketRepeat e aisleOrdSave em j… | useMercado, mudarLimiteIda, useLimiteIda |
| `src/components/compras/NotaNaPagina.tsx` | 65 | A página da nota aberta no app, escondida, como no Safari (Gus 12/11: | NotaNaPagina |
| `src/components/compras/MercadoDaCasa.tsx` | 57 | Compras › Mercado da casa (curadoria de espaço, Gus 01/11: | PaginaMercadoDaCasa |
| `src/app/(abas)/compras/compra/[id].tsx` | 32 | A página de uma compra do Histórico (Gus, 25/10: |  |
| `src/app/(abas)/compras/produto/[k].tsx` | 31 | A página de um produto e do preço dele (Compras › Histórico › Preços), pela chave do produto |  |
| `src/app/(abas)/compras/lista/[k].tsx` | 30 | A página de uma outra lista (Farmácia, Pet, Decoração…), pelo nome dela: |  |
| `src/lib/leitorDeCodigos.web.ts` | 21 | Na web, o expo-camera lê o QR da nota e o código de barras pelo BarcodeDetector do navegador. | ENDERECO_DO_LEITOR, prepararLeitorDeCodigos |
| `src/components/compras/CameraLeitora.tsx` | 10 | A câmera que lê o QR da nota e o código de barras. | CameraLeitora |
| `src/components/compras/NotaNaPagina.web.tsx` | 7 | Na web o navegador não deixa o Homya abrir a página da Sefaz por dentro: | NotaNaPagina |
| `src/app/(abas)/compras/mercado-da-casa.tsx` | 5 | Compras › Mercado da casa (a página está em src/components/compras/MercadoDaCasa.tsx) |  |
| `src/lib/leitorDeCodigos.ts` | 3 | No celular a câmera do sistema lê o QR e o código de barras: | prepararLeitorDeCodigos |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `expenses` (exclui, insere), `goals` (altera), `households` (altera), `purchases` (altera, exclui), `shop_aisles` (insere), `shop_eans` (insere), `shop_others` (altera, exclui, insere), `shopping_items` (altera, exclui, insere), `shopping_templates` (altera, exclui, insere), `store_prices` (exclui, insere).

Funções do banco: `delete_purchase_item`, `ean_nome`, `finish_purchase`, `merge_item_titles`, `save_purchase_item`, `set_purchase_discount`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/compras-registrar.test.ts`, `__tests__/compras.test.ts`, `__tests__/dieta-compra.test.ts`, `__tests__/item-compras.test.tsx`, `__tests__/ligacoes.test.tsx`, `__tests__/mascaras.test.ts`, `__tests__/precos-perguntar.test.ts`. Rodar: `npx jest __tests__/compras-registrar.test.ts __tests__/compras.test.ts __tests__/dieta-compra.test.ts __tests__/item-compras.test.tsx __tests__/ligacoes.test.tsx __tests__/mascaras.test.ts __tests__/precos-perguntar.test.ts`.

## Problemas conhecidos (12, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-001` | P0 | corrigido | Reproduzido em componente · P0 | Abrir um item das Compras sem preço por mercado quebra a tela (em produção desde 02/11) |
| `IA-001` | P0 | corrigido | Reproduzido em componente · P0 | IA-001 — P0 — Confirmado no código; F-001 — src/components/compras/Item.tsx: grupo renderiza quando lojas.length OU dados.idas.length e acessa lojas[0].suf. Te… |
| `F-005` | P1 | aberto | Pendente | Barra que passa de 100% fica verde (verba estourada parece "tudo certo") |
| `IA-010` | P1 | aberto | Pendente | IA-010 P1, risco de produto comprovado no desenho: mercado.tsx 232–290 avisa preço ausente fora do total e permite finalizar; compras.ts 130–161 persiste soma … |
| `IA-014` | P1 | aberto | Pendente | IA-014 P1 hipótese de precisão: regras/compras.ts 672–683 compara totais com fallback de preço geral e sem usar quantidade nessa função; compras.tsx 140–142 el… |
| `IA-016` | P1 | aberto | Pendente | IA-016 — P1 — idas.ts 136–148: registrarNota retira todos checked, mesmo não correspondendo a nota; UI avisa e undo devolve apenas carrinho. Comportamento inte… |
| `IA-017` | P1 | aberto | Pendente | IA-017 — P1 — idas.ts 117–146 não recebe bolso; compra manual compras.ts 132–186 aceita. NotaFiscal.tsx 128–144 só encaminha nota, lida e loja. Risco de classi… |
| `IA-018` | P1 | aberto | Pendente | IA-018 — P1 — regras/compras.ts 92–116: último preço contém qtd mas previsao soma preco sem ajustar. Registrar.tsx 55–81 preenche preço histórico sem ajustar q… |
| `IA-019` | P1 | aberto | Reproduzido na regra · P1 | IA-019 — P1 — compras.ts 270–328/331–343 e regras/compras.ts 1140–1151: outra lista cria expense sem referência ao item; ao desmarcar procura primeiro gasto co… |
| `IA-022` | P1 | aberto | Reproduzido com nota sintética · P1 investigação | IA-022 — P1 investigação — NotaFiscal.tsx 153 usa pagoNaNota (regras/compras.ts 736 prioriza paid); idas.ts 130–134 persiste soma itens menos desconto. Se valo… |
| `IA-083` | P1 | aberto | Confirmado em parte · P1 | IA-083 — P1 — compras.ts 130–158 e 166–186 finish_purchase seguido de patch bolso em operação separada; idas.ts 119–148 nota+desconto+remoção carrinho em opera… |
| `F-030` | P3 | aberto | Pendente | Rodapé translúcido do Mercado sobre a lista |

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

## Decisões do proprietário (4)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-056` Gus, 25/10/2026: o gráfico ou a seção de verdade dentro de `PreviaPlus`, borrada com o convite por cima (Gus 25/10); `LinhaPlus` só para os meses de antes (`histDesde`, `FRASE_HISTORICO`). (main:CLAUDE.md#L171)
- `DEC-063` Gus, 02/11/2026: O que se repete (Gus, 02/11): no Grátis, até 3 contas e 3 tarefas se repetem sozinhas, 3 hábitos ativos e 1 lista além da do mercado. (main:LEIA-ME.md#L57)
- `DEC-077` Gus, 01/11/2026: O Plus no navegador fica escondido e liberado para todos (Gus, 01/11): sem compra pelo site, o homya.app serve de teste do Plus (main:LEIA-ME.md#L558)
- `DEC-M-002` Gus, 24/11/2026: Compartilhar preços das notas (F-022): o app pergunta uma vez, na primeira nota fiscal, se a pessoa quer compartilhar os preços (anônimos, só aparecem com 2 casas ou mais), em vez de vir ligado sem perguntar. Tela nova: prints antes, aplic… (PR)
