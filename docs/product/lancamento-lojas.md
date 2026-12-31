# Lançamento nas lojas (versão 1.0)

Roteiro do primeiro envio à App Store e ao Google Play. Textos e questionários: [lojas/ficha.md](../../lojas/ficha.md).
Decisão (DEC-M-028, mudada pelo Gus em 05/12/2026): a 1.0 sai com o Homya Plus e a IA depois da janela de consentimento. Um plano só, o da casa,
e o presente de 14 dias (DEC-M-064, DEC-M-253; resumo em [monetizacao.md](monetizacao.md)).

## Onde estamos (31/12/2026, conferido no Play Console e na App Store Connect)

- **Google Play**: a 2.0.0 (16) está publicada na loja desde 31/12, só no Brasil, com `plus_mes` e `plus_ano` ativos. A 2.0.1 (17) foi enviada à
  produção em 31/12 e está em análise. Publicação gerenciada desligada:
  versão enviada à produção e aprovada entra na loja sozinha.
- **App Store**: a 2.0.0 (27) está em revisão desde 31/12, com publicação automática. Os contratos e os formulários fiscais estão ativos.
- **Build 2.0.1** (Marcel, 31/12/2026, DEC-M-261): leva a janela do próprio Google para entrar, no Android e no iPhone. O Android passa pelo teste fechado e só
  vai à loja depois do teste do login; o iPhone só vai à revisão depois que a Apple responder a 2.0.0.
- **Build 2.0.2** (Marcel, 31/12/2026): a 2.0.1 sem a oferta dos 14 dias de Plus (PR 558). O Android vai ao teste fechado e à loja, no lugar da 2.0.1 se ela ainda estiver em
  análise; o iPhone pula a 2.0.1 e vai direto com esta, depois que a Apple responder a 2.0.0.
- **Ordem que falta**: login com Google na 2.0.2 no aparelho › compra de teste no Android ([testar-compras.md](testar-compras.md)) › resposta da Apple.

## Já pronto (04/12/2026)

- O app compila para iPhone, Android e web com o código da `main` (`npx expo export` das três plataformas) e o `expo-doctor` passa nas 20 verificações.
- Pacotes do Expo na versão que o SDK 58 pede; o número do build sobe sozinho no EAS (`appVersionSource: remote`).
- **Versão** (Marcel, 30/12/2026): cada build novo sobe o número do app (depois da 2.0.2, 2.0.3, 2.0.4…), igual nas duas lojas; na Apple, a versão da página tem de ser a mesma do build.
- Sem SDK de propaganda.
- Janela de consentimento da IA (Antes de começar) antes do primeiro pedido, com a chave IA do Homya em Seu perfil (regra 5.1.2(i) da Apple).
- Política (https://homya.app/privacidade), termos e excluir cadastro (https://homya.app/excluir-conta) no ar; a política já fala da IA.
- O link de convite abre o app no iPhone (`/.well-known/apple-app-site-association`) e no Android (`/.well-known/assetlinks.json`, build novo).

## Depende do Gus ou do Marcel

1. **Login com Google no Android** (feito em 31/12/2026): a Play trocou a chave em 07/12 e assina com três (a de antes, a clássica atual e a pós-quântica). O Google
   Cloud tem um cliente Android de `app.homya` para cada SHA-1, e o `/.well-known/assetlinks.json` tem as três SHA-256, para o convite abrir o app.
   Trocou a chave na Play? Atualize os dois. As impressões ficam em Play Console › Assinatura de apps.
2. **Login com Google no app instalado** (feito em 31/12/2026, vale do build 2.0.1 em diante): `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` e
   `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` no ambiente `production` do EAS, e os IDs da web e do iPhone no provedor Google do Supabase. Sem eles, o Google entra pelo
   navegador e mostra o endereço do Supabase, como na 2.0.0. Falta conferir no aparelho.
3. **Conta de teste para a revisão** no banco de produção (só com ok): e-mail e senha, sem verificação em duas etapas, numa casa de exemplo com dois
   moradores, contas divididas, tarefas que se revezam e a lista de compras. O e-mail e a senha só no campo da loja.
4. **E-mail de suporte** para a ficha.
5. **Venda do Plus** (passo a passo na thread): na Apple, o contrato de apps pagos (Business › Agreements), os dados de banco e impostos
   e o Small Business Program (15% em vez de 30%); no Google, o perfil de pagamentos; no RevenueCat, a conta, o app das duas lojas, os
   produtos mensal e anual, sem dias grátis, e os entitlements `plus` e `plus_casa`. As chaves públicas vão para `EXPO_PUBLIC_REVENUECAT_IOS` e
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
   6. Letra do sistema no maior tamanho no Hoje, Finanças, Casa e Compras.
   7. QR da nota fiscal.
   8. Widgets na tela inicial (#83).
   9. Modo avião: criar, editar e apagar; voltar a internet e conferir no outro aparelho.
   10. Excluir cadastro de uma conta descartável.
   11. IA: a janela Antes de começar no primeiro pedido; Agora não volta; desligar a chave nos Ajustes pede de novo.
   12. Plus: assinar com a conta de teste da loja (sandbox na Apple, testador de licença no Google), ver o Plus nos dois aparelhos da
       mesma casa, cancelar e restaurar a compra.
   13. As telas de 28/12: menu Casa · Compras · Hoje · Finanças · Mya; as abas sem título; a foto no alto abre Você; a Mya na aba dela e no campo
       abaixo do cartão principal.
   14. Avisos: chega o da conta paga e o da vez na tarefa; os botões do aviso funcionam com o app fechado.
   15. Nada de hábito, saúde, carro ou "Só eu" aparece em nenhuma tela, nem na busca nem no +.
5. Prints das lojas (lojas/ficha.md › Imagens), com o ok do Gus.
6. Preencher as fichas, o questionário de privacidade e a classificação; enviar para revisão. O Google exige teste fechado
   antes da produção para conta pessoal criada depois de novembro de 2023: 12 testadores no teste fechado por 14 dias seguidos
   ([regra do Google](https://support.google.com/googleplay/android-developer/answer/14151465)). Conta de empresa não tem essa exigência.
   Se for o caso do Homya, o teste fechado começa já, em paralelo com o design, para não segurar o Android.

## Depois da 1.0

- O app nativo não tem atualização pelo ar: toda correção depende de build e revisão novos.
- Crédito automático na Anthropic quando a receita do Plus chegar (hoje o teto geral pausa a IA em US$ 4 por mês para todos).
