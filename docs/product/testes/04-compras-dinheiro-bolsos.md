# Revisão semântica 04 — Compras, Dinheiro e Bolsos

Base de leitura: `503df0c05b26ec1ad6458adc684cd48c86bbb6b8`, 26/11/2026. Ordinais locais na ordem das declarações ou da matriz de parâmetros. Cada caso descreve as asserções da fonte, não certifica comportamento em produção. Para investigação, `npx jest --ci --runTestsByPath __tests__/<arquivo>`; finalizar com `npm run verificar` e gates de regressão/banco aplicáveis. Preservar consentimento, autoria, integridade monetária e histórico. Não acessar Sefaz, bancos, lojas ou dados reais para executar as fixtures.

## 1. compras.test.ts — regras da lista, preços, notas e integrações (44 casos)

[Fonte](../../../__tests__/compras.test.ts) · blob `394d12cb4ec722ab01d100b3fef75f4a4c50b261`.

Quando usar: lista/carrinho, unidade, preço, previsão, recorrência de compras, estoque, outras listas, nota fiscal, normalização, captura de texto e gastos vinculados. Cruzar com compras-registrar, item-compras, precos-perguntar, bolsos, dinheiro, dieta-compra, tarefas e hoje conforme contrato.

| Caso | Asserções reais |
|---|---|
| 1 | Seção pelo nome: leite frios, condensado mercearia, papel higiene, pilha outros; override da casa prevalece. |
| 2 | Ordem das seções horti/padaria/limpeza. |
| 3 | Ovo/ovos normalizados, último preço 21,9; previsão soma conhecido e informa 1/2. |
| 4 | Verba por ida: 300−120=180; semanal considera 100 da semana +50 carrinho, sobra 150; sem verba null. |
| 5 | Carrinho soma apenas marcado com preço (10,5), não marcado e sem preço excluídos. |
| 6 | Feijão aberto localizado sem acento; ovo marcado não é duplicata aberta; costuma acabar exclui também marcados. |
| 7 | Parser monetário aceita reais, vírgula decimal, pontos de milhar e 2.5; vazio null, texto inválido NaN. |
| 8 | Frase de sobra 120 ou excesso 30; verba ausente null. |
| 9 | Emojis esperados por produto/seção em cinco entradas. |
| 10 | Outras listas agrupadas por nome, normalização, retorno mensal 31/10 limitado por repeat_until; previsão da Farmácia 72,4 com 2/2 preços. |
| 11 | Produtos com preço, mínimo 20/média 21, histórico mais recente por loja/data; busca sem acento. |
| 12 | EAN com dígito válido, rejeita inválido, UPC preenchido com zero; nome por mapa ou histórico e limpeza de nome da nota. |
| 13 | Medida 2×700g, 3×1kg tratado como 3kg, texto livre; unidade de preço e total 2kg×5,38=10,76; dois pacotes de 2L a 12=24. |
| 14 | Reabre preço unitário/pacote correto; arroz 5kg e requeijão 200g usam total, frango 2kg não. |
| 15 | Último preço 10/2kg vira 5/kg; comparação +10%, mesmo, menor e ausência de preço. |
| 16 | Marcas de arroz em ordem da compra mais recente, exclui feijão. |
| 17 | Dias de compra normalizados; ritmo 10 dias, fallback de pasta 15 para 2 pessoas, pilha sem sugestão; retorno futuro/imediato e frases. |
| 18 | Mercado semanal sábado/hoje, mensal dia 5 e dia 31 ajustado para 30; repetição semanal, avulsa vencida sem próxima e formatação de data/hora. |
| 19 | Nome da verba semanal, sem verba e limite da ida com sobra 30. |
| 20 | Chave de loja depende do histórico; ordem personalizada da casa como fallback; movimentação de seção respeita limite. |
| 21 | Texto de compartilhamento por seção sem marcado; inclui convite se fornecido; reimportação ignora rodapé/link; vazio retorna vazio. |
| 22 | Normaliza preço por kg/L, compara três produtos, melhor Atacadão no cenário (inclui empate); ordena preço por loja. |
| 23 | Estoque de exemplo: falta/tem/acabando, marca presença na lista e compra posterior restaura Leite para tem. |
| 24 | QR de SP extrai chave/UF/ano/mês/CNPJ/número, rejeita URL inválida da fixture; nome/quantidade formatados, desconto reduz total para 14; ID determinístico com formato UUID. |
| 25 | Soma quantidades de unidades/embalagens iguais, sem quantidade incrementa; kg e g não são somados, texto livre não. |
| 26 | Busca por fragmentos e sem acento, exclui item na lista, vazio não sugere. |
| 27 | Sugestão de estoque prioriza Leite marcado e Café pelo intervalo; exclui Arroz recorrente e Café já listado; compra recente não sugere. |
| 28 | Óleo regular em três compras sugere 28 dias; repeat_ask false e já listado suprimem. Não testa repeat_days explicitamente apesar do título. |
| 29 | Comparação de Arroz 6→5/kg; resumo 1 caro,1 barato,1 sem valor, economia 5, pontos 13; primeira compra sem comparação. |
| 30 | Incremento/decremento altera quantidade e total proporcionalmente, inclusive meio kg e pacote; mínimo unitário/pacote e texto livre bloqueiam. |
| 31 | Frequente com uses 0 e repeat_ask false não aparece em estoque, costuma acabar nem sugestões. |
| 32 | Outubro 100 vs setembro até dia 10 => +25%; barras 40/0/140/100, média 90 conforme fixture. |
| 33 | 30 dias: cinco maiores produtos + Outros, total 105; por seção Mercearia primeiro; compra antiga excluída. |
| 34 | Série de pacote constante preserva total do pacote; tamanhos variáveis normalizam kg; direção positiva; busca por marca, loja, erro ortográfico e ausência. |
| 35 | Detegente sugere Detergente, tamanhos de Leite não juntam; par recusado omitido. |
| 36 | Extrai cômodo ao fim, mantém de cozinha no título; aliases e maiúsculas; palavra isolada e produto sem cômodo não atribuem. |
| 37 | Agrupa na ordem de cômodos quando algum conhecido; sem cômodo válido, grupo único; ID apagado vai sem cômodo. |
| 38 | Outra lista com preço gera gasto privado Saúde; sem preço null; procura gasto do titular/data corretos, arredonda 12,499 para 12,5 e localiza no desfazer. |
| 39 | Gastos de lista por mês: Farmácia outubro 15,5, setembro 20, sem comprado e outra lista excluídos. |
| 40 | Fusão de nome de produto atualiza referência prod apenas na dieta correspondente; outro alimento e hábito não afetados. |
| 41 | Texto WhatsApp vira itens com quantidades/marcados, omite cabeçalhos, duplicado, URL e rodapé; separa ponto e vírgula. |
| 42 | Mensagens distintas para formato, rede, bloqueio, motivo genérico e resposta Sefaz; parser de textos SP/MG/RJ valida itens, quantidade, total, desconto/data/EAN conforme fixture; texto aleatório null. |
| 43 | Minhas listas inclui apenas privadas do titular, conta pendentes; sem usuário vazio. |
| 44 | Campo colado extrai chave do texto, nota com item e QR sem itens ainda; explica texto sem chave, página RJ sem chave e URL alheia. |

