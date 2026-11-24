# Inventário estrutural do Homya (app novo)

Levantado em 24/11/2026 a partir do código (`src/app`, `src/components`, `src/dados`) e conferido nas telas da web.
Profundidade: 0 = aba do menu ou porta de entrada; 1 = página aberta direto de uma aba; 2 ou mais = dentro de outra página.
Nenhuma página foi dada como vista só porque a de cima foi: a cobertura de cada uma está em `COVERAGE.md`.

## 1. Árvore de navegação

```
Portão (src/app/_layout.tsx)
├── /entrar ............ Entrar (e-mail e senha, Google, Apple, captcha, Esqueci a senha)
├── /casas ............. Escolher ou criar casa (sem casa / mais de uma casa)
└── (abas) ............. menu de baixo: Hoje · Pessoal · Casa · Compras · Dinheiro, + flutuante, sino e foto no alto
    ├── Hoje /
    │   ├── Capa Próxima, linha do tempo, Resumo do Hoje, pílulas (surpresa, resumos), fichas Rotina · Tarefas · Agenda
    │   ├── /tarefas (Lista · Semana · Mês; Todas · Hoje; Seu · Da casa · Tudo) → /projeto/[id]
    │   ├── /rotina → /rotina/[tipo]   (antigos: /metas, /eu/rotina → /rotina)
    │   └── /hoje/editar (antigo → Personalizar › Hoje)
    ├── Pessoal /eu
    │   ├── atalhos editáveis (Sua semana, Minhas listas, Anotações…), cartões de hábitos
    │   ├── /habito/[id] → /habito/[id]/[ex] (exercício) · /corrida/[dia] · /livro/[livro] · /materia/[sid]
    │   ├── /eu/semana · /eu/listas · /notas → /nota/[id]
    ├── Casa /casa
    │   ├── capa (Em dia, liga), atalhos editáveis, cômodos, Na casa
    │   ├── /casa/atividade · /casa/moradores → /casa/morador/[id] · /casa/mural · /casa/pontos · /casa/liga
    │   ├── /casa/quem-fez · /casa/filmes → /casa/filme/[id] · /comodo/[id]
    │   └── antigos: /casa/notas, /casa/nota/[id] → /notas, /nota/[id]
    ├── Compras /compras
    │   ├── listas (Mercado + outras), Anotar item, verba, previsão, Registrar compra, Nota fiscal, Código de barras
    │   ├── /mercado (carrinho, Finalizar) · /historico (compras e preços) → /compras/compra/[id]
    │   └── /compras/lista/[k] · /compras/produto/[k] · /compras/mercado-da-casa
    ├── Dinheiro /dinheiro
    │   ├── Pessoal · Casa · bolsos · Tudo; Falta pagar, Sobra, contas, atalhos (Análises, Gastos, Plano…)
    │   ├── /conta/[id] · /dinheiro/gastos · /dinheiro/categoria/[k] · /dinheiro/bolsos · /dinheiro/objetivo/[id]
    │   └── /plano · /analises · /carro
    └── Seu perfil /voce (pela foto no alto)
        ├── /eu/perfil → /eu/perfil/bordas · /eu/perfil/titulo
        ├── /eu/ajustes → /eu/ajustes/avisos · /eu/ajustes/pausa; /eu/aparencia; /eu/personalizar → /eu/personalizar/[secao]
        ├── /eu/casas · /eu/ajuda · /eu/novidades · /eu/mensagens
        ├── Plus (só com planos ligados): /eu/plus · /eu/recompensas · /eu/moedas
        └── Só para o admin: /eu/beneficios, chaves "Ver anúncios neste aparelho" e "Liberar tudo"
```

## 2. Rotas (67)

