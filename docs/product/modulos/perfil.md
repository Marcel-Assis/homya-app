# Seu perfil, ajustes, conta e ajuda (`perfil`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: perfil, seu perfil, ajustes, conta, cadastro, apelido, foto, sair, excluir conta, exportar, ajuda, suporte, novidades, pausa, férias, minhas casas, trocar de casa, admin. Consulta rápida: `npm run context -- perfil`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Painel do admin** (`public/admin.html`, 10/11): o do PWA, no banco novo; só para quem está em `app_admins`. O `config.js` dele é gravado no build da web (`scripts/config-do-painel.js`).
- **Chaves do admin** (`src/dados/chavesDoAdmin.ts`, só para `ADMINS_DE_TESTE`, no grupo "Só para o admin" de Seu perfil): "Ver anúncios neste
  aparelho" (os blocos de teste do Google) e "Liberar tudo" (Gus 01/11: todas as bordas, títulos e enfeites da casa; `tudo` em `CtxPerfil` e
  `Liberados`; o banco deixa por `private.enfeites_livres`, v167, separado de `app_admins`). Chave nova do admin: um `chaveDoAdmin` ali.
- **Pedir avaliação nas lojas** (Gus 01/11): só a janela de estrelas do sistema (`expo-store-review`), num momento bom (depois de marcar uma tarefa feita) e pelas regras de `regras/avaliar.ts`; nunca uma janela própria antes ("Gostou do app?"), nunca em troca de pontos ou prêmios (as lojas proíbem). Momento novo de pedir: chame `tarefaFeita` ou uma função irmã em `dados/avaliar.ts`, que respeita os mesmos limites.
- **Seu perfil pela foto** (Gus 30/10; de novo em 16/11, depois de um dia como aba Você, que ficou extensa): o perfil, os ajustes, a aparência, a ajuda e a conta
  moram em Seu perfil (`/voce`), que abre pela sua foto no alto de toda aba (`VoceTopo`, 36 px, com a borda), ao lado do sino; o Pessoal fica só com o que é seu
  no dia a dia. Linha nova de ajuste ou de conta entra lá, nunca no Pessoal. Nenhuma aba do menu é foto: todas têm ícone.
- **Homya só da casa** (Gus 22/12/2026, DEC-M-228: "no Homya tudo será compartilhado; no Nivo tudo será individual"): a aba Pessoal virou **Você**
  (perfil, Sua parte na casa, Seu lado pessoal só para quem já tinha coisas só suas, Abrir o Nivo, Sua Mya, Ajustes, Ajuda). Um filtro só
  (`soDaCasa`, em `regras/soCasa.ts`, aplicado no `DadosProvider`) tira da vista o que é privado ou só da pessoa; `dadosInteiros` guarda tudo para o
  Seu lado pessoal e o Baixar meus dados. Nada se cria "Só eu": a chave Quem vê e a escolha do bolso não aparecem. Página antiga do lado pessoal
  leva à Você (`ForaDoHomya`). Coisa nova no Homya nasce da casa; o que for da vida de uma pessoa vai para o Nivo. Nada se apaga no banco sem o ok do Gus ou do Marcel.
<!-- /manual -->

## Funcionalidades (10)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `perfil` | Seu perfil | a sua foto no alto de toda aba, ou aba Você › cartão Você (/voce) | implementada | todos |
| · `perfil.admin` | Só para o admin (chaves de teste e painel) | — | implementada | todos |
| · `perfil.ajuda` | Ajuda, Novidades, Fale com a gente e Relatar um problema | — | implementada | todos |
| · `perfil.ajustes` | Seu perfil numa página só (o que era Ajustes) | — | implementada | todos |
| · `perfil.atualizar` | Atualize o Homya (build antigo do app instalado) | a tela inteira, no lugar do app (só no celular) | implementada | celular (Android e iPhone); a web nunca é bloqueada |
| · `perfil.avaliar` | Pedir avaliação nas lojas | — | implementada | celular |
| · `perfil.pausa` | Pausar por uns dias (férias) | — | removida | todos |
| · `perfil.voce` | Aba Você e o Homya só da casa | aba Você (/eu) | implementada | todos |
| · · `perfil.voce.hoje-junto-nivo` | Hoje junto com o Nivo (o Hoje de um app mostra o que é do outro) | o Hoje (bloco Do Nivo), Ajustes › Nivo e as portas POST homya-mcp/nivo/{ligar,hoje,feito,do-nivo,feitos-no-homya,escolha,desligar} | implementada | todos |
| · · `perfil.voce.levar-nivo` | Entrar com o Homya (levar o lado pessoal para o Nivo) | homya.app/oauth/consent (quando quem pede é o Nivo), POST homya-mcp/nivo/levar e o Seu lado pessoal da aba Você | implementada | todos |

### O que cada uma faz

