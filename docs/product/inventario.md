# Inventário das telas, páginas e janelas

> Gerado por `npm run docs:gerar` a partir do código (rotas do Expo Router e componentes Janela*, Pagina*, Form*, Escolher*, Montar*). Cada linha diz a funcionalidade do catálogo que a cita; "—" é lacuna de catalogação. O inventário com a árvore de navegação e as condições de exibição, feito à mão na auditoria, está em [docs/audit/INVENTORY.md](../audit/INVENTORY.md).

## Rotas (87)

| Rota | Arquivo | Módulo | Funcionalidades |
|---|---|---|---|
| `/` | `src/app/(abas)/index.tsx` | hoje | `hoje` |
| `/analises` | `src/app/(abas)/analises.tsx` | dinheiro | `dinheiro.analises` |
| `/carro` | `src/app/(abas)/carro.tsx` | carro | `carro` |
| `/casa` | `src/app/(abas)/casa.tsx` | casa | `casa`, `casa.seda` |
| `/casa/atividade` | `src/app/(abas)/casa/atividade.tsx` | casa | `casa.nacasa` |
| `/casa/filme/[id]` | `src/app/(abas)/casa/filme/[id].tsx` | filmes | `filmes` |
| `/casa/filmes` | `src/app/(abas)/casa/filmes.tsx` | filmes | `filmes` |
| `/casa/liga` | `src/app/(abas)/casa/liga.tsx` | gamificacao | `gamificacao.liga` |
| `/casa/morador/[id]` | `src/app/(abas)/casa/morador/[id].tsx` | casa | `casa.moradores` |
| `/casa/moradores` | `src/app/(abas)/casa/moradores.tsx` | casa | `casa.moradores` |
| `/casa/mural` | `src/app/(abas)/casa/mural.tsx` | casa | `casa.mural` |
| `/casa/nota/[id]` | `src/app/(abas)/casa/nota/[id].tsx` | notas | `notas` |
| `/casa/notas` | `src/app/(abas)/casa/notas.tsx` | notas | `notas` |
| `/casa/pets` | `src/app/(abas)/casa/pets.tsx` | casa | `casa.pets` |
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
| `/compras/mercado-da-casa` | `src/app/(abas)/compras/mercado-da-casa.tsx` | compras | `compras.precos` |
| `/compras/produto/[k]` | `src/app/(abas)/compras/produto/[k].tsx` | compras | `compras.precos` |
| `/compras/ritmo` | `src/app/(abas)/compras/ritmo/index.tsx` | compras | `compras.ritmo` |
| `/compras/ritmo/[k]` | `src/app/(abas)/compras/ritmo/[k].tsx` | compras | `compras.ritmo` |
| `/conta/[id]` | `src/app/(abas)/conta/[id].tsx` | dinheiro | `dinheiro.contas` |
| `/dinheiro` | `src/app/(abas)/dinheiro.tsx` | dinheiro | `dinheiro` |
| `/dinheiro/[...resto]` | `src/app/(abas)/dinheiro/[...resto].tsx` | dinheiro | `dinheiro` |
| `/entrar` | `src/app/entrar.tsx` | auth | `auth` |
| `/eu` | `src/app/(abas)/eu.tsx` | habitos | `habitos`, `habitos.seda` |
| `/eu/ajuda` | `src/app/(abas)/eu/ajuda.tsx` | perfil | `perfil.ajuda` |
| `/eu/ajustes` | `src/app/(abas)/eu/ajustes/index.tsx` | perfil | `perfil.ajustes` |
| `/eu/ajustes/avisos` | `src/app/(abas)/eu/ajustes/avisos.tsx` | notificacoes | `notificacoes`, `perfil.ajustes` |
| `/eu/ajustes/pausa` | `src/app/(abas)/eu/ajustes/pausa.tsx` | perfil | `perfil.pausa` |
| `/eu/aparencia` | `src/app/(abas)/eu/aparencia.tsx` | personalizacao | `personalizacao.aparencia` |
| `/eu/casas` | `src/app/(abas)/eu/casas.tsx` | perfil | `casa.trocar` |
| `/eu/homya2` | `src/app/(abas)/eu/homya2.tsx` | assistente | `assistente.area-h2` |
| `/eu/listas` | `src/app/(abas)/eu/listas.tsx` | habitos | `compras.outras` |
| `/eu/mensagens` | `src/app/(abas)/eu/mensagens.tsx` | notificacoes | `perfil.ajuda` |
| `/eu/mya` | `src/app/(abas)/eu/mya.tsx` | assistente | `assistente.mya` |
| `/eu/novidades` | `src/app/(abas)/eu/novidades.tsx` | perfil | `perfil.ajuda` |
| `/eu/perfil` | `src/app/(abas)/eu/perfil/index.tsx` | perfil | `perfil` |
| `/eu/perfil/bordas` | `src/app/(abas)/eu/perfil/bordas.tsx` | gamificacao | `gamificacao.bordas` |
| `/eu/perfil/titulo` | `src/app/(abas)/eu/perfil/titulo.tsx` | gamificacao | `gamificacao.bordas` |
| `/eu/personalizar` | `src/app/(abas)/eu/personalizar/index.tsx` | personalizacao | `personalizacao` |
| `/eu/personalizar/[secao]` | `src/app/(abas)/eu/personalizar/[secao].tsx` | personalizacao | `personalizacao` |
| `/eu/plus` | `src/app/(abas)/eu/plus.tsx` | plus | `plus` |
| `/eu/rotina` | `src/app/(abas)/eu/rotina/index.tsx` | rotina | `rotina` |
| `/eu/semana` | `src/app/(abas)/eu/semana.tsx` | habitos | `habitos.semana` |
| `/financas` | `src/app/(abas)/financas.tsx` | dinheiro | `dinheiro`, `dinheiro.seda` |
| `/financas/bolsos` | `src/app/(abas)/financas/bolsos.tsx` | dinheiro | `dinheiro.bolsos` |
| `/financas/calendario` | `src/app/(abas)/financas/calendario.tsx` | dinheiro | `dinheiro.mes-flexivel` |
| `/financas/categoria/[k]` | `src/app/(abas)/financas/categoria/[k].tsx` | dinheiro | `dinheiro.gastos` |
| `/financas/checkup` | `src/app/(abas)/financas/checkup.tsx` | dinheiro | `dinheiro.checkup` |
| `/financas/coach` | `src/app/(abas)/financas/coach.tsx` | dinheiro | `dinheiro.coach-negociar` |
| `/financas/dividas` | `src/app/(abas)/financas/dividas.tsx` | dinheiro | `dinheiro.dividas-rota` |
| `/financas/gastos` | `src/app/(abas)/financas/gastos.tsx` | dinheiro | `dinheiro.gastos` |
| `/financas/imprevisto` | `src/app/(abas)/financas/imprevisto.tsx` | dinheiro | `dinheiro.mes-flexivel` |
| `/financas/limites` | `src/app/(abas)/financas/limites.tsx` | dinheiro | `dinheiro.limites-por-area` |
| `/financas/negociar` | `src/app/(abas)/financas/negociar.tsx` | dinheiro | `dinheiro.coach-negociar` |
| `/financas/objetivo/[id]` | `src/app/(abas)/financas/objetivo/[id].tsx` | dinheiro | `dinheiro.guardar` |
| `/financas/objetivos` | `src/app/(abas)/financas/objetivos.tsx` | dinheiro | `dinheiro.caminho` |
| `/financas/parcelas` | `src/app/(abas)/financas/parcelas.tsx` | dinheiro | `dinheiro.parcelas-cartao` |
| `/financas/quitei` | `src/app/(abas)/financas/quitei.tsx` | dinheiro | `dinheiro.checkup` |
| `/financas/renda` | `src/app/(abas)/financas/renda.tsx` | dinheiro | `dinheiro.renda-fontes` |
| `/financas/virada` | `src/app/(abas)/financas/virada.tsx` | dinheiro | `dinheiro.mes-flexivel` |
| `/habito/[id]` | `src/app/(abas)/habito/[id]/index.tsx` | habitos | `habitos.dieta`, `habitos.pagina` |
| `/habito/[id]/[ex]` | `src/app/(abas)/habito/[id]/[ex].tsx` | habitos.treino | `habitos.treino` |
| `/habito/[id]/corrida/[dia]` | `src/app/(abas)/habito/[id]/corrida/[dia].tsx` | habitos.corrida | `habitos.corrida` |
| `/habito/[id]/livro/[livro]` | `src/app/(abas)/habito/[id]/livro/[livro].tsx` | habitos.leitura | `habitos.leitura` |
| `/habito/[id]/materia/[sid]` | `src/app/(abas)/habito/[id]/materia/[sid].tsx` | habitos.estudo | `habitos.estudo` |
| `/historico` | `src/app/(abas)/historico.tsx` | compras | `compras.historico` |
| `/mercado` | `src/app/(abas)/mercado.tsx` | compras | `compras.finalizar`, `compras.mercado`, `design-system.computador` |
| `/metas` | `src/app/(abas)/metas.tsx` | habitos | `rotina` |
| `/nota/[id]` | `src/app/(abas)/nota/[id].tsx` | notas | `notas` |
| `/notas` | `src/app/(abas)/notas.tsx` | notas | `notas` |
| `/oauth/consent` | `src/app/oauth/consent.tsx` | assistente | `assistente.area-h2` |
| `/pedir` | `src/app/(abas)/pedir.tsx` | assistente | `assistente.chat-h2`, `design-system.computador` |
| `/plano` | `src/app/(abas)/plano.tsx` | dinheiro | `dinheiro.plano` |
| `/projeto/[id]` | `src/app/(abas)/projeto/[id].tsx` | projetos | `projetos` |
| `/rotina` | `src/app/(abas)/rotina.tsx` | rotina | `rotina` |
| `/rotina/[tipo]` | `src/app/(abas)/rotina/[tipo].tsx` | rotina | `rotina` |
| `/tarefas` | `src/app/(abas)/tarefas.tsx` | tarefas | `tarefas` |
| `/voce` | `src/app/(abas)/voce.tsx` | perfil | `perfil`, `perfil.ajustes` |

