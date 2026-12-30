# Ficha do Homya nas lojas

Textos para a App Store Connect e o Google Play Console, prontos para colar (pt-BR). O limite de cada campo está entre parênteses
(todos conferidos). Mudou o app de um jeito que a pessoa percebe? Atualize aqui no mesmo PR.

## Os dois

- **Nome** (30): Homya: a casa em dia
- **Categoria**: Produtividade (principal) · Finanças (secundária, só na Apple)
- **Classificação**: Livre / 4+ (sem violência, sem conteúdo gerado para desconhecidos: as anotações só a casa vê).
  Compras dentro do app: **sim** nas duas lojas (o Homya Plus da casa entra na 1.0, DEC-M-028 mudada em 05/12/2026).
- **Site**: https://homya.app · **Suporte**: https://homya.app (Ajuda › Fale com a gente; uma página de suporte com e-mail ainda falta)
- **Política de privacidade**: https://homya.app/privacidade · **Termos**: https://homya.app/termos
- **Excluir o cadastro (Google pede o link)**: https://homya.app/excluir-conta
- **E-mail de contato**: o do suporte do Homya (o Marcel define)

## App Store

- **Subtítulo** (30): Sem ninguém precisar cobrar
- **Texto promocional** (170, muda sem nova versão):
  Pagou a luz? A casa toda recebe o aviso. É a sua vez da louça? O app lembra. Acabou o café? Já está na lista. E a Mya organiza o resto por uma frase.
- **Palavras-chave** (100, separadas por vírgula, sem espaço):
  casa,contas,dividir,orçamento,despesas,tarefas,compras,mercado,lista,casal,família,república,faxina
- **Descrição** (4000): a mesma do Google Play, abaixo.

## Google Play

- **Título** (30): Homya: a casa em dia
- **Descrição curta** (80): A casa combinada: contas, tarefas e compras, sem ninguém precisar cobrar.
- **Descrição completa** (4000):

```
A casa combinada, sem ninguém precisar cobrar.

O Homya é o app de quem mora junto. Casal, família ou república, até 6 pessoas na mesma casa. Vocês combinam uma vez, e o app avisa, reveza e lembra. Chega de cobrar no grupo da casa.

E ainda tem a Mya, a ajudante da casa: peça numa frase e ela organiza o resto (Homya Plus).

PAGOU? A CASA FICA SABENDO
Cada conta com valor, vencimento e quem paga. Quando alguém paga, todo mundo da casa recebe o aviso. Conta atrasada fica à vista até ser paga, e a conta que repete todo mês se cria sozinha.

QUANTO AINDA DÁ PARA GASTAR?
Sem planilha: o Homya mostra quanto a casa já gastou, para onde foi o dinheiro e quanto ainda dá para gastar este mês. Divida as contas entre os moradores e veja quanto cada um põe na casa.

DE QUEM É A VEZ? O APP REVEZA
Combinem as tarefas da casa uma vez e o Homya reveza entre os moradores. Cada um recebe o lembrete no dia da sua vez e marca feito na própria linha. Errou? Desfazer.

ACABOU? JÁ ESTÁ NA LISTA DE TODOS
Uma lista do mercado da casa toda, com o total na hora e o preço da última vez de cada produto. Pagou no caixa? A compra já entra no mês. No app, leia o QR da nota fiscal e o Homya guarda o que veio e quanto custou.

HOJE: A SUA PARTE DO DIA
Casa, Compras e Finanças organizam. O Hoje junta tudo numa tela: as contas que vencem, a sua vez nas tarefas, o que falta comprar e os compromissos da casa.

CHAME QUEM MORA COM VOCÊ
Mande o convite e, em um minuto, a casa toda está junta. O que um anota, o outro já vê.

FUNCIONA SEM INTERNET
O que você muda aparece na hora e vai para o servidor quando a internet voltar.

AVISOS NA HORA CERTA
Lembretes de contas e tarefas, e o que a casa fez, com limite por dia e silêncio à noite. Você escolhe o que recebe.

CLARO OU ESCURO
Tema claro, escuro ou automático, como o seu celular.

Seus dados são da sua casa: sem anúncios, e não vendemos nem compartilhamos nada para propaganda.
```