| ID | Caminho | Título | Arquivo | Linhas | Módulo | Profundidade | Observação |
|---|---|---|---|---|---|---|---|
| R001 | `/` | Hoje | `src/app/(abas)/index.tsx` | 560 | Hoje | 0 |  |
| R002 | `/analises` | Análises | `src/app/(abas)/analises.tsx` | 306 | Dinheiro | 1 |  |
| R003 | `/carro` | Carro | `src/app/(abas)/carro.tsx` | 274 | Dinheiro | 1 |  |
| R004 | `/casa` | Casa | `src/app/(abas)/casa.tsx` | 218 | Casa | 0 |  |
| R005 | `/casa/atividade` | Na casa | `src/app/(abas)/casa/atividade.tsx` | 4 | Casa | 2 |  |
| R006 | `/casa/filme/[id]` | Para assistir | `src/app/(abas)/casa/filme/[id].tsx` | 5 | Casa | 3 |  |
| R007 | `/casa/filmes` | Para assistir | `src/app/(abas)/casa/filmes.tsx` | 4 | Casa | 2 |  |
| R008 | `/casa/liga` | Liga | `src/app/(abas)/casa/liga.tsx` | 4 | Casa | 2 |  |
| R009 | `/casa/morador/[id]` | Morador | `src/app/(abas)/casa/morador/[id].tsx` | 5 | Casa | 3 |  |
| R010 | `/casa/moradores` | Quem mora | `src/app/(abas)/casa/moradores.tsx` | 4 | Casa | 2 |  |
| R011 | `/casa/mural` | Mural | `src/app/(abas)/casa/mural.tsx` | 4 | Casa | 2 |  |
| R012 | `/casa/nota/[id]` | Anotação | `src/app/(abas)/casa/nota/[id].tsx` | 10 | Casa | 3 | redireciona (endereço antigo) |
| R013 | `/casa/notas` | Anotações | `src/app/(abas)/casa/notas.tsx` | 7 | Casa | 2 | redireciona (endereço antigo) |
| R014 | `/casa/pontos` | Pontos e prêmios | `src/app/(abas)/casa/pontos.tsx` | 4 | Casa | 2 |  |
| R015 | `/casa/quem-fez` | Quem fez o quê | `src/app/(abas)/casa/quem-fez.tsx` | 4 | Casa | 2 |  |
| R016 | `/casas` | — | `src/app/casas.tsx` | 31 | Casa | 0 |  |
| R017 | `/comodo/[id]` | Cômodo | `src/app/(abas)/comodo/[id].tsx` | 227 | Casa | 2 |  |
| R018 | `/compras` | Compras | `src/app/(abas)/compras.tsx` | 406 | Compras | 0 |  |
| R019 | `/compras/compra/[id]` | Compra | `src/app/(abas)/compras/compra/[id].tsx` | 31 | Compras | 3 |  |
| R020 | `/compras/lista/[k]` | Lista | `src/app/(abas)/compras/lista/[k].tsx` | 29 | Compras | 3 |  |
| R021 | `/compras/mercado-da-casa` | Mercado da casa | `src/app/(abas)/compras/mercado-da-casa.tsx` | 4 | Compras | 2 |  |
| R022 | `/compras/produto/[k]` | Produto | `src/app/(abas)/compras/produto/[k].tsx` | 30 | Compras | 3 |  |
| R023 | `/conta/[id]` | Conta | `src/app/(abas)/conta/[id].tsx` | 228 | Dinheiro | 2 |  |
| R024 | `/dinheiro` | Dinheiro | `src/app/(abas)/dinheiro.tsx` | 694 | Dinheiro | 0 |  |
| R025 | `/dinheiro/bolsos` | Bolsos | `src/app/(abas)/dinheiro/bolsos.tsx` | 146 | Dinheiro | 2 |  |
| R026 | `/dinheiro/categoria/[k]` | Categoria | `src/app/(abas)/dinheiro/categoria/[k].tsx` | 121 | Dinheiro | 3 |  |
| R027 | `/dinheiro/gastos` | Gastos | `src/app/(abas)/dinheiro/gastos.tsx` | 145 | Dinheiro | 2 |  |
| R028 | `/dinheiro/objetivo/[id]` | Objetivo | `src/app/(abas)/dinheiro/objetivo/[id].tsx` | 181 | Dinheiro | 3 |  |
| R029 | `/entrar` | — | `src/app/entrar.tsx` | 294 | Entrada | 0 |  |
| R030 | `/eu` | Pessoal | `src/app/(abas)/eu.tsx` | 183 | Seu perfil | 0 |  |
| R031 | `/eu/ajuda` | Ajuda | `src/app/(abas)/eu/ajuda.tsx` | 11 | Seu perfil | 2 |  |
| R032 | `/eu/ajustes` | Ajustes | `src/app/(abas)/eu/ajustes/index.tsx` | 11 | Seu perfil | 2 |  |
| R033 | `/eu/ajustes/avisos` | O que avisar | `src/app/(abas)/eu/ajustes/avisos.tsx` | 11 | Seu perfil | 3 |  |
| R034 | `/eu/ajustes/pausa` | Pausar por uns dias | `src/app/(abas)/eu/ajustes/pausa.tsx` | 14 | Seu perfil | 3 |  |
| R035 | `/eu/aparencia` | Aparência | `src/app/(abas)/eu/aparencia.tsx` | 11 | Seu perfil | 2 |  |
| R036 | `/eu/beneficios` | Benefícios | `src/app/(abas)/eu/beneficios.tsx` | 73 | Seu perfil | 2 |  |
| R037 | `/eu/casas` | Minhas casas | `src/app/(abas)/eu/casas.tsx` | 11 | Seu perfil | 2 |  |
| R038 | `/eu/listas` | Minhas listas | `src/app/(abas)/eu/listas.tsx` | 53 | Pessoal | 2 |  |
| R039 | `/eu/mensagens` | Mensagens da equipe | `src/app/(abas)/eu/mensagens.tsx` | 19 | Seu perfil | 2 |  |
| R040 | `/eu/moedas` | Como ganhar moedas | `src/app/(abas)/eu/moedas.tsx` | 98 | Seu perfil | 2 |  |
| R041 | `/eu/novidades` | Novidades | `src/app/(abas)/eu/novidades.tsx` | 19 | Seu perfil | 2 |  |
| R042 | `/eu/perfil` | Perfil | `src/app/(abas)/eu/perfil/index.tsx` | 25 | Seu perfil | 2 |  |
| R043 | `/eu/perfil/bordas` | Bordas | `src/app/(abas)/eu/perfil/bordas.tsx` | 11 | Seu perfil | 3 |  |
| R044 | `/eu/perfil/titulo` | Título | `src/app/(abas)/eu/perfil/titulo.tsx` | 11 | Seu perfil | 3 |  |
| R045 | `/eu/personalizar` | Personalizar | `src/app/(abas)/eu/personalizar/index.tsx` | 36 | Seu perfil | 2 |  |
| R046 | `/eu/personalizar/[secao]` | Personalizar | `src/app/(abas)/eu/personalizar/[secao].tsx` | 56 | Seu perfil | 3 |  |
| R047 | `/eu/plus` | Homya Plus | `src/app/(abas)/eu/plus.tsx` | 30 | Seu perfil | 2 |  |
| R048 | `/eu/recompensas` | Recompensas | `src/app/(abas)/eu/recompensas.tsx` | 151 | Seu perfil | 2 |  |
| R049 | `/eu/rotina` | Rotina | `src/app/(abas)/eu/rotina/index.tsx` | 6 | Hoje | 2 | redireciona (endereço antigo) |
| R050 | `/eu/semana` | Sua semana | `src/app/(abas)/eu/semana.tsx` | 53 | Pessoal | 2 |  |
| R051 | `/habito/[id]` | Hábito | `src/app/(abas)/habito/[id]/index.tsx` | 332 | Pessoal | 2 |  |
| R052 | `/habito/[id]/[ex]` | Exercício | `src/app/(abas)/habito/[id]/[ex].tsx` | 54 | Pessoal | 3 |  |
| R053 | `/habito/[id]/corrida/[dia]` | Corrida | `src/app/(abas)/habito/[id]/corrida/[dia].tsx` | 81 | Pessoal | 4 |  |
| R054 | `/habito/[id]/livro/[livro]` | Livro | `src/app/(abas)/habito/[id]/livro/[livro].tsx` | 136 | Pessoal | 4 |  |
| R055 | `/habito/[id]/materia/[sid]` | Matéria | `src/app/(abas)/habito/[id]/materia/[sid].tsx` | 85 | Pessoal | 4 |  |
| R056 | `/historico` | Histórico | `src/app/(abas)/historico.tsx` | 273 | Compras | 1 |  |
| R057 | `/hoje/editar` | Editar Hoje | `src/app/(abas)/hoje/editar.tsx` | 6 | Hoje | 2 | redireciona (endereço antigo) |
| R058 | `/mercado` | Mercado | `src/app/(abas)/mercado.tsx` | 355 | Compras | 1 |  |
| R059 | `/metas` | Rotina | `src/app/(abas)/metas.tsx` | 6 | Hoje | 1 | redireciona (endereço antigo) |
| R060 | `/nota/[id]` | Anotação | `src/app/(abas)/nota/[id].tsx` | 5 | Pessoal | 2 |  |
| R061 | `/notas` | Anotações | `src/app/(abas)/notas.tsx` | 4 | Pessoal | 1 |  |
| R062 | `/plano` | Plano do mês | `src/app/(abas)/plano.tsx` | 350 | Dinheiro | 1 |  |
| R063 | `/projeto/[id]` | Projeto | `src/app/(abas)/projeto/[id].tsx` | 346 | Hoje | 2 |  |
| R064 | `/rotina` | Rotina | `src/app/(abas)/rotina.tsx` | 198 | Hoje | 1 |  |
| R065 | `/rotina/[tipo]` | Tipo de dia | `src/app/(abas)/rotina/[tipo].tsx` | 122 | Hoje | 2 |  |
| R066 | `/tarefas` | Tarefas | `src/app/(abas)/tarefas.tsx` | 324 | Hoje | 1 |  |
| R067 | `/voce` | Seu perfil | `src/app/(abas)/voce.tsx` | 123 | Seu perfil | 1 |  |

