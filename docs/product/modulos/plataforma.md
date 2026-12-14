# Plataformas (iOS, Android, web) (`plataforma`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: ios, android, web, pwa, iphone, aparelho, celular, navegador. Consulta rápida: `npm run context -- plataforma`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I16` | plataforma → habitos | proposta | autorização por tipo, origem, sem duplicar, revogável |
| `I42` | agenda → plataforma | existente | A função agenda do banco serve um link .ics com os compromissos da casa; a pessoa assina no calendário. |

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-010` | P1 | aberto | Pendente | Letra ampliada do sistema (Dynamic Type) não foi conferida e há alturas fixas |

## Oportunidades de evolução (39)

Estados: em análise 39. Nada aqui está aprovado só por estar listado. Arquivo: [plataforma.yaml](../../evolution/oportunidades/plataforma.yaml).

- `EVO-05AINTEGRA-010` [em análise] Pré-requisitos: checkout da base, dependências lockadas, inventário git ls-files (rotas, modais, componentes,…
- `EVO-05BUXDESIG-008` [em análise] Cada rota/janela do inventário anterior (67/93 provisórios): estado inicial, vazio com CTA, loading,…
- `EVO-CBENCHMARK-002` [em análise] S7
- `EVO-CCOVERAGE-003` [em análise] Compra e cancelamento reais do Plus (RevenueCat, App Store, Google Play)
- `EVO-CCOVERAGE-004` [em análise] Push no celular
- `EVO-CCOVERAGE-007` [em análise] R008
- `EVO-CFINALREPOR-001` [em análise] 24/11/2026 · app novo do Homya (`homya-app`), web em homya.app e builds das lojas. Documentos: `INVENTORY.md`…
- `EVO-CINVENTORY-003` [em análise] Widgets iOS e Android
- `EVO-CODEXHANDO-007` [em análise] Seguir PRE-LAUNCH G0–G9, ROADMAP R0–R8 e os 15 grupos FINDINGS. Para cada ID,…
- `EVO-COVERAGE-003` [em análise] 3. Evidência por método e estado: inspeção de código (arquivo/linhas), visual web (captura topo/fim),…
- `EVO-COVERAGE-004` [em análise] Registrar revisão de base e build; executar suíte e scripts reais do package.json; executar testes de…
- `EVO-CPRELAUNCH-004` [em análise] 2. Criar casa, convidar pelo link num segundo aparelho, entrar.
- … +27 (veja o arquivo)

## Decisões do proprietário (16)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-035` Gus, 02/11/2026: na web só o Android vibra), e a linha fica riscada 420 ms antes de chamar `aoConcluir` (`ANTES_DE_SAIR`); o `Anel` pula quando sobe (o do Seu dia, no Hoje, tem traço grosso, `largura={10}`, Gus 02/11); fechar o dia (main:CLAUDE.md#L121)
- `DEC-039` Gus, 02/11/2026: A rolagem vem antes do arrastar (Gus 02/11): gesto para o lado numa lista só começa com 16 px para o lado e desiste se o dedo subir ou descer 10 px antes (`activeOffsetX`, `failOffsetY`), e leva `touchAction: 'pan-y'` no próprio gesto, par… (main:CLAUDE.md#L135)
- `DEC-059` Gus, 01/11/2026: Instalar pela web (Gus, 01/11): no alto do Hoje, só no navegador do celular, "Instale o Homya" (no Android abre o Instalar app do Chrome num (main:LEIA-ME.md#L22)
- `DEC-M-003` Gus, 30/11/2026: IA do assistente do Homya 2.0 no MVP: Claude (API da Anthropic), com teto de US$ 15 por mês no total e corte automático ao atingir; gateway no servidor (Edge Function) com adaptador trocável; chave só como segredo do Supabase, nunca no app… (cartão de decisão na thread "Construir o MVP do Homya 2"; docs/evolution/homya-2/mvp.md (D-01))
- `DEC-M-005` Gus, 30/11/2026: Documentação Mestre do Homya 2.0 v0.4 é a especificação oficial (seção 20 prevalece; seção 0 congela o escopo do MVP). Finanças manuais ficam no MVP; Open Finance, WhatsApp e widgets são premium/pós-MVP com autorização própria; E2EE é dife… (docs/evolution/homya-2/especificacao.md (seções 0, 19 e 20))
- `DEC-M-015` Gus, 03/12/2026: Reabrir o homya.app e desenvolver o Homya 2 dentro do Homya 1, numa área que só abre para contas escolhidas (Gus e Marcel), usando o banco atual: as tabelas novas ficam num canto separado (prefixo h2_), os dados de hoje são os mesmos e não… (thread "Reabrir o homya.app e criar área do Homya 2" (projeto Homya))
- `DEC-M-016` Gus, 03/12/2026: O Claude conduz o projeto Homya inteiro: estratégia, especificação, documentação, desenvolvimento, testes e publicação, no lugar da divisão de 24/11 (Claude implementa, ChatGPT faz estratégia e revisão). Outras IAs entram só quando o Gus p… (thread "Reavaliar a documentação do Homya" (projeto Homya))
- `DEC-M-017` Gus, 03/12/2026: A área do Homya 2 tem visual próprio, só no modo escuro, premium e futurista, com tokens próprios e contraste AA conferido como os demais; o resto do app segue o tema Suave v5. Substitui o "sem tema próprio" da ADR 0005 (DEC-M-004). Layout… (docs/product/decisoes/0008-homya-2-conector.md)
- `DEC-M-018` Gus, 03/12/2026: O Homya 2 ganha um chat com a IA dentro do app, pago pelo Homya (nenhuma IA deixa usar a assinatura da pessoa em outro app): Claude Haiku 5.5 no dia a dia e Claude Sonnet 5.5 na revisão semanal do progresso. Mensagens curtas, teto de custo… (thread "Integrar chat com IA no Homya 2" (projeto Homya), cartão de decisão 03:31Z)
- `DEC-M-019` Gus, 04/12/2026: O Homya volta ao foco inicial: organizar a casa de quem mora junto (contas, tarefas, compras e o orçamento doméstico do mês, no lugar da planilha). A IA fica como o motor que cria e configura as coisas por frase, com os blocos do conector … (thread "Voltar o foco do Homya para a casa" (projeto Homya); docs/product/decisoes/0009-foco-na-casa.md)
- `DEC-M-020` Gus, 04/12/2026: A identidade visual nova do Homya é a Homya Seda: escuro por padrão, cartões de vidro desfocado sobre uma luz difusa quase preta que vaza "sem querer" pela borda de um cartão, cor só em status, categoria e morador, botão invertido (nunca v… (thread "Voltar o foco do Homya para a casa" (projeto Homya); design system Homya Seda (https://claude.ai/artifact/5KguJ1Af3G3fhkGKGbCmTd); prints em homya-casa-visual/v5 a v13)
- `DEC-M-021` Gus, 04/12/2026: Trabalhar em lotes grandes antes de mandar ao GitHub e rodar só os testes pertinentes ao que mudou: mexeu no Hoje, rodam os testes do Hoje; mexeu na agenda, os da agenda. O PR pronto deixa de rodar a regressão inteira a cada envio e usa a … (thread "Voltar o foco do Homya para a casa" (projeto Homya))
- `DEC-M-022` Gus, 04/12/2026: Padrão das telas na Seda, a partir do Dinheiro: o filtro do que a tela mostra (Pessoal, Casa, Tudo e os bolsos) são abas sublinhadas logo abaixo do título, não pílulas; não há fileira de atalhos, cada página abre pelo bloco que fala dela (… (thread "Levar o Homya Seda a todas as telas" (projeto Homya); prints em homya-casa-visual/v17-dinheiro-avisos-icones e v18-dinheiro-aplicado)
- `DEC-M-023` Gus, 04/12/2026: Limpar o app para o layout novo antes das lojas: saem as partes antigas do Hoje (Próxima, linha do tempo, pílulas, outro dia, O que mudou, Personalizar › Hoje), as moedas, Recompensas, Benefícios, o vídeo premiado e os anúncios (AdMob); a … (thread "Voltar o foco do Homya para a casa" (projeto Homya), "aprovo todos" aos 9 itens da limpeza)
- `DEC-M-024` Gus, 04/12/2026: O GitHub confere cada envio com só 2 workflows: Testes (o plano por impacto, agora com a documentação viva no mesmo job) e Banco (que só sobe o banco de teste quando o envio mexe no banco). Saem o workflow Documentação, que virou passos do… (thread "Voltar o foco do Homya para a casa" (projeto Homya), cartão "Enxugar os testes do GitHub de 4 para 2?", opção "Enxugar para 2")
- `DEC-M-192` Gus, 14/12/2026: O CI (Testes, Banco e Curadoria) roda uma vez por commit: ao abrir, ao enviar e ao reabrir o PR. Marcar como pronto ou voltar a rascunho não roda de novo, porque o resultado não depende disso e o check do commit continua valendo para o mer… (thread "Parar testes repetidos no CI" (projeto Homya): pergunta do Gus às 10:21Z ("por que roda varios testes do mesmo que ja passou?", print do PR #503) e "sim" às 10:22Z à proposta de não repetir o mesmo commit e abrir o PR já pronto)