## Janelas, páginas montadas e formulários (136)

| Componente | Onde | Funcionalidades |
|---|---|---|
| `EscolherAtalhos` | `src/components/casa/AtalhosDaCasa.tsx:104` | `P-ATALHOS-CASA` |
| `EscolherAtalhosDaSecao` | `src/components/comum/AtalhosEditaveis.tsx:39` | `P-ATALHOS-PESSOAL`, `personalizacao.atalhos` |
| `EscolherCasa` | `src/components/casa/Mais.tsx:109` | `P-ATALHOS-CASA` |
| `EscolherCompras` | `src/components/comum/Personalizar.tsx:46` | `P-COMPRAS-BLOCOS`, `personalizacao.blocos` |
| `EscolherFundo` | `src/components/eu/EscolherFundo.tsx:13` | `P-APARENCIA-FUNDO`, `design-system.seda` |
| `EscolherRotina` | `src/components/rotina/PersonalizarRotina.tsx:28` | `P-ROTINA`, `rotina.personalizar` |
| `Etapas` | `src/components/ui/Etapas.tsx:35` | sem uso (possível código morto) |
| `FormDieta` | `src/components/eu/FormDieta.tsx:66` | `habitos.dieta` |
| `FormHabito` | `src/components/eu/FormHabito.tsx:58` | `P-HABITO-COR`, `habitos.criar` |
| `FormObjetivo` | `src/components/dinheiro/Guardar.tsx:324` | `dinheiro.guardar` |
| `FormTarefaDaMeta` | `src/components/tarefas/JanelaTarefa.tsx:119` | sem uso (possível código morto) |
| `Janela` | `src/components/ui/Janela.tsx:27` | peça do design system |
| `JanelaAbastecer` | `src/components/dinheiro/Carro.tsx:158` | `carro.abastecer` |
| `JanelaAceiteSaude` | `src/components/eu/AceiteSaude.tsx:20` | `perfil.conta` |
| `JanelaBanco` | `src/components/dinheiro/Banco.tsx:15` | `dinheiro.conferir` |
| `JanelaBemVindoPlus` | `src/components/eu/BemVindoPlus.tsx:28` | `plus` |
| `JanelaBloco` | `src/components/rotina/JanelaBloco.tsx:25` | `rotina.blocos` |
| `JanelaCadastro` | `src/components/dinheiro/Carro.tsx:91` | `carro.cadastrar` |
| `JanelaCarroFeito` | `src/components/dinheiro/Janelas.tsx:1736` | `carro.gastos` |
| `JanelaCodigo` | `src/components/compras/CodigoDeBarras.tsx:16` | `compras.codigodebarras` |
| `JanelaColarExtrato` | `src/components/dinheiro/Planilha.tsx:49` | `dinheiro.planilha` |
| `JanelaComida` | `src/components/eu/EspacoSeda.tsx:170` | `habitos.seda` |
| `JanelaComodo` | `src/components/casa/Janelas.tsx:214` | `casa.comodos` |
| `JanelaCompromisso` | `src/components/tarefas/JanelaCompromisso.tsx:19` | `agenda` |
| `JanelaConta` | `src/components/dinheiro/Janelas.tsx:103` | `dinheiro.contas` |
| `JanelaConvidarAgora` | `src/components/casa/ConvidarAgora.tsx:12` | `casa.convidar` |
| `JanelaDivisao` | `src/components/dinheiro/Plano.tsx:65` | `dinheiro.plano` |
| `JanelaEditarCasa` | `src/components/casa/EditarCasa.tsx:16` | `P-CASA-VISUAL`, `casa.editar` |
| `JanelaEditarObjetivo` | `src/components/dinheiro/Guardar.tsx:250` | `dinheiro.guardar` |
| `JanelaEditarPerfil` | `src/components/eu/Perfil.tsx:137` | `perfil` |
| `JanelaEmCasa` | `src/components/compras/EmCasa.tsx:15` | `compras.lista.emcasa` |
| `JanelaEntrada` | `src/components/dinheiro/Janelas.tsx:1579` | `dinheiro.renda` |
| `JanelaEtapa` | `src/components/tarefas/Etapa.tsx:15` | `projetos` |
| `JanelaExcluir` | `src/components/eu/Conta.tsx:49` | `perfil.conta` |
| `JanelaExcluir` | `src/components/ui/Excluir.tsx:49` | sem uso (possível código morto) |
| `JanelaFale` | `src/components/eu/Ajuda.tsx:204` | `perfil.ajuda` |
| `JanelaFaxina` | `src/components/casa/Janelas.tsx:313` | `casa.faxina` |
| `JanelaGasto` | `src/components/dinheiro/Janelas.tsx:1072` | `dinheiro.gastos` |
| `JanelaGastos` | `src/components/dinheiro/Janelas.tsx:859` | `dinheiro.gastos` |
| `JanelaHabito` | `src/components/eu/JanelaHabito.tsx:38` | `habitos.criar` |
| `JanelaHumor` | `src/components/eu/EspacoSeda.tsx:253` | `habitos.seda` |
| `JanelaInstalar` | `src/components/hoje/Instalar.tsx:69` | `hoje.instalar` |
| `JanelaItem` | `src/components/compras/Item.tsx:19` | `compras.lista.item` |
| `JanelaItem` | `src/components/dinheiro/Carro.tsx:500` | `carro.gastos` |
| `JanelaKm` | `src/components/dinheiro/Carro.tsx:451` | `carro.km` |
| `JanelaLancar` | `src/components/dinheiro/Guardar.tsx:242` | `dinheiro.guardar` |
| `JanelaLeitura` | `src/components/eu/EspacoSeda.tsx:202` | `habitos.seda` |
| `JanelaLimite` | `src/components/dinheiro/Plano.tsx:196` | `dinheiro.plano` |
| `JanelaMercado` | `src/components/compras/Mercado.tsx:23` | `compras.mercado.escolher` |
| `JanelaMeta` | `src/components/casa/Janelas.tsx:50` | `P-CASA-META`, `gamificacao` |
| `JanelaMudarDia` | `src/components/rotina/JanelaMudarDia.tsx:25` | `rotina.mudardia` |
| `JanelaNoMeio` | `src/components/ui/NoMeio.tsx:11` | `design-system.computador` |
| `JanelaNota` | `src/components/compras/NotaFiscal.tsx:26` | `compras.notafiscal`, `compras.precos.compartilhar` |
| `JanelaNovaLista` | `src/components/compras/Outras.tsx:274` | `compras.outras` |
| `JanelaNovoBolso` | `src/components/dinheiro/Bolso.tsx:192` | `dinheiro.bolsos` |
| `JanelaObjetivo` | `src/components/dinheiro/Guardar.tsx:72` | `dinheiro.guardar` |
| `JanelaPagar` | `src/components/dinheiro/Janelas.tsx:666` | `dinheiro.contas.pagar` |
| `JanelaParte` | `src/components/dinheiro/Plano.tsx:167` | `dinheiro.plano` |
| `JanelaPedirAvisos` | `src/components/hoje/PedirAvisos.tsx:16` | `notificacoes` |
| `JanelaPet` | `src/components/casa/Pets.tsx:704` | sem uso (possível código morto) |
| `JanelaPix` | `src/components/dinheiro/Janelas.tsx:1685` | `dinheiro.contas.dividir` |
| `JanelaPlanos` | `src/components/eu/Planos.tsx:60` | `plus` |
| `JanelaPreco` | `src/components/compras/Preco.tsx:24` | `compras.mercado.preco` |
| `JanelaProjetos` | `src/components/tarefas/Projetos.tsx:21` | `projetos` |
| `JanelaReceita` | `src/components/compras/Cardapio.tsx:315` | `compras.cardapio.receita` |
| `JanelaRegistrar` | `src/components/compras/Registrar.tsx:28` | `compras.registrar` |
| `JanelaRemedio` | `src/components/tarefas/JanelaRemedio.tsx:42` | `remedios` |
| `JanelaRenda` | `src/components/dinheiro/Janelas.tsx:1430` | `dinheiro.renda` |
| `JanelaRendaDoBolso` | `src/components/dinheiro/Bolso.tsx:229` | `dinheiro.bolsos` |
| `JanelasDoCriar` | `src/components/Criar.tsx:65` | `busca` |
| `JanelaSeda` | `src/components/ui/JanelaSeda.tsx:19` | `design-system.seda` |
| `JanelaSenha` | `src/components/eu/Conta.tsx:97` | `perfil.conta` |
| `JanelaSobra` | `src/components/dinheiro/Sobra.tsx:33` | `dinheiro.resumo` |
| `JanelaSuporte` | `src/components/eu/Suporte.tsx:13` | `perfil.ajuda` |
| `JanelaTarefa` | `src/components/tarefas/JanelaTarefa.tsx:84` | `tarefas.criar` |
| `JanelaVerba` | `src/components/dinheiro/Carro.tsx:357` | `carro.verba` |
| `JanelaVoto` | `src/components/casa/Janelas.tsx:144` | `casa.votos` |
| `MontarCasa` | `src/components/casa/MontarCasa.tsx:32` | `casa.montar` |
| `MontarLimites` | `src/components/dinheiro/MontarLimites.tsx:29` | `dinheiro.limites-por-area` |
| `MontarMes` | `src/components/dinheiro/MontarMes.tsx:33` | `dinheiro.montarmes` |
| `MontarRotina` | `src/components/rotina/MontarRotina.tsx:70` | `rotina.montar` |
| `Pagina` | `src/app/(abas)/eu/ajuda.tsx:5` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/ajustes/avisos.tsx:5` | corpo da rota (notificacoes, perfil.ajustes) |
| `Pagina` | `src/app/(abas)/eu/ajustes/index.tsx:4` | corpo da rota (perfil.ajustes) |
| `Pagina` | `src/app/(abas)/eu/ajustes/pausa.tsx:7` | corpo da rota (perfil.pausa) |
| `Pagina` | `src/app/(abas)/eu/aparencia.tsx:5` | corpo da rota (personalizacao.aparencia) |
| `Pagina` | `src/app/(abas)/eu/casas.tsx:5` | corpo da rota (casa.trocar) |
| `Pagina` | `src/app/(abas)/eu/mensagens.tsx:8` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/mya.tsx:5` | corpo da rota (assistente.mya) |
| `Pagina` | `src/app/(abas)/eu/novidades.tsx:8` | corpo da rota (perfil.ajuda) |
| `Pagina` | `src/app/(abas)/eu/perfil/bordas.tsx:5` | corpo da rota (gamificacao.bordas) |
| `Pagina` | `src/app/(abas)/eu/perfil/index.tsx:10` | corpo da rota (perfil) |
| `Pagina` | `src/app/(abas)/eu/perfil/titulo.tsx:5` | corpo da rota (gamificacao.bordas) |
| `Pagina` | `src/app/(abas)/eu/personalizar/index.tsx:11` | corpo da rota (personalizacao) |
| `PaginaBolsos` | `src/app/(abas)/financas/bolsos.tsx:21` | `dinheiro.bolsos` |
| `PaginaBordas` | `src/components/eu/Perfil.tsx:281` | `gamificacao.bordas` |
| `PaginaCalendario` | `src/app/(abas)/financas/calendario.tsx:22` | `dinheiro.mes-flexivel` |
| `PaginaCardapio` | `src/components/compras/Cardapio.tsx:126` | `compras.cardapio` |
| `PaginaCheckup` | `src/app/(abas)/financas/checkup.tsx:31` | `dinheiro.checkup` |
| `PaginaCoach` | `src/app/(abas)/financas/coach.tsx:36` | `dinheiro.coach-negociar` |
| `PaginaCompra` | `src/components/compras/UmaCompra.tsx:21` | `compras.historico` |
| `PaginaDaLiga` | `src/components/casa/Liga.tsx:32` | `gamificacao.liga` |
| `PaginaDaNota` | `src/components/casa/Notas.tsx:112` | `notas` |
| `PaginaDividas` | `src/app/(abas)/financas/dividas.tsx:36` | `dinheiro.dividas-rota` |
| `PaginaDividir` | `src/components/dinheiro/Dividir.tsx:115` | `dinheiro.contas.dividir` |
| `PaginaDividirGasto` | `src/components/dinheiro/Dividir.tsx:432` | `dinheiro.contas.dividir` |
| `PaginaDoFilme` | `src/components/casa/Filmes.tsx:52` | `filmes` |
| `PaginaFilmes` | `src/components/casa/Filmes.tsx:42` | `filmes` |
| `PaginaGastos` | `src/app/(abas)/financas/gastos.tsx:26` | `dinheiro.gastos` |
| `PaginaHomya2` | `src/app/(abas)/eu/homya2.tsx:26` | `assistente.area-h2` |
| `PaginaImprevisto` | `src/app/(abas)/financas/imprevisto.tsx:29` | `dinheiro.mes-flexivel` |
| `PaginaLimites` | `src/app/(abas)/financas/limites.tsx:8` | `dinheiro.limites-por-area` |
| `PaginaMercadoDaCasa` | `src/components/compras/MercadoDaCasa.tsx:19` | `compras.precos` |
| `PaginaMorador` | `src/components/casa/Morador.tsx:27` | `casa.moradores` |
| `PaginaMoradores` | `src/components/casa/Moradores.tsx:15` | `casa.moradores` |
| `PaginaMural` | `src/components/casa/Mural.tsx:54` | `casa.mural` |
| `PaginaNaCasa` | `src/components/casa/NaCasa.tsx:23` | `casa.nacasa` |
| `PaginaNegociar` | `src/app/(abas)/financas/negociar.tsx:35` | `dinheiro.coach-negociar` |
| `PaginaNotas` | `src/components/casa/Notas.tsx:90` | `notas` |
| `PaginaObjetivos` | `src/app/(abas)/financas/objetivos.tsx:20` | `dinheiro.caminho` |
| `PaginaParcelas` | `src/app/(abas)/financas/parcelas.tsx:25` | `dinheiro.parcelas-cartao` |
| `PaginaPassos` | `src/components/compras/Cardapio.tsx:714` | `compras.cardapio.passos` |
| `PaginaPerfil` | `src/components/eu/Perfil.tsx:79` | `perfil` |
| `PaginaPets` | `src/components/casa/Pets.tsx:236` | `casa.pets` |
| `PaginaPontos` | `src/components/casa/Pontos.tsx:54` | `gamificacao` |
| `PaginaProduto` | `src/components/compras/Produto.tsx:13` | `compras.precos` |
| `PaginaQuemFez` | `src/components/casa/QuemFez.tsx:43` | `casa.quemfez` |
| `PaginaQuitei` | `src/app/(abas)/financas/quitei.tsx:22` | `dinheiro.checkup` |
| `PaginaReceita` | `src/components/compras/Cardapio.tsx:477` | `compras.cardapio.receita` |
| `PaginaRenda` | `src/app/(abas)/financas/renda.tsx:34` | `dinheiro.renda-fontes` |
| `PaginaRitmo` | `src/components/compras/Ritmo.tsx:133` | `compras.ritmo` |
| `PaginaRitmoItem` | `src/components/compras/Ritmo.tsx:241` | `compras.ritmo` |
| `PaginaRotina` | `src/app/(abas)/rotina.tsx:41` | `rotina` |
| `PaginaSemana` | `src/app/(abas)/eu/semana.tsx:15` | `habitos.semana` |
| `PaginaTitulo` | `src/components/eu/Perfil.tsx:263` | `gamificacao.bordas` |
| `PaginaVirada` | `src/app/(abas)/financas/virada.tsx:28` | `dinheiro.mes-flexivel` |
