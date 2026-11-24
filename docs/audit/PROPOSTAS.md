# Propostas de consultor independente (seção 15 do pedido)

Este documento parte do zero. As decisões atuais (do Gus, do Marcel e as que o Claude sugeriu em threads anteriores) são tratadas como hipóteses.
Para cada tema: a diretriz atual, a evidência, três abordagens (conservadora, evolutiva, disruptiva), a recomendação e o que ela contraria.
Segurança, privacidade, integridade dos dados e obrigações legais não entram em discussão. Nada aqui foi implementado.

## A evidência que sustenta as propostas

Banco de produção, leitura de 24/11/2026 (parte dos dados veio da cópia do PWA em 01/11):

| O que existe | Linhas | Casas |
|---|---|---|
| Tarefas | 526 | 20 |
| Tarefas concluídas (registros) | 491 | 16 |
| Contas | 75 | 10 |
| Itens de compras | 60 | 7 |
| Gastos do dia a dia | 18 | 3 |
| Hábitos (todos os tipos somados) | 25 (água 7, hábito livre 4, treino 3, humor 3, corrida 2, juntar 2, ciclo 1, parar 1, passos 1, estudo 1) | até 7 |
| Anotações | 6 | 4 |
| Remédios (tarefas com dose) | 8 | 1 |
| Filmes | 3 | 2 |
| Outras listas | 3 | 2 |
| Rotina, carro, bolsos criados, compromissos da agenda | 0 | 0 |

Uso em 30 dias (`usage_events`, 15 pessoas): Hoje 676 aberturas (12 pessoas), Pessoal 492 (11), Casa/placar 450 (11), Dinheiro 251 (11), Compras 160 (9),
Tarefas 79 (9), Análises 20 (3), Liga 20 (2), Rotina 22 (2), Plano 5 (2), Projetos 1, Bordas 2.

O app tem 67 rotas, 93 janelas e páginas, 17 tipos de hábito, 15 opções no Criar, 5 moedas de jogo (pts da semana, nível, saldo, moedas do Plus, média da liga),
bordas, títulos, surpresas, vídeo premiado, liga entre casas, votação, mural, filmes, carro, dieta, luta, jejum, remédios, rotina com escala.
**O uso real está concentrado em tarefas da casa, contas e compras, nas casas com mais de uma pessoa.**

---

## P-01 · Proposta de valor e escopo

- **Diretriz atual**: "PWA para a sua vida e a da casa"; foco "primeiro a pessoa, depois a casa" (Gus, 18/10); cada pilar ganhou profundidade (17 hábitos, rotina, remédios, carro, filmes).
- **Questionamento**: construindo do zero hoje, com 15 pessoas ativas, faríamos um app que concorre ao mesmo tempo com Todoist, Organizze, Bring!, Duolingo, Flo e Letterboxd? O dado diz que a casa usa tarefas, contas e compras; quase ninguém usa o resto.
- **Conservadora**: manter tudo, mas esconder por padrão o que tem menos de 10% de uso (carro, filmes, luta, jejum, rotina com escala) em "O que você usa", desligado no começo.
- **Evolutiva**: reposicionar como **"o app da casa que divide o trabalho"**: tarefas, compras e contas, com a vida pessoal como camada (hábitos simples e remédios). Os módulos de nicho viram "extras" que a pessoa liga.
- **Disruptiva**: **Homya = a casa**. Um produto só para quem mora junto (casal, família, república): quem faz o quê, o que comprar, quanto cada um deve. A parte pessoal (hábitos, dieta, luta, sono) sai do app ou vira um segundo app. Um problema claro, um público claro, uma mensagem de loja de uma linha.
- **Recomendação**: **evolutiva agora, disruptiva como hipótese a testar** (página de loja A/B com as duas mensagens).
- **Contraria**: "primeiro a pessoa, depois a casa" (Gus, 18/10) e a promessa "sua vida e a da casa".
- **Por que reconsiderar**: o diferencial que nenhum concorrente cobre bem é a casa dividida (Splitwise só divide dinheiro, Cozi não tem placar justo, Sweepy não tem contas). A parte pessoal é onde há especialistas melhores e onde o app menos é usado.
- **Benefícios**: mensagem simples, onboarding curto, menos manutenção, venda do Plus da casa.
- **Riscos**: quem mora sozinho perde razão de usar (hoje 18 de 28 casas têm uma pessoa); mitigar com a camada pessoal enxuta.

## P-02 · Navegação

