# Hábitos (Pessoal) (`habitos`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: hábito, hábitos, pessoal, eu, objetivo do dia, alvo, sequência, constância, contar vezes, número, kit, pronto, registrar, goals. Consulta rápida: `npm run context -- habitos`.

## Notas (escritas à mão)

<!-- manual -->
- **Sua evolução** (Gus, 12/12/2026, DEC-M-126): você contra você mesmo, nunca contra outro morador. Uma frase no cartão Seus hábitos hoje e a lista abaixo dele (`SuaEvolucao`, regras em `evolucao`, `src/dados/regras/voltar.ts`). Só o que melhorou ou ficou igual. Lista completa do Plus; no Grátis, a 1ª linha à vista e as outras apagadas. A dupla de hábitos pode reaproveitar `evolucao` para mostrar a de cada um.
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Sem Metas** (Gus 13/11): a seção Metas saiu do app (ninguém tinha criado uma meta) e a Rotina ficou no lugar dela no menu.
  O que era meta mora no lugar do assunto: algo grande em etapas é **projeto** (Tarefas › Mais), dinheiro é **objetivo** (Dinheiro › Plano),
  o que se repete é **hábito** (Pessoal). Linhas `goals` de kind 'meta' antigas ficam no banco e fora das telas (`FORA`).
- **Análise só no Plus** (Gus 10/12/2026, DEC-M-063): a Evolução de cada hábito é "como você está", "o que a gente percebeu" e a sugestão
  da semana (`regras/habitos/analise.ts`, sem IA; a sugestão da IA vem da semana de domingo). No Grátis fica só o que a pessoa fez
  (hoje, calendário, histórico); a análise de verdade aparece apagada, com a faixa dizendo o que já está pronto. Descoberta nova
  entra em `descobertas()` com o mínimo de dias e a diferença que se nota; nunca mostrar um padrão com poucos dias.
- **Detalhes para as análises** (Gus 10/12/2026, DEC-M-065): hora de cada copo (`info.h`, pela `goal_day_add` com `p_min`, v208),
  como acordou (`info.a` da noite), esforço do exercício (`info.e`) e hora da 1ª série (`info.i`, dá o tempo do treino), hora do hábito
  (`created_at` só quando marcado no próprio dia). Toques sempre opcionais; as descobertas ficam em `regras/habitos/detalhes.ts`.
<!-- /manual -->

## Funcionalidades (15)

