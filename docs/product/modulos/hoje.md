# Hoje (`hoje`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: hoje, início, inicial, linha do tempo, próxima, agora, resumo, seu dia, para hoje, feito hoje, dia escolhido, fechar o dia, dia fechado, desde ontem na casa, evolução. Consulta rápida: `npm run context -- hoje`.

## Notas (escritas à mão)

<!-- manual -->
- **O prato de hoje do cardápio** (DEC-M-169, 13/12/2026): o cardápio mora em Compras, mas o Hoje mostra uma linha por refeição escolhida para hoje (a hora da dieta ou a de costume da refeição, 8h, 12h, 16h ou 20h; "Jantar" e, embaixo, o prato e quantos ingredientes faltam, numa linha só; quem faz vai no rosto), para todos da casa; com a refeição da dieta de mesmo nome vira uma linha só (juntarComADieta), na hora da dieta, e o check marca as duas; não entra na contagem do Seu dia (é da casa, não uma tarefa sua), e o check de "comeram" tira a linha do Hoje.
- **Pente fino do Hoje** (13/12/2026): a refeição com horário marcada conta como feita no Seu dia (a barra não encolhe); Amanhã segue o Hoje (sem Finanças liberada, sem contas); na folha Fechar o dia, a conta que abre a janela de pagar fecha a folha antes (uma janela de cada vez), a contagem, a barra e o botão Amanhã são os mesmos do cartão; a linha Amanhã fica no alto também aberta, como a das feitas.
- **Voltar todo dia** (Gus, 12/12/2026, DEC-M-127 e DEC-M-128; prints em `project-files/voltar-todo-dia`): abaixo do Seu dia, a linha **Desde ontem na casa** (`LinhaDaCasa`, some depois de vista; a última vez fica no aparelho) e, depois das 20h, o botão **Fechar o dia** (`FolhaFecharODia`): o que sobrou com o check e "Amanhã"; fechar passa as tarefas sem marcar para amanhã, grava o dia (`close_day`, v225) e o cartão vira **Dia fechado** com as barras completas e a frase da evolução (DEC-M-126). O aviso da noite abre a folha por `/?fechar=…`. **O que é de amanhã não se marca** no Hoje (Gus 12/12: "me confunde"), só abre. Regras em `src/dados/regras/voltar.ts`.
- **O Hoje na Homya Seda** (Gus, 04/12/2026, DEC-M-020; prints aprovados em `homya-casa-visual/v13`, aplicado em 04/12). O Hoje mostra **só o dia**
  (`TelaSeda` com a luz do fundo): o `CampoIA` no alto (com a IA liberada abre o Peça ao Homya, `/pedir`; sem ela, o Criar);
  o cartão **Seu dia** (Gus 04/12; no lugar do "Hoje na casa", que misturava o pessoal e mostrava "Nenhuma"): simples, só a barra em
  segmentos com quantas de hoje foram feitas e a frase do dia (`resumoDaFrase`, sem chamar a IA por enquanto). As coisas para marcar
  ficam só na agenda logo abaixo (Gus: no cartão ficava redundante); e a agenda em **Hoje** e **Amanhã** (`LinhaAgenda`: a hora à esquerda, "TODO dia" sem hora, o dia da semana na que venceu,
  a faixa da categoria, de quem é a vez e o check à direita; o que você fez fica riscado; até 8 e "Ver mais"). Ordem: o que venceu, o que já
  passou, o sem hora no lugar do agora, o que ainda vem (`ordemDaAgenda`). Regras sem tela em `regras/hojeSeda.ts`, testadas em
  `__tests__/hoje-seda.test.ts`. O mês e o acerto ficam no Dinheiro; a semana, na agenda da Casa. Saíram do Hoje (o código fica): a capa
  Próxima, os atalhos, a semana do alto e outro dia, o Resumo por seção, as pílulas, os filtros e os planos pessoais na linha, Próximos dias,
  Próximo passo e o Editar. Isto substitui, na Seda, a regra de 16/11 de nunca pôr a hora numa coluna à esquerda e as regras abaixo
  que falam da linha do tempo e do Resumo no Hoje.

**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **O Hoje é uma linha do tempo** (Gus 16/11, `components/hoje/LinhaDoTempo.tsx`, regras em `regras/linhaDoTempo.ts`): no alto a capa Próxima
  (a próxima coisa do dia, a hora e quanto falta, o Feito ali mesmo, o que vem depois e a barra do dia; à noite, com a rotina, a Hora de dormir).
  Abaixo, o dia em ordem: fio fino com os pontos à esquerda e a hora como rótulo acima de cada coisa ("11h · em 20 min"), nunca numa coluna
  à esquerda (espremia os cartões); os nomes todos na mesma coluna. O Agora é um ponto com halo e a pílula "Agora · 10h40"; o que não tem
  hora e o que venceu vêm logo abaixo dele. A rotina é opção (`rotina` em `DENTRO_DO_HOJE`): os blocos dela entram na mesma linha.
  Coisa nova com hora no dia: um `ItemHoje` com `hora`, desenhado pela mesma `linha(i)` do Hoje.