- **Diretriz atual**: Hoje · Pessoal · Casa · Compras · Dinheiro (Gus, 16/11); Tarefas, Rotina e Agenda moram dentro do Hoje.
- **Questionamento**: a divisão Pessoal × Casa é pela dona do dado, não pela intenção da pessoa ("o que faço", "o que compro", "quanto devo"). Tarefas, o que mais se usa (526 linhas), não tem aba; Pessoal tem 492 aberturas para 25 hábitos.
- **Conservadora**: manter as 5 abas e trazer Tarefas como ficha fixa no alto do Hoje.
- **Evolutiva**: **Hoje · Tarefas · Compras · Dinheiro · Casa**; o pessoal (hábitos, remédios, anotações) vira um filtro "Só eu" dentro de cada aba e uma seção do Hoje.
- **Disruptiva**: **três abas**: Hoje (tudo que pede ação, de todas as áreas), Listas (tarefas, compras e anotações como listas, no modelo do Lembretes), Casa (pessoas, dinheiro, placar). Dinheiro vira uma lista especial dentro de Casa.
- **Recomendação**: evolutiva.
- **Contraria**: menu de 16/11 ("na ordem do uso e do seu para o da casa") e a aba Pessoal.
- **Benefícios**: a aba responde à intenção; Tarefas a um toque (lei de Fitts e hábito do Todoist, Jakob).
- **Riscos**: quem usa hábitos perde a aba; reavaliar com o uso de 30/11 que já estava marcado.

## P-03 · Modelo de gamificação

- **Diretriz atual**: pts da semana, nível, saldo da Loja, moedas do Plus, liga mensal entre casas, bordas, títulos, surpresa do dia, surpresa da casa, vídeo premiado, prêmio combinado.
- **Questionamento**: são 5 "moedas" e 6 tipos de recompensa para 15 pessoas. O Duolingo, referência do gênero, tem XP, gemas e sequência. A liga precisa de população: com 28 casas, a vizinhança da liga é pequena e quase sempre a mesma.
- **Conservadora**: esconder saldo e surpresas por padrão; manter pontos, liga e bordas.
- **Evolutiva**: **um placar só, o da casa**: pontos por tarefa feita, "Em dia" e o prêmio combinado da semana. Bordas e títulos viram conquistas sem moeda. Liga entre casas só quando houver 300 casas ativas; até lá, a casa compete com a própria semana passada.
- **Disruptiva**: **sem pontos**. O que motiva numa casa é justiça, não jogo: mostrar a divisão do trabalho ("Você fez 40% esta semana, Marcel 35%, Ana 25%") e deixar a casa combinar trocas. Pesquisa de divisão de tarefas domésticas aponta a percepção de injustiça como o atrito principal, não a falta de diversão (a confirmar com entrevistas).
- **Recomendação**: evolutiva, com um teste da disruptiva em 3 casas.
- **Contraria**: ligas (Gus, 01/11), moedas do Plus (01/11), vídeo premiado (01/11), surpresa (`gift`).
- **Benefícios**: menos carga cognitiva (Hick), menos regras para explicar na Ajuda, menos código e menos risco jurídico (moedas com parceiros e cupons são operação antes do produto provar valor).
- **Riscos**: quem gosta de jogo perde estímulo; a liga e as bordas têm custo emocional de retirar (comunicar como "pausa").

## P-04 · Monetização

- **Diretriz atual**: Plus por pessoa (R$ 14,90/mês, R$ 119,90/ano, 7 dias grátis), anúncios no alto de cada seção para o Grátis, web liberada, moedas e benefícios só no Plus.
- **Questionamento**: anúncio nativo para 15 pessoas rende centavos e piora a primeira impressão no momento em que o app precisa de retenção. O Plus por pessoa cobra duas vezes o casal. O teste de 7 dias fica abaixo da faixa que mais converte (RevenueCat 2026: 17 a 32 dias convertem 42,5%).
- **Conservadora**: manter, corrigir os textos (F-007) e tirar o anúncio do alto do Hoje.
- **Evolutiva**: **Plus da casa** (um paga, todos usam; Cozi Gold e AnyList por casa), anual em destaque, teste de 14 dias, **sem anúncios no lançamento**; anúncios voltam só se a base passar de alguns milhares de ativos e com medição de retenção ao lado.
- **Disruptiva**: **grátis para a casa até 2 pessoas; pago a partir da 3ª pessoa ou de recursos de família** (dependentes, dividir contas entre muitos). Monetiza exatamente onde o app entrega mais valor (repúblicas e famílias) e deixa o casal entrar sem barreira.
- **Recomendação**: evolutiva.
- **Contraria**: Plus por pessoa (decisão de monetização), "Anúncios do Grátis" (Gus, 01/11), teste de 7 dias (`PLAN_TRIAL`), web liberada (F-008).
- **Benefícios**: preço justo percebido, uma venda cobre a casa, primeira impressão sem anúncio.
- **Riscos**: receita menor por casa; compensar com o anual. A disruptiva pode deixar casais sem nunca pagar.