- **Parágrafo da Mya e do Plus** (a Mya é a segunda ideia, Gus 25/12: "PEÇA EM UMA FRASE" entra logo depois da abertura, antes de "PAGOU?", e "HOMYA PLUS" no fim, antes de "FUNCIONA SEM INTERNET"; os números batem com `src/dados/regras/planos.ts`, conferidos em `__tests__/ficha-lojas.test.ts`):

```
PEÇA EM UMA FRASE
Escreva "luz de 180 reais dia 10, dividida entre nós dois" e a Mya, a IA do Homya, monta a conta, a divisão e o lembrete. Você vê a proposta e só muda alguma coisa quando tocar em Aplicar. No Grátis, a Mya anota frases simples ("leite, pão, luz dia 10"); montar e organizar a casa por você é do Homya Plus.

HOMYA PLUS
Um plano só, para a casa toda: até 6 pessoas, com o limite de cada gasto, as análises, quem deve para quem, quem fez cada parte na Casa e a Mya (300 pedidos por mês para a casa). R$ 24,90 por mês ou R$ 219,90 por ano. Para experimentar, 14 dias de presente para a casa toda, sem cartão, que não viram assinatura. O plano vale pelo login no celular e no site homya.app.
```

## Privacidade (o questionário de cada loja)

O que o Homya guarda está em https://homya.app/privacidade (`public/privacidade.html`). Para os questionários:

| Dado | Coleta? | Para quê | Ligado à pessoa | Rastreio |
|---|---|---|---|---|
| E-mail, nome (apelido) | sim | funcionamento do app (cadastro) | sim | não |
| Foto de perfil | opcional | funcionamento do app | sim | não |
| Conteúdo da pessoa (tarefas, listas, anotações, mural, conversa com a IA) | sim | funcionamento do app | sim | não |
| Dados financeiros (contas, gastos e quanto cada um põe, que a pessoa digita) | opcional | funcionamento do app | sim | não |
| Saúde e condicionamento | **não** (foi para o Nivo, DEC-M-228) | — | — | — |
| Uso do app (abas e recursos, por nome) | sim | análise e melhoria | sim | não |
| Diagnóstico (erros, pelo Sentry) | sim | correção de problemas | não | não |
| Código do aparelho para avisos | sim, se ligar | avisos | sim | não |
| Compras (a assinatura do Plus) | sim | funcionamento do app | sim | não |

- **Saúde, só depois do build novo**: o build 1.0.2 de 21/12 ainda tem hábitos, sono e ciclo, e a declaração tem de bater com o que está no ar. Com o build
  da casa ativo na faixa de teste: Play Console › Conteúdo do app › Apps de saúde, desmarcar tudo e marcar "Meu app não tem recursos de saúde"; em Segurança
  dos dados, tirar Saúde e condicionamento físico; na App Store Connect, tirar Health & Fitness. O que quem já usava anotou segue guardado, só para a
  pessoa baixar ou levar para o Nivo; o app não coleta mais.
- **Recursos financeiros** (Google): "Meu app não oferece recursos financeiros" (o Homya só anota; não move dinheiro nem dá crédito).
- Apple: nada é usado para rastrear (sem "App Tracking Transparency"); sem SDK de propaganda (o AdMob saiu do app).
- Google (Segurança dos dados): dados criptografados em trânsito: **sim**; a pessoa pode pedir para apagar: **sim**, no app
  (sua foto, no alto › Ajustes › Excluir meu cadastro) e pelo link acima; nada é compartilhado com terceiros (os serviços que processam em nosso nome não
  contam como compartilhamento: Supabase, Cloudflare, Expo, Sentry, Anthropic para a IA e RevenueCat para o Plus).
- **IA (regra 5.1.2 da Apple)**: quem usa a IA tem os dados enviados à Anthropic, que só processa para responder. A política diz isso, e a
  tela da IA tem de dizer o mesmo e pedir o ok da pessoa antes do primeiro pedido. Se a IA abrir para todos, a revisão confere isso.
- Câmera: só para o QR da nota e, se a pessoa quiser, a foto de perfil (os textos de permissão estão no `app.json`).

## Para a revisão da Apple e do Google