- **O Resumo do Hoje** (Gus 02/11): um `Cartao` por seção (`ResumoDoHoje`, texto em `regras/resumo-hoje.ts`) com o que espera a pessoa ali hoje
  (o que pede atenção no detalhe, em vermelho), no fim do Hoje por padrão (Gus 02/11); Personalizar › Hoje (`EscolherResumo`) escolhe quais cartões, a ordem
  (`CARTOES_DO_HOJE`, prefixo `r_` na tela "hoje") e no alto ou no fim (`resumoalto`). No fim do Hoje, as pílulas (`PilulasDoHoje`: a surpresa e
  os resumos de uma vez). Seção nova que espera algo no dia: um cartão ali; aviso de uma vez: uma pílula. Nunca um bloco novo no Hoje.
- **Evolução de UX (Marcel, 27/11/2026)**: preservar os módulos e os checks privados; separar vencidas, flexíveis e concluídas, agrupar horários, permitir retornar ao Agora e mostrar falhas de leitura. A capa sugere atividades marcáveis não opcionais do plano sem incorporá-las aos pontos, widgets ou métricas de tarefas. As concluídas ficam recolhidas por padrão, com expansão reversível. Próximas etapas: registros rápidos por unidade, exceções e lembretes (dependem da validação do banco), filtros persistentes, modo foco e outros dias.
- **Lote 2**: o registro abre o indicador pelo ID efetivo, mantém a data consultada e mostra a observação existente sem duplicar dados de hábitos. Outros dias exibem planos ativos; datas futuras são apenas prévias. Preferência de concluídas no Personalizar usa `set_tela`. Adiamento, pular e lembretes dependem de validação das exceções; cronômetro e atalhos de incremento ainda não implementados.
- **Lote 4 (primeira parte)**: filtros locais para reduzir distração, sem ocultação definitiva nem mudanças em métricas, widgets ou registros. Foco inclui pendências acionáveis, flexíveis e próximas em até 60 min. Tudo restaura a visão completa. Cronômetro e incrementos rápidos continuam planejados.
<!-- /manual -->

## Funcionalidades (10)