## P-05 · Captura: trazer de volta o Anotar como entrada universal

- **Diretriz atual**: Criar sem campo de texto, 4 opções da seção (Gus, 16/11). O Anotar ("leite, luz dia 10, lixo terça") saiu do Criar.
- **Questionamento**: o Anotar era a inovação que nenhum concorrente brasileiro tem, e a ficha da loja ainda o vende (F-003). Um campo que entende linguagem natural reduz o caminho de 3 toques para 1 e funciona para quem não sabe onde as coisas moram.
- **Conservadora**: o Anotar como primeira linha do Criar, acima das 4 opções.
- **Evolutiva**: um campo "Anotar" fixo no alto do Hoje e do Criar que separa e classifica (compra, conta, tarefa, compromisso), com a correção do tipo na própria linha e Desfazer (já existia no PWA e em `regras/anotar.ts`).
- **Disruptiva**: entrada por voz e texto com IA ("Lembra que o gás vence dia 10 e falta café"), que cria os itens e pergunta só o que ficou ambíguo. Fica dentro dos limites de privacidade: processa o texto, não guarda áudio.
- **Recomendação**: evolutiva já; disruptiva como diferencial do Plus.
- **Contraria**: Criar sem campo de texto (Gus, 16/11).
- **Benefícios**: menos decisões (Hick), reconhecimento no lugar de memória da estrutura, mensagem de loja forte e verdadeira.
- **Riscos**: classificação errada; mitigar mostrando o que entendeu antes de gravar (já era o desenho do PWA).

## P-06 · O Hoje

- **Diretriz atual**: linha do tempo com hora como rótulo, capa Próxima, Agora com halo, Resumo do Hoje com um cartão por seção (Gus, 16/11 e 02/11).
- **Questionamento**: linha do tempo é ótima para quem vive por horário (rotina com escala), mas o dado mostra 0 rotinas e 0 compromissos; a maior parte das tarefas não tem hora. Para essas pessoas, a linha do tempo é uma lista com decoração e o Resumo repete o que as abas já dizem.
- **Conservadora**: manter; quando nada tem hora, mostrar a lista simples sem o fio.
- **Evolutiva**: **Hoje = três blocos fixos**: "Agora" (o que tem hora nas próximas 2 horas), "Para hoje" (lista sem hora, com o que venceu no alto) e "A casa hoje" (o que os outros pedem e o que falta comprar). Sem Resumo de cartões.
- **Disruptiva**: Hoje como **conversa curta** de manhã e à noite ("3 coisas hoje; a conta de luz vence; o Marcel pediu café") e uma lista; o resto do dia é o app em silêncio.
- **Recomendação**: evolutiva.
- **Contraria**: linha do tempo (16/11) e Resumo do Hoje (02/11).
- **Benefícios**: responde "o que faço agora?" em uma olhada para quem não usa horário.
- **Riscos**: quem usa rotina perde a vista do dia (pode ser a vista da aba Rotina).

## P-07 · Onboarding

- **Diretriz atual**: Prévia "Como funciona" com 3 passos em cada seção, na primeira visita, em janela por cima (Gus, 31/10 e 02/11); Montar o seu mês em etapas.
- **Questionamento**: tutoriais em sequência são pulados; o que ensina é o vazio que convida à ação, e os vazios do Homya já são bons (M-002). Cinco tutoriais de 3 passos são 15 telas antes de usar.
- **Conservadora**: Prévia só no Hoje.
- **Evolutiva**: **sem Prévia**; primeira semana guiada por **um** próximo passo por vez no Hoje ("Convide quem mora com você", "Anote o que falta comprar"), que some quando feito; foco no segundo morador.
- **Disruptiva**: começar pela casa: o primeiro passo depois de entrar é escolher "com quem você mora" e mandar o convite; o app só monta o resto depois.
- **Recomendação**: evolutiva.
- **Contraria**: "Prévia da seção" (Gus, 31/10).
- **Benefícios**: menos atrito; mais convites (o que de fato prende a casa).
- **Riscos**: quem gosta de explicação perde; manter o ? no alto que abre a explicação sob pedido.

## P-08 · Personalização

- **Diretriz atual**: "Uma porta só para personalizar" em toda seção; atalhos editáveis, blocos do Hoje, Resumo, O que você usa, ordem por pessoa.
- **Questionamento**: personalização é a resposta comum quando não se decidiu o padrão (Tesler: a complexidade vai para alguém). Com 15 pessoas, quase ninguém personaliza; cada opção é código, teste e texto de Ajuda.
- **Conservadora**: manter, com F-031 (lista única).
- **Evolutiva**: decidir um padrão bom por persona (mora sozinho, casal, família) na criação da casa e deixar só "O que você usa" e Aparência.
- **Disruptiva**: zero personalização de layout; o app se adapta pelo uso (o que a pessoa nunca abre recolhe sozinho, com aviso).
- **Recomendação**: evolutiva.
- **Contraria**: Personalizar por seção (Gus, 12/11); "nunca reordenar a tela sozinha" (padrão antigo do PWA) no caso da disruptiva.
- **Benefícios**: menos telas, menos manutenção.
- **Riscos**: quem personalizou perde (migrar a escolha atual).

