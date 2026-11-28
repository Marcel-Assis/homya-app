# Ficha do Homya nas lojas

Rascunho de textos para a App Store Connect e o Google Play Console (pt-BR). Antes de enviar, conferir SDKs, flags, tráfego, formulários de privacidade e assinatura no build candidato. O limite indicado de cada campo está entre parênteses. Confira os limites nos consoles antes de preencher. Mudou o app de um jeito que a pessoa percebe? Atualize aqui no mesmo PR.

## Os dois

- **Nome** (30): Homya: casa e rotina
- **Categoria**: Produtividade (principal) · Estilo de vida (secundária, só na Apple)
- **Classificação**: confirmar nos questionários da Apple e do Google com as capacidades do build candidato, incluindo compras, anúncios e conteúdo da casa.
- **Site**: https://homya.app · **Suporte**: https://homya.app (Ajuda › Fale com a gente; uma página de suporte com e-mail ainda falta)
- **Política de privacidade**: https://homya.app/privacidade.html
- **Excluir o cadastro (Google pede o link)**: https://homya.app/excluir-conta.html
- **E-mail de contato**: o do suporte do Homya (o Marcel define)

## App Store

- **Subtítulo** (30): Tarefas, compras e contas
- **Texto promocional** (170, muda sem nova versão):
  Organize tarefas, compras, contas e hábitos em um só lugar. Planeje sua rotina e compartilhe o dia a dia com quem mora com você.
- **Palavras-chave** (100, separadas por vírgula, sem espaço):
  tarefas,casa,compras,lista,mercado,contas,finanças,hábitos,rotina,família,divisão,faxina,agenda
- **Descrição** (4000): a mesma do Google Play, abaixo.

## Google Play

- **Título** (30): Homya: casa e rotina
- **Descrição curta** (80): Tarefas, lista de compras, contas e hábitos: você e a sua casa num app só.
- **Descrição completa** (4000):

```
O Homya organiza a sua vida e a da casa onde você mora. Primeiro o que é seu: o que você faz hoje, o que vence, o que falta comprar. Depois, para quem mora junto (até 6 pessoas), o que a casa toda combinou.

HOJE
Uma lista só com o que é seu para hoje: tarefas, contas que vencem, compromissos e os seus hábitos. Marque feito na própria linha. Errou? Desfazer.

COMPRAS
Lista do mercado em ordem de corredor, carrinho com o total na hora, verba da ida ou do mês, preço da última vez de cada produto e código de barras. Outras listas (farmácia, pet) ficam separadas. Leia o QR da nota fiscal e o Homya guarda o que veio e quanto custou.

DINHEIRO
Quanto falta pagar e quanto sobra no mês. Contas fixas, que variam e divididas entre a casa, gastos do dia a dia, carro e combustível, e o que você está guardando.

HÁBITOS
Água, sono, leitura, treino, corrida, humor, estudo e mais, com o alvo do dia, os anéis de progresso e o seu desempenho na semana e no mês.

A CASA
Tarefas que se revezam, mural, anotações da casa, filmes para ver e, se vocês quiserem, pontos da semana com um prêmio combinado. O que é "Só eu" só você vê.

FUNCIONA SEM INTERNET
O que você muda aparece na hora e vai para o servidor quando a internet voltar.

AVISOS NA HORA CERTA
Lembretes das tarefas e contas, e o que a casa fez, com limite por dia e silêncio à noite. Você escolhe o que recebe.

O que você registra como privado fica restrito ao seu cadastro. Consulte a política de privacidade para conhecer os serviços utilizados.
```

## Privacidade (o questionário de cada loja)

Consulte a [política de privacidade versionada](../public/privacidade.html). Este inventário serve para preparar a conferência. Classifique cada dado pelo build candidato, pela configuração efetiva dos SDKs e pelo tráfego antes de preencher os questionários.

| Dado | Coleta a conferir | Finalidade esperada | Vínculo a conferir |
|---|---|---|---|
| E-mail, nome (apelido) | sim | funcionamento do app (cadastro) | sim |
| Foto de perfil | opcional | funcionamento do app | sim |
| Conteúdo da pessoa (tarefas, listas, anotações, mural) | sim | funcionamento do app | sim |
| Dados financeiros (contas, renda, gastos que a pessoa digita) | opcional | funcionamento do app | sim |
| Saúde e condicionamento (hábitos: sono, água, corrida, ciclo) | opcional | funcionamento do app | sim |
| Uso do app (abas e recursos, por nome) | sim | análise e melhoria | sim |
| Diagnóstico (erros) | sim | correção de problemas | verificar |
| Código do aparelho para avisos | sim, se ligar | avisos | sim |

- Apple: o projeto inclui o SDK do AdMob. No build candidato, conferir coleta, rastreamento, configuração e eventual requisito de App Tracking Transparency antes de responder ao questionário.
- Google (Segurança dos dados): dados criptografados em trânsito: **sim**; a pessoa pode pedir para apagar: **sim**, no app
  (Seu perfil › Sua conta › Excluir cadastro) e pelo link acima; classificar os fluxos de Supabase, Cloudflare, Expo, AdMob, RevenueCat e Sentry conforme o build real e as regras da loja. Não declarar ausência de compartilhamento sem essa conferência.
- Câmera: só para o código de barras, o QR da nota e, se a pessoa quiser, a foto de perfil (os textos de permissão estão no `app.json`).

## Para a revisão da Apple e do Google

- **Conta de teste** (as duas lojas pedem para entrar): crie no banco de produção um cadastro só para a revisão, com uma casa de
  exemplo (tarefas, lista, uma conta e um hábito), e ponha o e-mail e a senha só no campo da loja, nunca neste repositório.
- **Nota para a revisão** (App Review Information › Notes):
  `O Homya organiza tarefas, compras, contas e hábitos de uma pessoa e da casa onde ela mora. Use a conta de teste para ver uma casa com dados. Excluir o cadastro: aba Seu perfil › Sua conta › Excluir cadastro.`
  Antes de enviar, completar a nota com as condições de compra e anúncios do build candidato, conforme as flags e os ensaios.
- **Homya Plus**: enquanto `flags.planos` estiver desligado, não aparecem. A venda no app é pela compra dentro do app
  (RevenueCat sobre o StoreKit e o Play Billing; passos no `LEIA-ME.md`, "Assinatura pelas lojas"). Ao ligar, a nota para a
  revisão inclui: `O Homya Plus é uma assinatura pela compra dentro do app (mensal ou anual), com ofertas condicionadas à elegibilidade da loja; é de cada pessoa e vale em todas as casas dela (até 3); Seu perfil › Homya Plus.`
  e na Apple as duas assinaturas sobem com um print da tela dos planos.

## Imagens

- **Ícone**: 1024 × 1024 sem transparência (`assets/images/icon.png`); Google: 512 × 512 e a arte de destaque 1024 × 500.
- **Prints**: iPhone 6,9" (1320 × 2868) e Android (1080 × 1920 ou maior), de 3 a 8 cada, claro, na ordem: Hoje com o Anotar,
  Compras, Dinheiro, Pessoal (hábitos), a Casa. Tirar quando as telas das fases 3 a 5 forem aprovadas.
