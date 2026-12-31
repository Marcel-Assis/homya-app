# Inventário das telas, páginas e janelas

> Gerado por `npm run docs:gerar` a partir do código (rotas do Expo Router e componentes Janela*, Pagina*, Form*, Escolher*, Montar*). Cada linha diz a funcionalidade do catálogo que a cita; "—" é lacuna de catalogação. O inventário com a árvore de navegação e as condições de exibição, feito à mão na auditoria, está em [docs/audit/INVENTORY.md](../audit/INVENTORY.md).

## Rotas (63)

| Rota | Arquivo | Módulo | Funcionalidades |
|---|---|---|---|
| `/` | `src/app/(abas)/index.tsx` | hoje | `hoje`, `perfil.voce.hoje-junto-nivo` |
| `/adicionar` | `src/app/(abas)/adicionar.tsx` | widgets | `widgets` |
| `/analises` | `src/app/(abas)/analises.tsx` | dinheiro | `dinheiro.analises` |
| `/carro` | `src/app/(abas)/carro.tsx` | carro | `carro` |
| `/casa` | `src/app/(abas)/casa.tsx` | casa | `casa`, `casa.seda` |
| `/casa/filme/[id]` | `src/app/(abas)/casa/filme/[id].tsx` | filmes | `filmes` |
| `/casa/filmes` | `src/app/(abas)/casa/filmes.tsx` | filmes | `filmes` |
| `/casa/liga` | `src/app/(abas)/casa/liga.tsx` | gamificacao | `gamificacao.liga` |
| `/casa/morador/[id]` | `src/app/(abas)/casa/morador/[id].tsx` | casa | `casa.moradores` |
| `/casa/moradores` | `src/app/(abas)/casa/moradores.tsx` | casa | `casa.moradores` |
| `/casa/nota/[id]` | `src/app/(abas)/casa/nota/[id].tsx` | notas | `notas` |
| `/casa/pontos` | `src/app/(abas)/casa/pontos.tsx` | gamificacao | `gamificacao` |
| `/casa/quem-fez` | `src/app/(abas)/casa/quem-fez.tsx` | casa | `casa.quemfez` |
| `/casas` | `src/app/casas.tsx` | auth | `casa.trocar` |
| `/comodo/[id]` | `src/app/(abas)/comodo/[id].tsx` | casa | `casa.comodos` |
| `/compras` | `src/app/(abas)/compras.tsx` | compras | `compras`, `compras.lista`, `compras.seda` |
| `/compras/cardapio` | `src/app/(abas)/compras/cardapio/index.tsx` | compras | `compras.cardapio` |
| `/compras/cardapio/[id]` | `src/app/(abas)/compras/cardapio/[id].tsx` | compras | `compras.cardapio` |
| `/compras/cardapio/passos/[id]` | `src/app/(abas)/compras/cardapio/passos/[id].tsx` | compras | `compras.cardapio` |
| `/compras/compra/[id]` | `src/app/(abas)/compras/compra/[id].tsx` | compras | `compras.historico` |
| `/compras/lista/[k]` | `src/app/(abas)/compras/lista/[k].tsx` | compras | `compras.outras` |
| `/compras/produto/[k]` | `src/app/(abas)/compras/produto/[k].tsx` | compras | `compras.precos` |
| `/conta/[id]` | `src/app/(abas)/conta/[id].tsx` | dinheiro | `dinheiro.contas` |
| `/dinheiro` | `src/app/(abas)/dinheiro.tsx` | dinheiro | `dinheiro` |
| `/dinheiro/[...resto]` | `src/app/(abas)/dinheiro/[...resto].tsx` | dinheiro | `dinheiro` |
| `/entrar` | `src/app/entrar.tsx` | auth | `auth` |
| `/eu` | `src/app/(abas)/eu.tsx` | habitos | `perfil.voce`, `perfil.voce.levar-nivo` |
| `/eu/ajuda` | `src/app/(abas)/eu/ajuda.tsx` | perfil | `perfil.ajuda` |
| `/eu/ajustes` | `src/app/(abas)/eu/ajustes/index.tsx` | perfil | `perfil.ajustes` |
| `/eu/ajustes/avisos` | `src/app/(abas)/eu/ajustes/avisos.tsx` | notificacoes | `notificacoes`, `perfil.ajustes` |
| `/eu/aparencia` | `src/app/(abas)/eu/aparencia.tsx` | personalizacao | `personalizacao.aparencia` |
| `/eu/casas` | `src/app/(abas)/eu/casas.tsx` | perfil | `casa.trocar` |
| `/eu/homya2` | `src/app/(abas)/eu/homya2.tsx` | assistente | `assistente.area-h2` |
| `/eu/listas` | `src/app/(abas)/eu/listas.tsx` | habitos | `compras.outras` |
| `/eu/novidades` | `src/app/(abas)/eu/novidades.tsx` | perfil | `perfil.ajuda` |
| `/eu/perfil` | `src/app/(abas)/eu/perfil/index.tsx` | perfil | `perfil` |
| `/eu/plus` | `src/app/(abas)/eu/plus.tsx` | plus | `plus` |
| `/eu/semana` | `src/app/(abas)/eu/semana.tsx` | habitos | `habitos.semana` |
| `/financas` | `src/app/(abas)/financas.tsx` | dinheiro | `dinheiro`, `dinheiro.plano`, `dinheiro.seda` |
| `/financas/bolsos` | `src/app/(abas)/financas/bolsos.tsx` | dinheiro | `dinheiro.bolsos` |
| `/financas/categoria/[k]` | `src/app/(abas)/financas/categoria/[k].tsx` | dinheiro | `dinheiro.gastos` |
| `/financas/gastos` | `src/app/(abas)/financas/gastos.tsx` | dinheiro | `dinheiro.gastos` |
| `/financas/limites` | `src/app/(abas)/financas/limites.tsx` | dinheiro | `dinheiro.limites-por-area` |
| `/financas/renda` | `src/app/(abas)/financas/renda.tsx` | dinheiro | `dinheiro.renda-fontes` |
| `/habito/[id]` | `src/app/(abas)/habito/[id]/index.tsx` | habitos | `habitos.dieta`, `habitos.pagina` |
| `/habito/[id]/[ex]` | `src/app/(abas)/habito/[id]/[ex].tsx` | habitos.treino | `habitos.treino` |
| `/habito/[id]/corrida/[dia]` | `src/app/(abas)/habito/[id]/corrida/[dia].tsx` | habitos.corrida | `habitos.corrida` |
| `/habito/[id]/livro/[livro]` | `src/app/(abas)/habito/[id]/livro/[livro].tsx` | habitos.leitura | `habitos.leitura` |
| `/habito/[id]/materia/[sid]` | `src/app/(abas)/habito/[id]/materia/[sid].tsx` | habitos.estudo | `habitos.estudo` |
| `/historico` | `src/app/(abas)/historico.tsx` | compras | `compras.historico` |
| `/mercado` | `src/app/(abas)/mercado.tsx` | compras | `compras.finalizar`, `compras.mercado`, `design-system.computador` |
| `/mya` | `src/app/(abas)/mya.tsx` | assistente | `assistente.mya` |
| `/nota/[id]` | `src/app/(abas)/nota/[id].tsx` | notas | `notas` |
| `/notas` | `src/app/(abas)/notas.tsx` | notas | `notas` |
| `/oauth/consent` | `src/app/oauth/consent.tsx` | assistente | `assistente.area-h2`, `perfil.voce.levar-nivo` |
| `/pedir` | `src/app/(abas)/pedir.tsx` | assistente | `assistente.chat-h2`, `design-system.computador` |
| `/plano` | `src/app/(abas)/plano.tsx` | dinheiro | `dinheiro.plano` |
| `/projeto/[id]` | `src/app/(abas)/projeto/[id].tsx` | projetos | `projetos` |
| `/resumo` | `src/app/(abas)/resumo.tsx` | hoje | `hoje.resumodasemana` |
| `/rotina` | `src/app/(abas)/rotina.tsx` | rotina | `rotina` |
| `/rotina/[tipo]` | `src/app/(abas)/rotina/[tipo].tsx` | rotina | `rotina` |
| `/tarefas` | `src/app/(abas)/tarefas.tsx` | tarefas | `tarefas` |
| `/voce` | `src/app/(abas)/voce.tsx` | perfil | `perfil`, `perfil.ajustes`, `perfil.voce.hoje-junto-nivo` |