Limites: não executa RPC, Sefaz, compartilhamento público, importação via WhatsApp API, estoque real, escrita de gastos, permissão, rollback ou idempotência concorrente. ID determinístico não garante unicidade de lançamento no banco. Caso 38 usa correspondência por atributos, não ID de vínculo estável: risco de despesas iguais no mesmo dia. Valores de ponto, média e estimativas são contratos históricos, não políticas novas. Falta de preço não equivale a zero; histórico e preço visto não são compra efetiva. Testes de nota são parsers/fixtures, não prova cobertura de UF, autenticação fiscal ou entrega de alerta à equipe. IA-009–017/022/083 e I01–05/I35/I39/I41 devem ser consultados conforme escopo. Contagem: 44 declarações de teste reais; índice estático registra 50, incluindo possíveis falsos positivos da função auxiliar local it que cria itens; confirmar parser antes de corrigir a contagem gerada.

## 2. compras-registrar.test.ts — registro parcial e preços por loja (14 casos)

[Fonte](../../../__tests__/compras-registrar.test.ts) · blob `d79047619b2c8efff56cebc242be90c53964e84b`.

Quando usar: registro de compra com total, alocação de preço, previsão por loja, preço observado e quantidade em pacotes.

| Caso | Asserções reais |
|---|---|
| 1 | Total da compra não é produto e não entra em últimos preços, produtos ou mapa por loja. |
| 2 | Soma 9,58+24,9=34,48; resto de 230 após 10 é 220, excesso limita resto a zero; editar total ou não ter total retorna null. |
| 3 | Último preço por produto e loja normalizada: Leite 4,79 de 28/10, Banana 6,49, Café 17,49. |
| 4 | Comparação requer três produtos no cenário; loja mais frequente primeiro, Feira de um produto excluída. |
| 5 | Café local 19,9 e alternativa 17,49; Leite sem melhor; sem preço local de Queijo, ambos null. |
| 6 | Previsão Atacadão 71,49, 4/5 conhecidos, 3 locais/comparados e 2 baratos; outra loja 73,28 com contadores esperados. |
| 7 | Preço visto mais novo substitui localmente o preço anterior e traz visto true; antigo não prevalece sobre compra recente; nomes/chaves normalizados. |
| 8 | Loja com três preços vistos entra mesmo sem compra registrada. |
| 9 | Ordenação de preço por loja preserva indicador visto true/false. |
| 10 | Base 500g com três pacotes vira 3×500g. |
| 11 | Lê dois pacotes de 1L. |
| 12 | Sem medida, três vira 3 un, um retorna null. |
| 13 | Duas unidades podem virar quatro. |
| 14 | 1,5kg e 1 maço não têm contador de pacotes. |