- **Conta de teste** (as duas lojas pedem para entrar): um cadastro só para a revisão, com e-mail e senha (sem verificação em duas etapas),
  numa casa de exemplo com dois moradores (contas divididas, uma paga com aviso, tarefas que se revezam, lista de compras e o mês em Finanças).
  Criar no banco de produção só com o ok do Gus ou do Marcel; o e-mail e a senha ficam só no campo da loja, nunca neste repositório.
- **Nota para a revisão** (App Review Information › Notes):
  `O Homya organiza a casa de quem mora junto: contas e quem paga cada uma, o orçamento do mês, tarefas que se revezam e a lista de compras. Tudo é compartilhado entre os moradores. Use a conta de teste para ver uma casa com dados. Excluir o cadastro: toque na sua foto, no alto › Ajustes › Excluir meu cadastro. O Homya Plus é um plano só (R$ 24,90 por mês ou R$ 219,90 por ano): quem assina libera o Plus para todos da mesma casa, até 6 moradores. Não há período grátis na loja: o app oferece 14 dias de presente sem cartão, que acabam sozinhos e não viram assinatura. Fica na sua foto › Ajustes › Seu plano e em cada convite do Plus nas abas. A Mya, a IA do Homya, é só do Plus e envia o pedido à Anthropic só depois do ok da pessoa na janela Antes de começar. O app só anota contas e gastos: não movimenta dinheiro, não dá crédito e não se conecta a bancos. Não há recursos de saúde.`
  Conferir os caminhos no build final.
- **Homya Plus** (na 1.0): a venda no app é pela compra dentro do app (RevenueCat sobre o StoreKit e o Play Billing; passos no
  `LEIA-ME.md`, "Assinatura pelas lojas"). Produtos (os mesmos números de `PLAN_MONEY` em `src/dados/regras/planos.ts`;
  mudou lá, muda aqui): Plus da casa mensal R$ 24,90 (pacote `plus_mes`) e anual R$ 219,90 (`plus_ano`), com os direitos `plus` e `plus_casa`;
  e o pacote avulso +50 pedidos à Mya,
  R$ 4,90 (`pedidos_50`, consumível). Sem período grátis na loja (DEC-M-064: o teste é o presente de 14 dias do app). As duas
  assinaturas num grupo de assinatura só. O Plus Só Eu saiu da venda (DEC-M-253): não cadastrar `eu_mes` nem `eu_ano`. Na Apple as assinaturas sobem junto com o primeiro build, cada uma com um print da tela do Plus. Antes do envio:
  publicar a função `revenuecat` no Supabase (já publicada em 11/12/2026; publicar de novo em Actions › Publicar função)
  e ligar `flags.planos` no painel (Ajustes › Planos). Testes da cobrança: [docs/product/testar-compras.md](../docs/product/testar-compras.md).

## Imagens

- **Ícone**: 1024 × 1024 sem transparência (`assets/images/icon.png`); Google: 512 × 512 e a arte de destaque 1024 × 500.
- **Prints** (Gus 25/12/2026, v4, substitui a v3 de 13/12): iPhone 6,9" (1320 × 2868) e Android (1080 × 1920), os 8 em
  `project-files/homya-lojas-ideia` (pastas `iphone` e `android`; fonte HTML em `fonte/`, `python3 -I gerar.py` e `node foto.js`).
  Vendem uma ideia só, escolhida pelo Gus: **"A casa combinada, sem ninguém precisar cobrar."** Fundos fortes alternados (verde, claro e escuro), pouca tela e muita promessa,
  com antes e depois (o grupo da casa × o Homya). A Mya é a segunda ideia (Gus 25/12). Na ordem, com o título de cada um:
  1. "A casa combinada, sem ninguém precisar cobrar." (aviso "Ana pagou a luz") 2. "Peça numa frase. A Mya organiza o resto." (selo Plus)
  3. "Chega de cobrar no grupo." (grupo da casa × Homya) 4. "Pagou? A casa fica sabendo." 5. "Combinem uma vez. O app reveza."
  6. "Quanto ainda dá para gastar? Sem planilha." 7. "Acabou? Já está na lista de todos." 8. "Chame quem mora com você. Pronto."
  As telas dentro dos prints são desenhos na Seda com uma casa de exemplo (Ana, Bia, Rafa e o Thor); mudou uma tela de um jeito que o print mente, refaça o print.
- **Roteiro do envio**: [docs/product/lancamento-lojas.md](../docs/product/lancamento-lojas.md).
