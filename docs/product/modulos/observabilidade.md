# Erros e medição de uso (`observabilidade`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: erro, erros, sentry, métrica, uso, eventos, track, painel. Consulta rápida: `npm run context -- observabilidade`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Erros no Sentry** (Gus 02/11, `dados/erros.ts`): liga só no celular fora do desenvolvimento e na web em homya.app (`sentryLigado`); sai só o id da conta, sem e-mail, IP, cabeçalhos, console nem o "?" dos endereços (`semDadosPessoais`, `migalhaSemDados`, `__tests__/erros.test.ts`); só erros, sem medir velocidade. Erro que uma tela pega e não sobe sozinho: `mandarErro`. O build da web (`npm run build:web`) manda os source maps ao Sentry e tira os `.map` do site (`scripts/sourcemaps-sentry.js`). O `client_errors` do painel continua.
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `observabilidade` | Erros (Sentry) e medição de uso | — | implementada | todos |

### Regras

Estado das regras das 1 funcionalidades: 1 parcial (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- A telemetria de uso é volátil, limitada a 200 eventos e isolada por sessão; troca de conta descarta o lote anterior e respostas tardias não voltam para a geração nova. (`observabilidade`; evidência: `src/dados/uso-regras.ts#trocarEscopoUso`)
- O envio de eventos, origem e erros confere a identidade da sessão e usa o token dessa conta, sem reaproveitar o lote de outra geração. (`observabilidade`; evidência: `src/dados/uso.ts#enviarUso`)
- O isolamento ainda depende de validação real de sessão e RLS; métricas não constituem contabilidade. (`observabilidade`; sem evidência)

## Código (4 arquivos, 273 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/uso.ts` | 133 | Medição de uso e erros do app: | medir, enviarUso, registrarErro, useMedirUso |
| `src/dados/uso-regras.ts` | 70 | Regras da medição de uso do app: | abaDoPainel, versaoDoApp, plataformaDoApp, agenteDoApp, deveEnviarErro, portaDoPlus, origemDoLink, trocarEscopoUso, tokenDoEscopo, reporUso |
| `src/dados/erros.ts` | 36 | Os erros do app no Sentry (Gus 02/11): | errosLigados, ligarErros, erroDeQuem, mandarErro |
| `src/dados/regras/erros.ts` | 34 | Regras do Sentry (os erros do app, src/dados/erros.ts), sem tela e sem rede (testadas em __tests__/erros.test… | sentryLigado, semDadosPessoais, migalhaSemDados |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `client_errors` (le), `usage_events` (le).

Funções do banco: `set_origin`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/erros.test.ts`, `__tests__/uso.test.ts`. Rodar: `npx jest __tests__/erros.test.ts __tests__/uso.test.ts`.

## Problemas conhecidos (3, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-012` | P1 | aberto | Limitado ao cliente · bloqueado externamente | Erros da web não chegam ao Sentry (só um erro de teste lá; o erro F-001 está só no banco) |
| `IA-104` | P1 | aberto | Pendente | IA-104 — P1 produto/medição — Planos.tsx 46–47,59–69 mede planos/plan_want inclusive sem pacote ou loja; não registra resultados detalhados nesse trecho. uso.t… |
| `IA-105` | P2 | aberto | Pendente | IA-105 — P2, extensão IA-078/081 — uso.ts 20–62,91–105 mantém fila e ultimaAbertura globais, fila volátil, reenvio só erro sem status, corta 200; troca uid não… |

## Oportunidades de evolução (4)

Estados: em análise 3, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [observabilidade.yaml](../../evolution/oportunidades/observabilidade.yaml).

- `EVO-F-012` [em análise; P1] Resolver F-012: Erros da web não chegam ao Sentry (só um erro de teste lá; o erro F-001 está só no banco)
- `EVO-IA-104` [em análise; P1] Resolver IA-104: Planos.tsx 46–47,59–69 mede planos/plan_want inclusive sem pacote ou loja; não registra resultados detalhados nesse…
- `EVO-IA-105` [em análise; P2] Resolver IA-105: uso.ts 20–62,91–105 mantém fila e ultimaAbertura globais, fila volátil, reenvio só erro sem status, corta 200; troca…
- `EVO-ROAD-R11` [planejada] Pacote R11 (ativação e receita): T13: métricas mínimas antes de lançar (IA-104), depois E01–E08, limites/free, revisão semanal,…

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-054` Gus, 02/11/2026: Erros no Sentry (Gus 02/11, `dados/erros.ts`): liga só no celular fora do desenvolvimento e na web em homya.app (`sentryLigado`); sai só o id da conta, sem e-mail, IP, cabeçalhos, console nem o "?" dos endereços (`semDadosPessoais`, `migal… (main:CLAUDE.md#L168)