## 3. Janelas, páginas montadas e formulários (93)

Componentes que abrem por cima de uma tela ou desenham uma página inteira. Os `Pagina*` são o corpo das rotas da Casa e do Perfil.

| ID | Componente | Onde | Tipo |
|---|---|---|---|
| J001 | `EscolherAtalhosDaSecao` | `src/components/comum/AtalhosEditaveis.tsx:39` | escolha (Personalizar) |
| J002 | `EscolherAtalhos` | `src/components/casa/AtalhosDaCasa.tsx:104` | escolha (Personalizar) |
| J003 | `EscolherCasa` | `src/components/casa/Mais.tsx:82` | escolha (Personalizar) |
| J004 | `EscolherCompras` | `src/components/comum/Personalizar.tsx:48` | escolha (Personalizar) |
| J005 | `EscolherPaleta` | `src/components/EscolherPaleta.tsx:10` | escolha (Personalizar) |
| J006 | `EscolherResumo` | `src/components/hoje/Resumo.tsx:151` | escolha (Personalizar) |
| J007 | `EscolherRotina` | `src/components/rotina/PersonalizarRotina.tsx:29` | escolha (Personalizar) |
| J008 | `Etapas` | `src/components/ui/Etapas.tsx:35` | etapas |
| J009 | `FormDieta` | `src/components/eu/FormDieta.tsx:67` | formulário |
| J010 | `FormHabito` | `src/components/eu/FormHabito.tsx:54` | formulário |
| J011 | `FormObjetivo` | `src/components/dinheiro/Guardar.tsx:324` | formulário |
| J012 | `FormTarefaDaMeta` | `src/components/tarefas/JanelaTarefa.tsx:125` | formulário |
| J013 | `JanelaAbastecer` | `src/components/dinheiro/Carro.tsx:162` | janela |
| J014 | `JanelaBanco` | `src/components/dinheiro/Banco.tsx:15` | janela |
| J015 | `JanelaBeneficio` | `src/components/eu/Beneficios.tsx:25` | janela |
| J016 | `JanelaBloco` | `src/components/rotina/JanelaBloco.tsx:25` | janela |
| J017 | `JanelaCadastro` | `src/components/dinheiro/Carro.tsx:90` | janela |
| J018 | `JanelaCarroFeito` | `src/components/dinheiro/Janelas.tsx:1562` | janela |
| J019 | `JanelaCodigo` | `src/components/compras/CodigoDeBarras.tsx:16` | janela |
| J020 | `JanelaComodo` | `src/components/casa/Janelas.tsx:214` | janela |
| J021 | `JanelaCompromisso` | `src/components/tarefas/JanelaCompromisso.tsx:18` | janela |
| J022 | `JanelaConta` | `src/components/dinheiro/Janelas.tsx:97` | janela |
| J023 | `JanelaConvidarAgora` | `src/components/casa/ConvidarAgora.tsx:10` | janela |
| J024 | `JanelaDivisao` | `src/components/dinheiro/Plano.tsx:65` | janela |
| J025 | `JanelaDoItem` | `src/components/eu/Moedas.tsx:19` | janela |
| J026 | `JanelaEditarCasa` | `src/components/casa/EditarCasa.tsx:18` | janela |
| J027 | `JanelaEditarObjetivo` | `src/components/dinheiro/Guardar.tsx:250` | janela |
| J028 | `JanelaEditarPerfil` | `src/components/eu/Perfil.tsx:136` | janela |
| J029 | `JanelaEmCasa` | `src/components/compras/EmCasa.tsx:15` | janela |
| J030 | `JanelaEntrada` | `src/components/dinheiro/Janelas.tsx:1412` | janela |
| J031 | `JanelaEtapa` | `src/components/tarefas/Etapa.tsx:15` | janela |
| J032 | `JanelaExcluir` | `src/components/eu/Conta.tsx:42` | janela |
| J033 | `JanelaExcluir` | `src/components/ui/Excluir.tsx:49` | janela |
| J034 | `JanelaFale` | `src/components/eu/Ajuda.tsx:175` | janela |
| J035 | `JanelaFaxina` | `src/components/casa/Janelas.tsx:313` | janela |
| J036 | `JanelaGastos` | `src/components/dinheiro/Janelas.tsx:766` | janela |
| J037 | `JanelaGasto` | `src/components/dinheiro/Janelas.tsx:978` | janela |
| J038 | `JanelaHabito` | `src/components/eu/JanelaHabito.tsx:37` | janela |
| J039 | `JanelaIdeias` | `src/components/eu/JanelaIdeias.tsx:21` | janela |
| J040 | `JanelaIdeias` | `src/components/tarefas/Ideias.tsx:21` | janela |
| J041 | `JanelaInstalar` | `src/components/hoje/Instalar.tsx:72` | janela |
| J042 | `JanelaItem` | `src/components/compras/Item.tsx:19` | janela |
| J043 | `JanelaItem` | `src/components/dinheiro/Carro.tsx:468` | janela |
| J044 | `JanelaKm` | `src/components/dinheiro/Carro.tsx:419` | janela |
| J045 | `JanelaLancar` | `src/components/dinheiro/Guardar.tsx:242` | janela |
| J046 | `JanelaLimite` | `src/components/dinheiro/Plano.tsx:196` | janela |
| J047 | `JanelaMercado` | `src/components/compras/Mercado.tsx:23` | janela |
| J048 | `JanelaMeta` | `src/components/casa/Janelas.tsx:50` | janela |
| J049 | `JanelaMudarDia` | `src/components/rotina/JanelaMudarDia.tsx:25` | janela |
| J050 | `JanelaNota` | `src/components/compras/NotaFiscal.tsx:26` | janela |
| J051 | `JanelaNovaLista` | `src/components/compras/Outras.tsx:273` | janela |
| J052 | `JanelaNovoBolso` | `src/components/dinheiro/Bolso.tsx:143` | janela |
| J053 | `JanelaObjetivo` | `src/components/dinheiro/Guardar.tsx:72` | janela |
| J054 | `JanelaPagar` | `src/components/dinheiro/Janelas.tsx:582` | janela |
| J055 | `JanelaParte` | `src/components/dinheiro/Plano.tsx:167` | janela |
| J056 | `JanelaPix` | `src/components/dinheiro/Janelas.tsx:1511` | janela |
| J057 | `JanelaPlanos` | `src/components/eu/Planos.tsx:22` | janela |
| J058 | `JanelaPreco` | `src/components/compras/Preco.tsx:22` | janela |
| J059 | `JanelaProjetos` | `src/components/tarefas/Projetos.tsx:19` | janela |
| J060 | `JanelaRegistrar` | `src/components/compras/Registrar.tsx:25` | janela |
| J061 | `JanelaRemedio` | `src/components/tarefas/JanelaRemedio.tsx:41` | janela |
| J062 | `JanelaRendaDoBolso` | `src/components/dinheiro/Bolso.tsx:180` | janela |
| J063 | `JanelaRenda` | `src/components/dinheiro/Janelas.tsx:1271` | janela |
| J064 | `JanelaSenha` | `src/components/eu/Conta.tsx:89` | janela |
| J065 | `JanelaSobra` | `src/components/dinheiro/Sobra.tsx:33` | janela |
| J066 | `JanelaSuporte` | `src/components/eu/Suporte.tsx:13` | janela |
| J067 | `JanelaTarefa` | `src/components/tarefas/JanelaTarefa.tsx:76` | janela |
| J068 | `JanelaVerba` | `src/components/dinheiro/Carro.tsx:325` | janela |
| J069 | `JanelaVoto` | `src/components/casa/Janelas.tsx:144` | janela |
| J070 | `JanelasDoCriar` | `src/components/Criar.tsx:60` | janela |
| J071 | `Janela` | `src/components/ui/Janela.tsx:25` | janela |
| J072 | `MontarCasa` | `src/components/casa/MontarCasa.tsx:31` | etapas |
| J073 | `MontarMes` | `src/components/dinheiro/MontarMes.tsx:33` | etapas |
| J074 | `MontarRotina` | `src/components/rotina/MontarRotina.tsx:70` | etapas |
| J075 | `PaginaBordas` | `src/components/eu/Perfil.tsx:312` | página |
| J076 | `PaginaCompra` | `src/components/compras/UmaCompra.tsx:21` | página |
| J077 | `PaginaDaLiga` | `src/components/casa/Liga.tsx:30` | página |
| J078 | `PaginaDaNota` | `src/components/casa/Notas.tsx:112` | página |
| J079 | `PaginaDividirGasto` | `src/components/dinheiro/Dividir.tsx:414` | página |
| J080 | `PaginaDividir` | `src/components/dinheiro/Dividir.tsx:115` | página |
| J081 | `PaginaDoFilme` | `src/components/casa/Filmes.tsx:52` | página |
| J082 | `PaginaFilmes` | `src/components/casa/Filmes.tsx:42` | página |
| J083 | `PaginaMercadoDaCasa` | `src/components/compras/MercadoDaCasa.tsx:19` | página |
| J084 | `PaginaMoradores` | `src/components/casa/Moradores.tsx:15` | página |
| J085 | `PaginaMorador` | `src/components/casa/Morador.tsx:23` | página |
| J086 | `PaginaMural` | `src/components/casa/Mural.tsx:52` | página |
| J087 | `PaginaNaCasa` | `src/components/casa/NaCasa.tsx:23` | página |
| J088 | `PaginaNotas` | `src/components/casa/Notas.tsx:90` | página |
| J089 | `PaginaPerfil` | `src/components/eu/Perfil.tsx:84` | página |
| J090 | `PaginaPontos` | `src/components/casa/Pontos.tsx:54` | página |
| J091 | `PaginaProduto` | `src/components/compras/Produto.tsx:13` | página |
| J092 | `PaginaQuemFez` | `src/components/casa/QuemFez.tsx:42` | página |
| J093 | `PaginaTitulo` | `src/components/eu/Perfil.tsx:294` | página |

