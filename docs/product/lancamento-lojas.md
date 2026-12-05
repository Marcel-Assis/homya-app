# Lançamento nas lojas (versão 1.0)

Roteiro do primeiro envio à App Store e ao Google Play. Textos e questionários: [lojas/ficha.md](../../lojas/ficha.md).
Decisão: a 1.0 sai grátis, sem compras no app, com a IA só para testadores (DEC-M-028).

## Já pronto (04/12/2026)

- O app compila para iPhone, Android e web com o código da `main` (`npx expo export` das três plataformas) e o `expo-doctor` passa nas 20 verificações.
- Pacotes do Expo na versão que o SDK 58 pede; versão do app 1.0.0 (o número do build sobe sozinho no EAS, `appVersionSource: remote`).
- Sem SDK de propaganda; o Plus fica escondido com `flags.planos` desligado.
- Política (https://homya.app/privacidade), termos e excluir cadastro (https://homya.app/excluir-conta) no ar; a política já fala da IA.
- O link de convite abre o app no iPhone (`/.well-known/apple-app-site-association`).

## Depende do Gus ou do Marcel

1. **SHA-256 da chave de assinatura do app** (Play Console › Integridade do app › Assinatura do app). Com ele, a thread publica
   `/.well-known/assetlinks.json` e liga o `intentFilters` do Android, para o convite abrir o app no Android. Hoje esse endereço devolve o site.
2. **Login com Google no app instalado**: `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (e o cliente Android com o mesmo SHA-1) no ambiente `production`
   do EAS. Sem eles, o Google entra pelo navegador, o que funciona mas é pior.
3. **Conta de teste para a revisão** no banco de produção (só com ok): e-mail e senha, sem verificação em duas etapas, numa casa de exemplo com dois
   moradores, contas divididas, tarefas que se revezam e a lista de compras. O e-mail e a senha só no campo da loja.
4. **E-mail de suporte** para a ficha.
5. **Teste no aparelho** (TestFlight e Play interno, uns 20 minutos), abaixo.
6. **Ok nos prints** das lojas.

## Ordem até o envio

1. A Homya Seda chega a todas as telas (thread de design) e o lote atual da IA é mesclado.
2. Varredura de bugs no app nativo com as telas finais.
3. Build pelo GitHub (o Mac do Gus é antigo e não roda o `eas-cli`): Actions › **Build das lojas** › Run workflow
   (`.github/workflows/lojas.yml`, segredo `EXPO_TOKEN`). Com "enviar", o iPhone vai ao TestFlight e o Android ao teste interno.
   O **primeiro** envio do Android é manual: baixar o `.aab` no expo.dev e arrastar no Play Console › Teste interno (o Google não
   aceita envio automático na primeira vez). Sem keystore do Android no EAS, gerar no expo.dev › Credentials › Android.
4. Teste no aparelho:
   1. Entrar com Apple, Google e e-mail; esqueci a senha e definir a nova.
   2. Criar casa, convidar pelo link num segundo aparelho e entrar.
   3. Criar conta dividida, marcar como paga e ver o aviso chegar no outro aparelho.
   4. Concluir tarefa, desfazer; voltar do Android.
   5. Campos com o teclado aberto nas janelas.
   6. Letra do sistema no maior tamanho no Hoje, Dinheiro, Casa e Compras.
   7. Código de barras e QR da nota fiscal (#146).
   8. Widgets na tela inicial (#83).
   9. Modo avião: criar, editar e apagar; voltar a internet e conferir no outro aparelho.
   10. Excluir cadastro de uma conta descartável.
5. Prints das lojas (lojas/ficha.md › Imagens), com o ok do Gus.
6. Preencher as fichas, o questionário de privacidade e a classificação; enviar para revisão. O Google exige teste fechado
   antes da produção para conta pessoal criada depois de novembro de 2023: 12 testadores no teste fechado por 14 dias seguidos
   ([regra do Google](https://support.google.com/googleplay/android-developer/answer/14151465)). Conta de empresa não tem essa exigência.
   Se for o caso do Homya, o teste fechado começa já, em paralelo com o design, para não segurar o Android.

## Depois da 1.0

- Plus e cota da IA (preço com ok), assinaturas nas duas lojas, RevenueCat e a função `revenuecat` no Supabase.
- IA para todos: tela que diz que os pedidos vão para a Anthropic e pede o ok antes do primeiro uso (regra 5.1.2 da Apple).
- O app nativo não tem atualização pelo ar: toda correção depende de build e revisão novos.
