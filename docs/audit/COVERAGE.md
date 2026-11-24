# Matriz de cobertura

Atualizada em 24/11/2026. Cada linha diz o que foi visto e como. **Ler o código não conta como ver a tela**: o método está em cada linha.

## Como a cobertura foi feita

- **Tela (web)**: build web do Expo (`npx expo export --platform web`) aberto no Chromium com os dados de exemplo do CI (`testes-web/dados.js`),
  sem internet, em 375 px claro e 344 px escuro; algumas em 320 px. Cenários: **cheio** (casa com 3 moradores e dados), **novo** (primeiro acesso),
  **sem casa**, **deslogado**, **Grátis** (build de teste com os planos ligados, só no scratchpad, nunca enviado), **anúncio** (Grátis com o bloco de teste),
  **sem renda**, **carrinho**, **hojex** (Hoje com muitos itens). 306 prints, todos dentro dos PDFs de `evidencias/`.
- **Toque (web)**: 20 roteiros com Playwright que abrem janelas pelo toque (Criar, tarefa, gasto, conta, hábito, remédio, agenda, sino, item das Compras,
  sair da casa, excluir cadastro, novo bolso, mural, morador, Fale com a gente, convidar, votação, busca da Ajuda).
- **Código**: leitura das regras e componentes citados em cada achado.
- **Banco (só leitura)**: consultas ao Supabase de produção sem escrever nada (contagens, `client_errors`, políticas, avisos de segurança).
- Os prints mostram a primeira tela (812 px). O que fica abaixo da dobra foi lido pelo texto da página e pelo código.

## Status

- **Analisado completamente**: tela no claro e no escuro, com dados e com o estado vazio ou de erro que se aplica, e o código da tela lido. Vale para a web;
  o comportamento nativo (gestos, teclado, letra do sistema) está na lista de limitações abaixo e vale para todas as linhas.
- **Parcialmente analisado**: falta um estado (vazio, Grátis) ou a tela só foi vista sem dados de exemplo, ou só pelo código.
- **Bloqueado**: precisa de algo fora do alcance (compra real, câmera, aparelho físico, e-mail, dado de produção).
- **Não analisado / Em análise**: nenhum item ficou nesses estados ao fim desta auditoria.

## Totais

| Grupo | Itens | Completo | Parcial | Bloqueado |
|---|---|---|---|---|
| Rotas | 67 | 53 | 14 | 0 |
| Janelas, páginas e formulários | 93 | 37 | 53 | 3 |
| Roteiros de toque | 20 | 19 | 1 (pagar conta: o texto do roteiro não existia nos dados) | 0 |

## Limitações que valem para todas as linhas (BLOQUEADO)

