# Cobertura do conector e da Mya

> Gerado por `npm run docs:gerar` do campo `mcp` de cada funcionalidade (catalogos/funcionalidades). Toda funcionalidade nova diz se o conector cobre; o `docs:check` trava sem o campo (DEC-M-204). O que cada bloco faz: [mcp-conector.md](mcp-conector.md).

| Estado | Quantas |
|---|---|
| coberto | 82 |
| parcial | 36 |
| pendente | 6 |
| fora | 64 |
| sem o campo | 0 |

## Pendentes (a fazer)

| Funcionalidade | Motivo | Blocos |
|---|---|---|
| `carro.gastos` Gastos que se repetem (revisão, IPVA, seguro, troca de óleo) | Os gastos do carro além do combustível ainda não têm bloco. |  |
| `compras.lista.juntar` Juntar nomes parecidos | Juntar itens repetidos da lista ainda não tem bloco. |  |
| `compras.mercado.escolher` Escolher o mercado | Escolher o mercado da ida ainda não tem bloco. |  |
| `dinheiro.checkup` Check-up do dinheiro, trilha e o momento quitei | O check-up do mês ainda não tem bloco (lote 3 seguinte). |  |
| `dinheiro.coach-negociar` Sair das dívidas com a Mya e Negociar dívida | O roteiro para negociar dívida ainda não tem bloco. |  |
| `dinheiro.mes-flexivel` Imprevisto, Calendário do dinheiro e Virada do mês | O mês flexível ainda não tem bloco (lote 3 seguinte). |  |

## Parciais (o que falta)