Limites: não comprova que distribuir valores preserva total em todos os casos, nem evita sobrealocação (caso 2 apenas limita restante), não testa gravação/duplicidade, preço atual de mercado ou autorização de compartilhar. Cruzar com dinheiro, bolsos e precos-perguntar. Preço observado não deve ser promovido a custo pago por dedução.

## 3. bolsos.test.ts — separação e composição financeira (9 casos)

[Fonte](../../../__tests__/bolsos.test.ts) · blob `7fd53afb80c48bfd97c2ead13f78c9c9a411a551`.

Quando usar: identificação de bolso, campos private/pocket, titularidade, total consolidado, renda e integração Compras→Dinheiro (I02/I35).

| Caso | Asserções reais |
|---|---|
| 1 | Compartilhado é Casa mesmo com pocket preenchido; privado sem pocket Pessoal; privado com nome no criado; serialização e sugestão de bolso por categoria. |
| 2 | Casa 2020, Pessoal 168, Empresa 470, Viagem 460; soma igual Tudo; novo bolso soma 200 sem alterar Empresa. |
| 3 | Empresa renda 2000 e sobra 1530; Viagem 600−460. |
| 4 | Pessoal usa renda compartilhada restante após Casa (5000−2020) e subtrai 168, sem duplicar. |
| 5 | semBolsosCriados exclui bolsos customizados; Empresa do titular não inclui gasto privado de outra pessoa. |
| 6 | Análises listam Casa/Empresa/Viagem/Pessoal e soma confere com Tudo, tolerância 2 casas. |
| 7 | Mercado Casa 300, Empresa 80, Pessoal 40, Tudo 420; soma por bolso confere. Não isola efeito de previsão de mercado apesar do título. |
| 8 | Normaliza espaços e maiúscula; rejeita vazio e Pessoal reservado; limita a 30 caracteres. Não testa Casa/Tudo explicitamente. |
| 9 | Renda configurada 3000 soma extra 2000, sobra 5000−470; sem configuração retorna renda 2000. |