## 4. Peças de interface (`src/components/ui`, 29 arquivos)

Aviso, Bloco, Botao, Brilho (LuzDoAlto), Campo, Capa, Cartao/Cartoes, Comemorar (Estouro, confete), Dica, Etapas, Excluir (JanelaExcluir, EscolhaExcluir),
Fichas (Fichas, FiltroFichas, Atalhos), Graficos (Barra, Anel, rosca, barras), Icone (Lucide), Janela, LinhaItem, Lista (Grupo, Linha, Escolha, CaixaDoIcone, Divisoria),
MaisOpcoes, Marcas, Movimento (Apertavel, Troca, Abre, SetaQueGira), Ordenar, Previa, Segmentado, Sol, Teclado (EntradaDeTexto, BarraDaJanela), Tela, Texto, Vazio, rolagem.
Fora de `ui`: MenuBrilho (menu e +), Criar e CriarJanela, Sino, VoceTopo, SeloRede, Anuncio e AnuncioNativo, Captcha, Avatar, Logo, EscolherPaleta, bordas.

## 5. Criar (o + flutuante)

| Grupo | Opções | Abre |
|---|---|---|
| Organizar | Tarefa, Agenda, Compra, Anotação | janela tarefa, janela compromisso, /compras, /nota/nova?v=mine |
| Você | Hábito, Treino, Estudo, Dieta, Remédio | janelas de hábito (FormHabito, FormDieta), JanelaRemedio |
| Dinheiro | Gasto, Conta, Juntar, Abastecer | JanelaGasto, JanelaConta, /plano, JanelaAbastecer |
| Planejar | Projeto, Rotina | /tarefas?abrir=projetos, /rotina |

