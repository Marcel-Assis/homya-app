# Homya Plus, planos e anúncios (`plus`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: plus, assinatura, assinar, plano, planos, grátis, limite, premium, anúncio, anúncios, admob, vídeo premiado, revenuecat, trial, teste grátis, restaurar compra. Consulta rápida: `npm run context -- plus`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Anúncios do Grátis** (Gus 01/11): um anúncio nativo de uma linha e altura fixa no alto de toda seção e página, logo abaixo do título
  (`AnuncioDaTela` na `Tela`); nunca em janela, no Criar, nos ajustes do Seu perfil, no Plus nem no Mercado (`lugarDaRota`). Só no
  celular, no Grátis, com `flags.anuncios`, para responsável e depois de 7 dias (`mostraAnuncio`). O SDK do AdMob ainda não entrou
  (`SDK_DE_ANUNCIOS`): até lá nada aparece. O validador de anúncio nativo do Google (a janelinha sobre o anúncio de teste) fica desligado
  (`GADNativeAdValidatorEnabled: false` no `infoPlist`; Gus 01/11). Nunca dar pontos por anúncio.
- **Vídeo premiado** (Gus 01/11): a surpresa do dia (Seu perfil › Bordas) enche com o uso só no Plus; no Grátis, só com vídeos
  (`VIDEOS_DA_SURPRESA`, uma surpresa por dia). A surpresa da casa (Editar casa › Borda) enche com um vídeo por morador por dia e dá
  as bordas de `MOLDURAS_DO_VIDEO`, que só saem ali; liga, pódio e harmonia continuam só pelo jogo. No Plus o mesmo toque vale sem
  vídeo; web e dependente não têm vídeo (`modoDoPremio`, `regras/premios.ts`). Vídeo nunca dá pontos.
- **Acompanhamento e Plus** (Gus 25/10): tudo o que se faz é livre. Gráfico, média,
  evolução, comparação e o histórico mais antigo ficam atrás de `useTravas().graficos`, no lugar, nunca escondidos: o gráfico ou a seção de verdade dentro de `PreviaPlus`, borrada com o convite por cima (Gus 25/10); `LinhaPlus` só para os meses de antes (`histDesde`, `FRASE_HISTORICO`). No Grátis, o progresso do dia e da semana é livre, o histórico é o mês atual e há limite de 30 tarefas por fazer e 60 gastos por mês (`cheio`, `fraseDoLimite`). O que se repete é o empurrão para o Plus (Gus 02/11): no Grátis, até 3 contas e 3 tarefas se repetem, 3 hábitos e 1 lista além da do mercado (`PLAN_LIMITS`); passado o limite, a conta e a tarefa nova entram de uma vez (nunca ficam de fora: `deUmaVez` no Anotar), tocar em repetir abre o Plus, e o que já se repete continua.
- **Plus na web**: escondido e liberado (`planoNoAparelho`). As páginas do Plus ficam dentro de `SoComPlanos` (sem os planos, voltam para o
  Seu perfil); na busca, `parte: 'plus'`; na Ajuda, o que fala das moedas sai (`doPlus`).
<!-- /manual -->

## Funcionalidades (4)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `plus` | Homya Plus (assinatura) | Seu perfil › Homya Plus (/eu/plus) | escondida | celular com flags.planos; web: Plus para todos |
| · `plus.anuncios` | Anúncios do Grátis | — | desligada | celular |
| · `plus.limites` | Limites do Grátis e travas do Plus | — | implementada | todos |
| · `plus.video` | Vídeo premiado (surpresa) | — | desligada | celular |

### O que cada uma faz

- **Homya Plus (assinatura)** (`plus`): Planos Grátis e Plus pelas lojas (RevenueCat); na web escondido e liberado para todos. _Também: assinatura, premium, plano pago, revenuecat._
- **Anúncios do Grátis** (`plus.anuncios`): Um anúncio nativo no alto de seção e página; só no celular, no Grátis, com flags.anuncios, para responsável e depois de 7 dias; SDK ainda não entrou.
- **Limites do Grátis e travas do Plus** (`plus.limites`): 30 tarefas por fazer, 60 gastos por mês, 3 contas e 3 tarefas que se repetem, 3 hábitos, 1 lista extra; gráficos borrados com convite.