Limites: não prova RLS, isolamento completo em todos os tipos, transferência entre bolsos, alteração concorrente, exclusão ou fechamento histórico. Invariantes de soma são das fixtures; não certificam todos os movimentos. IA-015/016/017/022/083 e integrações financeiras pedem testes de persistência e autorização quando mudarem.

## 4. dinheiro.test.ts — contas, saldo, dívida e integração Veículos (12 casos)

[Fonte](../../../__tests__/dinheiro.test.ts) · blob `049bca24f5c802c6f16397fd9eef0180830d7a20`.

Quando usar: valor do mês, estimativa, histórico de conta, fatura, atrasadas, saldo, divisão, moeda e manutenção veicular.

| Caso | Asserções reais |
|---|---|
| 1 | Fixo 100, variável anterior 182,4 estimada, pago 190 efetivo; sem valor e USD sem câmbio marcados nada; valor habitual 80 prevalece sobre anterior 95 até lançamento atual 92. |
| 2 | Ao alterar fixo, histórico preserva 100 até outubro, outubro 120; conta criada no mês não exige histórico anterior. |
| 3 | Cartão dia 20 com fechamento implícito dia 13: gasto de 05/10 50 entra outubro; 15/10 30 entra novembro estimado. |
| 4 | Não inventa atrasos antes de mês com atividade de pagamento e cadastro/vencimento da conta; após lançamento de outra conta inclui net setembro. |
| 5 | Atrasos carregam para meses seguintes até pago ou left_unpaid; valor apenas anotado continua atrasado; respeita meses conhecidos dentro da janela de 12 meses. |
| 6 | Renda 6500 inclui aporte 1500, contas 2450, mercado previsto 600, gasto 20, privado de outra excluído; Guardar não entra em saiu; livreHoje 311,81/11 dias, passado null; falta 450 em duas contas, estimado. |
| 7 | Mês passado considera lançamento existente, renda histórica 800 menos 100 = 700. |
| 8 | Estado vence hoje, atraso e pagador, parcela 4/10, privado pago por outra pessoa conforme fixture. |
| 9 | Pagamento num toque só para valor certo e não dividido; categorias de três títulos. |
| 10 | Divisão de 100 em três => 33,34/33,33/33,33; pagador integral recebe duas dívidas de 33,33. |
| 11 | Troca de óleo prevista em 09/09 pelo km antes da data, aparece só na projeção atual; USD 10×5,42=54,2 e EUR sem câmbio null. Não chama diretamente aPagarDoMes para comprovar integração inteira. |
| 12 | USD sem cotação permanece na lista de pagar com moeda/nada e falta numérica zero; falta total zero. |

Limites: zero no total por falta de câmbio não é ausência de obrigação. Não testa transação de pagamento, liquidação real, PIX, alteração de saldo remoto, divisão concorrente ou confiabilidade de cotação. Cálculo com fixture não prova igualdade geral de saldos. Testar dinheiro-pwa, dinheiro-gasto, plano, bolsos, hoje e carro quando contrato afetado.

## 5. dinheiro-gasto.test.ts — divisão, extrato, parser e categoria (31 casos expandidos)

[Fonte](../../../__tests__/dinheiro-gasto.test.ts) · blob `8ddcc4e65364d18ceb4c4dee6e6b3b02e51bf346`. Usa fixture `__tests__/dados/dinheiro-pwa.json` (7507ca803cf561240dfc20ca5caf004dd765f83f).

Quando usar: dividir gasto, centavos, serviço, pessoa externa, privacidade, data escrita, extrato, categorias e conciliação de totais.