- **Seu perfil** (`perfil`): Desde 25/12/2026 (Gus, DEC-M-245, print ajustes-a-mao/2-recomendado) abre pela sua foto no canto esquerdo do alto de toda aba, no lugar do "homya." (a Mya, o troféu e o sino seguem à direita), e pelo cartão Você no alto da aba Você. Antes (21/12, DEC-M-213) a foto tinha saído do alto e os Ajustes ficavam no fim da aba. Perfil, ajustes, aparência, ajuda, casas e conta.
- **Ajuda, Novidades, Fale com a gente e Relatar um problema** (`perfil.ajuda`): Relatar um problema (Gus 21/12/2026, print 4 aprovado, DEC-M-213): no fim do Pessoal e no alto da conversa com a Mya, a mesma janela do Fale com a gente já no assunto problema, com "O que aconteceu?" e o lugar de onde foi aberta; a tela, a versão e o aparelho vão junto.
- **Seu perfil numa página só (o que era Ajustes)** (`perfil.ajustes`): Homya Seda, lote 2 (Gus aprovou em 04/12/2026 às 18:48Z): a página Ajustes saiu e o endereço antigo leva a Seu perfil, com os blocos Você, Ajuda e contato, Privacidade e dados (preços das notas, valores no widget) e Conta (sair e excluir cadastro no fim). Avisos junta a chave do aparelho e O que avisar; Personalizar virou O que aparece nas telas. A chave de toda lista é a ChaveSeda. Redesenho etapa 2 (Gus, 10/12/2026, print 17-perfil): no alto a foto, o nome e a casa (o selo do plano saiu no perfil compacto, DEC-M-178: o cartão do plano logo abaixo diz o plano); o cartão do Plus numa linha e o Sua Mya (Plus) ou Seu plano (Grátis); quatro grupos: Sua casa (Minhas casas, Quem mora aqui, Chamar alguém para a casa), Você, Ajuda e Privacidade e conta. O nível e os pontos ficam na página do seu perfil (tocar na foto; saíram da Liga em 21/12/2026, DEC-M-208); o aviso de notificações bloqueadas saiu (é o ponto no sino); a chave IA do Homya virou A Mya pode ler seus dados; Privacidade e Termos viraram uma linha (a página da privacidade leva aos termos). Nenhuma função saiu. Ajustes à mão (Gus, 25/12/2026, DEC-M-245): abrem pela foto no alto de toda aba e a ordem passa a ser Você (Aparência, Avisos, O que aparece nas telas, Pausar, Bordas), Sua casa, Plano e Mya (duas linhas, Seu plano e Sua Mya, no lugar dos cartões grandes), Nivo, Ajuda (Fale com a gente: dúvida, ideia ou problema) e Privacidade e conta.
- **Atualize o Homya (build antigo do app instalado)** (`perfil.atualizar`): Quem está num build abaixo do mínimo vê só a tela "Atualize o Homya", com o botão da loja, com ou sem login (Gus, 13/12/2026, DEC-M-175). O mínimo é o número do build de cada aparelho, guardado em app_config.versao_minima (v233) e mudado pelo admin no painel (Ajustes), sem build novo. _Também: versão mínima, bloquear versão antiga, forçar atualização, atualizar o app._
- **Pausar por uns dias (férias)** (`perfil.pausa`): Saiu no enxugamento (Gus 27/12/2026, DEC-M-249): o Homya ficou só com o essencial da casa. O código saiu; os dados ficam no banco.
- **Aba Você e o Homya só da casa** (`perfil.voce`): Gus, 22/12/2026 (DEC-M-228: "no Homya tudo será compartilhado; no Nivo tudo será individual"; print 1-menu-voce): a aba Pessoal virou Você, com o seu perfil, Sua parte na casa (as suas tarefas de hoje e quanto você pagou de contas e gastos da casa no mês), Seu lado pessoal só para quem já tinha coisas só suas (o que é, quantos, e Baixar o que é meu) e Mais (Abrir o Nivo, Sua Mya e Ajuda; a linha Ajustes saiu porque a foto do alto já leva, e Relatar um problema virou o Fale com a gente dos Ajustes, DEC-M-245). O que era só da pessoa (hábitos, rotina, dupla, remédios, carro, Para assistir, Minhas listas, anotações e tarefas Só eu, bolsos, dívidas, check-up, imprevisto) saiu da vista, da busca, do + e do Resumo; nada foi apagado no banco. _Também: você, aba você, homya só da casa, tudo compartilhado, seu lado pessoal, abrir o nivo, nivo, sua parte na casa._
- **Hoje junto com o Nivo (o Hoje de um app mostra o que é do outro)** (`perfil.voce.hoje-junto-nivo`): Gus, 24/12/2026 ("ver as tarefas do Homya no Nivo e vice-versa, pelo Hoje"; ok aos prints hoje-junto em 25/12; combinado integracao-homya v9, seção 10; DEC-M-241): quem usa os dois apps liga o Hoje junto pelo Nivo (Entrar com o Homya) e escolhe onde ver tudo (No Homya, No Nivo ou Nos dois, uma escolha para os dois apps). No Hoje do Homya aparece o bloco Do Nivo, depois das coisas da casa, com os passos dos planos e os hábitos de hoje, só para a pessoa; marcar ali vale no Nivo. Quando o principal é o Nivo, o Hoje daqui mostra só a linha "Seu dia todo está no Nivo". O Nivo recebe as tarefas da casa da pessoa de hoje e as contas que ela paga, sem o valor, e marca feito ou paga por lá. Em Ajustes, a seção Nivo liga, escolhe e desliga (nos dois apps). _Também: hoje junto, juntar o hoje com o nivo, do nivo, da casa no nivo, onde ver tudo, nivo_hoje, nivo_ligacao._
- **Entrar com o Homya (levar o lado pessoal para o Nivo)** (`perfil.voce.levar-nivo`): Gus, 22/12/2026 (levar pelo login com o mesmo e-mail; combinado integracao-homya v4, seções 4 e 7; DEC-M-232): no Nivo a pessoa toca em Trazer do Homya, entra no Homya e vê a tela Entrar com o Homya (o que vai, o que fica só no Homya), toca em Permitir e o Nivo busca uma vez o pacote do que é só dela. A aba Você passa a dizer "Levado para o Nivo em DD/MM"; o cartão Seu lado pessoal ganha a linha Abrir o Nivo ("planos e hábitos só seus; leva tudo num toque", depois "seu lado pessoal continua lá"; Gus 24/12/2026, print nivo-marketing/aviso-no-homya) e o Baixar o que é meu vira só uma cópia em arquivo. _Também: entrar com o homya, levar para o nivo, trazer do homya, nivo levar, levado para o nivo, nivo_client_id._