| Funcionalidade | Motivo | Blocos |
|---|---|---|
| `assistente.energia-mya` Energia da Mya (a Mya ganha energia com o que você faz no dia) e a área Sua Mya | A energia sai no perfil; a tela própria não. | ver_perfil |
| `carro.cadastrar` Cadastrar o carro em etapas | O carro é lido; cadastrar outro não. | ver_carro, abastecer |
| `carro.etanol` Etanol ou gasolina | A conta etanol ou gasolina não tem bloco próprio. | ver_carro, abastecer |
| `carro.km` Anotar km | A quilometragem vem dos abastecimentos; a revisão por km não. | ver_carro, abastecer |
| `carro.verba` Verba do combustível | O limite do carro não tem bloco próprio. | ver_carro, abastecer |
| `casa.faxina` Dia da faxina | A escala e as tarefas sim; o modo faxina não. | montar_escala, criar_tarefa |
| `casa.levar-e-tirar` Levar para outra casa e tirar da casa | Lê quem mora; levar e tirar pessoas fica fora (segurança). | ver_moradores |
| `casa.quemfez` Quem fez o quê | Lê quem fez cada tarefa (ver_detalhe); o placar não. | ver_detalhe, ver_tarefas |
| `compras.historico` Histórico de compras | Registra e lê preços; a lista das idas ao mercado ainda não. | ver_precos, registrar_compra |
| `compras.lista.frequentes` Costuma acabar | Repete itens da lista; a lista dos que mais compram não tem bloco próprio. | adicionar_compras, mudar_item_compra, tirar_da_lista |
| `compras.lista.previsao` Previsão e verba do mercado | A previsão do gasto da lista não tem bloco próprio. | adicionar_compras, mudar_item_compra, tirar_da_lista |
| `compras.precos.desde-a-ultima` Preços desde a última vez | A comparação com a última compra não tem bloco próprio. | ver_precos |
| `compras.ritmo` De quanto em quanto tempo | Os preços saem em ver_precos; o ritmo de compra por item ainda não. | ver_precos |
| `dinheiro.analises` Análises | As análises do mês não têm bloco próprio (ver_periodo e ver_resumo dão os números). | ver_contas, ver_gastos, anotar_gasto, pagar_conta |
| `dinheiro.assinaturas` Assinaturas nos gastos | Assinaturas são contas; a lista própria não. | ver_contas, ver_gastos, anotar_gasto, pagar_conta |
| `dinheiro.caminho` Seu caminho e as portas de Finanças | O caminho do dinheiro não tem bloco próprio. | ver_contas, ver_gastos, anotar_gasto, pagar_conta |
| `dinheiro.contas.cartao` Fatura do cartão | Contas do cartão entram como contas; a fatura por cartão não. | ver_contas, criar_conta, editar_conta, pagar_conta |
| `dinheiro.guardar` Guardar e quitar (objetivos de dinheiro) | Metas de guardar por criar_meta e registrar_progresso; a conta ligada não. | ver_metas, criar_meta, registrar_progresso |
| `dinheiro.mercado` Mercado no mês (verba e previsão) | O gasto do mercado sai nos gastos; o cartão do mercado não. | ver_contas, ver_gastos, anotar_gasto, pagar_conta |
| `dinheiro.mes` O mês numa tela e o mês que fechou | O mês sai em ver_periodo e ver_resumo; a tela do mês não. | ver_contas, ver_gastos, anotar_gasto, pagar_conta |
| `dinheiro.revisao` Revisão do mês | A revisão das contas não tem bloco próprio. | ver_contas, ver_gastos, anotar_gasto, pagar_conta |
| `gamificacao` Jogo da casa (pontos, meta e prêmio da semana) | Os pontos saem em ver_resumo; o jogo está fora de vista (DEC-M-033). | ver_resumo |
| `habitos.agenda` Hábito com agenda em Tarefas | Os horários do hábito não têm bloco próprio. | ver_habitos, anotar_habito, criar_habito, editar_habito |
| `habitos.analise` Análise de cada hábito e painel da semana | A análise dos hábitos não tem bloco próprio. | ver_habitos, anotar_habito, criar_habito, editar_habito |
| `habitos.dieta.alimentos` Base de alimentos, medidas caseiras e kcal | anotar_comida usa a base; buscar na base de alimentos não. | ver_treino_e_dieta, montar_dieta, anotar_comida |
| `habitos.dieta.custo` Custo da dieta (lista do período, verba e gasto real) | O custo da dieta não tem bloco próprio. | ver_treino_e_dieta, montar_dieta, anotar_comida |
| `habitos.dieta.energia` Calorias de hoje e balanço com o treino | O gasto de kcal do dia não tem bloco próprio. | ver_treino_e_dieta, montar_dieta, anotar_comida |
| `habitos.evolucao` Sua evolução | Lê o hábito com o histórico (ver_detalhe); os gráficos não. | ver_habitos, ver_detalhe |
| `habitos.pagina` Página do hábito | Lê e anota; as métricas da página não. | ver_habitos, anotar_habito, criar_habito, editar_habito |
| `habitos.saude.ciclo` Ciclo menstrual | O ciclo é anotado como hábito; as previsões não. | ver_habitos, anotar_habito, criar_habito, editar_habito |
| `habitos.semana` Sua semana e Seu mês | A semana dos hábitos sai em ver_habitos; o resumo da semana não. | ver_habitos, anotar_habito, criar_habito, editar_habito |
| `habitos.tarefasdacasa` Fazer tarefas da casa (hábito) | Tarefas da casa no hábito não têm bloco próprio. | ver_habitos, anotar_habito, criar_habito, editar_habito |
| `hoje.pedidos` Pedidos para você responder | Os pedidos do Hoje saem em ver_dia; a lista própria não. | ver_dia |
| `notificacoes` Sino e avisos (push) | Liga e desliga avisos; os horários de cada aviso não. | ver_avisos, mudar_avisos |
| `rotina.blocos` Blocos do dia | Os blocos da rotina não têm bloco próprio. | ver_rotina, montar_escala, mudar_dia_da_rotina, pausar_dias |
| `tarefas.amanha` Amanhã (depois das 20h) | Amanhã sai em ver_dia e ver_tarefas; a tela própria não. | ver_dia, ver_tarefas |

## Cobertas