| Caso | Asserções reais |
|---|---|
| 1 | Divisão igual entre três (inclui externo): 33,34/33,33/33,33, total 100. |
| 2 | Consumo 40/60 com 10% => partes 44/66, total 110, externo sem acerto doméstico (split false). |
| 3 | Dois moradores geram split true; privado exclui outro morador e mantém pagador/externo. |
| 4 | Uma pessoa ou parte em branco gera mensagem de erro. |
| 5 | Sem divisão grava 12,5 com split false e split_parts null. |
| 6 | Reconstrói formulário de consumo com taxa, externo Ana e valores 40/60 sem taxa. |
| 7 | 15/10 => 2026-10-15. |
| 8 | 5/1 => 2026-01-05. |
| 9 | 30/12 sem ano => 2025-12-30, anterior a hoje da fixture. |
| 10 | 1/2/25 => 2025-02-01. |
| 11 | 31/2 => null. |
| 12 | ontem => null. |
| 13–15 | Extrato nas visões eu/casa/tudo: entrou≈renda, quantidades de gastos e Mercado conferem, até cinco tipos somam totalSaiu; totalDoMes renda igual. Um caso por visão. |
| 16–18 | Sobra aberta eu/casa/tudo: contasGastos+mercado+carro≈saiu, partes positivas, em eu não há poe. Um caso por visão. O comentário menciona identidade com renda mas asserção não a verifica diretamente. |
| 19 | iFood => Comer fora. |
| 20 | Supermercado Extra => Mercado. |
| 21 | Mercado Livre => Compras. |
| 22 | Hotel em Paraty => Viagem. |
| 23 | Passagem de ônibus => Transporte. |
| 24 | Ração do Thor => Pet. |
| 25 | Corte de cabelo => Beleza. |
| 26 | Presente da Ana => Presentes. |
| 27 | Botijão de gás => Casa. |
| 28 | Curso de inglês => Educação. |
| 29 | Cinema => Lazer. |
| 30 | Coisa qualquer => Outros. |
| 31 | Aviso abaixo de 5 para 1,80 ou US$3, sem aviso para 180/vazio. |

Limites: divisão e reconciliação são de funções puras; não prova quitação, dívida autorizada, duplicação de evento, centavos em todos os modos ou taxa universal. Externo identificado por nome não equivale a usuário. Categorias são exemplos, não classificação universal. O índice estático registra 7, parametrizações somam 24 casos adicionais.

## 6. dinheiro-sobra.test.ts — previsão, duplicidade e conciliação manual (3 casos)

[Fonte](../../../__tests__/dinheiro-sobra.test.ts) · blob `22b53760b41cd3f86dd5b847455bc1d30457d4f1`.

Quando usar: previsão de mercado no saldo, conta repetida por bolso e diferença entre saldo informado e calculado.

| Caso | Asserções reais |
|---|---|
| 1 | Com previsão, mercado 500 (anterior); desativada, só 100 comprado e sobra 2900. |
| 2 | Nome normalizado e recorrência ativa detectam duplicidade no mesmo bolso/mês; outro título/bolso, avulsa de outro mês e encerrada não; avulsa no mês correto detectada. |
| 3 | Entrou 1342,54 e saiu 460,80 => app 881,74; saldo informado 668,66 gera diferença gasto 213,08; saldo 900 com extra 10 gera entrada 8,26; igual retorna 0. |

Limites: conciliação é aritmética de valor informado, não integração bancária, Open Finance ou lançamento automático. Detecção por nome é aviso candidato, não constraint de unicidade ou prova de conta distinta. Não testar em conta real.

## 7. dinheiro-pwa.test.ts — paridade financeira histórica (36 casos expandidos)

[Fonte](../../../__tests__/dinheiro-pwa.test.ts) · blob `661a82a8ecd0e47cc82b1cbc919786e79081cb8f`. Fixtures `__tests__/dados/dinheiro-pwa.json` (7507ca803cf561240dfc20ca5caf004dd765f83f) e `__tests__/dados/dinheiro-pwa-b.json` (d254c0290d965701cdce665accfb2accf3698a9e). Verificada a matriz de chaves nas duas: cinco meses e ano por visão.

Quando usar: qualquer cálculo financeiro que altera totais, categorias, mercado, estimativas, atrasos, acertos, renda, câmbio, aportes, veículos, divisão ou análises anuais. Não consultar PWA antigo; as fixtures congeladas são referência histórica.