Catálogo: [habitos.yaml](../catalogos/funcionalidades/habitos.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `habitos` | Hábitos (aba Pessoal) | aba Pessoal (/eu) | implementada | Grátis: 3 hábitos ativos (PLAN_LIMITS) |
| · `habitos.agenda` | Hábito com agenda em Tarefas | — | implementada | todos |
| · `habitos.analise` | Análise de cada hábito e painel da semana | Pessoal › hábito › Evolução (/habito/[id]); Resumo › Pessoal (/resumo) | implementada (__tests__/analise-habito.test.ts; __tests__/analise-detalhes.test.ts; supabase/tests/41_a…) | todos |
| · `habitos.anotar` | Anotar hábitos pelo texto | — | implementada | todos |
| · `habitos.criar` | Novo hábito | Pessoal › O que você acompanha › Novo hábito; + › Hábito | implementada | todos |
| · `habitos.dupla` | Fazer um hábito junto com alguém da casa | Pessoal › hábito › Fazer junto com alguém da casa (/habito/[id]); o convite no Pessoal (/eu) | implementada (__tests__/dupla.test.ts,supabase/tests/47_habitos_em_dupla.test.sql) | todos |
| · `habitos.evolucao` | Sua evolução | aba Pessoal (/eu), cartão e "Sua evolução"; cartão Dia fechado do Hoje | implementada | todos |
| · `habitos.ideias` | Ideias de hábitos (com a fonte) | — | removida | todos |
| · `habitos.numero` | Peso e medidas | — | implementada | todos |
| · `habitos.pagina` | Página do hábito | /habito/[id] | implementada | Gráficos e meses anteriores no Plus |
| · `habitos.pausar` | Pausar e protetores da sequência | — | implementada | todos |
| · `habitos.registrar` | Registrar o dia do hábito | — | implementada | todos |
| · `habitos.seda` | Seu espaço (Pessoal na Homya Seda) | aba Pessoal (/eu) | implementada (__tests__/pessoal-seda.test.ts; prints 5-pessoal-v2 e 5b-pessoal-registrar (aprovados pel…) | todos |
| · `habitos.semana` | Sua semana e Seu mês | Resumo › Pessoal (/resumo?parte=pessoal); Pessoal › Resumo da semana e do mês | implementada | todos |
| · `habitos.tarefasdacasa` | Fazer tarefas da casa (hábito) | — | implementada | todos |

### O que cada uma faz

- **Hábitos (aba Pessoal)** (`habitos`): O que se repete ou se acompanha; o cartão Você hoje, um hábito por linha com o toque do dia e Também seu (Sua semana, Minhas listas, Anotações). _Também: pessoal, eu, objetivos, rotina pessoal, metas pessoais._
- **Análise de cada hábito e painel da semana** (`habitos.analise`): A Evolução de cada hábito responde em linguagem simples a "como você está" (a frase com a comparação e o gráfico), "o que a gente percebeu" (padrões dos registros) e "uma ideia para esta semana" (ou a sugestão da IA de domingo). A Sua semana vira o painel de produtividade (a semana em dia, o seu ritmo e o que se liga com o quê) e o Seu mês ganha o mês em dia. _Também: como você está, o que a gente percebeu, descobertas, semana em dia, seu ritmo, o que se liga com o quê, produtividade._
- **Novo hábito** (`habitos.criar`): Criar um hábito em 3 toques (Gus 14/12/2026, DEC-M-201, prints em project-files/habito-facil): a linha Novo hábito no fim de O que você acompanha (ou o 1º quadrado do + no Pessoal) abre o Novo hábito com os 8 mais comuns em quadrados, os outros em pílulas e um campo para escrever; o hábito simples escolhe quantas vezes em pílulas prontas.
- **Fazer um hábito junto com alguém da casa** (`habitos.dupla`): Um hábito do Pessoal vira dupla com alguém da casa: cada um com o próprio hábito e o próprio alvo, os dois veem no mesmo cartão o caminho de cada um até o próprio alvo e a evolução de cada um comparada com ela mesma, o dia a dia com um ponto de cada um e o "Dar força". O convite chega numa linha no Pessoal de quem foi chamado. _Também: fazer junto, dupla, hábito em dupla, correr junto, academia junto, dieta junto, dar força, convite de hábito._
- **Sua evolução** (`habitos.evolucao`): Cada pessoa comparada só com ela mesma (Gus, 12/12/2026: sem competição entre moradores; prints aprovados em project-files/voltar-todo-dia, DEC-M-126). Uma frase no cartão principal do Pessoal ("12% mais água que na semana passada") e no Dia fechado do Hoje ("2 a mais que no sábado passado"); abaixo do cartão do Pessoal, a lista Sua evolução (Só você vê). A frase é do Grátis; a lista completa é do Plus: no Grátis a primeira linha à vista, as outras apagadas e "Ver as outras no Plus". _Também: evolução pessoal, você contra você, melhor que a semana passada, progresso pessoal._
- **Página do hábito** (`habitos.pagina`): Capa com o progresso, constância, calendário, desempenho (gráfico com meta e média) e o histórico.
- **Registrar o dia do hábito** (`habitos.registrar`): O toque do dia (+1, + copo) na linha ou o registro completo (série, corrida, refeição, noite…); um registro de goal_entries por dia. _Também: marcar hábito, + copo, registro._
- **Seu espaço (Pessoal na Homya Seda)** (`habitos.seda`): A aba Pessoal no redesenho aprovado pelo Gus em 10/12/2026 (DEC-M-066, prints 5-pessoal-v2 e 5b-pessoal-registrar): o título Seu espaço, o cartão Seus hábitos hoje (só a barra do dia), a ideia da IA numa linha, O que você acompanha (cada coisa com ícone, como está agora e o registro rápido à direita) (com a linha Novo hábito no fim, DEC-M-201) e as linhas Sua semana e seu mês e Explorar ferramentas (anotações, tarefas só suas, minhas listas, respirar, pausados e conquistados). _Também: seu espaço, pessoal seda, o que você acompanha, explorar ferramentas, você hoje, também seu._
- **Sua semana e Seu mês** (`habitos.semana`): A semana escrita pela IA (DEC-M-054), o resumo das tarefas e dos hábitos da semana e do mês. Desde 14/12/2026 (DEC-M-190) é a parte Pessoal do Resumo só (/resumo); a página /eu/semana leva para lá.

### Regras

Estado das regras das 15 funcionalidades: 1 nos-filhos, 7 nao-verificado, 6 lido-no-codigo, 1 parcial (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Tudo o que é análise é do Plus (Gus 10/12/2026, DEC-M-063): no Grátis a página do hábito mostra o que a pessoa fez (o progresso de hoje, o calendário e o Histórico) e a análise de verdade fica apagada embaixo, com a faixa dizendo quantas descobertas já estão prontas com os dados dela. (`habitos.analise`; evidência: `src/dados/regras/habitos/analise.ts#fraseDaPerda`)
- As descobertas são regras, sem IA: fim de semana contra os outros dias, o melhor e o pior dia da semana, a tendência de 4 semanas e o que anda junto com outro hábito ou com as noites de 7h. Só com 14 dias de registro, dias suficientes dos dois lados e uma diferença que se nota (menor no sono e no humor); no máximo 3. (`habitos.analise`; evidência: `src/dados/regras/habitos/analise.ts#descobertas`)
- A semana em dia junta as tarefas feitas no prazo (contra as feitas e as que venceram abertas) e os hábitos no ritmo do alvo (a semana atual conta os dias que já passaram, sem hoje). (`habitos.analise`; evidência: `src/dados/regras/habitos/produtividade.ts#semanaEmDia`)
- A sugestão da IA de cada hábito vem da semana com a IA de domingo (DEC-M-054), só no Plus e sem gastar pedido: a função manda os números de cada hábito (a semana, a média de 4 semanas, o fim de semana e os outros dias) e a página mostra a sugestão do hábito com o mesmo nome. Sem ela, a ideia pelas regras. (`habitos.analise`; evidência: `supabase/functions/semana-ia/regras.ts#detalheDosHabitos`)
- O calendário pinta cheio o dia que bateu o alvo do dia e só com o anel o dia anotado que ficou abaixo; o sono mostra a média da semana contra o alvo e as noites no alvo entre as que já passaram; a sequência zerada vira o que falta para começar. (`habitos.analise`; evidência: `src/components/eu/Calendario.tsx#CalendarioHabito`)
- Os detalhes do lote 2 (Gus 10/12/2026, DEC-M-065) viram descobertas com mínimos próprios: a hora de cada copo de água (info.h, v208; 30 copos em 4 semanas), como acordou (info.a, um toque opcional ao anotar a noite; 8 noites), o esforço de cada exercício (info.e, um toque opcional; 6 exercícios) e o tempo do treino (da 1ª série marcada, info.i, até o último exercício salvo; 3 treinos), e a hora do hábito comum (created_at, só quando marcado no próprio dia; 6 vezes). (`habitos.analise`; evidência: `src/dados/regras/habitos/detalhes.ts#descobertasDosDetalhes`)
- A água guarda o minuto de cada copo de hoje pela goal_day_add (p_min, opcional, v208): tirar um copo apaga a última hora e ficam no máximo as 30 mais novas, no app e no banco igual. (`habitos.analise`; evidência: `src/dados/regras/habitos/agua.ts#comHora`)
- O Novo hábito mostra os 8 mais comuns em quadrados, iguais aos do + (Beber água, Treinar, Ler, Correr, Dormir melhor, Respirar, Estudar, Parar de…), e os outros numa fileira de pílulas (Peso e medidas, Dieta, Jejum, Ciclo, Luta, Contar vezes, Tarefas da casa, Outro). O humor saiu do app (DEC-M-200). (`habitos.criar`; evidência: `src/dados/regras/habitos/tipos.ts#MAIS_COMUNS`)
- O campo O que você quer fazer? acende o quadrado do tipo que o texto diz ("beber água") e Continuar abre esse tipo; texto que não bate com nenhum vira um hábito simples com esse nome ("alongar"), que já é o título da janela e fica em Mais detalhes. No Parar de, o texto vira o nome ("Parar de fumar"). (`habitos.criar`; evidência: `src/dados/regras/habitos/tipos.ts#tipoDoTexto`)
- O hábito simples escolhe quantas vezes em pílulas: Todo dia (já marcado), 5x, 3x ou 1x na semana. O número livre e o por mês ficam em Mais detalhes, que abre sozinho quando o hábito tem outra frequência. (`habitos.criar`; evidência: `src/components/eu/FormHabito.tsx#FormHabito`)
- O formulário não pede mais a cor do cartão nem Por que isso importa (Gus 14/12/2026): ao salvar, a cor e o porquê antigos saem da configuração, e a página do hábito não mostra mais o Por quê. (`habitos.criar`; evidência: `src/dados/regras/habitos/form.ts#montarHabito`)
- No Pessoal, o + mostra o Hábito no 1º quadrado, no lugar da Conta; nas outras abas o + fica igual. (`habitos.criar`; evidência: `src/dados/regras/busca.ts#principaisDoCriar`)
- Privacidade (Gus 12/12/2026, DEC-M-121): cada um continua dono do próprio hábito, que segue Só eu. O banco nunca abre os registros de uma pessoa para a outra: cada aparelho manda só um resumo curto (quanto do alvo, a frase do progresso, a evolução, os dias da semana, se fez hoje) e o banco aceita só essas chaves. Peso, dieta, sono e jejum mostram só os dias, nunca o número; ciclo e humor não entram. (`habitos.dupla`; evidência: `src/dados/regras/habitos/dupla.ts#resumoParaDupla`)
- Sem competição (Gus 12/12/2026 19:10, DEC-M-122): cada pessoa é comparada só consigo mesma ("12% mais que na semana passada", "mais hidratado que ontem", "1 dia a mais que na semana passada"); os dois veem juntos a evolução de cada um. Nada de quem fez mais. (`habitos.dupla`; evidência: `src/dados/regras/habitos/dupla.ts#evolucao`)
- O resumo do outro de outra semana não vale (a pessoa não abriu o app): a barra dele fica zerada; de outro dia, perde o "fez hoje". (`habitos.dupla`; evidência: `src/dados/regras/habitos/dupla.ts#vistaValida`)
- Grátis: 1 dupla (PLAN_LIMITS duplas); Plus sem limite. "Como vocês estão" (a pessoa contra ela mesma antes da dupla, só com 2 semanas) é análise, do Plus; no Grátis aparece apagado com a perda. Dar força: uma vez por dia por pessoa (o banco confere); recusar o convite não avisa ninguém. (`habitos.dupla`; evidência: `src/dados/regras/habitos/dupla.ts#desdeADupla`)
- Só entra o que melhorou ou ficou igual; o que piorou não aparece. Água: % a mais que a semana passada até o mesmo dia (5% ou mais). Corrida, leitura, estudo e contador: o que cresceu da semana passada. Contas: meses seguidos, para trás a partir do mês passado, com tudo o que a pessoa pagou até o vencimento (2 ou mais). Tarefas da semana contra a passada. Dias fechados no mês. (`habitos.evolucao`; evidência: `src/dados/regras/voltar.ts#evolucao`)
- Ninguém da casa vê a evolução de outra pessoa; na dupla de hábitos, os dois veem a de cada um (thread "Fazer hábitos junto com alguém da casa"). (`habitos.evolucao`; evidência: `src/components/eu/SuaEvolucao.tsx#SuaEvolucao`)
- Parar de (Gus 21/12/2026, print 5 aprovado, DEC-M-213): os marcos 1, 3, 7, 15, 30, 60 e 90 dias, 6 meses e 1 ano numa fileira que rola; o que falta aponta o próximo marco. No dia de um marco, a página e o Hoje mostram "15 dias sem fumar!" com Compartilhar (imagem no celular, texto na web) e "Mostrar o valor"; nada vai para a casa nem para a Liga. (`habitos.pagina`; evidência: `src/dados/regras/habitos/parar.ts#cartaoDoMarco`)
- O cartão Seus hábitos hoje segue o molde das 5 abas (DEC-M-186): o número grande "2 de 10 no alvo", a barra e uma linha sobre os hábitos ("Beber água e Meditar já foram"; "Nenhum ainda hoje"; "Todos em dia hoje"). (`habitos.seda`; evidência: `src/dados/regras/pessoalSeda.ts#fraseDosHabitos`)
- O toque da direita registra sem abrir a página. A água soma um copo na hora, com Desfazer; a comida abre a folha "O que você comeu?" (refeições de hoje e o que comeu fora do plano); a leitura abre "Quantas páginas hoje?" (− e +, 5, 10, 20 e Terminei o livro); o hábito simples marca o dia; o contador soma 1; respirar e luta começam; treino, sono e o resto abrem a página. (`habitos.seda`; evidência: `src/dados/regras/pessoalSeda.ts#toqueDoEspaco`)
- A linha "Como você está hoje?" saiu, com o humor (DEC-M-200). (`habitos.seda`; evidência: `src/app/(abas)/eu.tsx#Eu`)
- Editar abre a lista do que a pessoa acompanha; cada coisa abre a página dela, onde ficam Editar, Pausar e Apagar. Nada saiu do app: o que era Também seu está em Explorar ferramentas. (`habitos.seda`; evidência: `src/app/(abas)/eu.tsx#Eu`)
- Toda linha de "O que você acompanha" tem o mesmo botão redondo à direita: + registra o de hoje (copo, comida, páginas, respirar, rounds) ou abre a página onde se registra (corrida, treino, sono), e ✓ cheio mostra que já fez; a seta e o ▷ saíram (DEC-M-079). (`habitos.seda`; evidência: `src/components/eu/EspacoSeda.tsx#LinhaDoEspaco`)
- A semana com a IA (Gus 06/12/2026, DEC-M-054, v203): no domingo às 19h (Brasília) a função semana-ia manda os números da semana de quem ligou (tarefas, contas, gastos, hábitos e os objetivos das boas-vindas) ao Haiku e grava o texto, que só a pessoa lê. Não gasta os pedidos do plano; tem teto do mês próprio (US$ 1 desde 07/12, HOMYA_SEMANA_TETO_MICRO). (`habitos.semana`; evidência: `supabase/functions/semana-ia/regras.ts#lerSemana`)
- Só no Plus (Gus 07/12/2026), com teto de US$ 1 por mês: cada área com a sugestão. No Grátis, o cartão mostra o que fica sem a leitura e leva ao Plus. (`habitos.semana`; evidência: `supabase/functions/semana-ia/regras.ts#paraOPlano`)
- Só vai para a IA quem toca em "Receber a semana", que diz o que vai (regra 5.1.2 da Apple). O pedido "Como foi sua semana?" e a nota Produtiva/Mais ou menos/Procrastinei saíram. (`habitos.semana`; evidência: `src/components/eu/SemanaComIA.tsx#SemanaComIA`)

## Personalizações (2)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-ATALHOS-PESSOAL` | Atalhos do alto do Pessoal | — | banco, set_tela (tela "hoje", com prefixo da seção; set_tela só aceita hoje, casa e compras) | pessoa | sim |
| `P-HABITO-COR` | Cor do cartão do hábito | — | banco, goals.cfg.cor | pessoa (o hábito) | sim |

## Integrações (3)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I06` | habitos → tarefas | existente | A agenda do hábito cria tarefas (agendaEmTarefas, tarefasDoHabito); concluir a tarefa registra o hábito (concluirDoRegistro, habitoDaTarefa). |
| `I16` | plataforma → habitos | proposta | autorização por tipo, origem, sem duplicar, revogável |
| `I24` | habitos → transversal | proposta | métricas separadas, sem porcentagem arbitrária |

## Código (42 arquivos, 8694 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/eu/Registrar.tsx` | 1498 | O toque do dia de cada hábito, dentro da janela dele (o detail de cada pronto no PWA): | Registrar, SeriesDoExercicio, ForaDoPlano |
| `src/components/eu/FormHabito.tsx` | 952 | O formulário do hábito (objSheet e o form de cada pronto no PWA): | FormHabito |
| `src/app/(abas)/habito/[id]/index.tsx` | 427 | A página do hábito (no lugar da janela longa, Gus 25/10; o padrão no documento "Páginas dedicadas"): |  |
| `src/components/eu/Dupla.tsx` | 421 | Fazer um hábito junto com alguém da casa (Gus 12/12/2026, prints aprovados em project-files/habitos-juntos, D… | Rosto, RostosDaDupla, CartaoDupla, DiaADia, ComoVocesEstao, SairDaDupla, LinhaFazerJunto, ConvitesDaDupla |
| `src/components/eu/JanelaHabito.tsx` | 377 | A janela do hábito (objDetailHtml e o objSheet do PWA). | JanelaHabito, VerHabito |
| `src/dados/habitos.ts` | 372 | As gravações dos Hábitos, como no PWA (addGoalEntry, kitSetDay, saveGoal_, goalPauseSet e objAct em js/goals.… | ctxDe, useCtxHabitos, useHabitos |
| `src/dados/regras/habitos/anotar.ts` | 366 | O Anotar também registra nos hábitos (Gus, 25/10: | lerMinutos, lerHabito, juntarLeituras |
| `src/dados/regras/habitos/form.ts` | 339 | O formulário do hábito (saveGoal_ e o save de cada pronto no PWA), sem tela: | PADRAO_FORM, SO_EU_SEMPRE, SO_EU_PADRAO, soEuPadrao, montarHabito, formDe |
| `src/dados/regras/habitos/progresso.ts` | 284 | O progresso de cada hábito (goalProgress) e o bloco Desempenho (perfHtml): | KIT, ehKit, progresso, pedeHoje, noAlvo, emDia, ordemDeHoje, FAIXAS, desempenho, perfDe, perfComum, vistos, meusAtivos, aba, rotuloDoAnel |
| `src/dados/regras/habitos/base.ts` | 283 | Hábitos, sem tela e sem rede (js/goals.js do PWA): | FORA, ehHabito, SAIU_DO_APP, vaiEmHabitos, semOQueSaiu, GPER, GPLU, MERCADO, MAX_ATIVOS, fmt, lerNumero, num, chaveTarefa, mesmaTarefa, inicio, proximo, anteri… |
| `src/app/(abas)/eu.tsx` | 272 | Pessoal na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): | Eu |
| `src/dados/regras/habitos/analise.ts` | 263 | A análise de cada hábito (Gus, 10/12/2026, DEC-M-063): | fonteDe, SEM_PADRAO, DIAS_ANALISE, MINIMO_DE_DIAS, diasDe, comoEsta, diasDeRegistro, descobertas, ideiaDaSemana, fraseDaPerda, diasAteDescobrir |
| `src/components/eu/SuaSemana.tsx` | 256 | Sua semana e Seu mês (js/mes.js do PWA), as partes da página /eu/semana: | Semana, Mes |
| `src/components/eu/PainelEu.tsx` | 238 | O painel de Eu (o desenho aprovado do app novo, com a identidade Ticto): | PainelEu |
| `src/dados/regras/habitos/dupla.ts` | 222 | Fazer um hábito junto com alguém da casa (Gus 12/12/2026, prints em project-files/habitos-juntos, DEC-M-121 e… | FORA_DA_DUPLA, podeFazerJunto, viva, naDupla, duplaDoHabito, contarDuplas, convitesParaMim, lados, evolucao, diasDaSemana, resumoParaDupla, mesmoResumo, partes… |
| `src/dados/regras/habitos/detalhes.ts` | 205 | O lote 2 das análises (Gus, 10/12/2026, DEC-M-065): | minutoDoRegistro, PERIODOS, periodoDe, MIN_COPOS, MIN_NOITES, MIN_ESFORCOS, MIN_MARCADOS, descobertasDosDetalhes |
| `src/dados/regras/habitos/mes.ts` | 201 | Sua semana e Seu mês (js/mes.js): | NOTAS_SEMANA, ATRAPALHOU, DIAS_DE_MARCAR, faixaDoMes, feitasEntre, variacao, variacaoTexto, linhasDosHabitos, destaque, seuMes, resumoDoMes, diaDeMarcar, comDi… |
| `src/components/eu/Calendario.tsx` | 143 | O calendário do hábito, como no Loop e no Streaks: | diasFeitos, CalendarioHabito |
| `src/dados/regras/habitos/produtividade.ts` | 143 | A produtividade da semana (Gus, 10/12/2026, DEC-M-063): | habitoNaSemana, semanaEmDia, semanasEmDia, seuRitmo, ligacoesDaSemana, semanaAtual |
| `src/components/eu/Constancia.tsx` | 126 | A Constância do Pessoal (Gus 02/11), numa linha dentro da capa dos anéis: | ConstanciaNaCapa |
| `src/components/eu/PaginaOutros.tsx` | 116 | As seções próprias dos outros prontos na página do hábito: | EvolucaoAgua, EvolucaoParar, Ciclos, EvolucaoCiclo |
| `src/dados/regras/pessoalSeda.ts` | 96 | Pessoal na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): | horas, voceHoje, fraseDosHabitos, sugestoesDoPessoal, toqueDoEspaco, detalheDoSono, detalheDaComida, paginasDaFolha, paginaDepois |
| `src/dados/duplas.ts` | 94 | Fazer um hábito junto (v224, DEC-M-121): | useDuplas, useResumosDaDupla |
| `src/components/eu/LinhaHabito.tsx` | 88 | A linha de um hábito (goalRow do PWA): | LinhaHabito |
| `src/dados/regras/habitos/tarefas.ts` | 88 | A ligação entre Hábitos e Tarefas (kitTaskDone, kitTaskUndo e goalTasksDone em js/goals-kits.js do PWA), sem … | marcasDaTarefa, marcaDoTreinoDeHoje, tarefasDoRegistro, tarefasParaConcluir, textoDasTarefas |
| `src/components/eu/PaginaNumero.tsx` | 79 | As seções próprias de dois hábitos que caíam na Evolução comum (dias na semana e sequência, sem as métricas d… | EvolucaoNumero, EvolucaoJejum |
| `src/components/eu/Desempenho.tsx` | 77 | O bloco Desempenho do hábito (perfHtml do PWA): | Desempenho |
| `src/dados/anotarHabitos.ts` | 71 | A gravação do que o Anotar entendeu como registro de hábito (regras/habitos/anotar.ts), pelas mesmas gravaçõe… | useAnotarHabitos |
| `src/dados/regras/habitos/agenda.ts` | 70 | A agenda dos hábitos prontos em Tarefas (kitAgenda do PWA): | itensDaAgenda, temAgenda, agendaEmTarefas, planoDaAgenda, CAMPOS_DA_AGENDA, irmasNaAgenda |
| `src/dados/regras/habitos/tipos.ts` | 70 | Os tipos de hábito (GKINDS do PWA): | TIPOS, MAIS_COMUNS, OUTROS_TIPOS, tipoDoTexto, emojiDe |
| `src/dados/regras/habitos/numero.ts` | 64 | A Evolução do peso e medidas (kind 'number'; como o Saúde, o Libra e o Happy Scale): | pontosDoNumero, evolucaoNumero, variacao |
| `src/app/(abas)/eu/listas.tsx` | 58 | Minhas listas (Gus 31/10): | MinhasListas |
| `src/components/eu/IconeHabito.tsx` | 50 | O ícone de cada tipo de hábito (no lugar do emoji, Gus 21/10): | ICONE_DO_TIPO, iconeDo, IconeHabito |
| `src/components/tarefas/DoHabito.tsx` | 49 | Na janela da tarefa que um hábito pôs em Tarefas (kitTaskHtml do PWA): | DoHabito |
| `src/components/eu/CartaoTarefas.tsx` | 44 | As suas tarefas de hoje no Eu (Gus 01/11): | CartaoTarefas |
| `src/dados/agendaHabito.ts` | 40 | Pôr a agenda do hábito em Tarefas (kitAgenda do PWA): | useAgendaDoHabito |
| `src/dados/regras/tarefaHabito.ts` | 38 | A tarefa que um hábito pôs em Tarefas (kitTaskHtml e studyTaskHtml do PWA, js/goals-kits.js e js/estudo.js): | habitoDaTarefa |
| `src/components/eu/CartaoNotas.tsx` | 35 | As suas anotações no Eu (Gus 31/10): | CartaoNotas |
| `src/dados/regras/habitos/constancia.ts` | 31 | A Constância do Pessoal (Constancia.tsx): | dadosDaConstancia |
| `src/components/eu/campos.tsx` | 23 | Pedaços dos formulários de Eu: | DIAS_FICHAS, alternar, Rotulo, Erro |
| … | | +2 arquivos | |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `goal_entries` (altera, exclui, insere), `goals` (altera, exclui, insere), `tasks` (altera, exclui, insere), `week_checks` (insere).

Funções do banco: `dupla_convidar`, `dupla_forca`, `dupla_mostrar`, `dupla_responder`, `dupla_sair`, `goal_day_add`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/agenda-habito.test.ts`, `__tests__/analise-detalhes.test.ts`, `__tests__/analise-habito.test.ts`, `__tests__/anotar-habitos.test.ts`, `__tests__/constancia.test.ts`, `__tests__/cor-do-habito.test.ts`, `__tests__/dieta-compra.test.ts`, `__tests__/dieta-medida.test.ts`, `__tests__/dupla.test.ts`, `__tests__/em-dia.test.ts`, `__tests__/energia.test.ts`, `__tests__/estante.test.ts`, `__tests__/estudo-pagina.test.ts`, `__tests__/habitos-pwa.test.ts`, `__tests__/hoje.test.ts`, `__tests__/homya2-blocos.test.ts`, `__tests__/jejum.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/mascaras.test.ts`, `__tests__/mcp-casa.test.ts`, `__tests__/mcp-pessoal.test.ts`, `__tests__/metricas-do-assunto.test.ts`, `__tests__/novo-habito.test.ts`, `__tests__/parar.test.ts`, `__tests__/pecas-iguais.test.ts`, `__tests__/pessoal-pente-fino.test.ts`, `__tests__/pessoal-seda.test.ts`, `__tests__/projetos.test.ts`, `__tests__/r1-privacidade.test.ts`, `__tests__/redesenho-etapa1.test.ts`, `__tests__/semana-pedido.test.ts`, `__tests__/sono-pagina.test.ts`, `__tests__/tarefaHabito.test.ts`, `__tests__/treino-tarefas.test.ts`, `__tests__/treino.test.ts`. Rodar: `npx jest __tests__/agenda-habito.test.ts __tests__/analise-detalhes.test.ts __tests__/analise-habito.test.ts __tests__/anotar-habitos.test.ts __tests__/constancia.test.ts __tests__/cor-do-habito.test.ts __tests__/dieta-compra.test.ts __tests__/dieta-medida.test.ts __tests__/dupla.test.ts __tests__/em-dia.test.ts __tests__/energia.test.ts __tests__/estante.test.ts __tests__/estudo-pagina.test.ts __tests__/habitos-pwa.test.ts __tests__/hoje.test.ts __tests__/homya2-blocos.test.ts __tests__/jejum.test.ts __tests__/ligacoes.test.tsx __tests__/mascaras.test.ts __tests__/mcp-casa.test.ts __tests__/mcp-pessoal.test.ts __tests__/metricas-do-assunto.test.ts __tests__/novo-habito.test.ts __tests__/parar.test.ts __tests__/pecas-iguais.test.ts __tests__/pessoal-pente-fino.test.ts __tests__/pessoal-seda.test.ts __tests__/projetos.test.ts __tests__/r1-privacidade.test.ts __tests__/redesenho-etapa1.test.ts __tests__/semana-pedido.test.ts __tests__/sono-pagina.test.ts __tests__/tarefaHabito.test.ts __tests__/treino-tarefas.test.ts __tests__/treino.test.ts`.

## Problemas conhecidos (12, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-050` | P0 | corrigido | Bloqueado no backend | IA-050 — P0 condicional, alta na configuração, RLS pendente — form.ts 112–135 força private para mood/cycle/quit/fast, mas base permite outros tipos compartilh… |
| `F-011` | P1 | corrigido | Bloqueado no backend | Dados sensíveis (ciclo, humor, remédios) sem consentimento próprio (LGPD art. 11) |
| `IA-040` | P1 | aberto | Pendente | IA-040 P1 (integridade): Registrar.tsx 1033–1043 busca por livro+dia mas chama definirDia; habitos.ts 97–105 busca primeiro registro por goal/user/dia sem note… |
| `IA-043` | P1 | aberto | Pendente | IA-043 P1 (extensão IA-023): habitos/tarefas.ts 75–84 filtra todas as tarefas abertas com título correspondente; habitos.ts 66–73 conclui todas. Pode marcar at… |
| `IA-044` | P1 | aberto | Pendente | IA-044 P1 (validação): treino.ts 153–163 usa num(ler(...)); base.ts 77–85 lerNumero inválido retorna NaN, num(NaN) vira 0. Carga malformada pode ser interpreta… |
| `IA-048` | P1 | aberto | Confirmado com ressalva · P1 | IA-048 — P1, alta estática; gate segurança — jejum.ts 86–107 atribui etapas fisiológicas a horas fixas e calcula próximo horário; form.ts 278–282 aceita janela… |
| `IA-042` | P2 | aberto | Pendente | IA-042 P2 (limitação arquitetural; P1 se perda inesperada em fluxo): habitos.ts 154–171 chave por exercício/dia, sobrescreve info.s/p; treino.ts 14–38 e 65–66 … |
| `IA-047` | P2 | aberto | Pendente | IA-047 P2 (estratégia de produto): base.ts 68 MAX_ATIVOS=10 e FormHabito.tsx 120–121 rejeita novos ativos mesmo antes de avaliar Plus no trecho; plano gratuito… |
| `IA-054` | P2 | aberto | Pendente | IA-054 — P2, alta — form.ts 163–172 rejeita to<=from, portanto janela água cruzando meia-noite não configurável. agua.ts 28 estima por peso e limita 6L; não tr… |
| `F-029` | P3 | aberto | Pendente | "Meta" na Dieta, contra o glossário |
| `F-037` | P3 | corrigido | Pendente | Sono "0 de 7 noites" ambíguo |
| `F-040` | P4 | aberto | Pendente | Dia livre da sequência no app novo |

## Oportunidades de evolução (31)

Estados: em análise 30, rejeitada 1. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.yaml](../../evolution/oportunidades/habitos.yaml).

- `EVO-02ATAREFAS-002` [em análise; P1] - **IA-024 P1 (integridade de recorrência, confiança alta na projeção cliente)**: dados/tarefas.ts 124–143…
- `EVO-02ATAREFAS-008` [em análise; P2] - **IA-030 P2 (semântica de previsão)**: regras/tarefas.ts 103–146 calcula próxima data a partir da conclusão…
- `EVO-03AHABITOS-008` [em análise] Manter goals como catálogo de metas e fachada unificada; mover dados que crescem para entidades relacionais…
- `EVO-05BUXDESIG-005` [em análise] A conservadora (pré-lançamento): manter Hoje/Pessoal/Casa/Compras/Dinheiro; destacar Tarefas/Agenda/Rotina,…
- `EVO-05CPOSICIO-001` [em análise] Não reduzir Homya a casa nem prometer paridade absoluta com todos especialistas. Categoria: organização…
- `EVO-CBENCHMARK-001` [em análise] S2
- `EVO-CBENCHMARK-009` [em análise] - **Problema**: manter a regularidade.
- `EVO-CBENCHMARK-011` [em análise] - **Como adaptar**: manter "A casa \| Só eu" nas anotações; mostrar quem mudou (F-027).
- `EVO-CODEXHANDO-004` [em análise] 2. Executar npm run tipos, npm run lint e npm test -- --runInBand (ajustar gerenciador conforme lockfile);…
- `EVO-COVERAGE-002` [em análise] 1. Em checkout isolado, gerar manifestos por git ls-files -- src/app src/components src/dados __tests__…
- `EVO-CPRELAUNCH-002` [em análise] 10
- `EVO-CREADME-001` [em análise; P0] `PRE-LAUNCH.md`
- … +19 (veja o arquivo)

## Decisões do proprietário (16)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-006` Gus, 01/11/2026: Contraste AA sempre (Gus 01/11): texto normal 4,5:1 (inclusive o cinza sobre o brilho do alto), texto grande (o nome do alto, o número do (main:CLAUDE.md#L28)
- `DEC-014` Gus, 31/10/2026: Cartão de número, um só para toda seção (Gus 31/10): hábito, cômodo, meta, os números de Dinheiro e os blocos das páginas usam `Cartao` (main:CLAUDE.md#L54)
- `DEC-024` Gus, 12/11/2026: Rotina (Gus 12/11): a escala e os tipos de dia moram num `goals` de kind `rotina` (Só eu, `cfg` até 16 KB, v178) e ficam fora das listas de hábitos (`FORA` em `habitos/base.ts`; lista nova de `goals`: tire o kind `rotina`). (main:CLAUDE.md#L100)
- `DEC-032` Gus, 02/11/2026: É uma janela por cima da seção escurecida, com o passo no alto ("Pessoal · 1 de 3"), X, Voltar e Próximo (Gus 02/11: o leigo achou que já era a seção); fica vista assim que abre, e o ? no alto da seção reabre (`useComoFunciona` + `ajuda` d… (main:CLAUDE.md#L115)
- `DEC-037` Gus, 02/11/2026: Campos de número (Gus 02/11): ninguém digita vírgula, dois-pontos nem barra. (main:CLAUDE.md#L129)
- `DEC-064` Gus, 31/10/2026: As listas Só eu moram também em Pessoal, em Minhas listas (`/eu/listas`, `minhasListas`; Gus 31/10): a lista nova de lá já vem em (main:LEIA-ME.md#L80)
- `DEC-M-063` Gus, 10/12/2026: Cada página de hábito responde a como você está, o que a gente percebeu (padrões por regras, sem IA) e uma sugestão para a semana, que vem da IA de domingo quando existe. A Sua semana vira o painel de produtividade (semana em dia, seu ritm… (thread "Melhorar as métricas das páginas internas" (projeto Homya), mensagens do Gus às 02:50Z ("mesmo no gratis nao deverá ter nada de análise, tudo o que for análise será trancado pro plus"; "a IA sugere melhorias nas analises tambem?"), 02:52Z ("perfeito") e 02:56Z ("ok", lote 1 com os dados que já existem))
- `DEC-M-065` Gus, 10/12/2026: O app passa a guardar 4 detalhes para as análises dos hábitos: a hora de cada copo de água, como a pessoa acordou (um toque opcional ao anotar a noite), o esforço de cada exercício (um toque opcional) com o tempo do treino calculado sozinh… (thread "Melhorar as métricas das páginas internas" (projeto Homya), "ok" do Gus às 02:56Z (lote 2 com 4 dados novos) e às 04:03Z (lista dos pontos do lote 2))
- `DEC-M-091` Gus, 12/12/2026: A aba Pessoal nunca fica escondida por padrão, nem para contas novas (a proposta da avaliação crítica foi recusada). Os dados de saúde (ciclo, humor e remédios) passam a pedir um aceite próprio antes do primeiro registro, como pede a LGPD;… (thread "Resumir o roteiro P0 a P3 da avaliação" (projeto Homya), mensagens do Gus às 10:00Z ("exceto a parte de esconder o Pessoal, isso eu nao quero que aconteça") e 10:00:37Z ("mas o aceite da lgdp pode fazer"))
- `DEC-M-126` Gus, 12/12/2026: Sua evolução: cada pessoa comparada só com ela mesma, uma frase por vez no cartão principal (Pessoal e Dia fechado do Hoje) e a lista "Sua evolução" abaixo do cartão do Pessoal. Só aparece o que melhorou ou ficou igual; ninguém da casa vê.… (thread "Dar vontade de voltar ao app todo dia" (projeto Homya): Gus escolheu as ideias 1, 2, 3 e 4 às 19:34Z; prints em project-files/voltar-todo-dia aprovados às 19:39Z ("de resto ok"), com o pedido de não deixar marcar o que é de amanhã)
- `DEC-M-121` Gus, 12/12/2026: Fazer um hábito junto com alguém da casa: na página do hábito, "Fazer junto" escolhe a pessoa; o convite chega numa linha no Pessoal dela, que escolhe o próprio alvo ou usa o hábito que já tem. Cada um continua dono do próprio hábito (Só e… (thread "Fazer hábitos junto com alguém da casa" (projeto Homya): pedido do Gus às 18:59Z ("alguém da casa vai correr junto, aí cada um tem sua parte interligada, ou academia, ou dieta juntos") e prints em project-files/habitos-juntos aprovados às 19:08Z ("legal gostei"))
- `DEC-M-122` Gus, 12/12/2026: Sem competição entre moradores: na dupla, cada pessoa é comparada só consigo mesma ("12% mais que na semana passada", "mais hidratado que ontem"); os dois veem juntos, no mesmo cartão, a evolução pessoal de cada um. Nunca "quem fez mais". (thread "Fazer hábitos junto com alguém da casa" (projeto Homya), 19:10Z: "os dados comparativos entre os usuarios devem ser apenas comparados a eles mesmo, sem uma competicao, ate pq cada pessoa eh uma"; 19:11Z: "mas a dupla ve em conjunto")
- `DEC-M-184` Gus, 14/12/2026: No Pessoal, cada coisa aparece uma vez só: "Só você vê" fica só no alto da aba (saiu do lado de Sua evolução) e Respirar fica só na linha do hábito de respirar quando ele existe (a linha de Mais do Pessoal aparece só sem o hábito). O "mesm… (thread "Melhorar a coerência do app inteiro" (projeto Homya), mesmo ok das 10:18Z, sobre o print 2-hoje ("Mesma ideia no Pessoal": "Fica uma de cada"))
- `DEC-M-200` Gus, 14/12/2026: O humor sai do app como recurso: a linha "Como você está hoje?" do Pessoal, as carinhas, a página do humor (Diário e Evolução, com o que pesou), o tipo Humor ao criar hábito (e o passo Nome e cor dele), o humor nas descobertas, no Resumo e… (thread "Tirar o humor do app" (projeto Homya): pedido do Gus às 11:29Z ("retire o como voce esta hoje/humor do app") e, às 11:29-11:30Z, que o humor pedia nome e cor de um cartão que não existe mais)
- `DEC-M-201` Gus, 14/12/2026: Criar um hábito fica em 3 toques. No Pessoal, a última linha de O que você acompanha é Novo hábito (antes, só em Editar › Acompanhar outra coisa), e o + aberto no Pessoal mostra o Hábito no 1º quadrado, no lugar da Conta. O Novo hábito mos… (thread "Facilitar criar um hábito novo" (projeto Homya): às 11:31Z "está um pouco difícil pro usuário adicionar um novo hábito"; às 11:31Z e 11:32Z pediu tirar a cor do cartão e o "por que isso importa"; ok às 11:40Z aos prints 1-achar, 2-escolher e 3-quantas de project-files/habito-facil)
- `DEC-M-212` Gus, 21/12/2026: O "Parar de" ganha marcos (1, 3, 7, 15, 30, 60, 90 dias, 6 meses, 1 ano); o que falta aponta o próximo. No dia do marco, a página e o Hoje mostram o cartão com Compartilhar e "Mostrar o valor"; o hábito segue só seu. (thread "Resolver as anotações dos prints" (21/12/2026): print 5-parar-de aprovado pelo Gus às 07:25Z ("ok"))