Quatro à vista por seção (`PRIMEIRO_DA_SECAO`): Hoje (tarefa, compra, gasto, anotação), Pessoal (hábito, tarefa, remédio, anotação), Rotina (tarefa, agenda, hábito, anotação),
Casa (tarefa, compra, agenda, anotação), Dinheiro (gasto, conta, juntar, abastecer). Depois, "Sugeridas para você" e Mais opções.
Sem o + (`SEM_MAIS`): Compras, outras listas, Para assistir, Seu perfil e páginas de acompanhar.

## 6. Hábitos prontos (17 tipos, `regras/habitos/tipos.ts`)

Hábito, Contar vezes, Peso e medidas, Fazer tarefas da casa, Beber água, Respirar, Ciclo menstrual, Corrida, Dieta, Estudo, Parar de…, Humor, Leitura,
Luta (rounds), Sono, Treino, Jejum intermitente. Mais a Rotina (kind `rotina`, fora das listas) e o Remédio (tarefas com `opts.rem`).

## 7. Personalizar (`SECOES_PERSONALIZAR`)

Aparência, Rotina, Hoje (blocos do Hoje e Resumo), Pessoal (atalhos), Casa (atalhos e linhas), Compras (blocos), Dinheiro (atalhos), O que você usa (partes ligadas, "O Homya mostra primeiro").