Cada célula mensal é um teste de renda, sobra, saiu, mercado/previsto, contas, pago, falta, abertas, atrasadas, dívidas (exceto eu), categorias positivas arredondadas, comparação até dia quando atual e por pessoa. Cada célula Ano testa total, média, guardou, sobrou, número de sobras, meses feitos, mês mais caro, categoria puxou, sobras mensais e categorias positivas.

| Casa/visão | Jul/26 | Ago/26 | Set/26 | Out/26 | Nov/26 | Ano |
|---|---|---|---|---|---|---|
| A / Seu | 1 | 2 | 3 | 4 | 5 | 6 |
| A / Casa | 7 | 8 | 9 | 10 | 11 | 12 |
| A / Tudo | 13 | 14 | 15 | 16 | 17 | 18 |
| B / Seu | 19 | 20 | 21 | 22 | 23 | 24 |
| B / Casa | 25 | 26 | 27 | 28 | 29 | 30 |
| B / Tudo | 31 | 32 | 33 | 34 | 35 | 36 |

Limites: igualdade à fixture não comprova correção absoluta nem regras comerciais atuais; filtros positivos não testam todas as categorias negativas, e dívidas da visão Seu são substituídas por lista vazia na asserção. Sem dados reais, RLS ou operações persistidas. O índice estático conta 1 declaração direta de test; as seis combinações externas expandem essa declaração e as 30 mensais. Não editar fixture para obter aprovação sem decisão documentada.

## 8. paginas-dinheiro.test.ts — históricos e análises financeiras (12 casos expandidos)

[Fonte](../../../__tests__/paginas-dinheiro.test.ts) · blob `f4e9bab306093f90131376b319466547bd7485d4`. Usa fixture dinheiro-pwa A.

Quando usar: histórico de conta, pontualidade, valores pagos, categorias do extrato, evolução, período e saldo/previsão de metas.

| Caso | Asserções reais |
|---|---|
| 1 | Histórico outubro a junho, só meses vigentes, ordem decrescente. |
| 2 | Agosto pago em dia 140/u1, setembro atrasado 160/u2, outubro e julho não pagos. |
| 3 | Ano total 300, média 150, min 140, max 160, n=2; vazio null. |
| 4 | Vencimento futuro tem emDia null. |
| 5–7 | Eu/Casa/Tudo: categorias somam totalSaiu, número de linhas confere e valores decrescentes. Um caso por visão. |
| 8 | Cinco barras, mês aberto último e igual ao extrato, dif=agora−antes, porDia divide dias contados; se subiu existe, mais positivo. |
| 9 | Categoria selecionada tem agora igual ao valor, subiu null; se fixture não tiver categoria, retorna sem asserções. |
| 10 | Mês atual até 25, anterior inteiro 30, futuro 0 dias. |
| 11 | Saldo acumulado mensal 1000/1300/1600/1900. |
| 12 | Falta 900 com ritmo 300 => 3 meses/janeiro; simulação 450 => 2/dezembro; falta 0 => zero meses; só aporte antigo => null. |

Limites: valores históricos e previsão não garantem dados completos, atualidade, rendimento, privacidade ou transações. Caso 9 condicional pode deixar de testar se fixture esvaziar; melhoria candidata exigir fixture não vazia antes da asserção. Não modificar hoje sem rodar regressão. Índice estático 9, mais três parametrizados.

## 9. item-compras.test.tsx — janela de item e preços exibidos (4 casos)

[Fonte](../../../__tests__/item-compras.test.tsx) · blob `e96fd7e92d6439397d7112e134c40197f9e3a266`. Render React Native com dados e componentes simulados.

Quando usar: JanelaItem, preço visto, histórico, comparação entre lojas e renderização V07/IA-001/F-001.

| Caso | Asserções reais |
|---|---|
| 1 | Sem loja/histórico abre campo Nome do item; não mostra Anotar um preço que você viu. |
| 2 | Uma compra histórica em Mercado A, mesmo sem preço de item, mantém abertura e mostra ação de anotar preço. |
| 3 | Um preço em uma loja mostra Último preço e ação de anotar. |
| 4 | Duas lojas mostram ambas e ação de anotar, sem rótulo Último preço. |