Catálogo: [hoje.yaml](../catalogos/funcionalidades/hoje.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `hoje` | Hoje | aba Hoje (/) | implementada | todos |
| · `hoje.editar` | Editar o Hoje (endereço antigo) | — | removida | todos |
| · `hoje.instalar` | Instalar o app e ligar avisos | — | implementada | web do celular (instalar); todas (avisos) |
| · `hoje.linhadotempo` | Linha do tempo do dia | — | removida | todos |
| · `hoje.outrodia` | Barra de sete dias (ver outro dia) | aba Hoje (/), no alto, abaixo do título | implementada | todos |
| · `hoje.pilulas` | Pílulas do Hoje (surpresa e avisos de uma vez) | — | removida | todos |
| · `hoje.proxima` | Capa Próxima | — | removida | todos |
| · `hoje.resumo` | Resumo do Hoje | — | removida | todos |
| · `hoje.resumodasemana` | Resumo da semana e do mês | página Resumo (/resumo); portas no Hoje, na Casa, no Pessoal e em Finanças | implementada | todos |
| · `hoje.voltartododia` | Desde ontem na casa e Fechar o dia | aba Hoje (/), abaixo do cartão Seu dia; o aviso da noite abre a folha (/?fechar=…) | implementada | todos |

### O que cada uma faz

- **Hoje** (`hoje`): A tela inicial na Homya Seda (Gus, 04/12/2026, DEC-M-020): só o dia. O campo da Mya no alto e o cartão Seu dia, que é a lista do dia (DEC-M-183, 14/12/2026): a barra de quantas de hoje foram feitas, o que venceu (check à direita e "Amanhã" numa pílula) e as coisas de hoje com a hora à esquerda, a faixa da categoria e o check à direita (conclui ou paga, com Desfazer); no pé, uma linha só com as feitas e o amanhã, que abre e leva à agenda da semana e do mês. Abaixo do cartão, uma linha da Mya por vez (o resumo pronto ou a melhor ideia do dia). Só o que é seu. _Também: início, tela inicial, home, meu dia._
- **Editar o Hoje (endereço antigo)** (`hoje.editar`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza).
- **Linha do tempo do dia** (`hoje.linhadotempo`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza). O Hoje usa a agenda da Seda; feitosDoHoje segue em uso.
- **Barra de sete dias (ver outro dia)** (`hoje.outrodia`): Volta na Seda (Gus 21/12/2026, print 1-hoje aprovado, DEC-M-211): no alto do Hoje, logo abaixo da saudação (Marcel 21/12/2026, DEC-M-219), sete dias com hoje no meio. Tocar escolhe o dia; deslizar muda a semana (até 10 para cada lado); tocar no mês abre o calendário do mês. O dia escolhido fica cheio e hoje, contornado; fora de hoje aparece "Voltar a hoje". Num dia que passou, a lista mostra o que foi feito; num dia que vem, o que está marcado (só para ver). _Também: carrossel de dias, ontem, outro dia, semana no alto, voltar a hoje._
- **Pílulas do Hoje (surpresa e avisos de uma vez)** (`hoje.pilulas`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza).
- **Capa Próxima** (`hoje.proxima`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza). As regras da próxima seguem em linhaDoTempo.ts.
- **Resumo do Hoje** (`hoje.resumo`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza).
- **Resumo da semana e do mês** (`hoje.resumodasemana`): O desenho aprovado pelo Gus na estratégia comercial (C-06, 11/12/2026: telas tipo story, cada uma compartilhável, a Mya da pessoa narrando, a Liga e a ideia da Mya só para a pessoa), montado por regra fixa, sem pedido de IA (P2 da avaliação crítica, 12/12/2026). Mais dados da casa em cada tela (Gus, 12/12/2026 07:34: "tem muito espaço vazio, quero trazer mais dados"). Aparece no Hoje como linha da Mya logo abaixo do cartão Seu dia ("O resumo da semana está pronto. Quer ver?", DEC-M-183, no lugar do cartão com botão), no domingo e na segunda (semana) e do dia 1 ao 3 (mês); some depois de visto ou dispensado. É análise: do Plus; no Grátis, a linha mostra os números da casa e leva ao Plus. Desde 14/12/2026 (DEC-M-190) é um Resumo só, uma página (/resumo) com Semana \| Mês, as setas do período e uma parte por aba (Casa, Compras, Finanças e Pessoal, só você vê) e a ideia da Mya; as telas uma por vez saíram. As portas abrem a página já na parte da aba: a linha do Hoje (no período que fechou), "Resumo da semana" na Casa, "Resumo da semana e do mês" no Pessoal e "Ver o resumo do mês" no cartão do mês que fechou em Finanças. _Também: recap, retrospectiva, resumo do mês, resumo semanal._
- **Desde ontem na casa e Fechar o dia** (`hoje.voltartododia`): Dar vontade de voltar ao app todo dia (Gus aprovou os prints em 12/12/2026, project-files/voltar-todo-dia; DEC-M-127 e DEC-M-128). Abaixo do cartão Seu dia, uma linha só com o que a casa fez desde a última vez que a pessoa viu ("Ana pagou Luz e Léo comprou leite"); o toque abre a lista e, ao fechar, a linha some até ter novidade. Depois das 20h, quando sobrou algo, o cartão ganha o botão Fechar o dia: a folha mostra o que sobrou com o check e "Amanhã"; fechar passa as tarefas que ficaram para amanhã e o cartão vira "Dia fechado" com as barras completas e a frase da evolução. O que é de amanhã não se marca no Hoje (Gus, 12/12/2026), só abre. _Também: a casa se mexendo, fechar o dia, novidades da casa, dia fechado, voltar todo dia._

### Regras

Estado das regras das 10 funcionalidades: 4 lido-no-codigo, 6 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- O Hoje executa o que as abas organizam (DEC-M-240): o número do Seu dia diz quanto falta em palavras ("5 coisas", "ainda faltam hoje na casa · 4 já feitas"); cada linha diz de qual aba veio na primeira palavra colorida do detalhe (Casa, Finanças, Compras, Pets; a tarefa de cuidado de um pet é dos Pets) e traz o botão de fazer: o check na tarefa, "Paguei" na conta, "Pôr na lista" no jantar com ingrediente faltando e, com itens na lista de Compras, a linha "Ir ao mercado" com "Começar" (ou "Voltar" com a compra começada). (`hoje`; evidência: `src/dados/regras/resumos.ts#setorDoItem`)
- O cartão Seu dia conta como feito o que saiu da lista hoje sem virar conclusão: a conta paga por você, a etapa marcada à mão e a refeição com horário já marcada (assim a barra não encolhe ao marcar). (`hoje`; evidência: `src/dados/regras/hoje-mais.ts#refeicoesFeitasHoje`)
- Amanhã segue o Hoje: sem Finanças liberada (Grátis), as contas ficam de fora; o que é de amanhã só abre, não se marca. As feitas e o amanhã dividem a linha do pé do cartão ("1 feita · Amanhã: regar as plantas"); aberta, mostra as feitas, o amanhã e "Abrir a agenda" (DEC-M-183). (`hoje`; evidência: `src/dados/regras/amanha.ts#montarAmanha`)
- Os passos da tarefa ficam embaixo dela na lista do dia (Gus 02/11 e de novo 21/12/2026, DEC-M-209; tinham sumido na Seda): quadrado em cada passo, à direita, na coluna do círculo da tarefa (Marcel 21/12/2026, DEC-M-219), com o nome recuado e a linha à esquerda; o feito fica riscado; o contador "1 de 3" abre e fecha; a primeira tarefa com passos por fazer já abre com eles. Marcar e desmarcar têm Desfazer; o passo não conta como outra tarefa. (`hoje`; evidência: `src/components/hoje/PassosSeda.tsx#PassosSeda`)
- A barra tem sete dias por página, de segunda a domingo, com a semana de hoje no meio e até 10 semanas para cada lado; o dia escolhido é cheio, hoje é contornado, e "Voltar a hoje" só aparece fora de hoje. (`hoje.outrodia`; evidência: `src/dados/regras/barraDeDias.ts#semanaDaBarra`)
- Num dia que passou, a lista é o que foi feito nele (as conclusões da pessoa); num dia que vem, a agenda daquele dia, só para ver. (`hoje.outrodia`; evidência: `src/dados/regras/barraDeDias.ts#feitasNoDia`)
- A semana vai de segunda a domingo: no domingo, a que termina hoje; na segunda, a que fechou. O mês é o que passou. (`hoje.resumodasemana`; evidência: `src/dados/regras/resumo.ts#periodoDoResumo`)
- Em dia = tarefas da casa feitas no prazo sobre feitas mais as que ficaram para trás no período; o "só eu" nunca entra. Comparação com o período de antes, o dia mais cheio e as tarefas por dia (ou por semana, no mês). (`hoje.resumodasemana`; evidência: `src/dados/regras/resumo.ts#emDiaNoPeriodo`)
- Quem fez o quê: por pessoa (feitas, no prazo, contas pagas e a tarefa que mais fez) e as 3 mais feitas. "Quase meio a meio" quando a diferença é de até 20% do total. (`hoje.resumodasemana`; evidência: `src/dados/regras/resumo.ts#quemFezNoPeriodo`)
- Contas: as da casa que venceram no período, uma a uma, com quem pagou e se foi até o vencimento. Mercado: idas, itens, mercados e os mais comprados. Nada em reais nas telas que saem do app. (`hoje.resumodasemana`; evidência: `src/dados/regras/resumo.ts#contasNoPeriodo`)
- A ideia (só a pessoa vê): a tarefa semanal que atrasou 2 vezes passa para o dia seguinte da semana (Aplicar, com Desfazer); senão a conta sem dono; senão a tarefa sempre com a mesma pessoa. Na mesma tela, quanto saiu em contas e no mercado, em reais. (`hoje.resumodasemana`; evidência: `src/dados/regras/resumo.ts#ideiaDoResumo`)
- Cada parte da casa tem o seu Compartilhar (o texto da parte, com homya.app); o Pessoal não se compartilha. As setas vão do período que está correndo para trás; a porta abre a página descendo até a parte da aba de onde a pessoa veio. (`hoje.resumodasemana`; evidência: `src/app/(abas)/resumo.tsx#PaginaResumo`)
- No Grátis, a casa fica na prévia do Plus com os números dela (previaDoGratis); a semana do Pessoal continua livre e o mês do Pessoal é do Plus, como era na Sua semana. (`hoje.resumodasemana`; evidência: `src/app/(abas)/resumo.tsx#PaginaResumo`)
- A linha mostra o que os outros moradores fizeram depois da última vez vista (guardada no aparelho; a primeira vez, as últimas 24 horas). Com "O que a casa faz" em "Só o que tem a ver comigo" (o padrão): a conta que a pessoa vê (a mesma regra dos avisos), a compra com item que ela pôs na lista e a tarefa dela ou que ela criou; "Tudo" mostra tudo; "Nada" esconde a linha. (`hoje.voltartododia`; evidência: `src/dados/regras/voltar.ts#novidadesDaCasa`)
- O botão Fechar o dia aparece das 20h ao fim do dia, quando sobrou algo para marcar e o dia ainda não foi fechado. O que sobra: tarefa, tarefa com tarefas dentro, conta, etapa e refeição (compromisso e hábito não). (`hoje.voltartododia`; evidência: `src/dados/regras/voltar.ts#mostrarFechar`)
- Fechar grava o dia (close_day, v225: feitas e quantas foram para amanhã), passa as tarefas sem marcar para amanhã (a repetição fica) e deixa contas, etapas e refeições como estão. (`hoje.voltartododia`; evidência: `src/components/hoje/VoltarTodoDia.tsx#FolhaFecharODia`)
- A folha usa a mesma contagem ("3 de 6 feitas"), a mesma barra e o mesmo botão Amanhã do cartão Seu dia. A conta que pede a janela de pagar fecha a folha antes (uma janela de cada vez); o que já foi para amanhã nesse dia continua contado ao voltar à folha. (`hoje.voltartododia`; evidência: `src/components/hoje/VoltarTodoDia.tsx#FolhaFecharODia`)

## Integrações (3)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I09` | rotina → hoje | existente | O tipo do dia e os blocos (escalaDoDia, linhaDoDia) entram na linha do tempo do Hoje (a Personalizar › Hoje saiu na limpeza de 04/12/2026). |
| `I19` | filmes → hoje | existente | A sessão marcada (quando, quem vai) aparece no Hoje (filmesNoHoje). |
| `I34` | hoje → transversal | existente | montarHoje e linhaDoHoje juntam tarefas, contas, hábitos, refeições, remédios, compromissos, carro, filmes, etapas de projeto e a rotina numa linha do tempo; só o que é seu (forMe). |

## Código (21 arquivos, 3547 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/app/(abas)/index.tsx` | 624 | Hoje, na Homya Seda (Gus, 04/12/2026, DEC-M-020; prints v13 aprovados: | Hoje |
| `src/dados/regras/hoje.ts` | 452 | O que entra no Hoje, sem tela e sem rede (testado em __tests__/hoje.test.ts). | ehFreq, venceu, textoVenceu, ehMinha, deixada, MESES_ATRASADA, vencimento, inicioDaConta, contaNoMes, guardarDe, compromissoHoje, maesComDentro, blocosDoHoje, … |
| `src/dados/regras/resumo.ts` | 309 | O resumo da semana (no domingo e na segunda) e do mês (do dia 1 ao 3), sem IA (P2 da avaliação crítica, 12/12… | resumoDeHoje, periodoDoResumo, rotuloDoPeriodo, chaveDoResumo, periodoAnterior, proximoPeriodo, textoDoMercado, emDiaNoPeriodo, quemFezNoPeriodo, contasNoPerio… |
| `src/app/(abas)/resumo.tsx` | 218 | Um Resumo só (Gus aprovou os prints em 14/12/2026, DEC-M-190, project-files/campo-e-resumo/3-resumo): | PaginaResumo |
| `src/components/hoje/VoltarTodoDia.tsx` | 217 | Dar vontade de voltar ao app todo dia, no Hoje (Gus aprovou os prints em 12/12/2026, project-files/voltar-tod… | LinhaDaCasa, FolhaFecharODia |
| `src/components/hoje/LigarAvisos.tsx` | 185 | Ligar as notificações à vista (Gus, 12/11): | usePedidoDeAvisos, AvisoLigarNotificacoes, passosParaLiberar |
| `src/dados/regras/voltar.ts` | 183 | Dar vontade de voltar ao app todo dia (Gus aprovou os prints em 12/12/2026, project-files/voltar-todo-dia; DE… | juntar, contaDaPessoa, novidadesDaCasa, linhaDasNovidades, sobrouDoDia, diaFechado, HORA_DO_FECHAR, mostrarFechar, rotuloDoFechado, diaPassado, hojeContraSeman… |
| `src/dados/regras/hojeSeda.ts` | 162 | O Hoje na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): | corDoTipo, colunaDaHora, categoriaDoItem, ordemDaAgenda, segmentos, cartaoSeuDia, resumoDaFrase, sugestoesDoHoje, pedeAtencao, separarDoDia, nomesJuntos, rotul… |
| `src/dados/regras/hoje-mais.ts` | 138 | O que entra no Hoje além das tarefas, contas e compromissos (testado em __tests__/ligacoes.test.tsx): | carroNoHoje, habitosNoHoje, filmesNoHoje, refeicoesNoHoje, refeicoesFeitasHoje, habitosFeitosHoje, contasPagasHoje, linhaDoMercado, etapasNoHoje, etapasFeitasH… |
| `src/components/hoje/BarraDeDias.tsx` | 135 | A barra de sete dias no alto do Hoje (Gus 21/12/2026, print 1-hoje aprovado). | BarraDeDias |
| `src/dados/regras/linhaDoTempo.ts` | 127 | A linha do tempo do Hoje (Gus 16/11: | temHora, sefaz, linhaDoHoje, proximaDoDia, quandoFalta, semAHora, feitosDoHoje, progressoPlanoHoje, proximoPlanoHoje, agruparLinhaHoje, filtrarVisaoHoje |
| `src/components/hoje/Instalar.tsx` | 116 | O aviso de instalar, no alto do Hoje, só na web do celular (as regras em src/dados/regras/instalar.ts): | AvisoInstalar, JanelaInstalar |
| `src/components/hoje/Resumo.tsx` | 100 | O resumo da semana (domingo e segunda) e do mês (dia 1 ao 3), montado por regra fixa, sem IA (P2 da avaliação… | useResumo, useResumoDo, useLinhaDoResumo, previaDoGratis |
| `src/components/hoje/Blocos.tsx` | 95 | Os primeiros passos do Hoje (casa nova neste aparelho). | usePrimeirosPassos, PrimeirosPassos |
| `src/components/hoje/PassosSeda.tsx` | 89 | Os passos da tarefa embaixo dela no Hoje, na Seda (Gus 21/12/2026: | PassosSeda |
| `src/components/hoje/PedirAvisos.tsx` | 84 | Avisos depois da 1ª coisa feita (Gus 12/12/2026, P0 da avaliação, print a1, na Homya Seda; retenção 21/12, pr… | JanelaPedirAvisos |
| `src/components/hoje/DoNivo.tsx` | 80 | "Do Nivo" no Hoje (Gus 24/12/2026, print hoje-junto/1-hoje-do-homya aprovado 25/12 01:24Z; DEC-M-241). | DoNivo |
| `src/components/hoje/DiaEscolhido.tsx` | 79 | Outro dia escolhido na barra do alto do Hoje (Gus 21/12/2026, print 1-hoje aprovado): | DiaEscolhido |
| `src/components/hoje/useHojeDoDia.ts` | 69 | O seu dia, montado uma vez só para o Hoje e para o widget Hoje da tela inicial do celular (os dois mostram o … | minAgora, useDia, useHojeDoDia |
| `src/dados/regras/barraDeDias.ts` | 64 | A barra de sete dias no alto do Hoje (Gus 21/12/2026, print 1-hoje aprovado; "mostrar o ontem", "mostrar a ba… | SEMANAS_PARA_O_LADO, semanaDaBarra, paginaDoDia, rotuloDaBarra, mesDaBarra, tituloDoDia, feitasNoDia, fraseDoDiaPassado |
| `src/dados/diaDois.ts` | 21 | O aviso do dia 2 (curadoria 01/11): | marcarAvisoDoDia2 |

## Banco (o que o código deste módulo lê e grava)

Funções do banco: `close_day`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/agenda-habito.test.ts`, `__tests__/amanha.test.ts`, `__tests__/analises-detalhe.test.ts`, `__tests__/analises-real.test.ts`, `__tests__/assinaturas.test.ts`, `__tests__/barra-de-dias.test.ts`, `__tests__/bolsos.test.ts`, `__tests__/cartao-da-ia.test.ts`, `__tests__/cartaoTarefas.test.ts`, `__tests__/conta-editar-mes.test.ts`, `__tests__/dinheiro-sobra.test.ts`, `__tests__/dinheiro.test.ts`, `__tests__/energia.test.ts`, `__tests__/guardar.test.ts`, `__tests__/hoje-seda.test.ts`, `__tests__/hoje.test.ts`, `__tests__/homya2-blocos.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/linhaDoTempo.test.ts`, `__tests__/mcp-casa.test.ts`, `__tests__/p1-somas.test.ts`, `__tests__/paginas-dinheiro.test.ts`, `__tests__/pets.test.ts`, `__tests__/plano.test.ts`, `__tests__/planos-pessoais.test.ts`, `__tests__/projetos.test.ts`, `__tests__/redesenho-etapa1.test.ts`, `__tests__/remedios.test.ts`, `__tests__/resumo.test.ts`, `__tests__/sugestoes-ia.test.ts`, `__tests__/tarefas.test.ts`, `__tests__/treino-tarefas.test.ts`, `__tests__/voltar.test.ts`, `__tests__/widgets.test.ts`. Rodar: `npx jest __tests__/agenda-habito.test.ts __tests__/amanha.test.ts __tests__/analises-detalhe.test.ts __tests__/analises-real.test.ts __tests__/assinaturas.test.ts __tests__/barra-de-dias.test.ts __tests__/bolsos.test.ts __tests__/cartao-da-ia.test.ts __tests__/cartaoTarefas.test.ts __tests__/conta-editar-mes.test.ts __tests__/dinheiro-sobra.test.ts __tests__/dinheiro.test.ts __tests__/energia.test.ts __tests__/guardar.test.ts __tests__/hoje-seda.test.ts __tests__/hoje.test.ts __tests__/homya2-blocos.test.ts __tests__/ligacoes.test.tsx __tests__/linhaDoTempo.test.ts __tests__/mcp-casa.test.ts __tests__/p1-somas.test.ts __tests__/paginas-dinheiro.test.ts __tests__/pets.test.ts __tests__/plano.test.ts __tests__/planos-pessoais.test.ts __tests__/projetos.test.ts __tests__/redesenho-etapa1.test.ts __tests__/remedios.test.ts __tests__/resumo.test.ts __tests__/sugestoes-ia.test.ts __tests__/tarefas.test.ts __tests__/treino-tarefas.test.ts __tests__/voltar.test.ts __tests__/widgets.test.ts`.

## Problemas conhecidos (4, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-033` | P1 | corrigido | Pendente | IA-033 P1, consistência de resumo — useHojeDoDia.ts 33–57 remove hábitos/contas da lista mas chama habitosFeitosHoje e contasPagasHoje sem mesma condição; hoje… |
| `IA-102` | P2 | aberto | Pendente | IA-102 — P2 — Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da casa, não ação do novo usuário… |
| `F-041` | P4 | aberto | Confirmado em parte | Lista de compras a partir da Dieta e da Rotina no Hoje |
| `F-043` | P4 | corrigido | Pendente | Sombra com cor fixa na semana do Hoje |

## Oportunidades de evolução (12)

Estados: em análise 12. Nada aqui está aprovado só por estar listado. Arquivo: [hoje.yaml](../../evolution/oportunidades/hoje.yaml).

- `EVO-02BHOJEROT-002` [em análise] - Todoist: https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU e…
- `EVO-05AINTEGRA-003` [em análise] A matriz é uma consolidação das relações identificadas até agora, não inventário exaustivo; referências às…
- `EVO-05AINTEGRA-004` [em análise] Preservar Supabase, React Native e offline-first; não introduzir microserviços ou reescrita total. Usar…
- `EVO-CFINDINGS-002` [em análise] M-001 a M-010
- `EVO-F-041` [em análise; P4] Resolver F-041: Lista de compras a partir da Dieta e da Rotina no Hoje
- `EVO-F-043` [em análise; P4] Resolver F-043: Sombra com cor fixa na semana do Hoje
- `EVO-FINALREPOR-006` [em análise] P-04 monetização
- `EVO-IA-033` [em análise; P1] Resolver IA-033: Definir se personalização só oculta ou muda universo da métrica; calcular completude a partir de registros e mesma…
- `EVO-IA-102` [em análise; P2] Resolver IA-102: Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da…
- `EVO-P-06` [em análise] P-06 O Hoje
- `EVO-PROGRESS-009` [em análise] - Próxima passagem 2B: aprofundar Hoje, turnos/rotina/links, cômodos, mural, convites, perfis, faxina,…
- `EVO-PROGRESS-014` [em análise] - Consolidação documental concluída: FINDINGS (106 IA + 44 F, 150 referências, 15 frentes, sem…

## Decisões do proprietário (20)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-026` Gus, 16/11/2026: A página Rotina (abre pela Linha do tempo do Hoje, Gus 16/11; acende a aba Hoje) mostra os próximos dias, o dia escolhido e os tipos de dia; os ajustes (Dias da rotina, aviso antes de dormir, rotinas antigas, apagar) moram em Personalizar … (main:CLAUDE.md#L100)
- `DEC-029` Gus, 01/11/2026: está primeiro (`gruposDaSecao`, Gus 01/11; no Hoje, o de acesso rápido). (main:CLAUDE.md#L108)
- `DEC-047` Gus, 16/11/2026: O Hoje é uma linha do tempo (Gus 16/11, `components/hoje/LinhaDoTempo.tsx`, regras em `regras/linhaDoTempo.ts`): no alto a capa Próxima (main:CLAUDE.md#L147)
- `DEC-048` Gus, 02/11/2026: O Resumo do Hoje (Gus 02/11): um `Cartao` por seção (`ResumoDoHoje`, texto em `regras/resumo-hoje.ts`) com o que espera a pessoa ali hoje (main:CLAUDE.md#L153)
- `DEC-060` Gus, 02/11/2026: No fim do Hoje (ou logo abaixo do Seu dia, em Personalizar › Hoje, que também escolhe os cartões e a ordem), o Resumo (Gus, 02/11), um cartão por seção com o que espera você ali hoje (main:LEIA-ME.md#L43)
- `DEC-061` Gus, 16/11/2026: O que você já fez hoje fica riscado (Gus 16/11, `feitosDoHoje`): com hora, no horário dele na linha do tempo; sem hora (e o hábito marcado), no fim de (main:LEIA-ME.md#L46)
- `DEC-062` Gus, 17/11/2026: O Hoje abre sempre no alto, sem rolar sozinho (Gus 17/11); tocar na aba Hoje aberta sobe até a capa. (main:LEIA-ME.md#L47)
- `DEC-M-004` Gus, 30/11/2026: O Homya 2.0 mora dentro do app atual, liberado por flag por conta (deny by default, verificada no servidor), sem shell, abas ou tema próprios; reaproveita do Homya Lab só o portão, a privacidade da telemetria e o orçamento de IA. O restant… (docs/product/decisoes/0005-homya-2-hospedeiro.md)
- `DEC-M-056` Gus, 07/12/2026: O Hoje ganha um botão redondo de calendário no alto, entre o ? e o sino, no mesmo estilo deles. Ele abre Tarefas no Mês (com a Semana ao lado). O link "Ver agenda" do título Hoje sai. Nada de faixa de dias nem texto de plantão no Hoje: o r… (thread "Fazer a IA mexer em tudo do app" (projeto Homya), mensagens do Gus às 10:42Z ("nao quero a faixa"), 10:44Z ("deixa o botao num lugar que harmonize com o resto do Hoje") e cartão das 10:52Z ("Ícone redondo no alto"))
- `DEC-M-066` Gus, 10/12/2026: Todas as abas seguem a mesma ordem: título, o cartão principal que responde uma pergunta, a ideia da IA numa linha, "Precisa de atenção" só quando há, a lista e "Mais de <aba>". A ação fica na própria linha e o que já foi feito ou pago fic… (thread "Redesenhar as telas do Homya" (projeto Homya), mensagem do Gus às 03:37Z ("todas as telas aprovadas"), prints em project-files/redesenho/etapa1 (1-hoje, 2-casa-v3, 3-compras, 4-financas-v3, 5-pessoal-v2, 5b-pessoal-registrar, 6-ia))
- `DEC-M-092` Gus, 12/12/2026: O resumo da semana (domingo e segunda) e do mês (dia 1 ao 3) segue o desenho do C-06 (telas compartilháveis, a Mya da pessoa narrando, a Liga, a ideia só para a pessoa), mas por regra fixa, sem pedido de IA, e com mais dados da casa em cad… (thread "Resolver os P2 da avaliação" (projeto Homya): pedido do Gus às 10:05Z ("pode avançar numa thread com os itens do P2") e às 10:34Z ("tem muito espaço vazio, quero trazer mais dados pros usuarios"); desenho aprovado no C-06 (11/12/2026, estratégia comercial))
- `DEC-M-128` Gus, 12/12/2026: Fechar o dia: às 21h (20h a 21h30, escolhível), só quando sobrou algo de hoje, um aviso abre a folha com o que sobrou (check e Amanhã); fechar passa as tarefas sem marcar para amanhã e o cartão vira Dia fechado com as barras completas. Dep… (thread "Dar vontade de voltar ao app todo dia" (projeto Homya): Gus escolheu as ideias 1, 2, 3 e 4 às 19:34Z; prints em project-files/voltar-todo-dia aprovados às 19:39Z ("de resto ok"), com o pedido de não deixar marcar o que é de amanhã)
- `DEC-M-169` Gus, 13/12/2026: O cardápio da semana segue morando em Compras (o que ele produz é a lista do mercado), e o prato de hoje também aparece no Hoje: uma linha por refeição escolhida para hoje (na hora da refeição: 8h, 12h, 16h ou 20h; "Jantar" e, embaixo, "St… (thread "Avaliar o lugar das receitas no app" (projeto Homya): pedido do Gus às 15:02Z ("Avaliar se o local atual das receitas está coerente"), recomendação "Compras + linha no Hoje" e print em project-files/receitas-no-hoje aprovado às 15:07Z ("perfeito"))
- `DEC-M-183` Gus, 14/12/2026: No Hoje, o dia fica num bloco só: o cartão Seu dia é a lista do dia. Dentro dele, o progresso, depois o que venceu (com o check à direita, como em toda lista, e "Amanhã" numa pílula na tarefa; saíram os botões "Feito" e "Já paguei"), depoi… (thread "Melhorar a coerência do app inteiro" (projeto Homya), mensagem do Gus às 10:18Z ("Gostei do design proposto do menu e das tarefas agrupadas"), sobre o print 2-hoje de project-files/coerencia-app ("Hoje: o dia num bloco só"))
- `DEC-M-190` Gus, 14/12/2026: Um Resumo só (/resumo) no lugar das 4 portas que contavam a semana e o mês cada uma do seu jeito: Semana \| Mês no alto, as setas do período na linha da data e uma parte por aba, na ordem do menu (Casa com em dia, quem fez o quê e a liga; C… (thread "Um campo só para anotar e um Resumo só" (projeto Homya): ok do Gus às 10:23Z ao print 3-resumo de project-files/campo-e-resumo)
- `DEC-M-209` Gus, 02/11/2026, 21/12/2026: Os passos da tarefa aparecem embaixo dela no Hoje: quadrado nos passos, recuo com a linha à esquerda, riscado ao fazer, contador "1 de 3" que abre e fecha, a tarefa em foco já aberta. Marcar e desmarcar na própria lista, com Desfazer; o pa… (thread "Resolver as anotações dos prints" (21/12/2026): notas do WhatsApp mandadas pelo Gus às 07:06Z ("Aparecer no hoje as subtarefas"), repetindo o pedido de 02/11)
- `DEC-M-211` Gus, 21/12/2026: No alto do Hoje, uma barra de sete dias com hoje no meio: tocar escolhe o dia, deslizar muda a semana, tocar no mês abre o calendário, "Voltar a hoje" fora de hoje; o dia escolhido cheio e hoje contornado. Dia passado mostra o que foi feit… (thread "Resolver as anotações dos prints" (21/12/2026): print 1-hoje aprovado pelo Gus às 07:25Z ("ok"))
- `DEC-M-219` Marcel, 21/12/2026: No alto do Hoje, a saudação vem logo abaixo do "homya." e a barra de sete dias fica embaixo dela, com o mês junto dos dias (sem o vão de antes); o "homya." passa de 22 para 26 px. A caixinha de cada passo da tarefa vai para a direita, na c… (thread "Arrumar topo da tela Hoje" (projeto Homya): "Arrume esse layout do boa tarde e do carrossel de dias, e do homya escrito" e "O checkbox das subtarefas precisa estar do lado direito tbm" às 20:02Z; "Aprovado" às 20:26Z sobre os prints project-files/topo-hoje)
- `DEC-M-220` Marcel, 21/12/2026: Nas 5 abas, a primeira faixa do alto (o "homya.", o troféu, o sino e a Mya) fica parada no alto, independente da rolagem. Parada no alto da aba, ela não tem fundo; quando o conteúdo passa por baixo, ganha o vidro do menu (desfoque e a cor … (thread "Arrumar topo da tela Hoje" (projeto Homya): "Deixa fixo no topo a primeira faixa independente da rolagem" às 21:02Z, com o print do alto do Hoje)
- `DEC-M-241` Gus, 24/12/2026, 25/12/2026: Hoje junto: quem usa o Homya e o Nivo liga os dois e escolhe onde ver tudo (No Homya, No Nivo ou Nos dois). No Hoje do Nivo entram as tarefas da casa da pessoa de hoje e as contas que ela paga, sem o valor; no Hoje do Homya entra o bloco D… (thread "Separar o Homya e o novo app de planos" (projeto Homya): "integração do Homya com o Nivo, com opção do usuário utilizar o Hoje de um ou de outro pra centralizar" e "o usuário conseguiria ver as tarefas do Homya no Nivo e vice-versa, pelo Hoje" (24/12, 23:16Z a 23:17Z); thread "Juntar o Hoje do Homya e do Nivo": "ok" aos prints hoje-junto/1-hoje-do-homya e 2-hoje-do-nivo (25/12, 01:24Z); combinado integracao-homya v9, seção 10)