### Regras

Estado das regras das 4 funcionalidades: 4 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Na web, o Plus fica escondido e liberado para todos (sem compra pelo navegador). (`plus`; evidência: `src/dados/regras/planos.ts#planoNoAparelho`)
- "Restaurar compras" traz de volta a assinatura feita com a mesma conta da loja. (`plus`; evidência: `src/dados/loja.ts#lojaRestaurar`)
- O botão usa o preço do pacote da loja. Sem pacote disponível, a oferta fica indisponível. A loja informa as condições e a elegibilidade do teste. (`plus`; evidência: `src/components/eu/Planos.tsx#Planos`)
- Anúncio só no Grátis, com a chave do admin, só no celular, nunca para dependente nem nos 7 primeiros dias. (`plus.anuncios`; evidência: `src/dados/regras/anuncios.ts#mostraAnuncio`)
- Nunca nas páginas de ajuste, do Plus, no Criar nem no Mercado; um por tela, no alto. (`plus.anuncios`; evidência: `src/dados/regras/anuncios.ts#lugarDaRota`)
- Grátis, por pessoa - 30 tarefas por fazer, 60 gastos por mês, 3 contas e 3 tarefas que se repetem, 3 hábitos ativos, 1 lista além da do mercado e nenhum bolso extra; o Plus não tem limite. (`plus.limites`; evidência: `src/dados/regras/planos.ts#PLAN_LIMITS`)
- O que passa do limite não se perde - a conta e a tarefa entram só no mês ou uma vez; a frase da janela diz isso. (`plus.limites`; evidência: `src/dados/regras/planos.ts#fraseDoLimite`)
- Gráficos e análises ficam trancados no Grátis com os planos ligados, e o histórico começa alguns meses atrás. (`plus.limites`; evidência: `src/components/eu/Plus.tsx#useTravas`)
- No Grátis, a surpresa do dia abre com 3 vídeos; uma por dia; no Plus, a barra enche com o uso do app. O vídeo nunca dá pontos. (`plus.video`; evidência: `src/dados/regras/premios.ts#fraseDaSurpresaDoVideo`)
- O vídeo só conta se a pessoa viu até o fim; anúncio sem personalização. (`plus.video`; evidência: `src/dados/admob.ts#useVideoPremiado`)

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I28` | plus → transversal | existente | PLAN_LIMITS e useTravas no app; a assinatura vem do RevenueCat (user_plans). |
| `I32` | gamificacao → plus | existente | As moedas são contadas de madrugada no banco (coin_award, cron homya-moedas) e trocadas por coin_redeem; desligadas por MOEDAS_LIGADAS até a decisão de lançar. |

## Código (15 arquivos, 1061 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/eu/Planos.tsx` | 192 | Homya Plus (janela ou página): | JanelaPlanos, Planos |
| `src/components/Anuncio.tsx` | 135 | O anúncio do Grátis (Gus, 01/11): | ALTURA_DO_ANUNCIO, AnuncioDaTela, Anuncio |
| `src/dados/regras/planos.ts` | 125 | Planos: | PLAN_NAME, PLAN_MONEY, PLAN_PITCH, PLAN_TRIAL, PLAN_HIST_MESES, FRASE_HISTORICO, PLAN_LIMITS, fraseDoLimite, PLAN_PLUS, PLAN_GRATIS, PLAN_SEM_ANUNCIOS, PLAN_CO… |
| `src/components/eu/Plus.tsx` | 122 | As travas do Homya Plus (chartsLocked, planHistOk e planFull do PWA): | FRASE_HABITOS, SoComPlanos, useTravas, useJanelaPlanos, SetaMesAnterior, LinhaPlus, VazioPlus, PreviaPlus |
| `src/dados/loja.ts` | 95 | A compra dentro do app (RevenueCat, sobre o StoreKit e o Play Billing). | lojaDisponivel, lojaEntrar, lojaPacotes, lojaComprar, lojaRestaurar, lojaGerenciar |
| `src/components/AnuncioNativo.tsx` | 83 | O anúncio nativo de verdade (react-native-google-mobile-ads), na mesma linha de 64 px do exemplo (Anuncio.tsx… | AnuncioNativo |
| `src/dados/admob.ts` | 65 | O AdMob no celular (react-native-google-mobile-ads): | comecarAdmob, blocoDoTopo, useVideoPremiado |
| `src/dados/anuncios.ts` | 47 | Os anúncios do Grátis (Gus, 01/11): | SDK_DE_ANUNCIOS, useAnuncios |
| `src/dados/regras/anuncios.ts` | 46 | Anúncios no plano Grátis (Gus, 01/11), sem tela e sem rede. | DIAS_SEM_ANUNCIO, HORAS_DO_VIDEO, mostraAnuncio, PALAVRAS_DO_LUGAR, lugarDaRota, ADMINS_DE_TESTE, ehAdminDeTeste, BLOCO_DO_TOPO, BLOCO_PREMIADO |
| `src/dados/regras/assinaturas.ts` | 44 | Assinaturas achadas nos gastos (como o Rocket Money e o Mobills): | assinaturasNosGastos |
| `src/dados/regras/loja.ts` | 33 | A assinatura pelas lojas, sem tela: | PACOTE, PACOTE_RC, pacoteDe, temTeste, precoDaLoja, nivelDaLoja |
| `src/app/(abas)/eu/plus.tsx` | 31 | Seu perfil › Homya Plus: | Pagina |
| `src/dados/loja.web.ts` | 26 | Na web não há loja (o Plus fica liberado para todos, planoNoAparelho): | lojaDisponivel, lojaEntrar, lojaPacotes, lojaComprar, lojaRestaurar, lojaGerenciar |
| `src/components/AnuncioNativo.web.tsx` | 9 | na web não há AdMob: | AnuncioNativo |
| `src/dados/admob.web.ts` | 8 | na web não há AdMob (admob.ts é o do celular) | comecarAdmob, blocoDoTopo, useVideoPremiado |

## Testes

`__tests__/assinaturas.test.ts`, `__tests__/liga-e-anuncios.test.ts`, `__tests__/loja.test.ts`, `__tests__/perfil.test.ts`, `__tests__/remedios.test.ts`, `__tests__/uso.test.ts`. Rodar: `npx jest __tests__/assinaturas.test.ts __tests__/liga-e-anuncios.test.ts __tests__/loja.test.ts __tests__/perfil.test.ts __tests__/remedios.test.ts __tests__/uso.test.ts`.

## Problemas conhecidos (13, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-003` | P0 | aberto | Ficha candidata revisada · P0 condicional | IA-003 — P0 condicional — Confirmada inconsistência documental; F-003 — lojas/ficha.md anuncia ausência de SDK e Anotar, embora app.json e src/dados/anuncios.t… |
| `IA-098` | P0 | aberto | Promessa removida no candidato #262 · P0 condicional | IA-098 — P0 se assinatura ativa; extensão IA-004 — regras/loja.ts 25–26 verifica existência de oferta introdutória, não elegibilidade do usuário nem duração; P… |
| `F-004` | P1 | aberto | Confirmado na configuração · Android | Android com o ID de exemplo do AdMob na configuração |
| `F-007` | P1 | aberto | Texto corrigido no candidato #262 | Textos do Plus prometem o que o app não faz (aviso 2 dias antes; cancelar no site) |
| `F-008` | P1 | aberto | Confirmado no plano efetivo · decisão de produto | Na web todo mundo é Plus de graça; precisa de decisão para o lançamento |
| `IA-004` | P1 | aberto | Texto corrigido no candidato #262 | IA-004 — P1 — Confirmado texto; F-007 — src/dados/regras/planos.ts promete aviso 2 dias antes, cancelamento web, trial universal; validar elegibilidade real de… |
| `IA-007` | P1 | aberto | Limitado ao código · P1 | IA-007 — P1 (P0 se não conforme) — Novo: privacidade dos SDKs / publicidade — src/components/AnuncioNativo.tsx usa requestNonPersonalizedAdsOnly e keywords; re… |
| `IA-008` | P1 | aberto | Texto corrigido no candidato #262 | IA-008 — P1 — Novo: mensagem de compra pode ser falsa em erro ambíguo — src/dados/loja.ts captura erro não cancelado com 'Nada foi cobrado'; falha de rede após… |
| `IA-099` | P1 | aberto | Combinação de preços removida no candidato #262 | IA-099 — P1 — Planos.tsx 97,114–122 usa priceString da loja no total mas PLAN_MONEY fixo no equivalente anual e desconto; pode misturar preços e moeda. Calcula… |
| `IA-100` | P1 | aberto | Confirmado no consumidor · P1 condicional | IA-100 — P1 se recurso ativo — Plus.tsx 116 onPress={() => {}} no CTA de vídeo; existe hook useVideoPremiado em admob.ts, não conectado nesse componente. Ocult… |
| `IA-101` | P1 | aberto | Feedback mais preciso no candidato #262 · P1 pendente | IA-101 — P1 investigação — Planos.tsx 50–57 e 68–79 reconsulta perfil imediatamente e 4s depois, fecha e diz Plus ativo baseado no entitlement SDK, enquanto pl… |
| `IA-106` | P2 | aberto | Confirmado no plano efetivo · decisão de produto | IA-106 — P2 hipótese comercial — planos.ts 16–19,24–32,48–63 trava meses anteriores e limita 3 hábitos, 3 recorrências, 60 gastos. planoNoAparelho 122–124 web … |
| `F-038` | P3 | aberto | Confirmado estático | Comentário de `anuncios.ts` diz que o SDK não entrou (entrou) |

## Oportunidades de evolução (21)

Estados: em análise 20, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [plus.yaml](../../evolution/oportunidades/plus.yaml).

- `EVO-04BGAMIFIC-002` [em análise] - Apple https://developer.apple.com/app-store/review/guidelines/ : 3.1.1 odds de itens virtuais aleatórios…
- `EVO-05BUXDESIG-015` [em análise] Lote 5C: retenção, onboarding, posicionamento, comportamento, métricas e monetização (Plus, paywalls, preço,…
- `EVO-CDESIGNSYST-003` [em análise] 1. Acrescentar a `Barra` um `sentido` (meta ou limite) e um teste de cor (F-005).
- `EVO-CFINALREPOR-002` [em análise] 4. Mostrar no Grátis o valor do mês antes de pedir o Plus (Análises do mês abertas).
- `EVO-CUSERJOURNE-005` [em análise] Grátis
- `EVO-F-004` [em análise; P1] Resolver F-004: Android com o ID de exemplo do AdMob na configuração
- `EVO-F-007` [em análise; P1] Resolver F-007: Textos do Plus prometem o que o app não faz (aviso 2 dias antes; cancelar no site)
- `EVO-F-008` [em análise; P1] Resolver F-008: Na web todo mundo é Plus de graça; precisa de decisão para o lançamento
- `EVO-F-038` [em análise; P3] Resolver F-038: Comentário de `anuncios.ts` diz que o SDK não entrou (entrou)
- `EVO-IA-003` [em análise; P0] Resolver IA-003: lojas/ficha.md anuncia ausência de SDK e Anotar, embora app.json e src/dados/anuncios.ts incluam AdMob e…
- `EVO-IA-004` [em análise; P1] Resolver IA-004: src/dados/regras/planos.ts promete aviso 2 dias antes, cancelamento web, trial universal; validar elegibilidade real de…
- `EVO-IA-007` [em análise; P1] Resolver IA-007: src/components/AnuncioNativo.tsx usa requestNonPersonalizedAdsOnly e keywords; regras/anuncios.ts inclui…
- … +9 (veja o arquivo)

## Decisões do proprietário (3)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-017` Gus, 01/11/2026: Anúncios do Grátis (Gus 01/11): um anúncio nativo de uma linha e altura fixa no alto de toda seção e página, logo abaixo do título (main:CLAUDE.md#L70)
- `DEC-021` Gus, 01/11/2026: Vídeo premiado (Gus 01/11): a surpresa do dia (Seu perfil › Bordas) enche com o uso só no Plus; no Grátis, só com vídeos (main:CLAUDE.md#L83)
- `DEC-055` Gus, 25/10/2026: Acompanhamento e Plus (Gus 25/10): tudo o que se faz é livre. (main:CLAUDE.md#L170)
