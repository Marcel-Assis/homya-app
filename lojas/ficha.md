# Ficha do Homya nas lojas

Textos para a App Store Connect e o Google Play Console, prontos para colar (pt-BR). O limite de cada campo está entre parênteses
(todos conferidos). Mudou o app de um jeito que a pessoa percebe? Atualize aqui no mesmo PR.

## Os dois

- **Nome** (30): Homya: a casa em dia
- **Categoria**: Produtividade (principal) · Finanças (secundária, só na Apple)
- **Classificação**: Livre / 4+ (sem violência, sem conteúdo gerado para desconhecidos: o mural e as anotações só a casa vê).
  Compras dentro do app: **sim** nas duas lojas (o Homya Plus da casa entra na 1.0, DEC-M-028 mudada em 05/12/2026).
- **Site**: https://homya.app · **Suporte**: https://homya.app (Ajuda › Fale com a gente; uma página de suporte com e-mail ainda falta)
- **Política de privacidade**: https://homya.app/privacidade · **Termos**: https://homya.app/termos
- **Excluir o cadastro (Google pede o link)**: https://homya.app/excluir-conta
- **E-mail de contato**: o do suporte do Homya (o Marcel define)

## App Store

- **Subtítulo** (30): Contas, tarefas e compras
- **Texto promocional** (170, muda sem nova versão):
  Quem paga cada conta, quanto a casa gastou no mês e o que falta comprar. Avisa a casa quando alguém paga. Sem planilha.
- **Palavras-chave** (100, separadas por vírgula, sem espaço):
  casa,contas,dividir,orçamento,despesas,tarefas,compras,mercado,lista,casal,família,república,faxina
- **Descrição** (4000): a mesma do Google Play, abaixo.

## Google Play

- **Título** (30): Homya: a casa em dia
- **Descrição curta** (80): Contas, orçamento, tarefas e compras de quem mora junto, num app só.
- **Descrição completa** (4000):

```
O Homya é para quem mora junto organizar a casa: quem paga cada conta, quanto foi o mês, de quem é a vez da louça e o que falta no mercado. Casal, família ou república, até 6 pessoas na mesma casa.

CONTAS DA CASA
Cada conta com valor, vencimento e quem paga. Quando alguém paga, a casa toda recebe o aviso. Conta atrasada fica à vista até ser paga, e a conta que repete todo mês se cria sozinha.

O ORÇAMENTO DO MÊS, SEM PLANILHA
Quanto a casa gastou, para onde foi o dinheiro e quanto ainda falta pagar. Divida as contas entre os moradores e veja no fim do mês quem deve para quem.

TAREFAS QUE SE REVEZAM
Combine as tarefas da casa e o Homya reveza entre os moradores. Cada um vê a sua vez no dia certo e marca feito na própria linha. Errou? Desfazer.

COMPRAS
Lista do mercado compartilhada, carrinho com o total na hora, preço da última vez de cada produto e leitura do código de barras. No app, leia o QR da nota fiscal e o Homya guarda o que veio e quanto custou.

HOJE
O dia da casa numa tela: as contas que vencem, a sua vez nas tarefas e os compromissos de hoje e de amanhã.

O SEU LADO
Uma área só sua para as suas tarefas, listas e hábitos. O que é "Só eu" só você vê.

FUNCIONA SEM INTERNET
O que você muda aparece na hora e vai para o servidor quando a internet voltar.

AVISOS NA HORA CERTA
Lembretes de contas e tarefas, e o que a casa fez, com limite por dia e silêncio à noite. Você escolhe o que recebe.

CLARO OU ESCURO, NA SUA COR
Tema claro e escuro e quatro cores para a casa.

Seus dados são da sua casa: sem anúncios, e não vendemos nem compartilhamos nada para propaganda.
```

- **Parágrafo da IA** (a IA abre para todos na 1.0; entra depois de "HOJE"):

```
PEÇA EM UMA FRASE
Escreva "luz de 180 reais dia 10, dividida entre nós dois" e a Mya, a IA do Homya, monta a conta, a divisão e o lembrete. Você vê a proposta e só muda alguma coisa quando tocar em Aplicar. Todo mundo tem 5 pedidos por mês; no Plus, a casa tem 500.

HOMYA PLUS
Uma assinatura vale para a casa toda, até 6 moradores: o mês do Dinheiro completo, as análises, quem fez cada parte na Casa e 500 pedidos à Mya por mês. R$ 19,90 por mês ou R$ 179,90 por ano, com 7 dias grátis para experimentar.
```

## Privacidade (o questionário de cada loja)

O que o Homya guarda está em https://homya.app/privacidade (`public/privacidade.html`). Para os questionários:

| Dado | Coleta? | Para quê | Ligado à pessoa | Rastreio |
|---|---|---|---|---|
| E-mail, nome (apelido) | sim | funcionamento do app (cadastro) | sim | não |
| Foto de perfil | opcional | funcionamento do app | sim | não |
| Conteúdo da pessoa (tarefas, listas, anotações, mural, conversa com a IA) | sim | funcionamento do app | sim | não |
| Dados financeiros (contas, renda, gastos que a pessoa digita) | opcional | funcionamento do app | sim | não |
| Saúde e condicionamento (hábitos: sono, água, corrida, ciclo) | opcional | funcionamento do app | sim | não |
| Uso do app (abas e recursos, por nome) | sim | análise e melhoria | sim | não |
| Diagnóstico (erros, pelo Sentry) | sim | correção de problemas | não | não |
| Código do aparelho para avisos | sim, se ligar | avisos | sim | não |
| Compras (a assinatura do Plus) | sim | funcionamento do app | sim | não |

- Apple: nada é usado para rastrear (sem "App Tracking Transparency"); sem SDK de propaganda (o AdMob saiu do app).
- Google (Segurança dos dados): dados criptografados em trânsito: **sim**; a pessoa pode pedir para apagar: **sim**, no app
  (Seu perfil › Sua conta › Excluir cadastro) e pelo link acima; nada é compartilhado com terceiros (os serviços que processam em nosso nome não
  contam como compartilhamento: Supabase, Cloudflare, Expo, Sentry, Anthropic para a IA e RevenueCat para o Plus).
- **IA (regra 5.1.2 da Apple)**: quem usa a IA tem os dados enviados à Anthropic, que só processa para responder. A política diz isso, e a
  tela da IA tem de dizer o mesmo e pedir o ok da pessoa antes do primeiro pedido. Se a IA abrir para todos, a revisão confere isso.
- Câmera: só para o código de barras, o QR da nota e, se a pessoa quiser, a foto de perfil (os textos de permissão estão no `app.json`).

## Para a revisão da Apple e do Google

- **Conta de teste** (as duas lojas pedem para entrar): um cadastro só para a revisão, com e-mail e senha (sem verificação em duas etapas),
  numa casa de exemplo com dois moradores (contas divididas, uma paga com aviso, tarefas que se revezam, lista de compras e o mês no Dinheiro).
  Criar no banco de produção só com o ok do Gus ou do Marcel; o e-mail e a senha ficam só no campo da loja, nunca neste repositório.
- **Nota para a revisão** (App Review Information › Notes):
  `O Homya organiza a casa de quem mora junto: contas e quem paga cada uma, o orçamento do mês, tarefas que se revezam e a lista de compras. Use a conta de teste para ver uma casa com dados. Excluir o cadastro: aba Pessoal › Seu perfil › Sua conta › Excluir cadastro. O Homya Plus é uma assinatura da casa (R$ 19,90 por mês ou R$ 179,90 por ano, 7 dias grátis): quem assina libera o Plus para todos da mesma casa, até 6 moradores. Fica em Pessoal › Seu perfil › Homya Plus e no fim das abas Dinheiro, Casa, Compras e Pessoal. A IA do Homya envia o pedido à Anthropic só depois do ok da pessoa na janela Antes de começar.`
  Conferir o caminho do excluir cadastro no build final (as telas estão passando para a Homya Seda).
- **Homya Plus** (na 1.0): a venda no app é pela compra dentro do app (RevenueCat sobre o StoreKit e o Play Billing; passos no
  `LEIA-ME.md`, "Assinatura pelas lojas"). Produtos: mensal R$ 19,90 e anual R$ 179,90, os dois com 7 dias grátis, num grupo de
  assinatura só. Na Apple as assinaturas sobem junto com o primeiro build, cada uma com um print da tela do Plus. Antes do envio:
  publicar a função `revenuecat` no Supabase e ligar `flags.planos`.

## Imagens

- **Ícone**: 1024 × 1024 sem transparência (`assets/images/icon.png`); Google: 512 × 512 e a arte de destaque 1024 × 500.
- **Prints**: iPhone 6,9" (1320 × 2868) e Android (1080 × 1920 ou maior), de 3 a 8 cada, na Homya Seda (escuro, a cor verde), na ordem:
  Hoje, Dinheiro (o mês e quem paga), Casa (tarefas que se revezam), Compras, Pessoal. Tirar depois que a Seda chegar a todas as telas,
  com uma frase curta no alto de cada um, e só com o ok do Gus ou do Marcel.
- **Roteiro do envio**: [docs/product/lancamento-lojas.md](../docs/product/lancamento-lojas.md).