Limites: mocks de UI e de useCompras não comprovam salvamento, foco, acessibilidade plena, abertura no dispositivo, permissão ou navegação. Testar comportamento visual real e operações de escrita separadamente. Não considerar auditoria encerrada só com render.

## 10. cotacoes.test.ts — parsing de cotação (1 caso)

[Fonte](../../../__tests__/cotacoes.test.ts) · blob `d305e8ad460510b5bdc15b3a95d274f7e3aa7ef6`.

Quando usar: lerPainel, campos de resposta, variação, unidade de ouro e ausência de moeda-base.

| Caso | Asserções reais |
|---|---|
| 1 | USD 5,42 e pct 0,3, BTC pct −1,1, ouro 19000/onça convertido por 31,1035 para grama (4 casas); só BTC retorna null. |

Limites: mocks de armazenamento e Supabase; não testa provedor, validade temporal, cache, conversão em pagamento ou EUR isolado. Cotações são fixtures, não valores atuais. Usar dinheiro e paridade financeira para efeitos no saldo.

## 11. precos-perguntar.test.ts — consentimento de preços (2 casos)

[Fonte](../../../__tests__/precos-perguntar.test.ts) · blob `08d3f5ae6abe3bc55686d4f67a56609e8fb546c0`.

Quando usar: share_prices, primeira pergunta, alteração de consentimento, importação de nota e compartilhamento. DEC-M-002/F-022; complementar `supabase/tests/40_precos_perguntar.test.sql` em banco descartável.

| Caso | Asserções reais |
|---|---|
| 1 | share_prices null, objeto vazio ou configuração null retornam null (perguntar, não afirmar sim). |
| 2 | true e false preservados explicitamente. |

Limites críticos: não testa que a pergunta realmente aparece, ausência de envio antes de resposta, revogação, anonimização, armazenamento ou acesso no backend. Não interpretar null como consentimento. Mudança de privacidade exige regressão e validação do banco aplicável.

## 12. barra-limite.test.tsx — apresentação de limites e metas (5 casos)

[Fonte](../../../__tests__/barra-limite.test.tsx) · blob `c690c3d72e97883b352f8fe367f00532563e2aee`.

Quando usar: modo limite da Barra em Compras, Dinheiro, Plano e Dieta, associado a F-005.

Asserções: 75% e 100% mantêm a cor configurada e anunciam o percentual. Em 127%, a faixa se limita visualmente a 100% e fica vermelha, com o valor real e a descrição de excesso acessíveis. Excesso com teto zero anuncia o estado sem percentual. Uma meta concluída continua verde.

Limites: o componente roda com Reanimated simulado. A suíte verifica as propriedades de acessibilidade e estilo, e a revisão visual e os leitores de tela reais ficam na regressão em web e dispositivos.

## Síntese e encaminhamentos

12 suítes, 173 casos identificados por leitura de declarações e parâmetros/fixtures. Contagens estáticas não equivalem a execuções; em compras há 44 declarações reais versus 50 no índice, em dinheiro-pwa 36 casos vs 1, em dinheiro-gasto 31 vs 7, em paginas-dinheiro 12 vs 9. A discrepância de compras é candidata a falso positivo no parser por função it local, não diagnóstico confirmado do gerador. Nenhum teste de negócio modificado, nenhuma execução isolada neste lote. Preservar testes e fixtures. Os contratos críticos exigem regressão completa; futuras seleções devem considerar: preço/estoque → compras/registrar/item/dieta/hoje; compra ou gasto → bolsos/dinheiro/planos/extratos/hoje; consentimento → precos-perguntar e pgTAP; recorrência financeira → dinheiro/plano/hoje/amanha; câmbio → cotacoes/dinheiro/paridade; nota fiscal → parsers, confirmação, vínculo e segurança no banco. Relacionamentos não substituem validação de fonte ou autorização, nem permitem reduzir cobertura automaticamente.