| Item | Por quê | O que fazer |
|---|---|---|
| Compra e cancelamento reais do Plus (RevenueCat, App Store, Google Play) | precisa de aparelho e conta de teste das lojas | testar no TestFlight e na faixa interna do Play com conta sandbox |
| Anúncio real do AdMob | só no celular | build de teste com o bloco de teste |
| Push no celular | precisa de aparelho | build de teste |
| Letra ampliada do sistema (Dynamic Type) | a web não simula | simulador com o maior tamanho (F-010) |
| Gestos nativos (deslizar, arrastar, voltar do Android), teclado e áreas seguras | só no aparelho | roteiro de 15 minutos no TestFlight |
| Entrar com Google e Apple, captcha, e-mail de recuperação | produção; não criar contas de teste | conta de teste dedicada (F-002) |
| Dependente real e conflito entre dois moradores | exigiria escrever em produção | banco de teste (branch do Supabase) |
| Prévia "Como funciona" com internet | os prints são sem internet | conferir online (F-035) |
| Conexão lenta | não simulada; o código tem espera crescente e cópia do aparelho | teste com rede lenta no aparelho |
| Câmera (código de barras) e nota fiscal com Sefaz | aparelho e rede da Sefaz | TestFlight (memória: #146 ainda sem teste) |
| Widgets | aparelho | build das lojas |

## Estados conferidos

| Estado | Como | Onde ver |
|---|---|---|
| Inicial e primeiro acesso | cenário novo | PDF 07, E07-001; E01-021, E01-022 |
| Vazio | cenário novo em todas as abas | PDFs 01 a 05 (prints "novo") |
| Carregando | código: cópia do aparelho na hora, banco depois (`sessao.tsx:84-103`); sem tela de carregamento longa | código |
| Sucesso | avisos com Desfazer nos roteiros de toque | PDF 01 |
| Erro de tela | "Esta tela não abriu" | E04-020 a E04-022 |
| Sem conexão | todos os prints são sem internet; selo "Sem internet" | PDFs; `SeloRede.tsx` |
| Conexão lenta | só código (`esperaDaFila`) | Bloqueado |
| Sessão expirada | código: 401 vira "Entre de novo para enviar", fila guardada | `fila-regras.ts:49` |
| Dados incompletos | conta sem renda; itens sem preço | E05-027 a E05-029; F-001 |
| Dados excessivos | hojex (Hoje cheio) | E01-019, E01-020 |
| Textos longos e valores extremos | nomes longos nos dados de exemplo; 320 px | PDF 07 |
| Recorrente | cenário cheio | PDFs 01 a 06 |
| Permissão negada | dependente: só código e políticas | F-013, F-014 |
| Limites do Grátis | cenário Grátis | PDF 05, PDF 06, E07-021 |
| Pós-assinatura e cancelamento | Bloqueado (lojas); textos lidos | F-007 |
| Exclusão acidental | Desfazer nos roteiros; excluir cadastro; sair da casa | E06-066, E03-037 |
| Falha de sincronização | recusa do banco: "Não foi salvo: …"; 409 tratado como ok | `fila.ts`, `fila-regras.ts` |
| Conflito entre moradores | código: última gravação vence | F-027 |
| Interrupção e retomada | fila guardada no aparelho e enviada ao voltar | `fila.ts` |
| Teclado aberto, gestos, safe areas, texto ampliado | Bloqueado (aparelho) | ver limitações |
| Temas | claro e escuro em todas as rotas | PDFs (pares de prints) |
| Tamanhos de tela | 320, 344 e 375 px; nenhuma rolagem lateral | PDF 07 |

## Rotas

| ID | Módulo | Página | Caminho | Estados vistos | Método | Evidências | Problemas | Status |
|---|---|---|---|---|---|---|---|---|
| R001 | Hoje | Hoje | `/` | anuncio, cheio, deslogado, hojex, novo, semcasa | tela (web) + código | E01-001, E01-002, E01-019, E01-021, E01-024, E06-063 … | F-024, F-035 | Analisado completamente |
| R002 | Dinheiro | Análises | `/analises` | cheio, gratis, novo, semrenda | tela (web) + código | E05-001, E05-002, E05-027, E05-036, E05-039 | F-021, F-036 | Analisado completamente |
| R003 | Dinheiro | Carro | `/carro` | cheio, novo | tela (web) + código | E05-003, E05-004, E05-040 | F-017 | Analisado completamente |
| R004 | Casa | Casa | `/casa` | anuncio, cheio, novo | tela (web) + código | E03-001, E03-002, E03-029, E03-034, E03-035, E03-036 … | F-019 | Analisado completamente |
| R005 | Casa | Na casa | `/casa/atividade` | cheio | tela (web) + código | E03-003, E03-004 | — | Parcialmente analisado |
| R006 | Casa | Para assistir | `/casa/filme/[id]` | cheio; sem dados de exemplo (F-039) | tela (web) + código | E03-005, E03-006 | F-028, F-039 | Parcialmente analisado |
| R007 | Casa | Para assistir | `/casa/filmes` | cheio, novo | tela (web) + código | E03-007, E03-008, E03-030 | — | Analisado completamente |
| R008 | Casa | Liga | `/casa/liga` | cheio; precisa de internet (só o erro visto) | tela (web) + código | E03-009, E03-010 | — | Parcialmente analisado |
| R009 | Casa | Morador | `/casa/morador/[id]` | cheio | tela (web) + código | E03-011, E03-012 | F-009 | Analisado completamente |
| R010 | Casa | Quem mora | `/casa/moradores` | cheio | tela (web) + código | E03-013, E03-014 | — | Parcialmente analisado |
| R011 | Casa | Mural | `/casa/mural` | cheio, novo | tela (web) + código | E03-015, E03-016, E03-031 | — | Analisado completamente |
| R012 | Casa | Anotação | `/casa/nota/[id]` | cheio | código + tela (redireciona) | E03-017, E03-018 | — | Analisado completamente |
| R013 | Casa | Anotações | `/casa/notas` | cheio | código + tela (redireciona) | E03-019, E03-020 | — | Analisado completamente |
| R014 | Casa | Pontos e prêmios | `/casa/pontos` | cheio, novo | tela (web) + código | E03-021, E03-022, E03-032 | F-020 | Analisado completamente |
| R015 | Casa | Quem fez o quê | `/casa/quem-fez` | cheio, novo | tela (web) + código | E03-023, E03-024, E03-033 | F-019 | Analisado completamente |
| R016 | Casa | — | `/casas` | cheio | tela (web) + código | E03-025, E03-026, E06-001, E06-002 | — | Analisado completamente |
| R017 | Casa | Cômodo | `/comodo/[id]` | cheio | tela (web) + código | E03-027, E03-028 | F-017 | Analisado completamente |
| R018 | Compras | Compras | `/compras` | anuncio, carrinho, cheio, novo | tela (web) + código | E04-001, E04-002, E04-017, E04-024, E04-029, E04-030, E04-019 a E04-023 (janela Item) … | F-001, F-005 | Analisado completamente |
| R019 | Compras | Compra | `/compras/compra/[id]` | cheio | tela (web) + código | E04-003, E04-004 | — | Analisado completamente |
| R020 | Compras | Lista | `/compras/lista/[k]` | cheio | tela (web) + código | E04-005, E04-006, E04-007, E04-008 | — | Analisado completamente |
| R021 | Compras | Mercado da casa | `/compras/mercado-da-casa` | cheio | tela (web) + código | E04-009, E04-010 | — | Parcialmente analisado |
| R022 | Compras | Produto | `/compras/produto/[k]` | cheio, gratis | tela (web) + código | E04-011, E04-012, E04-027 | — | Analisado completamente |
| R023 | Dinheiro | Conta | `/conta/[id]` | cheio, gratis | tela (web) + código | E05-011, E05-012, E05-044, E07-016, E05-005, E05-006 … | F-028 | Analisado completamente |
| R024 | Dinheiro | Dinheiro | `/dinheiro` | anuncio, cheio, gratis, novo, semrenda | tela (web) + código | E05-013, E05-014, E05-028, E05-030, E05-037, E05-041 … | F-006, F-013 | Analisado completamente |
| R025 | Dinheiro | Bolsos | `/dinheiro/bolsos` | cheio, gratis | tela (web) + código | E05-015, E05-016, E05-031 | F-032 | Parcialmente analisado |
| R026 | Dinheiro | Categoria | `/dinheiro/categoria/[k]` | cheio | tela (web) + código | E05-017, E05-018 | F-017 | Analisado completamente |
| R027 | Dinheiro | Gastos | `/dinheiro/gastos` | cheio, gratis | tela (web) + código | E05-019, E05-020, E05-032 | F-006 | Parcialmente analisado |
| R028 | Dinheiro | Objetivo | `/dinheiro/objetivo/[id]` | cheio, gratis | tela (web) + código | E05-021, E05-022, E05-033, E05-023, E05-024 | — | Analisado completamente |
| R029 | Entrada | — | `/entrar` | deslogado claro e escuro; captcha e e-mail bloqueados | tela (web) + código | E06-003, E06-004 | F-002 | Analisado completamente |
| R030 | Seu perfil | Pessoal | `/eu` | cheio, gratis, novo | tela (web) + código | E02-001, E02-002, E02-043, E02-048, E02-052, E07-018 | — | Analisado completamente |
| R031 | Seu perfil | Ajuda | `/eu/ajuda` | cheio | tela (web) + código | E06-005, E06-006 | F-016 | Analisado completamente |
| R032 | Seu perfil | Ajustes | `/eu/ajustes` | cheio | tela (web) + código | E06-007, E06-008 | F-022 | Analisado completamente |
| R033 | Seu perfil | O que avisar | `/eu/ajustes/avisos` | cheio | tela (web) + código | E06-009, E06-010 | — | Analisado completamente |
| R034 | Seu perfil | Pausar por uns dias | `/eu/ajustes/pausa` | cheio | tela (web) + código | E06-011, E06-012 | — | Analisado completamente |
| R035 | Seu perfil | Aparência | `/eu/aparencia` | cheio, gratis | tela (web) + código | E06-013, E06-014, E06-056 | — | Analisado completamente |
| R036 | Seu perfil | Benefícios | `/eu/beneficios` | cheio; compra real BLOQUEADA | tela (web) + código | E06-015, E06-016 | — | Parcialmente analisado |
| R037 | Seu perfil | Minhas casas | `/eu/casas` | cheio | tela (web) + código | E06-017, E06-018 | — | Analisado completamente |
| R038 | Pessoal | Minhas listas | `/eu/listas` | cheio, novo | tela (web) + código | E02-003, E02-004, E02-049 | — | Analisado completamente |
| R039 | Seu perfil | Mensagens da equipe | `/eu/mensagens` | cheio | tela (web) + código | E06-019, E06-020 | — | Analisado completamente |
| R040 | Seu perfil | Como ganhar moedas | `/eu/moedas` | cheio, gratis; compra real BLOQUEADA | tela (web) + código | E06-021, E06-022, E06-057 | F-025 | Parcialmente analisado |
| R041 | Seu perfil | Novidades | `/eu/novidades` | cheio | tela (web) + código | E06-023, E06-024 | F-016 | Analisado completamente |
| R042 | Seu perfil | Perfil | `/eu/perfil` | cheio | tela (web) + código | E06-025, E06-026 | — | Analisado completamente |
| R043 | Seu perfil | Bordas | `/eu/perfil/bordas` | cheio, gratis | tela (web) + código | E06-027, E06-028, E06-058 | — | Analisado completamente |
| R044 | Seu perfil | Título | `/eu/perfil/titulo` | cheio | tela (web) + código | E06-029, E06-030 | — | Analisado completamente |
| R045 | Seu perfil | Personalizar | `/eu/personalizar` | cheio | tela (web) + código | E06-031, E06-032 | — | Analisado completamente |
| R046 | Seu perfil | Personalizar | `/eu/personalizar/[secao]` | cheio | tela (web) + código | E06-033, E06-034, E06-035, E06-036, E06-037, E06-038 … | F-031, F-033 | Analisado completamente |
| R047 | Seu perfil | Homya Plus | `/eu/plus` | cheio, gratis; compra real BLOQUEADA | tela (web) + código | E06-049, E06-050, E06-059 | F-007, F-008 | Parcialmente analisado |
| R048 | Seu perfil | Recompensas | `/eu/recompensas` | cheio, gratis; compra real BLOQUEADA | tela (web) + código | E06-051, E06-052, E06-060 | — | Parcialmente analisado |
| R049 | Hoje | Rotina | `/eu/rotina` | cheio | código + tela (redireciona) | E01-003, E01-004 | — | Analisado completamente |
| R050 | Pessoal | Sua semana | `/eu/semana` | cheio, gratis, novo | tela (web) + código | E02-005, E02-006, E02-047, E02-050, E06-061 | — | Analisado completamente |
| R051 | Pessoal | Hábito | `/habito/[id]` | cheio, gratis | tela (web) + código | E02-011, E02-012, E02-053, E07-019, E02-007, E02-008 … | F-029, F-037, F-040 | Analisado completamente |
| R052 | Pessoal | Exercício | `/habito/[id]/[ex]` | cheio, gratis | tela (web) + código | E02-015, E02-016, E02-044 | — | Analisado completamente |
| R053 | Pessoal | Corrida | `/habito/[id]/corrida/[dia]` | cheio; sem dados de exemplo (F-039) | tela (web) + código | E02-009, E02-010 | F-039 | Parcialmente analisado |
| R054 | Pessoal | Livro | `/habito/[id]/livro/[livro]` | cheio | tela (web) + código | E02-029, E02-030 | — | Analisado completamente |
| R055 | Pessoal | Matéria | `/habito/[id]/materia/[sid]` | cheio; sem dados de exemplo (F-039) | tela (web) + código | E02-035, E02-036 | F-039 | Parcialmente analisado |
| R056 | Compras | Histórico | `/historico` | cheio, gratis, novo | tela (web) + código | E04-013, E04-014, E04-026, E04-028 | — | Analisado completamente |
| R057 | Hoje | Editar Hoje | `/hoje/editar` | cheio | código + tela (redireciona) | E01-005, E01-006 | — | Analisado completamente |
| R058 | Compras | Mercado | `/mercado` | carrinho, cheio, novo | tela (web) + código | E04-015, E04-016, E04-018, E04-025 | F-030 | Analisado completamente |
| R059 | Hoje | Rotina | `/metas` | cheio | código + tela (redireciona) | E01-007, E01-008 | F-034 | Analisado completamente |
| R060 | Pessoal | Anotação | `/nota/[id]` | cheio | tela (web) + código | E02-037, E02-038, E02-039, E02-040 | — | Analisado completamente |
| R061 | Pessoal | Anotações | `/notas` | cheio, novo | tela (web) + código | E02-041, E02-042, E02-051 | — | Analisado completamente |
| R062 | Dinheiro | Plano do mês | `/plano` | cheio, gratis, novo, semrenda | tela (web) + código | E05-025, E05-026, E05-029, E05-035, E05-038 | F-006 | Analisado completamente |
| R063 | Hoje | Projeto | `/projeto/[id]` | cheio; sem dados de exemplo (F-039) | tela (web) + código | E01-009, E01-010 | F-039 | Parcialmente analisado |
| R064 | Hoje | Rotina | `/rotina` | cheio, novo | tela (web) + código | E01-011, E01-012, E01-023 | F-034 | Analisado completamente |
| R065 | Hoje | Tipo de dia | `/rotina/[tipo]` | cheio | tela (web) + código | E01-015, E01-016, E01-013, E01-014 | — | Analisado completamente |
| R066 | Hoje | Tarefas | `/tarefas` | cheio, gratis, hojex, novo | tela (web) + código | E01-017, E01-018, E01-020, E01-022, E01-025, E07-020 … | F-018 | Analisado completamente |
| R067 | Seu perfil | Seu perfil | `/voce` | cheio, gratis, novo | tela (web) + código | E06-053, E06-054, E06-055, E06-062, E07-022 | F-015 | Analisado completamente |

## Janelas, páginas montadas e formulários

| ID | Componente | Arquivo | Método | Evidências | Status |
|---|---|---|---|---|---|
| J001 | EscolherAtalhosDaSecao | `src/components/comum/AtalhosEditaveis.tsx:39` | tela da rota + código | ver rota /eu/personalizar/[secao] | Analisado completamente |
| J002 | EscolherAtalhos | `src/components/casa/AtalhosDaCasa.tsx:104` | tela da rota + código | ver rota /eu/personalizar/[secao] | Analisado completamente |
| J003 | EscolherCasa | `src/components/casa/Mais.tsx:82` | tela da rota + código | ver rota /eu/casas | Analisado completamente |
| J004 | EscolherCompras | `src/components/comum/Personalizar.tsx:48` | tela da rota + código | ver rota /eu/personalizar/[secao] | Analisado completamente |
| J005 | EscolherPaleta | `src/components/EscolherPaleta.tsx:10` | tela da rota + código | ver rota /eu/aparencia | Analisado completamente |
| J006 | EscolherResumo | `src/components/hoje/Resumo.tsx:151` | tela da rota + código | ver rota /eu/personalizar/[secao] | Analisado completamente |
| J007 | EscolherRotina | `src/components/rotina/PersonalizarRotina.tsx:29` | tela da rota + código | ver rota /eu/personalizar/[secao] | Analisado completamente |
| J008 | Etapas | `src/components/ui/Etapas.tsx:35` | código (sem toque) | — | Parcialmente analisado |
| J009 | FormDieta | `src/components/eu/FormDieta.tsx:67` | código (sem toque) | — | Parcialmente analisado |
| J010 | FormHabito | `src/components/eu/FormHabito.tsx:54` | toque na tela (web) + código | E01-033, E01-034 | Analisado completamente |
| J011 | FormObjetivo | `src/components/dinheiro/Guardar.tsx:324` | código (sem toque) | — | Parcialmente analisado |
| J012 | FormTarefaDaMeta | `src/components/tarefas/JanelaTarefa.tsx:125` | código (sem toque) | — | Parcialmente analisado |
| J013 | JanelaAbastecer | `src/components/dinheiro/Carro.tsx:162` | código (sem toque) | — | Parcialmente analisado |
| J014 | JanelaBanco | `src/components/dinheiro/Banco.tsx:15` | código (sem toque) | — | Parcialmente analisado |
| J015 | JanelaBeneficio | `src/components/eu/Beneficios.tsx:25` | código (sem toque) | — | Parcialmente analisado |
| J016 | JanelaBloco | `src/components/rotina/JanelaBloco.tsx:25` | código (sem toque) | — | Parcialmente analisado |
| J017 | JanelaCadastro | `src/components/dinheiro/Carro.tsx:90` | código (sem toque) | — | Parcialmente analisado |
| J018 | JanelaCarroFeito | `src/components/dinheiro/Janelas.tsx:1562` | código (sem toque) | — | Parcialmente analisado |
| J019 | JanelaCodigo | `src/components/compras/CodigoDeBarras.tsx:16` | código | câmera e Sefaz | Bloqueado |
| J020 | JanelaComodo | `src/components/casa/Janelas.tsx:214` | código (sem toque) | — | Parcialmente analisado |
| J021 | JanelaCompromisso | `src/components/tarefas/JanelaCompromisso.tsx:18` | toque na tela (web) + código | E01-037, E01-038 | Analisado completamente |
| J022 | JanelaConta | `src/components/dinheiro/Janelas.tsx:97` | toque na tela (web) + código | E01-031, E01-032, E05-047, E05-048 | Analisado completamente |
| J023 | JanelaConvidarAgora | `src/components/casa/ConvidarAgora.tsx:10` | toque na tela (web) + código | E03-040 | Analisado completamente |
| J024 | JanelaDivisao | `src/components/dinheiro/Plano.tsx:65` | código (sem toque) | — | Parcialmente analisado |
| J025 | JanelaDoItem | `src/components/eu/Moedas.tsx:19` | código (sem toque) | — | Parcialmente analisado |
| J026 | JanelaEditarCasa | `src/components/casa/EditarCasa.tsx:18` | código (sem toque) | — | Parcialmente analisado |
| J027 | JanelaEditarObjetivo | `src/components/dinheiro/Guardar.tsx:250` | código (sem toque) | — | Parcialmente analisado |
| J028 | JanelaEditarPerfil | `src/components/eu/Perfil.tsx:136` | código (sem toque) | — | Parcialmente analisado |
| J029 | JanelaEmCasa | `src/components/compras/EmCasa.tsx:15` | código (sem toque) | — | Parcialmente analisado |
| J030 | JanelaEntrada | `src/components/dinheiro/Janelas.tsx:1412` | código (sem toque) | — | Parcialmente analisado |
| J031 | JanelaEtapa | `src/components/tarefas/Etapa.tsx:15` | código (sem toque) | — | Parcialmente analisado |
| J032 | JanelaExcluir | `src/components/eu/Conta.tsx:42` | toque na tela (web) + código | E06-066 | Analisado completamente |
| J033 | JanelaExcluir | `src/components/ui/Excluir.tsx:49` | código (sem toque) | — | Parcialmente analisado |
| J034 | JanelaFale | `src/components/eu/Ajuda.tsx:175` | toque na tela (web) + código | E06-067 | Analisado completamente |
| J035 | JanelaFaxina | `src/components/casa/Janelas.tsx:313` | código (sem toque) | — | Parcialmente analisado |
| J036 | JanelaGastos | `src/components/dinheiro/Janelas.tsx:766` | código (sem toque) | — | Parcialmente analisado |
| J037 | JanelaGasto | `src/components/dinheiro/Janelas.tsx:978` | toque na tela (web) + código | E01-029, E01-030, E05-045, E05-046 | Analisado completamente |
| J038 | JanelaHabito | `src/components/eu/JanelaHabito.tsx:37` | toque na tela (web) + código | E01-033, E01-034 | Analisado completamente |
| J039 | JanelaIdeias | `src/components/eu/JanelaIdeias.tsx:21` | código (sem toque) | — | Parcialmente analisado |
| J040 | JanelaIdeias | `src/components/tarefas/Ideias.tsx:21` | código (sem toque) | — | Parcialmente analisado |
| J041 | JanelaInstalar | `src/components/hoje/Instalar.tsx:72` | código | só na web do celular | Parcialmente analisado |
| J042 | JanelaItem | `src/components/compras/Item.tsx:19` | toque na tela (web) + código | E04-019 a E04-023 | Analisado completamente |
| J043 | JanelaItem | `src/components/dinheiro/Carro.tsx:468` | código (sem toque) | — | Parcialmente analisado |
| J044 | JanelaKm | `src/components/dinheiro/Carro.tsx:419` | código (sem toque) | — | Parcialmente analisado |
| J045 | JanelaLancar | `src/components/dinheiro/Guardar.tsx:242` | código (sem toque) | — | Parcialmente analisado |
| J046 | JanelaLimite | `src/components/dinheiro/Plano.tsx:196` | código (sem toque) | — | Parcialmente analisado |
| J047 | JanelaMercado | `src/components/compras/Mercado.tsx:23` | código (sem toque) | — | Parcialmente analisado |
| J048 | JanelaMeta | `src/components/casa/Janelas.tsx:50` | código (sem toque) | — | Parcialmente analisado |
| J049 | JanelaMudarDia | `src/components/rotina/JanelaMudarDia.tsx:25` | código (sem toque) | — | Parcialmente analisado |
| J050 | JanelaNota | `src/components/compras/NotaFiscal.tsx:26` | código | câmera e Sefaz | Bloqueado |
| J051 | JanelaNovaLista | `src/components/compras/Outras.tsx:273` | código (sem toque) | — | Parcialmente analisado |
| J052 | JanelaNovoBolso | `src/components/dinheiro/Bolso.tsx:143` | toque na tela (web) + código | E05-051 | Analisado completamente |
| J053 | JanelaObjetivo | `src/components/dinheiro/Guardar.tsx:72` | código (sem toque) | — | Parcialmente analisado |
| J054 | JanelaPagar | `src/components/dinheiro/Janelas.tsx:582` | código; toque falhou no roteiro (dados) | E05-049, E05-050 (abertura falhou no roteiro) | Parcialmente analisado |
| J055 | JanelaParte | `src/components/dinheiro/Plano.tsx:167` | código (sem toque) | — | Parcialmente analisado |
| J056 | JanelaPix | `src/components/dinheiro/Janelas.tsx:1511` | código (sem toque) | — | Parcialmente analisado |
| J057 | JanelaPlanos | `src/components/eu/Planos.tsx:22` | código | compra real nas lojas | Bloqueado |
| J058 | JanelaPreco | `src/components/compras/Preco.tsx:22` | código (sem toque) | — | Parcialmente analisado |
| J059 | JanelaProjetos | `src/components/tarefas/Projetos.tsx:19` | código (sem toque) | — | Parcialmente analisado |
| J060 | JanelaRegistrar | `src/components/compras/Registrar.tsx:25` | código (sem toque) | — | Parcialmente analisado |
| J061 | JanelaRemedio | `src/components/tarefas/JanelaRemedio.tsx:41` | toque na tela (web) + código | E01-035, E01-036 | Analisado completamente |
| J062 | JanelaRendaDoBolso | `src/components/dinheiro/Bolso.tsx:180` | código (sem toque) | — | Parcialmente analisado |
| J063 | JanelaRenda | `src/components/dinheiro/Janelas.tsx:1271` | código (sem toque) | — | Parcialmente analisado |
| J064 | JanelaSenha | `src/components/eu/Conta.tsx:89` | código (sem toque) | — | Parcialmente analisado |
| J065 | JanelaSobra | `src/components/dinheiro/Sobra.tsx:33` | código (sem toque) | — | Parcialmente analisado |
| J066 | JanelaSuporte | `src/components/eu/Suporte.tsx:13` | código (sem toque) | — | Parcialmente analisado |
| J067 | JanelaTarefa | `src/components/tarefas/JanelaTarefa.tsx:76` | toque na tela (web) + código | E01-027, E01-028, E01-040 | Analisado completamente |
| J068 | JanelaVerba | `src/components/dinheiro/Carro.tsx:325` | código (sem toque) | — | Parcialmente analisado |
| J069 | JanelaVoto | `src/components/casa/Janelas.tsx:144` | toque na tela (web) + código | E03-041 | Analisado completamente |
| J070 | JanelasDoCriar | `src/components/Criar.tsx:60` | toque na tela (web) + código | E01-026 | Analisado completamente |
| J071 | Janela | `src/components/ui/Janela.tsx:25` | código + todas as janelas abertas | todas as janelas | Analisado completamente |
| J072 | MontarCasa | `src/components/casa/MontarCasa.tsx:31` | código (sem toque) | — | Parcialmente analisado |
| J073 | MontarMes | `src/components/dinheiro/MontarMes.tsx:33` | código (sem toque) | — | Parcialmente analisado |
| J074 | MontarRotina | `src/components/rotina/MontarRotina.tsx:70` | código (sem toque) | — | Parcialmente analisado |
| J075 | PaginaBordas | `src/components/eu/Perfil.tsx:312` | tela da rota + código | ver rota /eu/perfil/bordas | Analisado completamente |
| J076 | PaginaCompra | `src/components/compras/UmaCompra.tsx:21` | tela da rota + código | ver rota /compras/compra/[id] | Analisado completamente |
| J077 | PaginaDaLiga | `src/components/casa/Liga.tsx:30` | tela da rota + código | ver rota /casa/liga | Parcialmente analisado |
| J078 | PaginaDaNota | `src/components/casa/Notas.tsx:112` | tela da rota + código | ver rota /nota/[id] | Analisado completamente |
| J079 | PaginaDividirGasto | `src/components/dinheiro/Dividir.tsx:414` | código (sem toque) | — | Parcialmente analisado |
| J080 | PaginaDividir | `src/components/dinheiro/Dividir.tsx:115` | código (sem toque) | — | Parcialmente analisado |
| J081 | PaginaDoFilme | `src/components/casa/Filmes.tsx:52` | tela da rota + código | ver rota /casa/filme/[id] | Parcialmente analisado |
| J082 | PaginaFilmes | `src/components/casa/Filmes.tsx:42` | tela da rota + código | ver rota /casa/filmes | Analisado completamente |
| J083 | PaginaMercadoDaCasa | `src/components/compras/MercadoDaCasa.tsx:19` | tela da rota + código | ver rota /compras/mercado-da-casa | Analisado completamente |
| J084 | PaginaMoradores | `src/components/casa/Moradores.tsx:15` | tela da rota + código | ver rota /casa/moradores | Analisado completamente |
| J085 | PaginaMorador | `src/components/casa/Morador.tsx:23` | tela da rota + código | ver rota /casa/morador/[id] | Analisado completamente |
| J086 | PaginaMural | `src/components/casa/Mural.tsx:52` | tela da rota + código | ver rota /casa/mural | Analisado completamente |
| J087 | PaginaNaCasa | `src/components/casa/NaCasa.tsx:23` | tela da rota + código | ver rota /casa/atividade | Analisado completamente |
| J088 | PaginaNotas | `src/components/casa/Notas.tsx:90` | tela da rota + código | ver rota /notas | Analisado completamente |
| J089 | PaginaPerfil | `src/components/eu/Perfil.tsx:84` | tela da rota + código | ver rota /eu/perfil | Analisado completamente |
| J090 | PaginaPontos | `src/components/casa/Pontos.tsx:54` | tela da rota + código | ver rota /casa/pontos | Analisado completamente |
| J091 | PaginaProduto | `src/components/compras/Produto.tsx:13` | tela da rota + código | ver rota /compras/produto/[k] | Analisado completamente |
| J092 | PaginaQuemFez | `src/components/casa/QuemFez.tsx:42` | tela da rota + código | ver rota /casa/quem-fez | Analisado completamente |
| J093 | PaginaTitulo | `src/components/eu/Perfil.tsx:294` | tela da rota + código | ver rota /eu/perfil/titulo | Analisado completamente |