## 8. Integrações

| Integração | Onde | Estado na web | Estado no celular |
|---|---|---|---|
| Supabase (banco, entrada, tempo real, funções) | `src/dados/supabase.ts`, `fila.ts`, `partes.ts` | ligado | ligado |
| Google e Apple (entrar) | `src/dados/entrar.ts` | ligados | Google no TestFlight pendente (memória do projeto) |
| Turnstile (captcha) | `Captcha.web.tsx`, `Captcha.tsx` | ligado | ligado |
| RevenueCat (assinatura) | `src/dados/loja.ts` | desligado (Plus liberado) | ligado com `flags.planos` |
| AdMob (anúncio nativo) | `AnuncioNativo.tsx`, `regras/anuncios.ts` | sem anúncio | iOS com ID real; Android com ID de exemplo (F-004) |
| Sentry | `src/dados/erros.ts` | só em homya.app; sem eventos reais vistos (F-012) | fora do desenvolvimento |
| Push (Expo) e web push | `src/dados/avisos.ts` | web push | Expo push; Android sem `google-services.json` (memória) |
| Widgets iOS e Android | `src/widgets/*` | não se aplica | precisa de build novo para testar |
| Nota fiscal (Sefaz) | `compras/NotaFiscal.tsx` | só o total (Sefaz bloqueia servidores) | busca os itens do celular |
| TMDB (filmes), cotações | funções do banco, `Cotacoes.tsx` | ligado | ligado |
| Agenda do celular (.ics) | Ajustes | ligado | ligado |
| Avaliar na loja | `expo-store-review`, `regras/avaliar.ts` | não se aplica | depois de concluir tarefa |