## P-09 · Identidade visual

- **Diretriz atual**: tema Suave, uma cor de destaque para tudo, "nenhuma seção tem cor própria", sem degradê, gráfico em vizinhas do lilás.
- **Questionamento**: o tema é bonito e passa AA; o ponto fraco é a orientação: sem cor por área, o Hoje mistura tarefas, contas e compras com o mesmo ícone colorido; a Saúde e o Lembretes da Apple usam cor por categoria para ajudar a achar.
- **Conservadora**: manter.
- **Evolutiva**: uma cor de assunto por área (tarefas, compras, dinheiro, você), só no ícone e no círculo, todas da mesma família e com AA; o destaque continua só no que se toca.
- **Disruptiva**: identidade mais forte e menos "app de bem-estar": um tom quente de casa (terracota, madeira) que diferencia o Homya do roxo comum dos apps de produtividade.
- **Recomendação**: evolutiva (teste com 5 pessoas: tempo para achar a conta no Hoje).
- **Contraria**: "Nenhuma seção tem cor própria" (Gus, 01/11).
- **Benefícios**: varredura visual mais rápida (Gestalt: semelhança).
- **Riscos**: mais tokens e mais pares de contraste para testar.

## P-10 · Vocabulário

- **Diretriz atual**: glossário rico (meta, alvo, hábito, projeto, objetivo, prêmio, surpresa, recompensa, pts, nível, saldo, moedas, bolso, verba, cadastro).
- **Questionamento**: são 15 termos para a pessoa aprender. Vários existem só para diferenciar sistemas de pontos (P-03).
- **Evolutiva**: reduzir para 8 com P-03 e P-01 (tarefa, compra, conta, gasto, hábito, pontos, bolso, plano).
- **Recomendação**: seguir P-03; revisar o glossário depois.
- **Contraria**: o glossário do `CLAUDE.md`.

## P-11 · Plataforma

- **Diretriz atual**: um código Expo para web, iPhone e Android; web publicada direto da `main`.
- **Questionamento**: está certo; o risco é a web ser tratada como "a mesma coisa" e diferenças (Plus liberado, sem anúncios, sem push nativo) confundirem. Merge na `main` publicando direto em produção, sem ambiente de teste, deixou F-001 três semanas no ar.
- **Evolutiva**: ambiente de prévia (Cloudflare preview por PR) e publicação na produção por etiqueta, não por merge; o plano igual em todos os aparelhos.
- **Contraria**: "Merge na main publica direto" (01/11).
- **Benefícios**: menos quebra em produção. **Riscos**: um passo a mais para publicar.

## P-12 · Regras de processo que limitam a qualidade

- **"Layout só com o ok do Marcel ou do Gus"**: bom para coerência, mas cria fila; propor um orçamento de mudanças pequenas que a thread aplica com print no PR, e o ok vale para mudança estrutural.
- **"Desfazer em vez de confirmar"**: certo para o que é da própria pessoa; errado para o que afeta outra pessoa (F-009) ou dinheiro de outro (pagar conta da casa). Acrescentar a exceção.
- **"Sem emoji"**: certo na interface; o avatar de emoji é conteúdo da pessoa e pode ficar.
- **"Tudo que se faz é livre; o acompanhamento é do Plus"**: bom princípio; o mês atual deveria ser livre (F-021).

## Síntese do consultor

O Homya foi construído com cuidado de produto acima da média, e esse cuidado se espalhou por áreas demais. A decisão mais importante antes de lançar
não é de interface: é **escolher o centro**. A evidência aponta para a casa que divide o trabalho (tarefas, compras e contas entre duas ou mais pessoas),
vendida como Plus da casa, sem anúncios no começo, com o Anotar como entrada universal e o convite do segundo morador como o momento central do onboarding.
O resto (hábitos de nicho, rotina com escala, carro, filmes, moedas, liga entre casas) pode esperar, desligado, até o centro provar retenção.

Todas as propostas acima são hipóteses fortes, não certezas: a amostra é pequena (15 pessoas) e parte do dado veio do PWA. Antes de reconstruir,
vale uma rodada de 5 entrevistas com casas que usam e 5 que desistiram, e um teste de página de loja com as duas mensagens (P-01).