### Regras

Estado das regras das 10 funcionalidades: 1 nos-filhos, 1 parcial, 4 nao-verificado, 4 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- O painel (homya.app/admin.html) é para o computador, na Homya Seda: menu do lado, aba Plus logo depois da Visão geral (pedido do Marcel, 07/12/2026). (`perfil.admin`; evidência: `public/admin.html`)
- Na aba Plus o admin busca a pessoa por nome, e-mail ou casa e, na ficha à direita, dá o Plus Casa ou o Plus Só Eu por 14 dias, 30 dias, 3 meses, 1 ano, até uma data ou para sempre, com o motivo; também dá pedidos da IA de cortesia (somam só no mês) e tira o Plus. Dar o Plus tira o teste do presente (cota cheia). Tudo fica em admin_log. (`perfil.admin`; evidência: `supabase/migrations/20261207140000_v205_painel_plus.sql`)
- Aba Funil (Gus, 10/12/2026, EST-03): necessidades resolvidas por casa ativa por semana (conta paga, tarefa da casa feita, compra, proposta da IA aplicada), o caminho da casa nova (1º resultado em 24 h e 7 dias, convite, 2ª pessoa, 2ª semana, presente, assinatura), boas-vindas por etapa, propostas da IA (mostradas, aplicadas, mudadas, desfeitas, dispensadas), custo da IA pelo plano de hoje, presente de 14 dias até a assinatura, receita por plano da loja e avisos (ligados, enviados, tocados). Só contagens; 1 ou 2 viram "<3". (`perfil.admin`; evidência: `supabase/migrations/20261210020000_v206_painel_funil.sql`)
- Contas de teste (v216, P0 da avaliação, 12/12/2026): em Pessoas, o admin marca ou desmarca "conta de teste"; os admins já contam como teste. O Funil sai sem elas (casa de teste = todos os moradores são de teste), com a chave "Com elas" para ver tudo. (`perfil.admin`; evidência: `supabase/migrations/20261212110000_v216_medicao_sem_teste.sql`)
- Indicador principal no Funil (v216): por semana, casas com 2 ou mais moradores que marcaram conta paga, em quantas os dois usaram o app e em quantas as duas coisas. (`perfil.admin`; evidência: `supabase/migrations/20261212110000_v216_medicao_sem_teste.sql`)
- Aba Testar a Liga (Gus, 12/12/2026, DEC-M-129, v227): só na casa do próprio admin, ele dá ou tira pontos de Liga do mês (de -1000 a +1000 por vez), põe a casa noutra liga na hora (ela sai do grupo antigo e entra num da liga nova) e apaga os pontos de teste do mês. Os pontos ficam em private.liga_pontos_teste e entram só na conta da Liga (month_board), nunca abaixo de zero; não viram pontos de prêmios, moedas nem ranking de pessoas. O banco recusa quem não é admin e tudo vai para o admin_log. (`perfil.admin`; evidência: `supabase/migrations/20261212240000_v227_liga_pontos_de_teste.sql`)
- O webhook da RevenueCat grava cada aviso da loja em store_events (compra, renovação, cancelamento, expiração, transferência, sandbox à parte), que alimenta a receita e o "pago" do Funil. (`perfil.admin`; evidência: `supabase/functions/revenuecat/index.ts`)
- O app manda só o tipo da ação para o funil (usage_events): "ia" com o bloco e quantas, "bv" com a etapa, "invite" ao mandar ou copiar o convite, "push_on" ao ligar os avisos e "aviso" com a aba de destino ao tocar num aviso (na web, o sw.js marca o endereço com de=aviso e o app tira a marca). Nunca o texto da pessoa. (`perfil.admin`; evidência: `src/dados/uso-regras.ts#porBloco`)
- Compara o número do build (versionCode no Android, CFBundleVersion no iPhone), que o EAS sobe sozinho; o nome da versão (1.0.0, 1.0.1) se repete entre builds e não serve. Cada aparelho tem o seu número; vazio = ninguém bloqueado naquele aparelho. (`perfil.atualizar`; evidência: `src/dados/regras/atualizar.ts#precisaAtualizar`)
- Na dúvida, nunca bloqueia: web, build desconhecido, mínimo vazio ou valor estranho no banco passam. (`perfil.atualizar`; evidência: `src/dados/regras/atualizar.ts#lerVersaoMinima`)
- O app lê o mínimo antes do login (anon lê app_config), ao abrir e a cada volta para a frente; guarda a última resposta no aparelho, que vale sem internet. A resposta do banco sempre vence a guardada. (`perfil.atualizar`; evidência: `src/dados/atualizar.ts#usePrecisaAtualizar`)
- O botão abre a Play Store (ou a App Store no iPhone); no Android, o link de baixo leva ao teste fechado, para quem ainda não entrou. Só os builds a partir da 1.0.1 sabem mostrar a tela: os anteriores seguem abrindo normal. (`perfil.atualizar`; evidência: `src/components/seda/AtualizeOHomya.tsx#AtualizeOHomya`)
- Só o admin muda o mínimo (admin_set_config recusa o resto); só "android" e "ios", cada um null ou um número inteiro de 1 a 2.100.000.000. Fica no admin_log. O número do build aparece no rodapé de Você e da Ajuda: "versão 1.0.1 (23)". (`perfil.atualizar`; evidência: `supabase/migrations/20261213060000_v233_versao_minima_do_app.sql`)
- Um filtro só, no DadosProvider, tira o que é privado ou só da pessoa de todas as telas (dados); o lado pessoal inteiro fica em dadosInteiros, para o Seu lado pessoal e o Baixar meus dados. (`perfil.voce`; evidência: `src/dados/regras/soCasa.ts#soDaCasa`)
- Tudo nasce da casa: a chave Quem vê e a escolha do bolso não aparecem, e o anotar grava sempre private=false. (`perfil.voce`; evidência: `src/dados/regras/soCasa.ts#soDaCasa`)
- O endereço do Nivo é https://homya.app/nivo (Marcel, 31/12/2026, DEC-M-262), entregue pelo Worker do site a partir do Worker do Nivo; app_config.flags.nivo_url troca sem build novo. Abre por cima do Homya, sem moldura (o Safari não guarda o login dentro de uma). (`perfil.voce`; evidência: `src/dados/regras/soCasa.ts#enderecoDoNivo`)
- Marcel, 27/12/2026 ("achei que enviava os dados"): no Seu lado pessoal, quem ainda não levou abre /homya/trazer do Nivo, que pede a conta do Nivo e pergunta se quer Trazer agora antes de abrir o Entrar com o Homya (31/12/2026); quem já levou abre o Nivo no começo. (`perfil.voce`; evidência: `src/dados/regras/soCasa.ts#abrirNivoEm`)
- Os projetos (Tarefas › Projetos) moram na mesma tabela dos hábitos (goals, kind steps), mas são da casa: o filtro guarda os projetos que não são Só eu e as etapas marcadas deles. Até 24/12/2026 sumiam de Tarefas junto com os hábitos. (`perfil.voce`; evidência: `src/dados/regras/soCasa.ts#soDaCasa`)
- O remédio (tarefa com opts.rem) é da saúde de uma pessoa: sai do Hoje e de Tarefas mesmo quando estava como da casa, e conta no Seu lado pessoal (um por remédio, com todos os horários juntos). Os avisos (lembrete da hora, resumo da manhã, fechar o dia, atrasadas) não falam de tarefa Só eu, de remédio nem de conta Só eu, que o app já não mostra (24/12/2026). (`perfil.voce`; evidência: `src/dados/regras/soCasa.ts#ladoPessoal`)
- Quem abre uma página antiga do lado pessoal (aviso, favorito, link) cai na aba Você. (`perfil.voce`; evidência: `src/dados/regras/soCasa.ts#ehDoNivo`)
- Só passa o que é da pessoa e de hoje: para o Nivo, a tarefa da casa (não Só eu) com ela ou sem ninguém, de hoje ou atrasada desde ontem, e a conta que ela paga e vence hoje ou venceu ontem, sem valor, sem nome de outro morador e sem household_id. Tarefa de outro morador, compras e o dinheiro da casa nunca vão. (`perfil.voce.hoje-junto-nivo`; evidência: `supabase/functions/homya-mcp/nivo-hoje.ts#tarefasParaONivo`)
- O que vem do Nivo fica em public.nivo_hoje (v241), sem household_id e com RLS só da pessoa: a casa, a Mya e o conector não leem, e não conta na Liga. A marca feita no Homya vale até o Nivo pegar (nivo_pegar_mudancas). (`perfil.voce.hoje-junto-nivo`; evidência: `supabase/migrations/20261225010000_v241_hoje_junto_nivo.sql`)
- Onde ver tudo é uma escolha só para os dois apps: No Homya e Nos dois mostram o bloco Do Nivo; No Nivo mostra só a linha que abre o Nivo. Desligar num app desliga nos dois e apaga a lista guardada aqui. (`perfil.voce.hoje-junto-nivo`; evidência: `src/dados/regras/hojeJunto.ts#comoMostrar`)
- O Nivo é reconhecido só pelo client_id do OAuth gravado em app_config.flags.nivo_client_id (nunca pelo nome, que qualquer cliente escolhe); sem ele, a porta fica fechada. O token do Nivo só abre /nivo/levar, e /nivo/levar só abre para o token do Nivo. (`perfil.voce.levar-nivo`; evidência: `supabase/functions/homya-mcp/nivo.ts#portaDoNivo`)
- O pacote leva só o que é da pessoa e pessoal (hábitos, registros, objetivos de guardar, tarefas, feitas, anotações, listas, compromissos, contas e gastos Só eu, bolsos, notas e resumos da semana), de todas as casas dela, com o id de cada coisa e sem household_id nem quem criou; uma segunda trava confere cada linha depois da consulta. (`perfil.voce.levar-nivo`; evidência: `supabase/functions/homya-mcp/nivo.ts#limparLinhas`)
- Nada é apagado no Homya; a marca user_metadata.nivo_levado_em só muda o texto da aba Você, e levar de novo não duplica no Nivo (ele guarda o id). (`perfil.voce.levar-nivo`; evidência: `src/dados/regras/soCasa.ts#textoDoLevado`)

