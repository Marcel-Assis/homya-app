# Estratégia, parte 2: a experiência, a IA e o caminho até a assinatura

> **Estado:** proposta (10/12/2026). Nada aqui está aprovado, exceto o que diz "aprovado pelo Gus" com data.
> **Complementa** a [primeira análise](estrategia.md) (diagnóstico, custos, riscos, segmentação, métricas). Lá estão os números; aqui estão a experiência e o produto.
> **Pedido do Gus (10/12/2026):** "a existência de uma funcionalidade não significa que sua experiência seja boa". Esta parte olha cada área como
> designer de produto, pesquisador de UX, especialista em IA, gerente de produto de assinatura e de crescimento pelo produto.
> **Protótipos:** `project-files/estrategia/segunda-analise/` (p1 a p8). **Telas reais usadas:** `project-files/estrategia/segunda-analise/telas-reais/`.

## 0. Como esta análise foi feita e o que ainda é hipótese

**Verificado** (rodando a versão web da `main` de 10/12, commit 094eee8, num celular de 390 px no tema escuro, com os dados de exemplo de `testes-web/dados.js`):
abertura antes do cadastro (5 cartões), tela de entrar, criação da casa (primeiro passo), Hoje, Casa, Compras, Finanças (Pessoal e Casa), Pessoal,
tela da IA (consentimento e conversa vazia), Seu perfil. Também li o código das regras por trás do que aparece (acerto, cartão do mês, Anotar, limites do Grátis).

