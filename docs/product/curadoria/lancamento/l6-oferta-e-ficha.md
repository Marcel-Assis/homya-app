# L6 — oferta transparente e ficha candidata
F-003/F-007, IA-004/008/098/099: remover promessa universal de trial, aviso prévio e cancelamento web; preço real da loja sem desconto calculado sobre tabela fixa; indisponibilidade explícita; compra ambígua pede conferir/restaurar. Ficha sem promessa de ausência de SDK ou anúncios e sem Anotar no promocional. Não declarar conformidade: conferir flags, configuração AdMob, RevenueCat/webhook, Sentry, política, questionários, elegibilidade/preços sandbox e entitlements no servidor. Nenhuma alteração de preço, flag ou ativação de venda. IA-101 e G1 continuam pendentes.

## Revisão do candidato

O PR #262 retira do app as promessas de teste universal, aviso prévio e cancelamento pelo site. Em caso de confirmação ambígua, orienta conferir a assinatura e restaurar antes de repetir. A confirmação da loja pede que a pessoa aguarde a atualização do cadastro. O ajuste não resolve a confirmação pelo servidor (IA-101).

A ficha é um rascunho para revisão. A classificação etária, a declaração de rastreamento e o questionário de privacidade devem corresponder ao binário e ao tráfego do candidato. Antes da submissão, conferir a política publicada e versionada, incluindo a referência ao plano Max e as declarações sobre dados enviados a SDKs, e validar suporte, exclusão e conta de revisão.

A função RevenueCat está versionada. Conferir o estado implantado, o segredo e o webhook após autorização. No sandbox de ambas as lojas, conferir compra, cancelamento, falha ambígua, restauração, atualização de `user_plans` e oferta elegível ou inelegível. Conferir também o perfil de anúncios de cada build e a configuração de consentimento. G1, IA-101 e a ficha de privacidade continuam pendentes.