## 9. O que aparece só em certas condições

| Condição | O que muda | Onde no código |
|---|---|---|
| Sem cadastro | /entrar | `src/app/_layout.tsx` |
| Sem casa ou mais de uma sem escolha | /casas | `sessao.tsx` (`casa` nulo) |
| Morando sozinho(a) | Casa sem ranking entre moradores, liga continua; "Sua semana" | `ligaLigada`, `solo` |
| Partes desligadas (O que você usa) | some a aba Dinheiro, hábitos, carro, jogo | `perfil.ocultos`, `parte` no Criar |
| Dependente | permissões `PERMISSOES` (shop, own_tasks, mural, edit_tasks, bills, house, global_rank, task_ok) | `regras/acesso.ts`; RLS `my_perm` |
| Grátis (celular, planos ligados) | limites (30 tarefas por fazer, 60 gastos no mês, 3 contas e 3 tarefas que se repetem, 3 hábitos, 1 lista extra, 0 bolsos extras), gráficos borrados, anúncios depois de 7 dias | `regras/planos.ts`, `useTravas`, `mostraAnuncio` |
| Plus | sem limites, gráficos, moedas, recompensas, bolsos | idem |
| Web | Plus para todos, sem planos nem anúncios | `planoNoAparelho` |
| Admin do app (`app_admins`) | Benefícios, chaves de teste | `useAdminDoApp`, `chavesDoAdmin.ts` |
| Primeira visita numa seção | Prévia "Como funciona" | `Previa`, `PREVIAS` |
| Sem internet | selo "Sem internet", cópia do aparelho, fila | `SeloRede`, `fila.ts` |
| Sessão vencida | selo "Entre de novo para enviar" | `fila-regras.ts:49` |
| Fim do mês, 7 primeiros dias | resultado da liga | `useResultadoDaLiga` |

## 10. Navegação alternativa

- Sino (Para você, Novo no Homya), foto no alto (Seu perfil), tocar na aba aberta (volta ao alto), voltar com o nome de onde veio.
- Links: `homya://` (widgets), `https://homya.app/?convite=` (convite; único caminho no `apple-app-site-association`).
- Busca dentro da Ajuda; "Sugeridas para você" no Criar; fichas de atalho em Pessoal, Casa e Dinheiro; Resumo do Hoje leva a cada seção.
- Rotas antigas que redirecionam: /metas, /eu/rotina, /hoje/editar, /casa/notas, /casa/nota/[id].

## 11. Elementos escondidos ou só para alguns

- Só para o admin: Benefícios (catálogo das moedas), "Ver anúncios neste aparelho", "Liberar tudo"; painel `public/admin.html`.
- `JanelaInstalar` (instalar o PWA) só na web do celular.
- Plus, Recompensas e Moedas escondidos na web (`SoComPlanos`).
- Antigos `goals` de kind `meta` ficam fora das telas (`FORA`).