**Visto só em maquete aprovada** (o Plus fica escondido na web): tela do Plus, presente de 14 dias, fim do presente, Finanças no Grátis
(prints de `plus-vender-mais/v1`, que viraram código no #392 e #397).

**Hipótese** (não deu para ver daqui): o app instalado (Android e iPhone), a IA respondendo de verdade (sem a chave aqui), os avisos no celular,
a experiência de quem recebe o convite, a compra na loja, a renovação e o cancelamento. Cada proposta diz em que se apoia.

---

## 1. Resumo: o que esta segunda leitura muda

1. **O Homya tem muita coisa e pouca condução.** Quase tudo o que os levantamentos pediram existe, mas a pessoa precisa descobrir sozinha
   onde está e o que significa. O trabalho agora é menos fazer e mais **mostrar a próxima ação certa, na hora certa, com o número explicado**.
2. **O maior valor da casa (Finanças e o acerto) é o menos claro.** Na tela real, Finanças abre em "Pessoal" mesmo para quem mora junto, o cartão diz
   "Falta pagar R$ 280,00" com a pílula "tudo pago" ao lado, e o acerto diz "Você deve a Marcel R$ 21,33" com a explicação "contas e gastos divididos
   dos últimos 12 meses, menos o que já acertaram". O Gus achou o acerto "muito confuso" (10/12), e a leitura do código confirma por quê.
3. **Existem dois campos de escrever que fazem coisas parecidas.** O + abre o Anotar (entende frases na hora, sem internet, sem custo) e o campo
   do alto abre a IA (pensa, custa pedido, precisa de internet). Quem usa não sabe qual escolher. O caminho é **um campo só**, que resolve na hora
   o que é simples e chama a IA só para planejar.
4. **O Grátis tranca justamente o que vende.** A ficha da loja abre com "Adeus brigas & planilhas" (Finanças da casa), e Finanças é só do Plus
   (DEC-M-043). Quem baixa pela promessa e não está no presente encontra a porta fechada. Proponho reabrir **o mês corrente** da casa e cobrar
   pela automação, pelo histórico e pela IA que planeja (seção 6).
5. **O presente de 14 dias começa antes de a casa existir de verdade.** Ele conta a partir do cadastro, mesmo que o segundo morador entre uma semana
   depois. Para um produto de casal, o relógio devia começar quando a casa tem duas pessoas.
6. **Não dá para experimentar antes de criar conta.** São 5 cartões bonitos e estáticos e depois Apple, Google ou e-mail. Os dados de exemplo
   que o app já usa nos testes permitem uma **casa de exemplo** sem conta e sem servidor.
7. **A IA ainda conversa como chat.** Já há cartões com Aplicar e Desfazer, pacote e, desde o #419, escolhas editáveis. Falta o resto do kit:
   comparar, explicar um número, escolher entre opções, mostrar um calendário. A conversa vazia é uma tela preta com duas sugestões cortadas.
8. **Faltam o antes e o depois da assinatura.** Existe a tela do Plus, o presente e o fim do presente. Não existe o lembrete do valor
   ("o que o Plus fez por vocês em novembro"), a saída que escuta (por que cancela, pausa, troca para o anual) nem a volta de quem parou.
9. **Há correções que não dependem de usuário nenhum** (seção 7, grupo A): incoerências de número, um texto de "7 dias grátis" que não vale mais,
   rótulos que não dizem nada ("Tipo · Saiu de previsto"), o padrão de abrir Finanças em Pessoal.
10. **Os 29 testadores da Play são o melhor laboratório que temos.** Dá para validar a casa de exemplo, o acerto simples e o campo único com eles antes
    do lançamento, em vez de esperar dados de loja.

---

## 2. O que os melhores apps fazem bem (princípios, não telas)

| Referência | Princípio que funciona | O que o Homya tira disso |
|---|---|---|
| **Splitwise** | Uma frase por pessoa ("Rafa te deve R$ 85"), um botão de acertar e a simplificação das dívidas. O Grátis limita a 4 gastos por dia, não o cálculo ([Money Crashers](https://www.moneycrashers.com/splitwise-review/)) | O acerto tem de caber numa frase e numa ação. O limite do Grátis deve ser de quantidade ou automação, nunca do entendimento |
| **dividi** (BR) | Cada lançamento mostra quem pagou e como dividiu; a transferência sugerida vem pronta; o Premium Duo cobre as duas pessoas ([App Store](https://apps.apple.com/app/id6759269293)) | "Quem pagou?" como pergunta principal; plano do casal como unidade |
| **Tody** | O estado da casa é visível ("quanto está sujo"), as tarefas vencem pela necessidade, não pela data; FairShare para combinar a divisão ([App Store](https://apps.apple.com/us/app/-/id595339588)) | A Casa mostra o estado, não a lista. A divisão é um combinado explícito, não um placar |
| **AnyList** | A lista se ordena pelos corredores, a loja filtra o que comprar lá, receitas viram lista num toque, o total acompanha a compra ([Ajuda AnyList](https://help.anylist.com/articles/getting-started)) | O momento no mercado é outro modo de uso, com outra tela |
| **Todoist** | O campo entende data e repetição **enquanto você escreve** e destaca o que entendeu; regras, não IA, por isso é instantâneo ([MacStories](https://www.macstories.net/reviews/todoist-10-brings-intelligent-input-themes-and-new-gestures/)) | O campo único do Homya mostra o que entendeu antes de gravar, sem esperar a IA |
| **Cupla** | O valor é vendido como relação ("o jeito mais rápido de um relacionamento melhor"), e o primeiro passo é ligar o parceiro ([App Store](https://apps.apple.com/us/app/id1557764033)) | Vender o resultado (menos briga), e o convite é o momento mais importante do começo |
| **FamilyWall** | Quase tudo é grátis; o Premium cobre a família inteira e leva orçamento, cardápio e integrações ([suporte FamilyWall](https://support.familywall.com/en/support/solutions/articles/47001239196-what-is-included-in-familywall-premium-)) | O Grátis forma o hábito; o pago soma profundidade |
| **ChatGPT e Claude** | Respostas com peças nativas escolhidas a cada vez (tabela, passos, ferramenta que funciona dentro da conversa), "responde primeiro, pergunta depois", perguntas fechadas com no máximo 4 opções ([AI UX Playground](https://aiuxplayground.com/teardowns/chatgpt/intelligent-ui), [NN/g](https://nngroup.com/articles/genui-buttons-and-checkboxes)) | Kit fechado de peças da IA do Homya, com limites claros (seção 5) |
| **Notion** | Modelos prontos como porta de entrada; a página em branco assusta | A conversa vazia e a casa vazia começam com exemplos tocáveis |
| **Mercado de assinaturas 2026** | Paywall duro converte 12,1% contra 2,2% do freemium no D35, mas o freemium ganha em produtos de rede e de valor ao longo do tempo ([Airbridge sobre RevenueCat](https://www.airbridge.io/en/blog/hard-paywall-vs-freemium-2026)) | O Homya é de rede (o casal) e de valor ao longo do tempo: freemium faz sentido, desde que o Grátis prove o valor e o Plus tire trabalho |

---

## 3. Área por área: como funciona, como seria o ideal e o caminho

Cada área tem uma nota rápida nos critérios pedidos, agrupados em seis: **Estrutura** (arquitetura, hierarquia, carga), **Entendimento**
(textos, números, descoberta), **Ação** (passos, previsibilidade, retorno, erro), **Acessibilidade**, **Ligação** (com outras áreas e automação)
e **Valor** (percebido, uso recorrente, conversão, redundância). ● bom, ◐ médio, ○ fraco. "V" = verificado na tela; "H" = hipótese.

### 3.1 Hoje

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ◐ | ◐ | ◐ | ● | ● | ● |

**Hoje (V):** "Seu dia 1 de 12 feitas" mistura tarefas, contas e compromissos; o resumo diz "Tem 2 coisas que já venceram: vale resolver primeiro",
mas a lista começa por "3 contas atrasadas desde 09/11" e não diz quais nem quanto. Contas aparecem com "TODO DIA" na coluna da hora (quer dizer
"o dia todo", mas lê-se "todo dia"). Duas contas que vencem juntas viram duas linhas. 3 itens ficam em "Ver mais 3". O cartão "A IA pode resolver"
repetia o que já estava na lista (saiu no #419, aprovado pelo Gus).

**Ideal:** o Hoje responde "o que precisa de mim agora?" em um bloco só, com a ação no próprio lugar (Paguei, Eu faço, Adiar), e depois mostra o dia em ordem de hora.
O que é da casa e não tem dono aparece como convite ("Eu faço"), não como culpa.

**Caminho (EST-35, protótipo p2):** bloco "Precisa de você" que junta atrasadas e vencendo com valor e ação; a linha do tempo fica só com o que tem hora
ou é do dia; "TODO DIA" vira "dia todo" ou some; o progresso conta só o que é da pessoa. Peças existentes (CartaoVidro, LinhaAgenda), sem banco.

### 3.2 Casa

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ◐ | ◐ | ● | ● | ◐ | ◐ |

**Hoje (V):** "43% feito" com "1 atrasada", fichas por pessoa (Todos, Você, Marcel, Ana), a liga das casas (que pede internet), a semana em lista,
o mural, cômodos com barras de % e "Quem mais fez · Você · 3". Muita coisa boa, mas a tela é longa e a pergunta principal da casa ("estamos em dia?
está justo?") não tem resposta direta. "Quem mais fez" é um placar, o que a DEC-M-034/035 quis evitar.

**Ideal:** o estado da casa numa linha ("em dia" ou "2 atrasadas"), o combinado de divisão à vista (como no FairShare do Tody), e a semana por pessoa
em tempo, não em contagem, sem ranking.

**Caminho:** estado da casa e divisão pelo tempo como nos prints do ChatGPT (já em prints, aguardando ok); "Quem mais fez" sai do cartão principal;
a liga fica dentro de "Casa › Liga", não no corpo da tela. Testar a divisão por tempo com os testadores (EST-12) antes de virar padrão.

### 3.3 Compras

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ● | ● | ◐ | ● | ● | ● |

**Hoje (V):** é a área mais madura. Lista por corredor com ícone, preço por mercado ("R$ 6,49 no Pão de Açúcar"), "mais barato no Atacadão",
limite do mês com "cabe no limite", carrinho, última compra, preços desde a última vez. O que falta é o **momento no mercado**: a mesma tela
serve para planejar em casa e para comprar com uma mão só no corredor.

**Ideal:** um modo de compra (como AnyList): itens grandes, total do carrinho fixo, preço com teclado numérico num toque, "Finalizar" leva o gasto para
Finanças com quem pagou.

**Caminho (EST-30, prints 5 e 6 do ChatGPT na Seda):** modo "No mercado" sobre o carrinho que já existe; o "Finalizar" pergunta só "Quem pagou?"
(liga com o acerto simples). Testar com 5 testadores numa ida real.

### 3.4 Finanças

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ◐ | ○ | ◐ | ● | ● | ● |

**Hoje (V):**
- Abre em **Pessoal** mesmo com quatro moradores. Em Pessoal, o cartão "O mês" mostra "Sua parte da casa" e um cabeçalho "Tipo · Saiu de previsto".
- Em Casa: "Falta pagar até 31 de dezembro R$ 280,00" com a pílula **"tudo pago"** e a barra cheia. A causa está no código: a pílula conta só contas
  (`cartaoDoMes` em `regras/dinheiroSeda.ts`), e o valor soma também o item do carro (Troca de óleo). Erro objetivo.
- O acerto mostra duas dívidas para o Marcel, o botão "Acertar" e a frase dos 12 meses. Não diz de onde veio o número.
- "O mês" lista categorias com barras cheias ("Saúde R$ 47,90 de R$ 47,90"): nas variáveis, o previsto é o que já saiu, então a barra sempre enche
  e não informa nada.

**Ideal:** três perguntas, nesta ordem: **quanto falta pagar** (com o que falta), **quem deve a quem** (em uma frase, com o porquê a um toque),
**vai sobrar quanto**. O resto (para onde foi, guardar e quitar, entradas) vem depois.

**Caminho (EST-36, protótipo p3):** corrigir a pílula, abrir em Casa para quem mora junto, rotular o cartão do mês em linguagem simples, mostrar
"o que falta" pelo nome, acerto em frase. O acerto pela regra da casa é a EST-37 (seção 4).

### 3.5 Pessoal

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ◐ | ● | ● | ● | ◐ | ◐ |

**Hoje (V):** "Você hoje 2 de 10", Mover e Dormir, 10 hábitos com +, e "Também seu" com 6 atalhos. É completo, mas é uma lista de tudo. Para quem
veio pela casa, o Pessoal é um extra; para quem treina, falta "o que vem agora" (o treino de hoje com as séries previstas está dentro do hábito).

**Ideal:** "O que você acompanha" com no máximo 4 coisas escolhidas e o resto em "Explorar" (os prints do ChatGPT); o próximo passo de cada uma à vista.

**Caminho:** prioridade baixa para a assinatura da casa. Manter como está até o ok do Gus (regra: nada do lado pessoal sai sem ok). Bom candidato a
"personalizar o que aparece" com 4 fixos.

### 3.6 IA

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ◐ | ○ | ● | ◐ | ● | ● |

**Hoje (V e código):** consentimento claro e honesto antes do primeiro uso. Depois, a conversa vazia: título, uma frase e duas sugestões numa fileira
que corta na borda. O campo do alto troca de frase a cada 1,5 s. As respostas trazem cartões com Aplicar e Desfazer, pacote de até 12 mudanças,
escolhas editáveis (#419) e o cartão de destaque. Não vi a IA respondendo (sem chave aqui): a qualidade das respostas é hipótese.

**Ideal e caminho:** seção 5.

### 3.7 Boas-vindas (antes e depois do cadastro)

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ● | ● | ◐ | ● | ◐ | ◐ |

**Hoje (V):** 5 cartões bem escritos (tarefas, contas, compras, orçamento, IA), depois os dados ficam com você e Apple, Google ou e-mail.
O 5º cartão ainda diz **"com 7 dias grátis para testar"**, que não vale mais (agora é presente de 14 dias). Depois do cadastro: "Oi! Vamos montar
a sua casa" com 5 passos claros (quem mora, nome, tarefas, o que resolver primeiro, convidar).

**Ideal:** experimentar antes de criar conta, e o primeiro resultado útil em menos de 2 minutos (uma conta com quem paga, ou a lista da semana).

**Caminho:** EST-34 (casa de exemplo, protótipos p1a e p1b) e o texto do cartão 5 (grupo A).

### 3.8 Avisos

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ◐ (H) | ◐ (H) | ◐ (H) | — | ● | ● |

**Hoje:** não deu para ver avisos no celular. Pelo código e pela memória: aviso quando alguém paga (o casal que testou elogiou), contas que vencem,
vez de alguém. No Hoje da web aparece "Notificações bloqueadas · Veja como liberar".

**Ideal:** poucos avisos, cada um com uma ação ("Luz vence hoje · Paguei"), um resumo da manhã para o que não é urgente, e o aviso de pagamento
levando direto ao acerto.

**Caminho (EST-46):** auditar os avisos no aparelho com 3 testadores (quantos chegam por semana, quais abrem), antes de mudar regra.

### 3.9 Perfil

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ● | ● | ● | ● | ◐ | ◐ |

**Hoje (V):** "Seu perfil" limpo, com casas, aparência, avisos, o que aparece nas telas, pausa, bordas, ajuda, privacidade (a chave da IA está aqui)
e conta. Na web, o "Seu plano" não aparece (o Plus fica escondido na web). Nível 2 e "Faltam 180 pts" puxam para o jogo, que saiu de vista em outras telas.

**Caminho:** "Seu plano" no topo para quem assina (EST-44, protótipo p8b); bordas e títulos descem.

### 3.10 Assinatura

| Estrutura | Entendimento | Ação | Acessibilidade | Ligação | Valor |
|---|---|---|---|---|---|
| ● | ● | ◐ | ● | ◐ | ◐ |

**Hoje (maquete aprovada):** a tela do Plus é boa: título pelo resultado ("A casa do Gus e da Ana no automático"), prévia real, anual primeiro com
"mais de 3 meses grátis", preço por pessoa, tabela Grátis × Plus. O fim do presente mostra o que a casa fez em 14 dias. Faltam o lembrete do valor
depois de assinar, a saída e a volta (seção 6).

---

## 4. As propostas principais, em detalhe

Cada uma tem protótipo em `project-files/estrategia/segunda-analise/`. Os números de impacto são hipóteses até medir.

### EST-34 · Casa de exemplo antes do cadastro (p1a, p1b) · **descartada pelo Gus (10/12)**

- **Problema:** para ver o Homya funcionando é preciso criar conta. Os 5 cartões mostram, mas não deixam tocar.
- **Evidência:** tela real (V). Princípio do Notion e dos modelos: a página em branco assusta; o valor de um app de casal só aparece com dados.
- **Atual:** Abertura (5 cartões) → entrar.
- **Proposta:** na abertura, "Ver uma casa de exemplo". Abre o app com a casa da Bia e do Rafa (dados de exemplo no aparelho), com uma faixa
  "Casa de exemplo · nada é salvo · Criar a minha" e um roteiro de 3 toques: pagar uma conta, ver o acerto, pedir algo à IA (a IA, no exemplo, responde
  com respostas prontas, sem gastar nada).
- **Fluxo:** abertura → exemplo → roteiro → "Criar a minha" → cadastro → montar a casa.
- **Benefício:** mais gente chega ao "entendi" antes de decidir criar conta; o cadastro deixa de ser a primeira barreira.
- **Impacto técnico:** médio. Os dados de exemplo já existem para os testes (`testes-web/dados.js`); falta um modo "exemplo" que desliga a fila de gravação
  e a rede. Sem banco.
- **Impacto comercial:** aquisição e ativação.
- **Riscos:** a pessoa achar que o exemplo é a casa dela; resolver com a faixa fixa. Manter o exemplo atualizado quando as telas mudam.
- **Dependências:** nenhuma. **Validação:** com testadores novos, % que chega ao "Criar a minha" e tempo até o primeiro resultado depois.

### EST-35 · "Precisa de você" no Hoje (p2)

- **Problema:** o Hoje diz que há coisas vencidas, mas não mostra quais nem deixa resolver ali.
- **Evidência:** tela real (V): "3 contas atrasadas desde 09/11" sem valor; "TODO DIA" nas contas; "Ver mais 3".
- **Proposta:** um bloco no alto com o que pede ação (atrasadas com valor, vencendo hoje agrupadas, tarefa sem dono), cada uma com a ação no lugar.
  Abaixo, só o dia por hora. O resto recolhido com o que vem amanhã.
- **Diferença:** de uma lista para uma decisão. Menos rolagem, menos telas abertas para pagar uma conta.
- **Impacto técnico:** baixo a médio, só app (regras em `hojeSeda.ts`). **Comercial:** retenção (o Hoje é a tela que abre todo dia).
- **Riscos:** o bloco ficar grande; limite de 3 itens com "ver todos". **Validação:** tempo para pagar uma conta a partir do Hoje (hoje: abrir, achar, tocar).

### EST-36 · Finanças da casa com uma pergunta por bloco (p3)

- **Problema:** números que se contradizem e rótulos que não dizem o que medem.
- **Evidência:** tela real (V) e código (pílula "tudo pago" com R$ 280 a pagar; "Tipo · Saiu de previsto"; barras sempre cheias nas variáveis).
- **Proposta:** abrir em Casa quando há mais de um adulto; pílula coerente com o valor; "Falta pagar" com o nome do que falta; "Vai sobrar" e
  "Já saiu" lado a lado em linguagem simples; acerto em frase com a conta à vista; no cartão "O mês", barras só onde há limite ou média para comparar.
- **Impacto técnico:** baixo (app). **Comercial:** é a tela que a ficha da loja promete. **Validação:** teste de 5 segundos com testadores
  ("quanto falta pagar? quem deve a quem?"), meta de 4 em 5 acertando.

### EST-37 · Acerto pela regra da casa (p4a, p4b, p4c) · **adiada pelo Gus (10/12)**: "não ficou claro como seja útil"; foco em outras coisas

- **Problema:** o acerto depende de cada conta ter a divisão certa, junta 12 meses e some com a conta paga só em parte. O Gus achou "muito confuso" (10/12).
- **Evidência:** código (`quemDeve` em `regras/dinheiro.ts`: conta dividida só entra coberta e com as partes certas; janela de 12 meses); Splitwise e dividi.
- **Proposta:** uma regra para a casa (meio a meio, pela renda, cada um paga as suas), escolhida uma vez; em cada conta e gasto, só "Quem pagou?";
  o acerto é do mês, em uma frase, com "Como chegamos nisso" em quatro linhas; "Acertamos" fecha o mês, e o que ficou aberto passa com aviso.
- **Diferença:** de configurar a divisão em cada conta para responder uma pergunta. De 12 meses para o mês que a pessoa entende.
- **Impacto técnico:** médio-alto. Precisa guardar a regra da casa (uma coluna ou `cfg` da casa: migração com ok), reescrever `quemDeve` mantendo
  as exceções que já existem (`split` por conta continua valendo como exceção), e um fechamento do mês (já existe `acertos`).
- **Impacto comercial:** é o centro da promessa "Adeus brigas". **Riscos:** casas que já usam divisão por conta; migrar a regra a partir do que a casa
  mais usa. **Validação:** 5 casais testadores; "você entende por que deve esse valor?" (sim em 4 de 5) e nenhum acerto que a casa conteste.

### EST-38 · Um campo só, que entende na hora (p5a)

- **Problema:** dois campos parecidos (o + do Anotar e o campo da IA). O simples espera a IA e gasta pedido; o Anotar cria, mas não age sobre o que existe.
- **Evidência:** código (`regras/anotar.ts` entende tipo, dia, hora, valor e quantidade, sem rede; o campo do alto abre `/pedir`); Todoist.
- **Proposta:** um campo só (junta-se à EST-33: o + entra no campo). Enquanto a pessoa escreve, as regras mostram o que entenderam
  ("Marcar Luz de dezembro como paga · R$ 182,40 · meio a meio"). "Feito" grava na hora, sem internet e sem pedido. Se as regras não entendem,
  ou a frase pede plano, vai para a IA. As regras ganham as ações sobre o que existe: paguei X, feito X, comprei X, tira X da lista.
- **Por que não só pela economia:** é instantâneo, funciona offline, erra menos no simples, é previsível (o mesmo texto faz sempre a mesma coisa) e não
  manda nada para fora. A IA fica para o que precisa de raciocínio.
- **Impacto técnico:** médio (o Anotar já existe; falta o casamento com o que existe e a tela). **Comercial:** o Grátis ganha um "assistente" útil e sem
  custo; o Plus continua com a IA que planeja. **Riscos:** a regra entender errado; mostrar sempre o que entendeu antes de gravar, com Desfazer.
  **Validação:** % de frases resolvidas sem IA; taxa de Desfazer nelas (meta abaixo de 5%).

### EST-39 · O kit de peças da IA (p5b, p6a, p6b)

- **Problema:** a IA responde bem para criar e mudar, mas comparar, explicar e escolher ainda viram texto. A conversa vazia não ensina o que pedir.
- **Proposta:** um conjunto fechado de peças que a IA escolhe (seção 5.1), a conversa vazia com exemplos por área (tocar envia) e o contador de pedidos
  visível para quem tem cota.
- **Impacto técnico:** médio, incremental (o formato do cartão de destaque já existe: uma linha marcada que o app desenha). Uma peça por vez.
- **Validação:** taxa de propostas aplicadas e não desfeitas; % de conversas em que a pessoa repete o pedido (sinal de que não entendeu).

### EST-41 · O Grátis que resolve o mês, o Plus que tira o trabalho (p7a)

Detalhado na seção 6.2. É uma **mudança de decisão** (DEC-M-043) e fica para o Gus.

### EST-42 · Presente que começa com a casa completa (p7b)

- **Problema:** os 14 dias contam do cadastro; num casal, o segundo pode entrar dias depois, e o valor (acerto, aviso de pagamento) só aparece com os dois.
- **Proposta:** o presente começa quando entra o segundo adulto (ou no 7º dia, o que vier antes, para quem mora só); um cartão no Hoje mostra o dia e
  o que o Homya já fez ("7 contas no prazo, 18 tarefas sozinhas, R$ 23 a menos no mercado").
- **Impacto técnico:** baixo-médio (a data do presente já está no servidor; `abrir_presente` muda de gatilho: migração com ok). **Comercial:** conversão
  do presente. **Validação:** conversão no fim do presente, casas com 2 pessoas × 1 pessoa.

### EST-43 · Convite com prévia da casa (p8a)

- **Problema:** o convite é um link com uma frase. Quem recebe não vê o que vai encontrar (hipótese: não testei o caminho de quem recebe).
- **Proposta:** o link abre uma página curta com o nome de quem chamou, a casa e contagens (6 contas, 9 tarefas, 11 itens na lista), a promessa
  de privacidade e "Entrar na casa". No app, enquanto a casa tem só uma pessoa, o Hoje lembra o que falta ("sem o Rafa, o acerto não funciona").
- **Privacidade:** só contagens e o primeiro nome, nunca valores ou títulos. **Impacto técnico:** médio (função pública por código de convite).
- **Validação:** % de convites aceitos e tempo até aceitar (EST-03 já pede esses eventos).

### EST-44 · Seu plano: lembrar o valor e uma saída que escuta (p8b)

- **Problema:** depois de assinar, o Plus some de vista; quem pensa em cancelar vai direto à loja.
- **Proposta:** "Seu plano" com o que o Plus fez no mês; antes do link da loja, uma pergunta de um toque (está caro, uso pouco, falta algo, vou mudar),
  e duas saídas: pausar (onde a loja deixa: a Play tem pausa de assinatura; a Apple não, lá a saída é o anual ou o Só Eu) e trocar para o anual.
  O cancelamento continua a um toque, como as lojas exigem.
- **Validação:** respostas da pergunta (o motivo número 1 vira prioridade); cancelamentos que viram pausa ou anual.

### EST-47 · Resumo do mês no dia 1

O fim do presente já conta o que a casa fez em 14 dias. A mesma conta, todo dia 1, para todos: "Em novembro: 9 contas no prazo, acerto de R$ 85
pronto, 23 tarefas sem ninguém cobrar". No Plus, é o lembrete do valor antes de cada renovação; no Grátis, é o convite com a perda (o que o Plus teria feito).

---

## 5. A IA ideal do Homya

### 5.1 Peças, não parágrafos

A IA escolhe **uma peça de um kit fechado** (o mesmo desenho Seda sempre), em vez de inventar tela. Assim é previsível, acessível e testável.

| Peça | Quando | Exemplo | Estado |
|---|---|---|---|
| Proposta editável | criar ou mudar coisas | rotina de limpeza com quando, quem, minutos | existe (#419) |
| Pacote | várias mudanças de uma vez | montar o mês | existe |
| Destaque | um número que importa | "Sobra prevista R$ 5.956" | existe |
| Comparar | duas ou mais opções lado a lado | lista no Pão de Açúcar × Atacadão (p6a) | novo |
| Explicar | de onde veio um número | por que sobra menos (p6b); como deu o acerto | novo |
| Escolher | faltam dados e as respostas cabem em até 4 opções | "Toda semana ou a cada 15 dias?" | novo |
| Semana | algo com datas | escala, faxina, cardápio num calendário de 7 dias | novo |
| Lista marcável | passos ou itens | lista da semana que vira lista de compras | existe em parte |

Regras: **responde primeiro e pergunta depois** (uma proposta pronta com escolhas editáveis vale mais que três perguntas); no máximo 4 opções;
toda peça diz de onde tirou os números; nenhuma peça muda nada sem Aplicar.

### 5.2 Quem resolve o quê

| Camada | Para quê | Por quê |
|---|---|---|
| **Regras no aparelho** (Anotar estendido, EST-38) | criar, marcar pago, feito, comprado, tirar da lista | instantâneo, sem internet, sem custo, sempre igual, nada sai do aparelho |
| **Regras no servidor** | sugestões do fim da tela (#419), resumo do mês, alertas | sem custo de IA, mesma resposta para todos, testável |
| **IA rápida (Haiku pensando)** | planejar, montar rotina, orçamento, explicar o porquê | precisa de linguagem e raciocínio |
| **IA com busca** | preço de fora, ideias de fora | custa 3 pedidos; usar só quando a pessoa pede |

### 5.3 Confirmação do tamanho do risco

| Risco | Exemplo | Como confirma |
|---|---|---|
| Baixo, desfazível | marcar paga, tirar da lista | grava e mostra "Desfazer" |
| Médio | criar 5 tarefas, mudar a divisão | cartão com Aplicar |
| Alto | apagar várias coisas, mexer em valor já pago, algo que avisa os outros | cartão com o que muda em vermelho e "Sim, apagar 12" escrito |

### 5.4 Confiança e recuperação

- Proposta não aplicada fica guardada no aparelho e volta ao abrir a conversa (EST-16, mantida).
- Pedido que caiu no meio (sem internet) aparece como "não terminou · tentar de novo", sem gastar outro pedido.
- Toda resposta com número tem "Como calculei" a um toque (peça Explicar).
- Mostrar quanto falta da cota antes de acabar, não só quando acaba.

### 5.5 Para quem não sabe pedir

A conversa vazia começa com exemplos por área (p5b), as sugestões do fim de cada tela (#419) levam o pedido pronto, e o campo único (EST-38)
resolve o simples sem a pessoa precisar saber que existe IA. A pessoa aprende a pedir vendo o que funciona.

---

## 6. Aquisição e conversão pelo próprio produto

### 6.1 A jornada, etapa por etapa

| Etapa | Hoje | Ideal | Proposta |
|---|---|---|---|
| Primeira impressão (loja) | Prints com frases de resultado (V, ficha) | Igual, com a casa de exemplo como chamada | EST-21 + EST-34 |
| Proposta de valor | "Adeus brigas & planilhas" (forte) | Igual, e o produto cumpre no Grátis | EST-41 |
| Antes do cadastro | 5 cartões estáticos; texto de 7 dias | Casa de exemplo tocável | EST-34, grupo A |
| Primeiro acesso | 5 passos claros | Igual, com o convite como passo principal para casal | EST-43 |
| Primeiro resultado útil | depende de achar onde | Em 2 minutos: uma conta com quem paga ou a lista da semana, guiado | EST-06 + EST-38 |
| Descoberta das ligações | sugestões do fim da tela (#419) | Igual, mais o resumo do mês | EST-47 |
| Hábito | Hoje todo dia | "Precisa de você" com ação no lugar | EST-35 |
| Convite | link com frase | Prévia da casa, lembrete no Hoje | EST-43 |
| Valor do Plus | tela do Plus boa; portas com prévia real | Igual, com menos portas e mais "o que o Plus faria aqui" | EST-10 |
| Presente de 14 dias | conta do cadastro | Conta da casa completa, com diário | EST-42 |
| Fim do presente | resumo dos 14 dias (bom) | Igual, com o anual em destaque | mantém |
| Assinar | loja | Igual; anual primeiro | mantém |
| Depois de assinar | some de vista | Resumo do mês; "Seu plano" | EST-44, EST-47 |
| Renovação | silenciosa | Resumo antes da renovação anual | EST-47 |
| Cancelamento | loja | Pergunta, pausa ou anual, cancelar a um toque | EST-44 |
| Volta de quem parou | nada | Aviso único 14 dias depois com o que mudou na casa (se o outro morador segue usando) | EST-50 |

### 6.2 O Grátis tranca o diferencial? (análise da DEC-M-043)

**O que está decidido:** Finanças é só do Plus; o Grátis vê uma explicação e a prévia (DEC-M-043, 053). O presente de 14 dias abre tudo.

**O problema:** a promessa da loja é Finanças da casa. O casal que baixa pela promessa, depois do presente, perde justamente o acerto, que é o que
evita a briga. O Grátis fica com tarefas e lista, onde há muitos concorrentes grátis. A pesquisa de mercado (seção 2) diz que o freemium só funciona
quando o Grátis forma o hábito e o pago tira trabalho ou dá profundidade.

**Três caminhos:**

| | A. Como está | B. Mês corrente grátis (recomendo) | C. Tudo grátis, pago só IA |
|---|---|---|---|
| Grátis | tarefas, lista, 3 contas e tarefas que se repetem | + contas do mês, quem pagou, acerto do mês, aviso de pagamento | tudo menos IA |
| Plus | Finanças inteira, IA, histórico | contas e tarefas que se repetem sem limite, meses anteriores e gráficos, preços por mercado, IA que planeja, semana com IA, bolsos, limites | IA |
| Por que paga | para ter Finanças | para não ter trabalho e ver o passado | para ter IA |
| Risco | promessa da loja não cumprida no Grátis; avaliação ruim | menos motivo para pagar no 1º mês | IA sozinha não sustenta R$ 24,90 |

**Decidido pelo Gus (10/12 02:22Z): A, mais forte.** O Gus achou que no B "o Grátis tem tudo e o Plus não vale a pena". Ficou: Finanças só no Plus e a **IA só no Plus** (o Grátis perde os 3 pedidos de boas-vindas e vê as sugestões com o convite), vendida pelas sugestões e automações. O Anotar segue grátis (não é IA). Risco que fica: a promessa da loja ("Adeus brigas & planilhas") depende do presente; a ficha deve deixar claro que é do Plus. A análise original, para registro: **Recomendação: B, como teste.** O Grátis prova a promessa no mês corrente (o acerto funciona), e o limite de 3 contas que se repetem
(já existe) faz a casa sentir, no mês seguinte, o trabalho de recadastrar; o histórico e a IA que planeja ficam no Plus. Critério para voltar ao A:
se a conversão do presente cair mais de um terço comparada à base atual, nas mesmas condições. Isso é uma **decisão do Gus** (D-12).

**Comandos rápidos (EST-38) no Grátis:** seguem valendo, porque são o Anotar e não a IA. não custam nada e ensinam o hábito de escrever. Com a decisão acima, o Grátis não tem mais pedidos à IA.

### 6.3 O que fica no Grátis e o que fica no Plus (aprovado pelo Gus, 10/12)

Esta é a divisão que a tela do Plus, os convites e os textos do app (`PLAN_GRATIS`, `PLAN_PLUS` e as perguntas de `src/dados/regras/planos.ts`) devem seguir.

| | Grátis | Plus |
|---|---|---|
| Tarefas, lista do mercado e contas | sim | sim |
| Anotar rápido ("leite, pão, luz dia 10"), sem IA | sim | sim |
| Quantas tarefas, hábitos e listas | com limite (30 tarefas por fazer, 3 hábitos, 1 lista além da do mercado) | sem limite |
| O que se repete volta sozinho (contas e tarefas) | até 3 | sem limite |
| O Homya percebe e resolve (cartões de sugestão) | vê a sugestão, com o convite do Plus | resolve num toque |
| Você pede, ele monta (IA do Homya) | não | sim |
| O dinheiro da casa (Finanças) | explicação e prévia | sim |
| Resumo da semana com IA | não | sim |
| Preço de cada coisa do mercado e onde está mais barato | não | sim |
| Meses anteriores e gráficos | não | sim |
| Quem fez o quê na casa | não | sim |
| Bolsos além de Pessoal e Casa | não | sim |
| Como vão os hábitos (desempenho de cada um) | não | sim |

O presente de 14 dias abre tudo do Plus, com 10 pedidos à IA.

**Toda análise só no Plus (Gus, 10/12 02:50Z, na thread das métricas):** o Grátis não vê nada de análise. Isso inclui gráficos, desempenho dos hábitos, meses anteriores, histórico de preços, a semana em números e o cartão de melhoria que a IA põe dentro da análise. No Grátis, cada um desses lugares mostra a prévia do Plus. A lista de hoje do Grátis promete "O progresso do dia e da semana" (`PLAN_GRATIS`). Ela precisa ser revista junto: fica só a contagem do dia ("3 de 5 feitas"), que é lista e não análise (aprovado pelo Gus 10/12 04:00Z).

### 6.4 A tela do Plus (aprovada pelo Gus, 10/12 02:34Z)

Prints em `project-files/estrategia/segunda-analise/plus-comparacao-1..4.png`.

- É a **página principal do Plus**: substitui a tela atual, e todo convite do app leva para ela (cartões de sugestão, limites do Grátis, prévias de Finanças).
- Abre com o resultado ("A casa da Bia e do Rafa no automático") e mostra **um exemplo real para cada recurso do Plus**, sem numeração e nunca mais de um por recurso:
  percebe e resolve, você pede e ele monta, o que se repete volta sozinho, o dinheiro da casa, resumo da semana, preço de cada coisa do mercado,
  meses anteriores, quem fez o quê, bolsos e hábitos.
- Os exemplos de hábitos e de meses anteriores e gráficos esperam a melhoria das análises do Plus (outra thread, pedida pelo Gus em 10/12) e entram com o visual real de lá. O print atual dos hábitos é só uma aproximação: no app, o Desempenho mostra média, melhor e constância, com barras e a linha do alvo.
- Depois, a tabela "Grátis ou Plus" (a da seção 6.3, em linguagem de leigo, sem número de pedidos) e os preços (Mensal e Anual, Só eu e Casa).
- Textos sem termos técnicos: nada de "pedidos", "IA com Aplicar" ou cotas.
- **Botão flutuante** (aprovado pelo Gus 10/12 04:00Z, print `plus-botao-flutuante.png`): faixa fixa embaixo com "Começar 14 dias de presente" e
  "Sem cartão · depois, a partir de R$ 10,83 por mês", visível desde o topo; no fim, a faixa fica logo abaixo dos preços e não há um segundo botão.
- Para fazer junto: tirar das perguntas o "7 dias grátis" e o "cancelar no site", e trocar as listas do Grátis e do Plus pela tabela acima.

---

## 7. Classificação das propostas

**A. Problemas objetivos: corrigir agora (sem depender de usuário)**
- Pílula "tudo pago" com valor a pagar (conta o item do carro no valor e não na pílula). `regras/dinheiroSeda.ts`.
- Cartão 5 da abertura com "7 dias grátis para testar" (e os outros textos de 7 dias da EST-01).
- Finanças abrindo em Pessoal para quem mora junto.
- "TODO DIA" nas contas do Hoje (lê-se "todo dia"); "Tipo · Saiu de previsto" no cartão do mês; barras sempre cheias nas variáveis.
- Fileira de sugestões da conversa vazia cortada na borda (a regra das pílulas é rolar, mas a conversa vazia precisa de mais que 2 exemplos).

**B. Baixo risco: prototipar e avaliar antes do lançamento**
EST-35 (Precisa de você), EST-36 (Finanças em perguntas), EST-39 (conversa vazia e peças Comparar e Explicar), EST-44 (Seu plano), EST-47 (resumo do mês), EST-33 (campo leve).

**C. Hipóteses para testar com os testadores atuais**
EST-34 (casa de exemplo), EST-37 (acerto pela regra da casa), EST-38 (campo único), EST-30 (modo mercado), EST-12 (divisão pelo tempo), EST-43 (convite com prévia).

**D. Dependem de dados reais de uso**
EST-10 (podar portas do Plus), EST-46 (avisos), quais sugestões da IA ficam (#419 mede os toques), cotas da IA (seção 6.6 da parte 1).

**E. Comerciais: experimentar depois do lançamento**
EST-41 (Grátis com o mês corrente), EST-42 (presente pela casa completa), preço e cota, EST-25 (indicação).

**F. Alto custo ou risco: adiar**
Open Finance (2027, decisão do Gus), voz própria (o ditado do sistema basta), marketplace, EST-26 (modelos compartilháveis), EST-18 (só o que a EST-38 não cobrir).

**G. Descartar**
- Placar entre moradores no corpo da Casa ("Quem mais fez"): contraria DEC-M-034/035 e o princípio do Tody (combinado, não competição).
- Microfone com transcrição própria paga: o teclado do sistema faz melhor e sem custo (um botão que abre o ditado do sistema, sim).

---

## 8. Revisão da coerência da parte 1

| Pergunta do Gus | Resposta | O que mudou na parte 1 |
|---|---|---|
| EST-27 a EST-33 estão na matriz e no roadmap? | Não estavam | Entraram na matriz (seção 10) e no roadmap (seção 11), com as novas EST-34 a EST-48 |
| EST-17 conflita com EST-32? | Sim. A EST-17 ("edição em lote na proposta", adiada) é o que a EST-32 aprovou | EST-17 marcada como **absorvida pela EST-32** |
| O teto pela receita garante o que o assinante pagou, inclusive no 1º mês? | **Não como estava escrito.** "Parte da receita do mês anterior" não cobre o 1º mês (receita zero ou atrasada pela loja) nem o mês em que muita gente assina | EST-02 reescrita: **dois cofres**. A cota de quem paga nunca é bloqueada pelo teto geral (o limite é a própria cota da casa); o teto geral vale só para Grátis e presente, com valor fixo pago pelo marketing |
| Os critérios de sucesso medem qualidade? | Em parte (só uso) | Seção 13 ganhou qualidade: Desfazer, repetição do pedido, tarefa resolvida no teste, "isso resolveu?" |
| As métricas separam atividade de necessidade resolvida? | Não | EST-49: "necessidade resolvida" = conta paga até o vencimento, acerto fechado, compra finalizada, proposta aplicada e não desfeita em 24 h, tarefa feita no prazo |
| O roadmap usa os testadores antes do lançamento? | Pouco ("recrutar 20 a 30 casas") | Fase "Agora" ganhou o roteiro com os 29 testadores (EST-48) |
| Algo foi descartado só por existir parecido? | Sim: "Hoje como centro de decisões", "acerto claro", "modo mercado", "descoberta" tinham "Já existe" | Viraram EST-35, EST-36/37, EST-30 e EST-39 |
| As ideias novas ligam com aquisição e retenção pagante? | Cada EST desta parte tem a ligação na tabela da seção 6.1 | — |

---

## 9. Dois cenários

### 9.1 Cenário ideal (sem limite de desenvolvimento)

Quem baixa entra numa casa de exemplo e, em um minuto, paga uma conta e vê o outro morador ser avisado. Cria a casa, convida pelo WhatsApp com uma prévia,
e o presente só começa quando os dois estão dentro. O Hoje abre com o que precisa de cada um, e resolver é um toque. Um campo só entende "paguei a luz 182"
na hora e passa para a IA o que é plano ("monta nossa faxina"). A IA responde com a peça certa (comparar, explicar, escolher, uma semana), sempre com
escolhas editáveis e Desfazer. Finanças responde três perguntas, e o acerto é uma frase com o porquê. No mercado, a lista vira modo de compra e o gasto
cai em Finanças com quem pagou. Todo dia 1, o resumo do mês diz o que a casa ganhou. O Grátis cumpre a promessa da loja no mês corrente; o Plus tira o
trabalho (tudo que se repete, o passado, a IA que planeja). Quem pensa em sair é ouvido, pode pausar ou mudar de plano, e quem parou recebe um aviso só
quando algo mudou de verdade.

### 9.2 Cenário viável (passo a passo, com o que já existe)

| Passo | Quando | O quê | Usa o que já existe |
|---|---|---|---|
| 1 | Agora | Grupo A + EST-01 + EST-02 em dois cofres + EST-03/49 (medir necessidade resolvida) | regras, textos, função do painel |
| 2 | Antes do dia L, com testadores | Protótipos de EST-34, 35, 36, 37, 38 testados com o roteiro da EST-48 (5 tarefas, 5 casais) | dados de exemplo, Anotar, acertos |
| 3 | Antes do dia L | Aplicar o que passou no teste: EST-35, EST-36, conversa vazia (EST-39) | peças Seda |
| 4 | L a L+30 | EST-37 se o teste confirmar; EST-44 e EST-47 | presente, fim do presente |
| 5 | L+30 a L+60 | EST-34 e EST-38 (as maiores); EST-30 modo mercado; EST-43 convite | Anotar, carrinho |
| 6 | L+60 a L+90 | Experimento EST-41 (B) e EST-42; peças Comparar, Explicar, Escolher | presente, kit da IA |

### 9.3 Estratégia consolidada

Do que vale da parte 1: público inicial (casal que divide contas), mensagem pelo resultado, preços e planos (DEC-M-052), teto da IA (agora em dois cofres),
medir antes de gastar com anúncio, custo máximo por instalação. Do que esta parte acrescenta, em ordem: **1** corrigir o que confunde (grupo A),
**2** deixar o acerto e Finanças óbvios (EST-36, 37), **3** o Hoje que pede a ação certa (EST-35), **4** testar com os testadores antes do dia L,
**5** a casa de exemplo e o campo único (EST-34, 38), **6** fechar o ciclo da assinatura (EST-44, 47, 42), **7** decidir o Grátis com um experimento (EST-41).

---

## 10. Decisões para o Gus

| ID | Pergunta | Recomendo |
|---|---|---|
| D-12 | O Grátis passa a ter o mês corrente de Finanças? | **Não.** Gus 10/12 02:22Z (cartão): **IA só no Plus**, Grátis com 0 pedidos, sugestões com convite do Plus, presente de 14 dias com 10 pedidos, Finanças segue no Plus |
| D-13 | O acerto passa a seguir uma regra da casa? | **Adiada** pelo Gus (10/12) |
| D-14 | O + e o campo da IA viram um campo só, que resolve o simples sem IA? | Sim (EST-33 + EST-38) |
| D-15 | O presente começa quando entra o segundo morador? | Sim, com limite de 7 dias para quem mora só (EST-42) |
| D-16 | O teto geral da IA deixa de bloquear quem paga (dois cofres)? | Sim (EST-02 revista) |
| D-17 | Casa de exemplo antes do cadastro? | **Não** (Gus 10/12) |

---

## 11. Fontes

- Airbridge, "Hard Paywall vs Freemium in 2026" (dados RevenueCat): https://www.airbridge.io/en/blog/hard-paywall-vs-freemium-2026
- Nielsen Norman Group, GenUI buttons and checkboxes: https://nngroup.com/articles/genui-buttons-and-checkboxes
- AI UX Playground, ChatGPT Intelligent UI: https://aiuxplayground.com/teardowns/chatgpt/intelligent-ui
- Splitwise (Money Crashers): https://www.moneycrashers.com/splitwise-review/
- dividi (App Store): https://apps.apple.com/app/id6759269293
- Tody (App Store): https://apps.apple.com/us/app/-/id595339588
- AnyList (ajuda): https://help.anylist.com/articles/getting-started
- Cupla (App Store): https://apps.apple.com/us/app/id1557764033
- FamilyWall Premium (suporte): https://support.familywall.com/en/support/solutions/articles/47001239196-what-is-included-in-familywall-premium-
- Todoist 10, entrada inteligente (MacStories): https://www.macstories.net/reviews/todoist-10-brings-intelligent-input-themes-and-new-gestures/
