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

## Oportunidades de evolução (15)

Estados: em análise 15. Nada aqui está aprovado só por estar listado. Arquivo: [plataforma.yaml](../../evolution/oportunidades/plataforma.yaml).

- `EVO-CCOVERAGE-003` [em análise] Compra e cancelamento reais do Plus (RevenueCat, App Store, Google Play)
- `EVO-CINVENTORY-003` [em análise] Widgets iOS e Android
- `EVO-CODEXHANDO-007` [em análise] Seguir PRE-LAUNCH G0–G9, ROADMAP R0–R8 e os 15 grupos FINDINGS. Para cada ID,…
- `EVO-COVERAGE-003` [em análise] 3. Evidência por método e estado: inspeção de código (arquivo/linhas), visual web (captura topo/fim),…
- `EVO-COVERAGE-004` [em análise] Registrar revisão de base e build; executar suíte e scripts reais do package.json; executar testes de…
- `EVO-CPRELAUNCH-005` [em análise] 6. VoiceOver e TalkBack: concluir uma tarefa e adicionar um item.
- `EVO-CPRELAUNCH-006` [em análise] 11. Modo avião: criar, editar, excluir e desfazer; voltar a internet e conferir no outro aparelho.
- `EVO-F-010` [em análise; P1] Resolver F-010: Letra ampliada do sistema (Dynamic Type) não foi conferida e há alturas fixas
- `EVO-FINALREPOR-016` [em análise] 6. Visual: não atribuir notas 1–5 sem rubrica/testes; cinco contrastes de tokens não provam conformidade nem…
- `EVO-FINALREPOR-018` [em análise] 67 rotas/93 janelas de fonte secundária, 53/67 e 37/93 com status web completo segundo Claude, 14+53…
- `EVO-FINDINGS-002` [em análise] - F-012/F-023/F-039 não foram refutados: elevar verificação antes de liberar. F-004 Android posterior,…
- `EVO-MASTERSPEC-002` [em análise] 2. Por elemento, registrar caminho, arquivo/commit, estado, método (código / visual web / interação web / iOS…
- … +3 (veja o arquivo)

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-059` Gus, 01/11/2026: Instalar pela web (Gus, 01/11): no alto do Hoje, só no navegador do celular, "Instale o Homya" (no Android abre o Instalar app do Chrome num (main:LEIA-ME.md#L22)
