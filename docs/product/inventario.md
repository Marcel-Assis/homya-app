# Inventário das telas, páginas e janelas

> Gerado por `npm run docs:gerar` a partir do código (rotas do Expo Router e componentes Janela*, Pagina*, Form*, Escolher*, Montar*). Cada linha diz a funcionalidade do catálogo que a cita; "—" é lacuna de catalogação. O inventário com a árvore de navegação e as condições de exibição, feito à mão na auditoria, está em [docs/audit/INVENTORY.md](../audit/INVENTORY.md).

## Rotas (76)

| Rota | Arquivo | Módulo | Funcionalidades |
|---|---|---|---|
| `/` | `src/app/(abas)/index.tsx` | hoje | `hoje` |
| `/analises` | `src/app/(abas)/analises.tsx` | dinheiro | `dinheiro.analises` |
| `/carro` | `src/app/(abas)/carro.tsx` | carro | `carro` |
| `/casa` | `src/app/(abas)/casa.tsx` | casa | `casa` |
| `/casa/atividade` | `src/app/(abas)/casa/atividade.tsx` | casa | `casa.nacasa` |
| `/casa/filme/[id]` | `src/app/(abas)/casa/filme/[id].tsx` | filmes | `filmes` |
| `/casa/filmes` | `src/app/(abas)/casa/filmes.tsx` | filmes | `filmes` |
| `/casa/liga` | `src/app/(abas)/casa/liga.tsx` | gamificacao | `gamificacao.liga` |
| `/casa/morador/[id]` | `src/app/(abas)/casa/morador/[id].tsx` | casa | `casa.moradores` |
| `/casa/moradores` | `src/app/(abas)/casa/moradores.tsx` | casa | `casa.moradores` |
| `/casa/mural` | `src/app/(abas)/casa/mural.tsx` | casa | `casa.mural` |
| `/casa/nota/[id]` | `src/app/(abas)/casa/nota/[id].tsx` | notas | `notas` |
| `/casa/notas` | `src/app/(abas)/casa/notas.tsx` | notas | `notas` |
| `/casa/pontos` | `src/app/(abas)/casa/pontos.tsx` | gamificacao | `gamificacao` |
| `/casa/quem-fez` | `src/app/(abas)/casa/quem-fez.tsx` | casa | `casa.quemfez` |
| `/casas` | `src/app/casas.tsx` | auth | `casa.trocar` |
| `/comodo/[id]` | `src/app/(abas)/comodo/[id].tsx` | casa | `casa.comodos` |
| `/compras` | `src/app/(abas)/compras.tsx` | compras | `compras`, `compras.lista` |
| `/compras/compra/[id]` | `src/app/(abas)/compras/compra/[id].tsx` | compras | `compras.historico` |
| `/compras/lista/[k]` | `src/app/(abas)/compras/lista/[k].tsx` | compras | `compras.outras` |
| `/compras/mercado-da-casa` | `src/app/(abas)/compras/mercado-da-casa.tsx` | compras | `compras.precos` |
| `/compras/produto/[k]` | `src/app/(abas)/compras/produto/[k].tsx` | compras | `compras.precos` |
| `/conta/[id]` | `src/app/(abas)/conta/[id].tsx` | dinheiro | `dinheiro.contas` |
| `/dinheiro` | `src/app/(abas)/dinheiro.tsx` | dinheiro | `dinheiro` |
| `/dinheiro/bolsos` | `src/app/(abas)/dinheiro/bolsos.tsx` | dinheiro | `dinheiro.bolsos` |
| `/dinheiro/categoria/[k]` | `src/app/(abas)/dinheiro/categoria/[k].tsx` | dinheiro | `dinheiro.gastos` |
| `/dinheiro/gastos` | `src/app/(abas)/dinheiro/gastos.tsx` | dinheiro | `dinheiro.gastos` |
| `/dinheiro/objetivo/[id]` | `src/app/(abas)/dinheiro/objetivo/[id].tsx` | dinheiro | `dinheiro.guardar` |
| `/entrar` | `src/app/entrar.tsx` | auth | `auth` |
| `/eu` | `src/app/(abas)/eu.tsx` | habitos | `habitos` |
| `/eu/ajuda` | `src/app/(abas)/eu/ajuda.tsx` | perfil | `perfil.ajuda` |
| `/eu/ajustes` | `src/app/(abas)/eu/ajustes/index.tsx` | perfil | `perfil.ajustes` |
| `/eu/ajustes/avisos` | `src/app/(abas)/eu/ajustes/avisos.tsx` | notificacoes | `notificacoes` |
| `/eu/ajustes/pausa` | `src/app/(abas)/eu/ajustes/pausa.tsx` | perfil | `perfil.pausa` |
| `/eu/aparencia` | `src/app/(abas)/eu/aparencia.tsx` | personalizacao | `personalizacao.aparencia` |
| `/eu/beneficios` | `src/app/(abas)/eu/beneficios.tsx` | gamificacao | `gamificacao.beneficios` |
| `/eu/casas` | `src/app/(abas)/eu/casas.tsx` | perfil | `casa.trocar` |
| `/eu/homya2` | `src/app/(abas)/eu/homya2.tsx` | assistente | `assistente.area-h2` |
| `/eu/listas` | `src/app/(abas)/eu/listas.tsx` | habitos | `compras.outras` |
| `/eu/mensagens` | `src/app/(abas)/eu/mensagens.tsx` | notificacoes | `perfil.ajuda` |
| `/eu/moedas` | `src/app/(abas)/eu/moedas.tsx` | gamificacao | `gamificacao.moedas` |
| `/eu/novidades` | `src/app/(abas)/eu/novidades.tsx` | perfil | `perfil.ajuda` |
| `/eu/perfil` | `src/app/(abas)/eu/perfil/index.tsx` | perfil | `perfil` |
| `/eu/perfil/bordas` | `src/app/(abas)/eu/perfil/bordas.tsx` | gamificacao | `gamificacao.bordas` |
| `/eu/perfil/titulo` | `src/app/(abas)/eu/perfil/titulo.tsx` | gamificacao | `gamificacao.bordas` |
| `/eu/personalizar` | `src/app/(abas)/eu/personalizar/index.tsx` | personalizacao | `personalizacao` |
| `/eu/personalizar/[secao]` | `src/app/(abas)/eu/personalizar/[secao].tsx` | personalizacao | `personalizacao` |
| `/eu/plus` | `src/app/(abas)/eu/plus.tsx` | plus | `plus` |
| `/eu/recompensas` | `src/app/(abas)/eu/recompensas.tsx` | gamificacao | `gamificacao.moedas` |
| `/eu/rotina` | `src/app/(abas)/eu/rotina/index.tsx` | rotina | `rotina` |
| `/eu/semana` | `src/app/(abas)/eu/semana.tsx` | habitos | `habitos.semana` |
| `/h2` | `src/app/(abas)/h2/index.tsx` | assistente | `assistente.visual-h2` |
| `/h2/conversa` | `src/app/(abas)/h2/conversa.tsx` | assistente | `assistente.chat-h2` |
| `/h2/perfil` | `src/app/(abas)/h2/perfil.tsx` | assistente | `assistente.visual-h2` |
| `/h2/planejar` | `src/app/(abas)/h2/planejar.tsx` | assistente | `assistente.visual-h2` |
| `/h2/vida` | `src/app/(abas)/h2/vida.tsx` | assistente | `assistente.visual-h2` |
| `/habito/[id]` | `src/app/(abas)/habito/[id]/index.tsx` | habitos | `habitos.dieta`, `habitos.pagina` |
| `/habito/[id]/[ex]` | `src/app/(abas)/habito/[id]/[ex].tsx` | habitos.treino | `habitos.treino` |
| `/habito/[id]/corrida/[dia]` | `src/app/(abas)/habito/[id]/corrida/[dia].tsx` | habitos.corrida | `habitos.corrida` |
| `/habito/[id]/livro/[livro]` | `src/app/(abas)/habito/[id]/livro/[livro].tsx` | habitos.leitura | `habitos.leitura` |
| `/habito/[id]/materia/[sid]` | `src/app/(abas)/habito/[id]/materia/[sid].tsx` | habitos.estudo | `habitos.estudo` |
| `/historico` | `src/app/(abas)/historico.tsx` | compras | `compras.historico` |
| `/hoje/assistente` | `src/app/(abas)/hoje/assistente.tsx` | assistente | `assistente`, `assistente.revisao` |
| `/hoje/editar` | `src/app/(abas)/hoje/editar.tsx` | hoje | `hoje.editar` |
| `/hoje/memoria` | `src/app/(abas)/hoje/memoria.tsx` | assistente | `assistente.memoria` |
| `/mercado` | `src/app/(abas)/mercado.tsx` | compras | `compras.finalizar`, `compras.mercado` |
| `/metas` | `src/app/(abas)/metas.tsx` | habitos | `rotina` |
| `/nota/[id]` | `src/app/(abas)/nota/[id].tsx` | notas | `notas` |
| `/notas` | `src/app/(abas)/notas.tsx` | notas | `notas` |
| `/oauth/consent` | `src/app/oauth/consent.tsx` | assistente | `assistente.area-h2` |
| `/plano` | `src/app/(abas)/plano.tsx` | dinheiro | `dinheiro.plano` |
| `/projeto/[id]` | `src/app/(abas)/projeto/[id].tsx` | projetos | `projetos` |
| `/rotina` | `src/app/(abas)/rotina.tsx` | rotina | `rotina` |
| `/rotina/[tipo]` | `src/app/(abas)/rotina/[tipo].tsx` | rotina | `rotina` |
| `/tarefas` | `src/app/(abas)/tarefas.tsx` | tarefas | `tarefas` |
| `/voce` | `src/app/(abas)/voce.tsx` | perfil | `perfil` |