## Janelas, páginas montadas e formulários (105)

| Componente | Onde | Funcionalidades |
|---|---|---|
| `EscolherCasa` | `src/components/casa/Mais.tsx:108` | sem uso (possível código morto) |
| `EscolherRotina` | `src/components/rotina/PersonalizarRotina.tsx:28` | `P-ROTINA`, `rotina.personalizar` |
| `Etapas` | `src/components/ui/Etapas.tsx:35` | sem uso (possível código morto) |
| `FormContaNova` | `src/components/dinheiro/Janelas.tsx:138` | `dinheiro.contas` |
| `FormDieta` | `src/components/eu/FormDieta.tsx:66` | `habitos.dieta` |
| `FormGastoNovo` | `src/components/dinheiro/Janelas.tsx:142` | `dinheiro.gastos` |
| `FormHabito` | `src/components/eu/FormHabito.tsx:64` | `P-HABITO-COR`, `habitos.criar` |
| `FormObjetivo` | `src/components/dinheiro/Guardar.tsx:324` | `dinheiro.guardar` |
| `FormTarefaDaMeta` | `src/components/tarefas/JanelaTarefa.tsx:183` | sem uso (possível código morto) |
| `FormTarefaNova` | `src/components/tarefas/JanelaTarefa.tsx:187` | `tarefas.criar` |
| `Janela` | `src/components/ui/Janela.tsx:29` | peça do design system |
| `JanelaAbastecer` | `src/components/dinheiro/Carro.tsx:158` | `carro.abastecer` |
| `JanelaAceiteSaude` | `src/components/eu/AceiteSaude.tsx:20` | `perfil.conta` |
| `JanelaBemVindoPlus` | `src/components/eu/BemVindoPlus.tsx:28` | `plus` |
| `JanelaBloco` | `src/components/rotina/JanelaBloco.tsx:25` | `rotina.blocos` |
| `JanelaCadastro` | `src/components/dinheiro/Carro.tsx:91` | `carro.cadastrar` |
| `JanelaCarroFeito` | `src/components/dinheiro/Janelas.tsx:1785` | `carro.gastos` |
| `JanelaComida` | `src/components/eu/EspacoSeda.tsx:168` | `habitos.seda` |
| `JanelaComodo` | `src/components/casa/Janelas.tsx:214` | `casa.comodos` |
| `JanelaCompromisso` | `src/components/tarefas/JanelaCompromisso.tsx:19` | `agenda` |
| `JanelaConta` | `src/components/dinheiro/Janelas.tsx:105` | `dinheiro.contas` |
| `JanelaConvidarAgora` | `src/components/casa/ConvidarAgora.tsx:12` | `casa.convidar` |
| `JanelaDivisao` | `src/components/dinheiro/Plano.tsx:65` | sem uso (possível código morto) |
| `JanelaEditarCasa` | `src/components/casa/EditarCasa.tsx:16` | `P-CASA-VISUAL`, `casa.editar` |
| `JanelaEditarObjetivo` | `src/components/dinheiro/Guardar.tsx:250` | `dinheiro.guardar` |
| `JanelaEditarPerfil` | `src/components/eu/Perfil.tsx:51` | `perfil` |
| `JanelaEntrada` | `src/components/dinheiro/Janelas.tsx:1628` | `dinheiro.renda` |
| `JanelaEtapa` | `src/components/tarefas/Etapa.tsx:15` | `projetos` |
| `JanelaExcluir` | `src/components/eu/Conta.tsx:50` | `perfil.conta` |
| `JanelaExcluir` | `src/components/ui/Excluir.tsx:49` | sem uso (possível código morto) |
| `JanelaFale` | `src/components/eu/Ajuda.tsx:207` | `perfil.ajuda` |
| `JanelaFaxina` | `src/components/casa/Janelas.tsx:313` | `casa.faxina` |
| `JanelaGasto` | `src/components/dinheiro/Janelas.tsx:1094` | `dinheiro.gastos` |
| `JanelaGastos` | `src/components/dinheiro/Janelas.tsx:879` | `dinheiro.gastos` |
| `JanelaHabito` | `src/components/eu/JanelaHabito.tsx:38` | `habitos.criar` |
| `JanelaInstalar` | `src/components/hoje/Instalar.tsx:69` | `hoje.instalar` |
| `JanelaItem` | `src/components/compras/Item.tsx:19` | `compras.lista.item` |
| `JanelaItem` | `src/components/dinheiro/Carro.tsx:500` | `carro.gastos` |
| `JanelaKm` | `src/components/dinheiro/Carro.tsx:451` | `carro.km` |
| `JanelaLancar` | `src/components/dinheiro/Guardar.tsx:242` | `dinheiro.guardar` |
| `JanelaLeitura` | `src/components/eu/EspacoSeda.tsx:200` | `habitos.seda` |
| `JanelaLimite` | `src/components/dinheiro/Plano.tsx:196` | `dinheiro.plano` |
| `JanelaMercado` | `src/components/compras/Mercado.tsx:23` | `compras.mercado.escolher` |
| `JanelaMeta` | `src/components/casa/Janelas.tsx:50` | `P-CASA-META`, `gamificacao` |
| `JanelaMudarDia` | `src/components/rotina/JanelaMudarDia.tsx:25` | `rotina.mudardia` |
| `JanelaNoMeio` | `src/components/ui/NoMeio.tsx:11` | `design-system.computador` |
| `JanelaNota` | `src/components/compras/NotaFiscal.tsx:27` | `compras.notafiscal` |
| `JanelaNovaLista` | `src/components/compras/Outras.tsx:275` | `compras.outras` |
| `JanelaNovoBolso` | `src/components/dinheiro/Bolso.tsx:169` | `dinheiro.bolsos` |
| `JanelaObjetivo` | `src/components/dinheiro/Guardar.tsx:72` | `dinheiro.guardar` |
| `JanelaPagar` | `src/components/dinheiro/Janelas.tsx:685` | `dinheiro.contas.pagar` |
| `JanelaParte` | `src/components/dinheiro/Plano.tsx:167` | sem uso (possível código morto) |
| `JanelaPedirAvisos` | `src/components/hoje/PedirAvisos.tsx:18` | `notificacoes` |
| `JanelaPix` | `src/components/dinheiro/Janelas.tsx:1734` | `dinheiro.contas.dividir` |
| `JanelaPlanos` | `src/components/eu/Planos.tsx:60` | `plus` |
| `JanelaPreco` | `src/components/compras/Preco.tsx:24` | `compras.mercado.preco` |
| `JanelaPrevisao` | `src/components/dinheiro/PrevisaoPessoal.tsx:418` | `dinheiro.mes-flexivel` |
| `JanelaProjetos` | `src/components/tarefas/Projetos.tsx:21` | `projetos` |
| `JanelaReceita` | `src/components/compras/Cardapio.tsx:341` | `compras.cardapio.receita` |
| `JanelaRegistrar` | `src/components/compras/Registrar.tsx:27` | `compras.registrar` |
| `JanelaRemedio` | `src/components/tarefas/JanelaRemedio.tsx:42` | `remedios` |
| `JanelaRenda` | `src/components/dinheiro/Janelas.tsx:1479` | `dinheiro.renda` |
| `JanelaRendaDoBolso` | `src/components/dinheiro/Bolso.tsx:206` | `dinheiro.bolsos` |
| `JanelasDoCriar` | `src/components/Criar.tsx:66` | `busca`, `busca.adicionar` |
| `JanelaSeda` | `src/components/ui/JanelaSeda.tsx:19` | `design-system.seda` |
| `JanelaSenha` | `src/components/eu/Conta.tsx:98` | `perfil.conta` |
| `JanelaSobra` | `src/components/dinheiro/Sobra.tsx:33` | `dinheiro.resumo` |
| `JanelaSuporte` | `src/components/eu/Suporte.tsx:13` | `perfil.ajuda` |
| `JanelaTarefa` | `src/components/tarefas/JanelaTarefa.tsx:85` | `tarefas.criar` |
| `JanelaVerba` | `src/components/dinheiro/Carro.tsx:357` | `carro.verba` |
| `JanelaVoto` | `src/components/casa/Janelas.tsx:144` | `casa.votos` |
| `MontarArea` | `src/components/comecar/MontarArea.tsx:77` | `casa.montar`, `dinheiro.montarmes` |
| `MontarLimites` | `src/components/dinheiro/MontarLimites.tsx:29` | `dinheiro.limites-por-area` |
| `MontarRotina` | `src/components/rotina/MontarRotina.tsx:70` | `rotina.montar` |
| `Pagina` | `src/app/(abas)/eu/ajuda.tsx:5` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/ajustes/avisos.tsx:5` | corpo da rota (notificacoes, perfil.ajustes) |
| `Pagina` | `src/app/(abas)/eu/ajustes/index.tsx:4` | corpo da rota (perfil.ajustes) |
| `Pagina` | `src/app/(abas)/eu/aparencia.tsx:5` | corpo da rota (personalizacao.aparencia) |
| `Pagina` | `src/app/(abas)/eu/casas.tsx:5` | corpo da rota (casa.trocar) |
| `Pagina` | `src/app/(abas)/eu/novidades.tsx:8` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/perfil/index.tsx:10` | corpo da rota (perfil) |
| `PaginaBolsos` | `src/app/(abas)/financas/bolsos.tsx:21` | `dinheiro.bolsos` |
| `PaginaCardapio` | `src/components/compras/Cardapio.tsx:135` | `compras.cardapio` |
| `PaginaCompra` | `src/components/compras/UmaCompra.tsx:21` | `compras.historico` |
| `PaginaDaLiga` | `src/components/casa/Liga.tsx:33` | `gamificacao.liga` |
| `PaginaDaNota` | `src/components/casa/Notas.tsx:112` | `notas` |
| `PaginaDividir` | `src/components/dinheiro/Dividir.tsx:115` | `dinheiro.contas.dividir` |
| `PaginaDividirGasto` | `src/components/dinheiro/Dividir.tsx:432` | `dinheiro.contas.dividir` |
| `PaginaDoFilme` | `src/components/casa/Filmes.tsx:52` | `filmes` |
| `PaginaFilmes` | `src/components/casa/Filmes.tsx:42` | `filmes` |
| `PaginaGastos` | `src/app/(abas)/financas/gastos.tsx:25` | `dinheiro.gastos` |
| `PaginaHomya2` | `src/app/(abas)/eu/homya2.tsx:26` | `assistente.area-h2` |
| `PaginaLimites` | `src/app/(abas)/financas/limites.tsx:5` | `dinheiro.limites-por-area` |
| `PaginaMorador` | `src/components/casa/Morador.tsx:27` | `casa.moradores` |
| `PaginaMoradores` | `src/components/casa/Moradores.tsx:15` | `casa.moradores` |
| `PaginaNotas` | `src/components/casa/Notas.tsx:90` | `notas` |
| `PaginaPassos` | `src/components/compras/Cardapio.tsx:718` | `compras.cardapio.detalhes`, `compras.cardapio.passos` |
| `PaginaPerfil` | `src/components/eu/Perfil.tsx:21` | `perfil` |
| `PaginaPontos` | `src/components/casa/Pontos.tsx:54` | `gamificacao` |
| `PaginaProduto` | `src/components/compras/Produto.tsx:13` | `compras.precos` |
| `PaginaQuemFez` | `src/components/casa/QuemFez.tsx:33` | `casa.quemfez` |
| `PaginaReceita` | `src/components/compras/Cardapio.tsx:532` | `compras.cardapio.detalhes`, `compras.cardapio.receita` |
| `PaginaResumo` | `src/app/(abas)/resumo.tsx:41` | `hoje.resumodasemana` |
| `PaginaRotina` | `src/app/(abas)/rotina.tsx:40` | `rotina` |
| `PaginaSemana` | `src/app/(abas)/eu/semana.tsx:5` | `habitos.semana` |
