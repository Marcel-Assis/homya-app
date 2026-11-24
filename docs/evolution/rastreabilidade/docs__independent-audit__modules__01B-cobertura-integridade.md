# Rastro de `audit/operacao-ci-cd:docs/independent-audit/modules/01B-cobertura-integridade.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Complementa 01-compras-dieta-dinheiro.md. Inspeção estática; três… | sem proposta: cabeçalho (data/base do documento) |
| 6 | tabela | ¦ R019 compra/[id], R020 lista/[k], R021 mercado-da-casa, R022 produto/[k], R056 histórico ¦ wrappers e componentes, busca, retorno, vazio,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 7 | tabela | ¦ J019 CodigoDeBarras ¦ câmera, permissão, busca e nome manual (trechos) ¦ bloqueio iOS, desconhecido, erro, scanner repetido, offline ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 8 | tabela | ¦ J050 NotaFiscal ¦ fluxo de leitura, fallback total, idas.ts registrarNota ¦ Sefaz, QR, total discrepante, nota repetida, dois aparelhos,… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 9 | tabela | ¦ J029 EmCasa, J083 MercadoDaCasa ¦ estoques qualitativos, ações, verba, repetição, atalhos (trechos) ¦ estoque inconsistente, confirmação,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 10 | tabela | ¦ J051/J060/J058 Outras/Registrar/Preco ¦ privacidade por lista, registro total/itens, seleção de bolso, preço/medidas (trechos) ¦… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 11 | tabela | ¦ R023 conta/[id], R025 bolsos, R028 objetivo/[id] ¦ histórico, pagamentos, filtros, renomear/excluir bolso, contribuições, simulação… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 12 | tabela | ¦ J079/J080 Dividir, J022/J054/J036/J037 Janelas ¦ divisão em valor/%/igual, formulário de conta e gastos, fatura (trechos) ¦ todos fluxos… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 13 | tabela | ¦ J009 FormDieta ¦ criar/editar, etapas alvo, compra, anel e privacidade ¦ compartilhar dados, edição porção, data histórica, validações;… | EVO-01BCOBERTU-001 |
| 14 | tabela | ¦ Regras/compras, idas, compras, partes, dinheiro ¦ trechos de preço, exclusão, NF, leitura, faturas ¦ testes SQL/RLS,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 15 | paragrafo | Pendências explícitas: J042 Item (restante), J047 Mercado, J011/J024/J027/J030/J045/J046/J052/J053/J055/J056/J062/J063/J065/J073, módulo… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 19 | tabela | ¦ IA-016 ¦ P1 ¦ idas.ts 136–148: registrarNota retira todos checked, mesmo não correspondendo a nota; UI avisa e undo devolve apenas… | EVO-IA-016 |
| 20 | tabela | ¦ IA-017 ¦ P1 ¦ idas.ts 117–146 não recebe bolso; compra manual compras.ts 132–186 aceita. NotaFiscal.tsx 128–144 só encaminha nota, lida e… | EVO-IA-017 |
| 21 | tabela | ¦ IA-018 ¦ P1 ¦ regras/compras.ts 92–116: último preço contém qtd mas previsao soma preco sem ajustar. Registrar.tsx 55–81 preenche preço… | EVO-IA-018 |
| 22 | tabela | ¦ IA-019 ¦ P1 ¦ compras.ts 270–328/331–343 e regras/compras.ts 1140–1151: outra lista cria expense sem referência ao item; ao desmarcar… | EVO-IA-019 |
| 23 | tabela | ¦ IA-020 ¦ P0 condicional (gate privacidade) ¦ FormDieta.tsx 153–174: rascunho private:true, criação direta… | EVO-IA-020 |
| 24 | tabela | ¦ IA-021 ¦ P2 (P1 se cálculo incorreto no uso) ¦ regras/dinheiro.ts 135–142 fixa fechamento cartão em 7 dias antes do vencimento; não… | EVO-IA-021 |
| 25 | tabela | ¦ IA-022 ¦ P1 investigação ¦ NotaFiscal.tsx 153 usa pagoNaNota (regras/compras.ts 736 prioriza paid); idas.ts 130–134 persiste soma itens… | EVO-IA-022 |
| 27 | item | - IA-018: mapa com Frango {preco:20,qtd:'1 kg'}, lista 3 kg; previsao retorna total 20, esperado proporcional 60. | EVO-01BCOBERTU-002 |
| 28 | item | - IA-019: dois gastos mesmo usuário/título/valor/data, manual antes do automático; gastoDaCompraFeita seleciona manual, esperado auto. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 29 | item | - IA-022: nota fictícia items total 100, discount 5, paid 90: função UI mostra 90, lógica persistência 95. Esse caso é hipotético; não… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | item | - Suíte existente __tests__/compras.test.ts 375–393 cobre gasto e usuários diferentes, mas não o caso de dois lançamentos indistinguíveis… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 32 | item | - AnyList App Store: receitas, compartilhamento e geração de lista, atribuição de loja, lembrete local. Reviews selecionadas mencionam… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 33 | item | - fatsecret: fluxo Diário → refeição → selecionar alimento → editar/excluir; copiar itens/refeições para outra data (alguns fluxos Premium)… | EVO-01BCOBERTU-003 |
| 34 | item | - YNAB: arquivo bancário pode casar lançamentos manuais, transferências e pagamentos de cartão são tratados como movimento de saldo,… | EVO-01BCOBERTU-004 |
| 35 | item | - Vertex42: menu semanal, lista de receitas/companhamentos, lista filtrável e checklist de inventário/preços.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 37 | paragrafo | Importar ou começar vazio → escolher módulos (sem cadastro repetido) → registrar comida sem planejamento obrigatório → reutilizar receitas… | EVO-01BCOBERTU-005 |
| 40 | paragrafo | Matriz de testes em ambiente isolado (sem produção): 1/3 kg; nota parcial/duplicada/desconto; outra lista dois moradores/duas despesas… | sem proposta: contexto, evidência ou método (sem ação proposta) |