## Janelas, páginas montadas e formulários (116)

| Componente | Onde | Funcionalidades |
|---|---|---|
| `EscolherAtalhos` | `src/components/casa/AtalhosDaCasa.tsx:104` | `P-ATALHOS-CASA` |
| `EscolherAtalhosDaSecao` | `src/components/comum/AtalhosEditaveis.tsx:39` | `P-ATALHOS-PESSOAL`, `personalizacao.atalhos` |
| `EscolherCasa` | `src/components/casa/Mais.tsx:82` | `P-ATALHOS-CASA` |
| `EscolherCompras` | `src/components/comum/Personalizar.tsx:48` | `P-COMPRAS-BLOCOS`, `personalizacao.blocos` |
| `EscolherPaleta` | `src/components/EscolherPaleta.tsx:10` | `P-APARENCIA-COR`, `personalizacao.aparencia` |
| `EscolherResumo` | `src/components/hoje/Resumo.tsx:171` | `P-HOJE-RESUMO`, `hoje.resumo` |
| `EscolherRotina` | `src/components/rotina/PersonalizarRotina.tsx:29` | `P-ROTINA`, `rotina.personalizar` |
| `Etapas` | `src/components/ui/Etapas.tsx:35` | sem uso (possível código morto) |
| `FormDieta` | `src/components/eu/FormDieta.tsx:66` | `habitos.dieta` |
| `FormHabito` | `src/components/eu/FormHabito.tsx:54` | `P-HABITO-COR`, `habitos.criar` |
| `FormObjetivo` | `src/components/dinheiro/Guardar.tsx:324` | `dinheiro.guardar` |
| `FormTarefaDaMeta` | `src/components/tarefas/JanelaTarefa.tsx:125` | sem uso (possível código morto) |
| `Janela` | `src/components/ui/Janela.tsx:25` | peça do design system |
| `JanelaAbastecer` | `src/components/dinheiro/Carro.tsx:162` | `carro.abastecer` |
| `JanelaBanco` | `src/components/dinheiro/Banco.tsx:15` | `dinheiro.conferir` |
| `JanelaBeneficio` | `src/components/eu/Beneficios.tsx:25` | `gamificacao.beneficios` |
| `JanelaBloco` | `src/components/rotina/JanelaBloco.tsx:25` | `rotina.blocos` |
| `JanelaCadastro` | `src/components/dinheiro/Carro.tsx:90` | `carro.cadastrar` |
| `JanelaCarroFeito` | `src/components/dinheiro/Janelas.tsx:1562` | `carro.gastos` |
| `JanelaCodigo` | `src/components/compras/CodigoDeBarras.tsx:16` | `compras.codigodebarras` |
| `JanelaComodo` | `src/components/casa/Janelas.tsx:214` | `casa.comodos` |
| `JanelaCompromisso` | `src/components/tarefas/JanelaCompromisso.tsx:18` | `agenda` |
| `JanelaConta` | `src/components/dinheiro/Janelas.tsx:97` | `dinheiro.contas` |
| `JanelaConvidarAgora` | `src/components/casa/ConvidarAgora.tsx:10` | `casa.convidar` |
| `JanelaDivisao` | `src/components/dinheiro/Plano.tsx:65` | `dinheiro.plano` |
| `JanelaDoItem` | `src/components/eu/Moedas.tsx:19` | `gamificacao.moedas` |
| `JanelaEditarCasa` | `src/components/casa/EditarCasa.tsx:18` | `P-CASA-VISUAL`, `casa.editar` |
| `JanelaEditarObjetivo` | `src/components/dinheiro/Guardar.tsx:250` | `dinheiro.guardar` |
| `JanelaEditarPerfil` | `src/components/eu/Perfil.tsx:136` | `perfil` |
| `JanelaEmCasa` | `src/components/compras/EmCasa.tsx:15` | `compras.lista.emcasa` |
| `JanelaEntrada` | `src/components/dinheiro/Janelas.tsx:1412` | `dinheiro.renda` |
| `JanelaEtapa` | `src/components/tarefas/Etapa.tsx:15` | `projetos` |
| `JanelaExcluir` | `src/components/eu/Conta.tsx:48` | `perfil.conta` |
| `JanelaExcluir` | `src/components/ui/Excluir.tsx:49` | sem uso (possível código morto) |
| `JanelaFale` | `src/components/eu/Ajuda.tsx:175` | `perfil.ajuda` |
| `JanelaFaxina` | `src/components/casa/Janelas.tsx:313` | `casa.faxina` |
| `JanelaGasto` | `src/components/dinheiro/Janelas.tsx:978` | `dinheiro.gastos` |
| `JanelaGastos` | `src/components/dinheiro/Janelas.tsx:766` | `dinheiro.gastos` |
| `JanelaHabito` | `src/components/eu/JanelaHabito.tsx:37` | `habitos.criar` |
| `JanelaIdeias` | `src/components/eu/JanelaIdeias.tsx:21` | `habitos.ideias` |
| `JanelaIdeias` | `src/components/tarefas/Ideias.tsx:21` | `tarefas.ideias` |
| `JanelaInstalar` | `src/components/hoje/Instalar.tsx:72` | `hoje.instalar` |
| `JanelaItem` | `src/components/compras/Item.tsx:19` | `compras.lista.item` |
| `JanelaItem` | `src/components/dinheiro/Carro.tsx:468` | `carro.gastos` |
| `JanelaKm` | `src/components/dinheiro/Carro.tsx:419` | `carro.km` |
| `JanelaLancar` | `src/components/dinheiro/Guardar.tsx:242` | `dinheiro.guardar` |
| `JanelaLimite` | `src/components/dinheiro/Plano.tsx:196` | `dinheiro.plano` |
| `JanelaMercado` | `src/components/compras/Mercado.tsx:23` | `compras.mercado.escolher` |
| `JanelaMeta` | `src/components/casa/Janelas.tsx:50` | `P-CASA-META`, `gamificacao` |
| `JanelaMudarDia` | `src/components/rotina/JanelaMudarDia.tsx:25` | `rotina.mudardia` |
| `JanelaNota` | `src/components/compras/NotaFiscal.tsx:26` | `compras.notafiscal`, `compras.precos.compartilhar` |
| `JanelaNovaLista` | `src/components/compras/Outras.tsx:273` | `compras.outras` |
| `JanelaNovoBolso` | `src/components/dinheiro/Bolso.tsx:143` | `dinheiro.bolsos` |
| `JanelaObjetivo` | `src/components/dinheiro/Guardar.tsx:72` | `dinheiro.guardar` |
| `JanelaPagar` | `src/components/dinheiro/Janelas.tsx:582` | `dinheiro.contas.pagar` |
| `JanelaParte` | `src/components/dinheiro/Plano.tsx:167` | `dinheiro.plano` |
| `JanelaPix` | `src/components/dinheiro/Janelas.tsx:1511` | `dinheiro.contas.dividir` |
| `JanelaPlanoPessoal` | `src/components/rotina/JanelaPlanoPessoal.tsx:348` | `rotina.validarplano` |
| `JanelaPlanos` | `src/components/eu/Planos.tsx:22` | `plus` |
| `JanelaPreco` | `src/components/compras/Preco.tsx:22` | `compras.mercado.preco` |
| `JanelaProjetos` | `src/components/tarefas/Projetos.tsx:19` | `projetos` |
| `JanelaRegistrar` | `src/components/compras/Registrar.tsx:25` | `compras.registrar` |
| `JanelaRemedio` | `src/components/tarefas/JanelaRemedio.tsx:41` | `remedios` |
| `JanelaRenda` | `src/components/dinheiro/Janelas.tsx:1271` | `dinheiro.renda` |
| `JanelaRendaDoBolso` | `src/components/dinheiro/Bolso.tsx:180` | `dinheiro.bolsos` |
| `JanelasDoCriar` | `src/components/Criar.tsx:60` | `busca` |
| `JanelaSenha` | `src/components/eu/Conta.tsx:96` | `perfil.conta` |
| `JanelaSobra` | `src/components/dinheiro/Sobra.tsx:33` | `dinheiro.resumo` |
| `JanelaSuporte` | `src/components/eu/Suporte.tsx:13` | `perfil.ajuda` |
| `JanelaTarefa` | `src/components/tarefas/JanelaTarefa.tsx:76` | `tarefas.criar` |
| `JanelaVerba` | `src/components/dinheiro/Carro.tsx:325` | `carro.verba` |
| `JanelaVoto` | `src/components/casa/Janelas.tsx:144` | `casa.votos` |
| `MontarCasa` | `src/components/casa/MontarCasa.tsx:31` | `casa.montar` |
| `MontarMes` | `src/components/dinheiro/MontarMes.tsx:33` | `dinheiro.montarmes` |
| `MontarRotina` | `src/components/rotina/MontarRotina.tsx:70` | `rotina.montar` |
| `Pagina` | `src/app/(abas)/eu/ajuda.tsx:5` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/ajustes/avisos.tsx:5` | corpo da rota (notificacoes) |
| `Pagina` | `src/app/(abas)/eu/ajustes/index.tsx:5` | corpo da rota (perfil.ajustes) |
| `Pagina` | `src/app/(abas)/eu/ajustes/pausa.tsx:7` | corpo da rota (perfil.pausa) |
| `Pagina` | `src/app/(abas)/eu/aparencia.tsx:5` | corpo da rota (personalizacao.aparencia) |
| `Pagina` | `src/app/(abas)/eu/casas.tsx:5` | corpo da rota (casa.trocar) |
| `Pagina` | `src/app/(abas)/eu/mensagens.tsx:8` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/moedas.tsx:27` | corpo da rota (gamificacao.moedas) |
| `Pagina` | `src/app/(abas)/eu/novidades.tsx:8` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/perfil/bordas.tsx:5` | corpo da rota (gamificacao.bordas) |
| `Pagina` | `src/app/(abas)/eu/perfil/index.tsx:10` | corpo da rota (perfil) |
| `Pagina` | `src/app/(abas)/eu/perfil/titulo.tsx:5` | corpo da rota (gamificacao.bordas) |
| `Pagina` | `src/app/(abas)/eu/personalizar/index.tsx:13` | corpo da rota (personalizacao) |
| `Pagina` | `src/app/(abas)/eu/plus.tsx:22` | corpo da rota (plus) |
| `Pagina` | `src/app/(abas)/eu/recompensas.tsx:110` | corpo da rota (gamificacao.moedas) |
| `PaginaAssistente` | `src/app/(abas)/hoje/assistente.tsx:23` | `assistente.revisao` |
| `PaginaBolsos` | `src/app/(abas)/dinheiro/bolsos.tsx:22` | `dinheiro.bolsos` |
| `PaginaBordas` | `src/components/eu/Perfil.tsx:312` | `gamificacao.bordas` |
| `PaginaCompra` | `src/components/compras/UmaCompra.tsx:21` | `compras.historico` |
| `PaginaDaLiga` | `src/components/casa/Liga.tsx:30` | `gamificacao.liga` |
| `PaginaDaNota` | `src/components/casa/Notas.tsx:112` | `notas` |
| `PaginaDividir` | `src/components/dinheiro/Dividir.tsx:115` | `dinheiro.contas.dividir` |
| `PaginaDividirGasto` | `src/components/dinheiro/Dividir.tsx:414` | `dinheiro.contas.dividir` |
| `PaginaDoFilme` | `src/components/casa/Filmes.tsx:52` | `filmes` |
| `PaginaFilmes` | `src/components/casa/Filmes.tsx:42` | `filmes` |
| `PaginaGastos` | `src/app/(abas)/dinheiro/gastos.tsx:26` | `dinheiro.gastos` |
| `PaginaHomya2` | `src/app/(abas)/eu/homya2.tsx:26` | `assistente.area-h2` |
| `PaginaMemoria` | `src/app/(abas)/hoje/memoria.tsx:22` | `assistente.memoria` |
| `PaginaMercadoDaCasa` | `src/components/compras/MercadoDaCasa.tsx:19` | `compras.precos` |
| `PaginaMorador` | `src/components/casa/Morador.tsx:23` | `casa.moradores` |
| `PaginaMoradores` | `src/components/casa/Moradores.tsx:15` | `casa.moradores` |
| `PaginaMural` | `src/components/casa/Mural.tsx:52` | `casa.mural` |
| `PaginaNaCasa` | `src/components/casa/NaCasa.tsx:23` | `casa.nacasa` |
| `PaginaNotas` | `src/components/casa/Notas.tsx:90` | `notas` |
| `PaginaPerfil` | `src/components/eu/Perfil.tsx:84` | `perfil` |
| `PaginaPontos` | `src/components/casa/Pontos.tsx:54` | `gamificacao` |
| `PaginaProduto` | `src/components/compras/Produto.tsx:13` | `compras.precos` |
| `PaginaQuemFez` | `src/components/casa/QuemFez.tsx:42` | `casa.quemfez` |
| `PaginaRotina` | `src/app/(abas)/rotina.tsx:43` | `rotina` |
| `PaginaSemana` | `src/app/(abas)/eu/semana.tsx:15` | `habitos.semana` |
| `PaginaTitulo` | `src/components/eu/Perfil.tsx:294` | `gamificacao.bordas` |