- `agenda` Agenda (compromissos): criar_compromisso, editar_compromisso, ver_dia
- `busca` Criar (o +) e Anotar: buscar
- `carro` Carro ou moto: ver_carro, abastecer
- `carro.abastecer` Abastecer: ver_carro, abastecer
- `casa` Casa: ver_moradores, ver_combinados, mudar_comodos
- `casa.comodos` Cômodos: ver_moradores, ver_combinados, mudar_comodos
- `casa.montar` Montar a Casa (folha pulável da 1ª visita): criar_tarefa, editar_tarefa, apagar_tarefa
- `casa.moradores` Quem mora e acesso do morador: ver_moradores, ver_combinados, mudar_comodos
- `casa.mural` Mural e regras da casa: ver_mural, escrever_no_mural
- `casa.pets` Pets: ver_pets, salvar_pet, criar_cuidado_do_pet, comprei_racao
- `casa.trocar` Minhas casas (trocar, criar, sair): ver_casas
- `casa.votos` Votação da casa: ver_combinados, mudar_votacao
- `compras` Compras: adicionar_compras, mudar_item_compra, tirar_da_lista
- `compras.cardapio` Cardápio da semana: ver_receitas, ver_receita, salvar_receita, mudar_receita, por_no_cardapio
- `compras.cardapio.detalhes` Receita completa (favoritas, categorias, dicas e detalhe dos passos): mudar_receita, ver_receita, ver_receitas, salvar_receita
- `compras.cardapio.passos` Cozinhar passo a passo: ver_receitas, ver_receita, salvar_receita, mudar_receita, por_no_cardapio
- `compras.cardapio.receita` Receita: ver_receitas, ver_receita, salvar_receita, mudar_receita, por_no_cardapio
- `compras.lista` Lista do mercado: adicionar_compras, mudar_item_compra, tirar_da_lista
- `compras.lista.anotar` Anotar item: adicionar_compras, mudar_item_compra, tirar_da_lista
- `compras.lista.emcasa` Em casa (estoque): ver_em_casa, mudar_em_casa
- `compras.lista.item` Janela do item: adicionar_compras, mudar_item_compra, tirar_da_lista
- `compras.lista.repetir` Item que volta sozinho: repetir_na_lista
- `compras.outras` Outras listas: ver_outras_listas, adicionar_outra_lista, tirar_da_outra_lista
- `compras.precos` Preços por produto e por mercado: ver_precos
- `compras.registrar` Registrar compra feita: registrar_compra
- `dinheiro` Finanças: ver_contas, ver_gastos, anotar_gasto, pagar_conta
- `dinheiro.bolsos` Bolsos: ver_bolsos, mudar_bolso
- `dinheiro.contas` Contas a pagar: ver_contas, criar_conta, editar_conta, pagar_conta
- `dinheiro.contas.atrasadas` Contas atrasadas: ver_contas, criar_conta, editar_conta, pagar_conta
- `dinheiro.contas.dividir` Dividir conta ou gasto entre moradores: ver_divisao, acertar
- `dinheiro.contas.pagar` Pagar conta: ver_contas, criar_conta, editar_conta, pagar_conta
- `dinheiro.contas.repetir` Repetição da conta: ver_contas, criar_conta, editar_conta, pagar_conta
- `dinheiro.dividas-rota` Dívidas com juros, ordem e data de ficar livre: ver_dividas, mudar_divida
- `dinheiro.gastos` Gastos do dia a dia: ver_gastos, anotar_gasto, editar_gasto
- `dinheiro.montarmes` Montar as Finanças (folha pulável da 1ª visita): criar_conta, editar_conta, apagar_conta
- `dinheiro.parcelas-cartao` Compras parceladas e Parcelas no cartão: ver_contas, ver_gastos, anotar_gasto, pagar_conta
- `dinheiro.plano` Orçamento da casa (o início da Finanças): ver_plano, mudar_plano
- `dinheiro.renda` Renda e entradas extras: ver_renda, mudar_renda, anotar_entrada
- `dinheiro.renda-fontes` Quanto cada um põe na casa: ver_renda, mudar_quanto_ponho, anotar_entrada
- `dinheiro.resumo` Falta pagar e sobra do mês: ver_contas, ver_gastos, anotar_gasto, pagar_conta
- `filmes` Para assistir (filmes e séries): ver_filmes, adicionar_filme, marcar_filme_visto
- `habitos.anotar` Anotar hábitos pelo texto (pela Mya): ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.corrida` Corrida: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.criar` Novo hábito: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.dieta` Dieta: ver_treino_e_dieta, montar_dieta, anotar_comida
- `habitos.dieta.refeicoes` Refeições feitas no dia (e extras): ver_treino_e_dieta, montar_dieta, anotar_comida
- `habitos.dupla` Fazer um hábito junto com alguém da casa: fazer_junto
- `habitos.estudo` Estudo e pomodoro: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.leitura` Leitura: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.numero` Peso e medidas: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.pausar` Pausar e protetores da sequência: pausar_habito
- `habitos.registrar` Registrar o dia do hábito: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.saude.agua` Beber água: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.saude.jejum` Jejum intermitente: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.saude.parar` Parar de…: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.saude.respirar` Respirar: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.saude.sono` Sono: ver_habitos, anotar_habito, criar_habito, editar_habito
- `habitos.treino` Treino (musculação): montar_treino, anotar_treino
- `habitos.treino.luta` Luta (rounds): montar_treino, anotar_treino
- `hoje` Hoje: ver_dia, ver_resumo
- `hoje.outrodia` Barra de sete dias (ver outro dia): ver_dia
- `hoje.resumodasemana` Resumo da semana e do mês: ver_dia, ver_resumo
- `hoje.voltartododia` Desde ontem na casa e Fechar o dia: fechar_o_dia, ver_resumo
- `notas` Anotações: ver_anotacoes, anotar, editar_anotacao
- `notificacoes.semana` Resumo da semana no domingo: ver_avisos, mudar_avisos
- `notificacoes.seudia` Resumo da manhã, Fechar o dia e O que a casa faz: ver_avisos, mudar_avisos
- `onboarding.por-em-dia` Voltar e pôr em dia (Que bom te ver de volta): pagar_conta, apagar_conta, editar_tarefa, adiar_tarefa, apagar_tarefa, tirar_da_lista, criar_conta, criar_tarefa, adicionar_compras
- `perfil` Seu perfil: ver_perfil
- `perfil.pausa` Pausar por uns dias (férias): pausar_dias
- `projetos` Projetos com etapas: ver_projetos, mudar_projeto
- `rotina` Rotina: ver_rotina, montar_escala, mudar_dia_da_rotina, pausar_dias
- `rotina.montar` Montar a rotina: ver_rotina, montar_escala, mudar_dia_da_rotina, pausar_dias
- `rotina.mudardia` Mudar um dia (imprevisto, trocar dias, atrasar): ver_rotina, montar_escala, mudar_dia_da_rotina, pausar_dias
- `rotina.nohoje` Rotina no Hoje: ver_rotina, montar_escala, mudar_dia_da_rotina, pausar_dias
- `tarefas` Tarefas: ver_tarefas, criar_tarefa, editar_tarefa, concluir_tarefa
- `tarefas.acompanhamento` Acompanhamento das tarefas: aprovar_tarefa, ver_detalhe
- `tarefas.adiar` Pular, adiar e mover atrasadas: adiar_tarefa
- `tarefas.concluir` Concluir tarefa: ver_tarefas, criar_tarefa, editar_tarefa, concluir_tarefa
- `tarefas.criar` Nova tarefa: ver_tarefas, criar_tarefa, editar_tarefa, concluir_tarefa
- `tarefas.passos` Passos e tarefas dentro de tarefas: marcar_passo, editar_tarefa
- `tarefas.repetir` Tarefa que se repete: ver_tarefas, criar_tarefa, editar_tarefa, concluir_tarefa
- `tarefas.tempo` Tempo gasto e cronômetro: tempo_da_tarefa

## Fora do conector

- `assistente` IA do Homya (blocos, conector e chat): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `assistente.area-h2` Área do Homya 2 e permissão da IA: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `assistente.campo-que-anota` Campo do alto só da Mya (banner do Plus no Grátis): É a porta do app para o chat da Mya; o conector já é a conversa.
- `assistente.chat-h2` Chat com a IA do Homya: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `assistente.conector` Conector do Homya para a IA da pessoa (Homya 2): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `assistente.mya` Mya, a cara da IA (peça, momentos, partes trocáveis, fala e uso em %): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `auth` Entrar (e-mail e senha, Google, Apple, captcha): Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `busca.adicionar` Adicionar a um toque (o +): É a janela do + na tela; criar tarefa, gasto e item da lista por conversa já está nos blocos de cada módulo.
- `busca.funcoes` Buscar funções (Ajuda): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `casa.convidar` Convidar para a casa: Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `casa.editar` Editar casa (nome, emoji, título, moldura): Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `casa.pets.plus` Carteirinha por foto e custo do pet no ano: Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `casa.seda` Casa na Homya Seda (a semana da casa): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `compras.codigodebarras` Código de barras: Usa a câmera ou a leitura do próprio aparelho.
- `compras.finalizar` Finalizar compra: Fechar a compra do carrinho é uso na mão; registrar_compra cobre o registro.
- `compras.mercado` No mercado (carrinho): O carrinho no mercado é uso na mão, na hora da compra; registrar_compra cobre o fim.
- `compras.mercado.preco` Preço no carrinho: O preço no carrinho é uso na mão; registrar_compra anota os preços.
- `compras.notafiscal` Nota fiscal (NFC-e): Usa a câmera ou a leitura do próprio aparelho.
- `compras.precos.compartilhar` Compartilhar preços com outras casas: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `compras.seda` Compras na Homya Seda (Mercado): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `design-system.caderno` Estilo Caderno (o padrão minimalista do Nivo, à escolha): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-243).
- `design-system.computador` O Homya no computador (menu na lateral, coluna no meio): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `design-system.seda` Identidade Homya Seda (cores, luz do fundo e peças): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `dinheiro.conferir` Conferir com o banco: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `dinheiro.cotacoes` Dólar e euro: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `dinheiro.planilha` Levar para a planilha e colar o extrato: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `dinheiro.plus` Finanças básica no Grátis (o resto no Plus): Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `dinheiro.seda` Dinheiro na Homya Seda (cartão do mês e acerto): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `gamificacao.bordas` Anel de luz (borda do perfil e da casa) e títulos: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `gamificacao.liga` Liga da casa: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `habitos` Hábitos (aba Pessoal; fora de vista desde a DEC-M-228): Os hábitos saíram do Homya, que agora é só da casa (Gus 22/12/2026, DEC-M-228): vão para o Nivo, o app pessoal. O conector e a Mya recusam os blocos (FORA_DO_HOMYA).
- `habitos.seda` Seu espaço (Pessoal na Homya Seda): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `hoje.instalar` Instalar o app e ligar avisos: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `hoje.primeirospassos` Primeiros passos e Próximo passo: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `observabilidade` Erros (Sentry) e medição de uso: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `onboarding` Boas-vindas e nova casa: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `onboarding.dicas` Dicas de uma vez: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `onboarding.guias-seda` Passeio de cada aba (o ponto de verdade aceso, uma vez) e a novidade para quem já usava: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `onboarding.previas` Como funciona (prévia de cada seção): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `perfil.admin` Só para o admin (chaves de teste e painel): Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `perfil.ajuda` Ajuda, Novidades, Fale com a gente e Relatar um problema: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `perfil.ajustes` Seu perfil numa página só (o que era Ajustes): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `perfil.atualizar` Atualize o Homya (build antigo do app instalado): Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `perfil.avaliar` Pedir avaliação nas lojas: Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `perfil.conta` Conta (senha, baixar dados, excluir cadastro, termos): Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `perfil.voce` Aba Você e o Homya só da casa: É a tela da aba Você (perfil, a sua parte na casa e a porta para o Nivo): não há o que pedir por conversa; a parte na casa a Mya já lê por ver_tarefas e ver_gastos (DEC-M-202).
- `perfil.voce.hoje-junto-nivo` Hoje junto com o Nivo (o Hoje de um app mostra o que é do outro): É a ligação do app Nivo (OAuth), não um pedido por conversa: o que é do Nivo é só da pessoa e a Mya e o conector não leem (DEC-M-241); as portas /nivo/* só abrem para o token do Nivo.
- `perfil.voce.levar-nivo` Entrar com o Homya (levar o lado pessoal para o Nivo): É a porta do app Nivo (OAuth), não um pedido por conversa: o token do Nivo só abre POST /nivo/levar e não chega ao conector nem ao chat (DEC-M-232).
- `personalizacao` Personalizar (uma porta só): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `personalizacao.aparencia` Aparência (tema, cor da casa, ícone do app): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `personalizacao.atalhos` Atalhos editáveis das seções: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `personalizacao.blocos` Blocos de cada tela (Compras): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `personalizacao.ordem` Ordenar (arrastar): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `personalizacao.partes` O que você usa (partes ligadas) e o que o Homya mostra primeiro: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `plus` Homya Plus (assinatura): Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `plus.limites` Limites do Grátis e travas do Plus: Conta, convite, cobrança, Plus e admin ficam fora do conector por segurança (DEC-M-202).
- `remedios` Remédio: O remédio é da saúde de uma pessoa e saiu do Homya, que agora é só da casa (Gus 22/12/2026, DEC-M-228): vai para o Nivo. O conector e a Mya recusam os blocos (FORA_DO_HOMYA).
- `remedios.parar` Parar tratamento: Saiu com o remédio (DEC-M-228): o conector e a Mya recusam os blocos (FORA_DO_HOMYA).
- `rotina.personalizar` Personalizar › Rotina: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `shell` Navegação (menu de baixo, voltar, abas): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `sync` Funciona sem internet (fila e leitura por partes): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `sync.copia-por-pessoa` Cópia do aparelho por pessoa (R1): É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `sync.versao` Versão nova na web: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).
- `widgets` Widgets da tela inicial: É tela, aparência, guia ou funcionamento interno do app: não há o que pedir por conversa (DEC-M-202).

