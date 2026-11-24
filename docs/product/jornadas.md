# Jornadas

> As 15 jornadas principais foram percorridas na auditoria de 24/11 ([docs/audit/USER-JOURNEYS.md](../audit/USER-JOURNEYS.md), com os achados F-xxx).
> Aqui cada jornada aponta para as funcionalidades do catálogo, para que uma IA ache o código de cada passo com `npm run context -- <id>`.

| # | Jornada | Funcionalidades (IDs) | Achados |
|---|---|---|---|
| J1 | Instalar e começar | `auth`, `casa.montar`, `onboarding.previas`, `hoje.primeirospassos`, `tarefas.criar` | ver USER-JOURNEYS |
| J2 | Esqueci a senha | `auth` | F-002 |
| J3 | Trazer o segundo morador | `casa.convidar` | — |
| J4 | Dia comum | `hoje.proxima`, `hoje.linhadotempo`, `tarefas.concluir` | F-024 |
| J5 | Lista de compras até o gasto | `compras.lista.anotar`, `compras.lista.item`, `compras.mercado`, `compras.finalizar`, `compras.historico`, `dinheiro.mercado` | IA-001 |
| J6 | Pagar conta | `dinheiro.contas.pagar` | F-006 |
| J7 | Planejar o mês | `dinheiro.montarmes`, `dinheiro.plano`, `dinheiro.analises` | F-005, F-021 |
| J8 | Hábito com sequência | `habitos.criar`, `habitos.registrar`, `habitos.pagina`, `habitos.semana` | F-020, F-040 |
| J9 | Remédio | `remedios`, `remedios.parar` | F-011 |
| J10 | Casa justa | `tarefas.concluir`, `gamificacao`, `casa.quemfez`, `gamificacao.liga` | F-019 |
| J11 | Mudar o acesso de alguém | `casa.moradores` | F-009 |
| J12 | Assinar e cancelar | `plus`, `plus.limites` | F-007, F-008 |
| J13 | Sair e voltar | `perfil.conta`, `sync` | F-015 |
| J14 | Excluir o cadastro | `perfil.conta` | F-003 |
| J15 | Pedir ajuda | `perfil.ajuda`, `busca.funcoes` | F-016 |

Integrações que as jornadas atravessam: [integracoes.yaml](catalogos/integracoes.yaml) e [mapa-modulos.md](mapa-modulos.md).
