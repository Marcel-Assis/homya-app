# Lançamento nas lojas (versão 1.0)

Roteiro do primeiro envio à App Store e ao Google Play. Textos e questionários: [lojas/ficha.md](../../lojas/ficha.md).
Decisão (DEC-M-028, mudada pelo Gus em 05/12/2026): a 1.0 sai com o Homya Plus e a IA depois da janela de consentimento. Os planos e cotas
vigentes são os da DEC-M-052 (Plus Casa e Plus Só Eu, presente de 14 dias no lugar do teste de 7 dias; resumo em [monetizacao.md](monetizacao.md)).
Os valores antigos que ainda aparecem abaixo e em [lojas/ficha.md](../../lojas/ficha.md) (R$ 19,90, 500 pedidos, 7 dias, 5 pedidos no Grátis) precisam
ser trocados antes do envio: [estrategia.md](estrategia.md) (EST-01, decisão D-03).

## Já pronto (04/12/2026)

- O app compila para iPhone, Android e web com o código da `main` (`npx expo export` das três plataformas) e o `expo-doctor` passa nas 20 verificações.
- Pacotes do Expo na versão que o SDK 58 pede; versão do app 1.0.0 (o número do build sobe sozinho no EAS, `appVersionSource: remote`).
- Sem SDK de propaganda.
- Janela de consentimento da IA (Antes de começar) antes do primeiro pedido, com a chave IA do Homya em Seu perfil (regra 5.1.2(i) da Apple).
- Política (https://homya.app/privacidade), termos e excluir cadastro (https://homya.app/excluir-conta) no ar; a política já fala da IA.
- O link de convite abre o app no iPhone (`/.well-known/apple-app-site-association`) e no Android (`/.well-known/assetlinks.json`, build novo).

## Depende do Gus ou do Marcel

1. **Login com Google no Android**: o cliente OAuth Android no Google Cloud precisa da SHA-1 da chave de assinatura da Play
   (8C:18:BD:5F:AF:B0:9C:C5:B6:5D:FF:79:E2:2A:58:42:C1:4F:BA:09, Gus 07/12/2026). A SHA-256 já está em `/.well-known/assetlinks.json`
   e o `intentFilters` do Android está ligado: o convite abre o app no Android a partir do build seguinte.
2. **Login com Google no app instalado**: `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (e o cliente Android com o mesmo SHA-1) no ambiente `production`
   do EAS. Sem eles, o Google entra pelo navegador, o que funciona mas é pior.
3. **Conta de teste para a revisão** no banco de produção (só com ok): e-mail e senha, sem verificação em duas etapas, numa casa de exemplo com dois
   moradores, contas divididas, tarefas que se revezam e a lista de compras. O e-mail e a senha só no campo da loja.
4. **E-mail de suporte** para a ficha.
5. **Venda do Plus** (passo a passo na thread): na Apple, o contrato de apps pagos (Business › Agreements), os dados de banco e impostos
   e o Small Business Program (15% em vez de 30%); no Google, o perfil de pagamentos; no RevenueCat, a conta, o app das duas lojas, os
   produtos mensal e anual com 7 dias grátis e o entitlement `plus`. As chaves públicas vão para `EXPO_PUBLIC_REVENUECAT_IOS` e
   `EXPO_PUBLIC_REVENUECAT_ANDROID` no ambiente `production` do EAS; o segredo do webhook e a chave secreta, para os segredos da função
   `revenuecat` no Supabase (nunca no chat nem no repositório).
6. **Teste no aparelho** (TestFlight e teste fechado da Play, uns 20 minutos), abaixo.
7. **Ok nos prints** das lojas.

## Ordem até o envio

1. A Homya Seda chega a todas as telas (thread de design), o Plus na Seda é mesclado (PR #373) e o `homya-mcp` é publicado com 500 pedidos
   para o Plus. Antes do build: publicar a função `revenuecat` e ligar `flags.planos` (com ok).
2. Varredura de bugs no app nativo com as telas finais.
3. Build pelo GitHub (o Mac do Gus é antigo e não roda o `eas-cli`): Actions › **Build das lojas** › Run workflow
   (`.github/workflows/lojas.yml`, segredo `EXPO_TOKEN`). Com "enviar", o iPhone vai ao TestFlight e o Android ao **teste fechado**
   da Play (faixa própria "Homya Teste Fechado", o nome dela na Play, com `releaseStatus: completed` no `eas.json`; faixa criada à parte não é a `alpha`: vai aos testadores depois da revisão do Google, sem passo manual).
   O envio do Android precisa da chave JSON de uma conta de serviço do Google guardada no expo.dev › Credentials › Android ›
   `app.homya` › Service credentials (nunca no repositório), com essa conta convidada no Play Console › Usuários e permissões com
   acesso ao app para lançar em faixas de teste. Sem a chave, o build sai, mas o envio falha ("cannot be set up in --non-interactive").
   Se só o envio falhar, rode de novo com "Só enviar o último build pronto" (eas submit --latest), sem gastar outro build.
   O **primeiro** envio do Android foi manual (o Google não aceita envio automático na primeira vez): já feito em 07/12/2026.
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
   11. IA: a janela Antes de começar no primeiro pedido; Agora não volta; desligar a chave em Seu perfil pede de novo.
   12. Plus: assinar com a conta de teste da loja (sandbox na Apple, testador de licença no Google), ver o Plus nos dois aparelhos da
       mesma casa, cancelar e restaurar a compra.
5. Prints das lojas (lojas/ficha.md › Imagens), com o ok do Gus.
6. Preencher as fichas, o questionário de privacidade e a classificação; enviar para revisão. O Google exige teste fechado
   antes da produção para conta pessoal criada depois de novembro de 2023: 12 testadores no teste fechado por 14 dias seguidos
   ([regra do Google](https://support.google.com/googleplay/android-developer/answer/14151465)). Conta de empresa não tem essa exigência.
   Se for o caso do Homya, o teste fechado começa já, em paralelo com o design, para não segurar o Android.

## Depois da 1.0

- O app nativo não tem atualização pelo ar: toda correção depende de build e revisão novos.
- Crédito automático na Anthropic quando a receita do Plus chegar (hoje o teto geral pausa a IA em US$ 4 por mês para todos).