## Personalizações (1)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-ADMIN-CHAVES` | Chaves do admin (Liberar tudo) | — | banco private.enfeites_livres | pessoa | — |

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I31` | perfil → transversal | existente | Baixar meus dados (meusDados) no Seu perfil; a importação do PWA foi pela função importar-pwa. |
| `I43` | tarefas → perfil | existente | tarefaFeita conta as conclusões e, pelas regras de avaliar.ts, pede a janela de estrelas do sistema. |

## Código (47 arquivos, 4576 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/eu/CenasDoPlus.tsx` | 420 | As cenas da tela do Plus (Marcel, 31/12/2026, DEC-M-265): | CenaDoAlto, CenaAntesDepois, ORDEM_DAS_CENAS, Cena |
| `src/dados/regras/perfil.ts` | 303 | O perfil, sem tela (js/house.js, js/bordas.js e js/core.js do PWA): | LEVELS, EMOJIS_VOCE, BORDERS, STEP_TITLE, STEP_BORDER, STAGE3_TITLE, STAGE4_BORDER, GIFT_GOAL, GIFT_DAY, GIFT_STEP, SEQ_BORDERS, GIFT_RARITY, GIFT_BORDERS, gif… |
| `src/components/eu/Ajuda.tsx` | 281 | Ajustes › Ajuda, Novidades, Fale com a gente e Mensagens da equipe (SHEETS.help, news, feedback e replies do … | Ajuda, Novidades, JanelaFale, Mensagens |
| `src/app/(abas)/voce.tsx` | 275 | Seu perfil (o SHEETS.settings do PWA): | SeuPerfil |
| `src/components/eu/EspacoSeda.tsx` | 273 | Seu espaço (o Pessoal no redesenho aprovado pelo Gus em 10/12/2026, prints 5-pessoal-v2 e 5b-pessoal-registra… | CartaoHabitosHoje, LinhaDoEspaco, JanelaComida, JanelaLeitura |
| `src/dados/regras/ajuda.ts` | 259 | Ajuda, "Como faço…" e Novidades do app novo (help.js, guide.js e o CHANGELOG do PWA, com textos próprios: | normalizar, palavras, acha, COMO_FACO, FAQ, NOVIDADES, versaoMenor, temNovidade, avisosParaMim, TIPOS, perguntaDo, naoVistas, SENHA_DICA, problemaDaSenha, MAX_… |
| `src/components/eu/Casas.tsx` | 159 | Ajustes › Minhas casas (SHEETS.houses e addhouse do PWA): | MinhasCasas |
| `src/components/eu/Perfil.tsx` | 154 | Ajustes › Seu perfil: | PaginaPerfil, JanelaEditarPerfil, EMOJIS_DO_PERFIL, fotoDe, emojiDe |
| `src/dados/perfil.ts` | 149 | O perfil e o plano, com as gravações (saveProfile, saveBorder, open_gift, set_hide do PWA). | useNivelDe, useEscolhaDoAnel, useFinancas, usePerfil |
| `src/dados/regras/soCasa.ts` | 146 | O Homya é só da casa (Gus, 22/12/2026, DEC-M-228): | soDaCasa, ladoPessoal, NIVO_URL, enderecoDoNivo, CAMINHO_DE_TRAZER, abrirNivoEm, clienteDoNivo, O_QUE_VAI_PARA_O_NIVO, textoDoLevado, textoDoLadoPessoal, ehDoN… |
| `src/components/eu/Conta.tsx` | 137 | Ajustes › Sua conta: | abrirPainel, abrirPrivacidade, useBaixarDados, abrirTermos, JanelaExcluir, JanelaSenha |
| `src/components/eu/AnaliseHabito.tsx` | 123 | A análise da página do hábito (Gus, 10/12/2026, DEC-M-063; prints em project-files/metricas-paginas/v1): | useSugestaoDaIA, AnaliseHabito, LinhaDescoberta |
| `src/components/eu/AvisosSeda.tsx` | 120 | Ajustes › Avisos na Seda (Gus, 10/12/2026, redesenho etapa 2, print 18-aparencia-avisos). | AvisosSeda |
| `src/components/eu/MarcosParar.tsx` | 119 | Os marcos do "Parar de" (Gus 21/12/2026, print 5-parar-de aprovado, DEC-M-212): | MarcosParar, CartaoDoMarco |
| `src/components/eu/SemanaComIA.tsx` | 118 | A semana com a IA (Gus 06/12/2026, DEC-M-054; prints 6 e 7 do plano do Plus, ok 21:35Z): | SemanaComIA |
| `src/dados/aceiteSaude.ts` | 108 | Aceite de dados de saúde (LGPD art. | lerAceiteSaude, comAceiteSaude, aceitarSaude, tirarAceiteSaude, usePedidoDeAceite, useAceiteSaude, useLiberadoSaude |
| `src/components/eu/SuaEvolucao.tsx` | 92 | Sua evolução no Pessoal (Gus aprovou os prints em 12/12/2026, project-files/voltar-todo-dia, DEC-M-126): | useEvolucao, SuaEvolucao |
| `src/dados/foto.ts` | 89 | A foto de perfil (v155): | useFoto, useTrocarFoto |
| `src/components/eu/FimDoPresente.tsx` | 86 | O fim do presente de 14 dias (print 8 do plano do Plus, ok do Gus 06/12/2026 21:35Z; DEC-M-052): | FimDoPresente |
| `src/components/eu/CaixaDaPerda.tsx` | 73 | O que a pessoa está perdendo sem o Plus (Gus, 06/12/2026 20:02Z: | CaixaDaPerda |
| `src/components/eu/SeuPlano.tsx` | 72 | Ajustes › o cartão "Seu plano" (Gus, 06/12/2026, plano de vender o Plus, print 4): | CartaoSeuPlano |
| `src/components/eu/CartaoVoce.tsx` | 68 | Você, no alto do Pessoal (Gus 21/12/2026, print 2-perfil aprovado: | CartaoVoce |
| `src/dados/regras/hojeJunto.ts` | 65 | Hoje junto com o Nivo (Gus 24/12/2026, ok aos prints hoje-junto/1-hoje-do-homya 25/12 01:24Z; DEC-M-241; comb… | OPCOES_ONDE, ATE_NIVO, CAMINHO_DE_LIGAR, ondeValido, lerNivoHoje, doNivoHoje, detalheDoNivo, comoMostrar, textoDaLinhaDoNivo, TEXTO_O_QUE_VAI |
| `src/components/eu/Suporte.tsx` | 61 | Código de suporte (SHEETS.supportcode do PWA): | JanelaSuporte |
| `src/dados/regras/exportar.ts` | 61 | Baixar meus dados (exportData do PWA, portabilidade da LGPD): | meusDados |
| `src/components/eu/NumerosDaCasa.tsx` | 60 | "Na sua casa, hoje": | NumerosDaCasa |
| `src/dados/atualizar.ts` | 55 | Lê o build mínimo (app_config.versao_minima) e diz se este aparelho precisa atualizar. | buildDoApp, usePrecisaAtualizar, versaoComBuild |
| `src/dados/hojeJunto.ts` | 54 | Hoje junto com o Nivo (DEC-M-241): | useHojeJunto |
| `src/components/seda/AtualizeOHomya.tsx` | 52 | A tela "Atualize o Homya" (Gus 13/12/2026, DEC-M-175): | AtualizeOHomya |
| `src/dados/avaliar.ts` | 52 | Pedir a avaliação nas lojas: | tarefaFeita, abrirAvaliacao |
| `src/dados/regras/avaliar.ts` | 51 | Pedir a avaliação nas lojas (Gus, 01/11: | DIAS_ANTES_DE_PEDIR, FEITAS_ANTES_DE_PEDIR, DIAS_ENTRE_PEDIDOS, PEDIDOS_POR_ANO, ESPERA_DO_PEDIDO_MS, ESTADO_INICIAL, podePedirAvaliacao, contarFeita, marcarPe… |
| `src/components/eu/AceiteSaude.tsx` | 44 | Antes de anotar o ciclo ou um remédio (Gus 12/12/2026, P0 da avaliação, F-011, print s1, na Homya Seda, DEC-M… | JanelaAceiteSaude |
| `src/components/eu/BotaoMaisPedidos.tsx` | 44 | "Mais Mya neste mês" (Gus 10/12/2026; sem o número de pedidos desde 13/12/2026, DEC-M-163: | BotaoMaisPedidos |
| `src/components/Avatar.tsx` | 39 | A pessoa: | Avatar |
| `src/dados/chavesDoAdmin.ts` | 38 | As chaves do admin de teste, guardadas no aparelho e lidas por todas as telas ao mesmo tempo. | useLiberarTudo |
| `src/dados/regras/atualizar.ts` | 36 | Atualize o Homya (Gus 13/12/2026, thread "Bloquear Android desatualizado"): | lerVersaoMinima, numeroDoBuild, precisaAtualizar, LOJA |
| `src/dados/regras/perfilSeda.ts` | 36 | As contas do Seu perfil na Seda (redesenho etapa 2, Gus 10/12/2026, print 17-perfil): | seloDoPlano, quemMora, QUANTOS_AVISOS, nomeDoLimite |
| `src/components/eu/AparenciaSeda.tsx` | 35 | Ajustes › Aparência na Seda (Gus, 10/12/2026, redesenho etapa 2). | AparenciaSeda |
| `src/app/(abas)/eu/perfil/index.tsx` | 28 | Ajustes › Perfil: | Pagina |
| `src/dados/conta.ts` | 28 | Excluir cadastro exige confirmação do servidor. | excluirCadastro |
| … | | +7 arquivos | |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `app_config` (le), `members` (altera).

Funções do banco: `aceite_saude`, `is_app_admin`, `nivo_desligar`, `nivo_escolher`, `nivo_marcar`, `open_gift`, `set_aceite_saude`, `set_away`, `set_hide`, `set_photo`, `set_semana_ia`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/ajuda.test.ts`, `__tests__/atualizar.test.ts`, `__tests__/avaliar.test.ts`, `__tests__/compartilhar-arquivo.test.ts`, `__tests__/exportar.test.ts`, `__tests__/habitos-pwa.test.ts`, `__tests__/hoje-junto.test.ts`, `__tests__/mcp-pessoal.test.ts`, `__tests__/morador.test.ts`, `__tests__/nivo-levar.test.ts`, `__tests__/perfil-seda.test.ts`, `__tests__/perfil.test.ts`. Rodar: `npx jest __tests__/ajuda.test.ts __tests__/atualizar.test.ts __tests__/avaliar.test.ts __tests__/compartilhar-arquivo.test.ts __tests__/exportar.test.ts __tests__/habitos-pwa.test.ts __tests__/hoje-junto.test.ts __tests__/mcp-pessoal.test.ts __tests__/morador.test.ts __tests__/nivo-levar.test.ts __tests__/perfil-seda.test.ts __tests__/perfil.test.ts`.

## Problemas conhecidos (6, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-003` | P0 | corrigido | Confirmado em parte · P0 condicional | Ficha das lojas e respostas de privacidade contradizem o app (anúncios e compras no app) |
| `IA-068` | P1 | parcial | Confirmado no seletor · P1 | IA-068 — P1 — Conta.tsx 20–38 usa dados locais da casa aberta; regras/exportar.ts 8–24,27–47 lista campos limitados. Não inclui notas, filmes, carro, configura… |
| `F-016` | P2 | parcial | Pendente | Ajuda aponta caminhos antigos; Novidades paradas na versão 0.1 de 21/10 |
| `F-022` | P2 | corrigido | Bloqueado no backend | Compartilhar preços das notas vem ligado |
| `IA-073` | P2 | aberto | Pendente | IA-073 — P2 — regras/perfil.ts 260–293 barra usa 15 por tipo/dia, teto 90, mas usosDe produz apenas tasks/goals/shop/bills (máximo 60/dia a partir da função); … |
| `IA-075` | P2 | aberto | Pendente | IA-075 — P2 — dados/telas.ts 13–20 envia configuração completa da seção, dados/perfil.ts 109–117 envia array completo ocultos. Risco last-write-wins com aparel… |

## Oportunidades de evolução (9)

Estados: em análise 9. Nada aqui está aprovado só por estar listado. Arquivo: [perfil.yaml](../../evolution/oportunidades/perfil.yaml).

- `EVO-04AVEICULO-011` [em análise] Testes pendentes: combustível misto/EV, custo de veículo vendido, 201 manutenções,…
- `EVO-04BGAMIFIC-004` [em análise] Manter MOEDAS_LIGADAS=false até validação de ledger, expiração, idempotência, reversão, elegibilidade,…
- `EVO-CBENCHMARK-003` [em análise] S8
- `EVO-F-003` [em análise; P0] Resolver F-003: Ficha das lojas e respostas de privacidade contradizem o app (anúncios e compras no app)
- `EVO-F-016` [em análise; P2] Resolver F-016: Ajuda aponta caminhos antigos; Novidades paradas na versão 0.1 de 21/10
- `EVO-F-022` [em análise; P2] Resolver F-022: Compartilhar preços das notas vem ligado
- `EVO-IA-068` [em análise; P1] Resolver IA-068: Conta.tsx 20–38 usa dados locais da casa aberta; regras/exportar.ts 8–24,27–47 lista campos limitados. Não inclui…
- `EVO-IA-073` [em análise; P2] Resolver IA-073: regras/perfil.ts 260–293 barra usa 15 por tipo/dia, teto 90, mas usosDe produz apenas tasks/goals/shop/bills (máximo…
- `EVO-IA-075` [em análise; P2] Resolver IA-075: dados/telas.ts 13–20 envia configuração completa da seção, dados/perfil.ts 109–117 envia array completo ocultos. Risco…

## Decisões do proprietário (14)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-020` Gus, 01/11/2026: Benefícios (Gus 01/11): o catálogo das moedas é cadastrado pelo admin do app (`app_admins`, `useAdminDoApp`) em Seu perfil › Só para o admin › (main:CLAUDE.md#L79)
- `DEC-046` Gus, 01/11/2026: Pedir avaliação nas lojas (Gus 01/11): só a janela de estrelas do sistema (`expo-store-review`), num momento bom (depois de marcar uma tarefa feita) e pelas regras de `regras/avaliar.ts`; nunca uma janela própria antes ("Gostou do app?"), … (main:CLAUDE.md#L146)
- `DEC-050` Gus, 30/10/2026: Seu perfil pela foto (Gus 30/10; de novo em 16/11, depois de um dia como aba Você, que ficou extensa): o perfil, os ajustes, a aparência, a ajuda e a conta (main:CLAUDE.md#L157)
- `DEC-065` Gus, 01/11/2026: Avaliar o Homya (Gus 01/11): a linha em Seu perfil abre a loja em escrever a avaliação (`StoreReview.storeUrl()`, que lê (ID Apple 6828663701) (main:LEIA-ME.md#L177)
- `DEC-066` Gus, 12/11/2026: Desligadas sem a pessoa ter escolhido (Gus, 12/11): um aviso no alto do Hoje (o X esconde 14 dias) e do Seu perfil liga num toque (main:LEIA-ME.md#L207)
- `DEC-M-067` Gus, 10/12/2026: A abertura antes de entrar vira uma história em 5 telas com a mesma casa de exemplo: a cobrança no grupo da casa, contas (Falta pagar), tarefas (divisão pelo tempo), a Mya (Quero testar e o presente de 14 dias) e o fechamento com a marca, … (thread "Redesenhar as telas do Homya" (projeto Homya), mensagens do Gus às 04:11Z ("perfil ok", "personalizacao ok") e 04:15Z ("bem melhor, perfeito", sobre a abertura v2), prints em project-files/redesenho/etapa2 (16-abertura-v2, 17-perfil, 18-aparencia-avisos))
- `DEC-M-115` Gus, 12/12/2026: Depois de assinar, abrir o presente ou restaurar, a pessoa vê "Confirmando" até o plano chegar do servidor e depois "Pronto, a casa é Plus!" com a Mya acesa, o plano, a data, o que abriu e quem também ganhou. No Plus, o alto de Seu perfil … (thread "Resolver os P0 da avaliação" (projeto Homya): "reveja o fluxo do usuario pra aquisicao do plus, e um retorno visual depois da compra pra garantir que ele faz parte do plus agora"; prints k1-k3 (project-files/p0-avaliacao/plus-compra) aprovados com "ok" às 11:49Z)
- `DEC-M-175` Gus, 13/12/2026: Quem está num build antigo do app instalado vê só a tela "Atualize o Homya": a mensagem, o botão da loja e, no Android, o link do teste fechado. O mínimo é o número do build de cada aparelho (Android e iPhone), mudado pelo admin no painel,… (thread "Bloquear Android desatualizado com tela de atualizar" (projeto Homya), pedido do Gus às 17:56Z ("uma tela apenas com o link de atualizacao e uma mensagem explicando que é pra atualizar"))
- `DEC-M-178` Gus, 13/12/2026: O app fica mais compacto onde a tela rola ou está cheia: sem vão vazio sem motivo entre os blocos, e sem a mesma informação repetida. Tela curta, que cabe sem rolar, fica como está. Sempre dentro da régua 4-8-12-16-24-32, com toque de 44 p… (thread "Deixar o app mais compacto" (projeto Homya), mensagens do Gus às 22:59Z ("deixe o perfil mais compacto", "tem muito espaço entre o plus, a mya, e mais abaixo"), 23:07Z e 23:19Z ("eu quero que tudo fique mais compacto, mas apenas o que vaza do layout ou que a tela toda é cheia, pra nao ter espacos vazios desnecessarios"; "aqui eu me referi ao app todo tambem") e ok dos prints às 23:19Z ("bem melhor"))
- `DEC-M-213` Gus, 21/12/2026: A Mya, maior, fica no canto do alto das abas e a foto sai dali: você (foto, nome, nível) fica no alto do Pessoal e o perfil abre por ali; o ícone do Pessoal vira uma pessoa. Relatar um problema no fim do Pessoal e na conversa com a Mya. Su… (thread "Resolver as anotações dos prints" (21/12/2026): prints 2-perfil, 3-energia e 4-problema-nota aprovados pelo Gus às 07:25Z ("ok"))
- `DEC-M-228` Gus, 22/12/2026: O Homya é só da casa: tudo nele é compartilhado entre quem mora junto; o que é individual vai para o Nivo, o app pessoal. Saem da vista, da busca, do +, do Resumo, da Mya e do conector: hábitos, rotina, dupla, remédios, dieta, carro, Para … (thread "Deixar o Homya 100% para a casa" (projeto Homya): pedido às 08:23Z; cartões das 08:27Z (contas novas só casa; quem já tem vê o Seu lado pessoal na Você) e 08:29Z (tudo é da casa; o Só eu vai para o Nivo); mensagens das 08:30Z-08:31Z ("é tudo o que for pessoal", "no homya tudo será compartilhado", "no nivo tudo será individual") e 08:33Z-08:35Z (abrir o Nivo pelo Homya, pelo menos no PWA; endereço provisório))
- `DEC-M-232` Gus, 22/12/2026: A pessoa leva o lado pessoal do Homya para o Nivo entrando com a conta do Homya (Entrar com o Homya, OAuth com PKCE): o Homya entrega uma vez só o que é dela e é pessoal, com o id de cada coisa e nada da casa, e guarda tudo (não apaga). Co… (thread "Separar o Homya e o novo app de planos" (projeto Homya): "levar pelo login" do Gus às 09:12Z; respostas P3 a P9 às 09:24Z (Gus e Marcel); combinado integracao-homya v4 (lado do Nivo, P2 com o endereço de volta e a função homya-levar). Implementação pedida pelo Gus em 24/12/2026 ("podemos continuar esse desmembramento?"))
- `DEC-M-245` Gus, 25/12/2026: A sua foto volta ao alto de toda aba, no canto esquerdo, no lugar do "homya.", e abre os Ajustes a um toque (o troféu, o sino e a Mya seguem à direita, DEC-M-099 e DEC-M-171). Os Ajustes começam pelo que mais se usa: Você (Aparência, Aviso… (thread "Deixar os ajustes mais à mão" (projeto Homya): "os ajustes do homya estao muito longe, deveria estar mais acessivel" (05:00Z) e "se quiser repensar na barra superior, comparado a outros apps e heuristicas, fique a vontade" (05:02Z); escolheu no cartão "Foto à esquerda abre os Ajustes" (05:05Z), prints ajustes-a-mao/1-caminhos e 2-recomendado)
- `DEC-M-262` Marcel, 31/12/2026: O Nivo na web abre em https://homya.app/nivo. O Worker do site entrega o Worker do Nivo nesse caminho; as páginas das lojas do Nivo continuam arquivos deste site e a apresentação virou /nivo/sobre. O endereço antigo (nivo.marcel-hrzn.worke… (chat do projeto Homya: "O homya está abrindo o nivo pelo navegador o endereço do worker, eu tinha pedido que usasse o domínio do homya.app/nivo" (20:36Z))
