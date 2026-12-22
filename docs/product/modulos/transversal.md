# Transversal (vários módulos) (`transversal`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: arquitetura, integração, sync, dados, acoplamento, monólito. Consulta rápida: `npm run context -- transversal`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Integrações (11)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I24` | habitos → transversal | proposta | métricas separadas, sem porcentagem arbitrária |
| `I26` | personalizacao → transversal | existente | Blocos e atalhos ligados por pessoa (set_tela, telaDe, ligadoNa) e as partes desligadas em O que você usa (perfil.ocultos). |
| `I27` | casa → transversal | existente | PERMISSOES por morador (dependente) no app e my_perm nas regras de linha (RLS) do banco. |
| `I28` | plus → transversal | existente | PLAN_LIMITS e useTravas no app, no celular e no site (pelo login, DEC-M-090); a assinatura vem do RevenueCat (user_plans), e cada aviso da loja fica em store_events. |
| `I29` | sync → transversal | existente | gravarLinha e chamarFuncao (fila.ts) mudam a tela na hora, guardam no aparelho e enviam em ordem; RPC_TABELAS diz o que reler. |
| `I30` | notificacoes → transversal | existente | Os avisos saem do banco (crons casa-lembretes-5min, homya-avisos-1min e os resumos) pela função push; o app registra o aparelho (avisosNoAparelho) e as preferências (usePrefsAvisos). |
| `I31` | perfil → transversal | existente | Baixar meus dados (meusDados) no Seu perfil; a importação do PWA foi pela função importar-pwa. |
| `I33` | busca → transversal | existente | O texto é separado e classificado (adivinhar) em compra, conta, gasto, compromisso, abastecimento, tarefa ou anotação, e cada parte grava no módulo dela, com Desfazer. |
| `I34` | hoje → transversal | existente | montarHoje e linhaDoHoje juntam tarefas, contas, hábitos, refeições, remédios, compromissos, carro, filmes, etapas de projeto e a rotina numa linha do tempo; só o que é seu (forMe). |
| `I37` | rotina → transversal | existente | Um bloco da rotina pode mostrar tarefas, hábito, refeições ou estudo (conteudoDaLiga). |
| `I38` | widgets → transversal | existente | Uma foto pelas mesmas regras da aba (fotoHoje com a agenda e o Amanhã, fotoCompras com a previsão do mercado, fotoDinheiro com a vista da casa, quem paga, quem pagou e o acerto de quemDeve) vai para … |

## Oportunidades de evolução (16)

Estados: em análise 15, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [transversal.yaml](../../evolution/oportunidades/transversal.yaml).

- `EVO-02ATAREFAS-019` [em análise] Desativar módulo
- `EVO-05AINTEGRA-005` [em análise] - Entidade de domínio: ID, owner_id, household_id/escopo, versão, criado/modificado, estado.…
- `EVO-05AINTEGRA-007` [em análise] - Ledger financeiro e recompensas: origem única, valor em centavos/moeda, status previsto/real/estornado;…
- `EVO-CDESIGNSYST-004` [em análise] 2. Trocar `mb-5` e parentes por `mb-4` ou `mb-6` conforme a régua, com uma regra do lint que avise `-5`,…
- `EVO-CODEXHANDO-001` [em análise] Validar, refutar e completar lacunas da auditoria, sem recomeçar pesquisa ou alterar código de produção. Use…
- `EVO-CREADME-002` [em análise] `FINDINGS.md`
- `EVO-CREADME-003` [em análise] `PROPOSTAS.md`
- `EVO-FINALREPOR-009` [em análise] P-08 personalização
- `EVO-INT-I23` [em análise] Integração I23: Abandono → meta financeira
- `EVO-INT-I24` [em análise] Integração I24: Metas → módulos diversos
- `EVO-INT-I26` [em análise] Integração I26: Personalização → projeções
- `EVO-INT-I27` [em análise] Integração I27: Permissões → todos módulos
- … +4 (veja o arquivo)

## Decisões do proprietário (7)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-018` Gus, 01/11/2026: (`GADNativeAdValidatorEnabled: false` no `infoPlist`; Gus 01/11). (main:CLAUDE.md#L74)
- `DEC-030` Gus, 31/10/2026: Excluir o que tem coisas ligadas (Gus, 31/10): sem nada ligado, exclui direto, com Desfazer. (main:CLAUDE.md#L112)
- `DEC-033` Gus, 22/10/2026: Movimento (Gus 22/10): sutil, de 150 a 320 ms, e só quando diz algo (deu certo, abriu, mudou de valor); nunca segura o toque. (main:CLAUDE.md#L116)
- `DEC-067` Gus, 25/10/2026: É por pessoa (Gus, 25/10): vale só para quem assinou, (main:LEIA-ME.md#L236)
- `DEC-072` Gus, 13/11/2026: Metas saiu do app (Gus, 13/11): em duas semanas ninguém tinha criado uma meta. (main:LEIA-ME.md#L474)
- `DEC-M-162` Gus, 13/12/2026: A mesma coisa com o mesmo nome e a mesma medida: Para onde foi; Sua renda (da casa: Renda da casa); Gastos; Contas a pagar; recado (não comunicado); semana passada; a 1ª aba de todo hábito é Registrar; "Ana fez: Lavar o box"; o nome do mer… (thread "Revisar a UX do app por heurísticas" (projeto Homya): print 7 em project-files/pente-fino-ux, aprovado pelo Gus às 11:47Z ("ok aprovado"))
- `DEC-M-230` Gus, 22/12/2026: O Homya e a vida pessoal viram dois produtos independentes, cada um útil sozinho e com assinatura própria (Homya por casa; o app novo por pessoa), com integração opcional no futuro sem compartilhar dados pessoais por padrão. O Homya fica d… (thread "Separar o Homya e o novo app de planos" (projeto Homya): visão estratégica de 22/12 às 00:59Z, seções 1, 2, 3 e 17 ("transformar esses dois conceitos em aplicativos independentes"; "O Homya deverá ser 100% dedicado à casa"); "ok" do Gus ao texto em 22/12 às 09:22Z (thread "Revisar os PRs abertos do Homya"))
