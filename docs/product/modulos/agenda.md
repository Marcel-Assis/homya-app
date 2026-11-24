# Agenda e compromissos (`agenda`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: agenda, compromisso, compromissos, evento, aniversário, calendário, events. Consulta rápida: `npm run context -- agenda`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [tarefas.yaml](../catalogos/funcionalidades/tarefas.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `agenda` | Agenda (compromissos) | + › Agenda; Hoje › Agenda; Tarefas › Semana e Mês | implementada | todos |

### O que cada uma faz

- **Agenda (compromissos)** (`agenda`): Compromissos da família (não se concluem nem dão pontos) no Hoje, na Semana e no Mês; o calendário do celular assina o .ics da casa. _Também: compromisso, evento, calendário, consulta._

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I42` | agenda → plataforma | existente | A função agenda do banco serve um link .ics com os compromissos da casa; a pessoa assina no calendário. |

## Código (3 arquivos, 387 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/tarefas/Agenda.tsx` | 173 | A Semana e o Mês de Tarefas (a Agenda do PWA, js/agenda.js; o Dia saiu em 16/11: | VistaMes, VistaSemana |
| `src/components/tarefas/JanelaCompromisso.tsx` | 137 | A janela do compromisso (js/compromissos.js do PWA): | JanelaCompromisso |
| `src/dados/compromissos.ts` | 77 | As gravações dos compromissos (events; js/compromissos.js do PWA): | formDoCompromisso, colunasDoCompromisso, useCompromissos |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `events` (altera, exclui, insere).

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

Nenhum teste importa os arquivos deste módulo (lacuna).

## Problemas conhecidos (2, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-025` | P2 | aberto | Pendente | **IA-025 P2 (consistência visual)**: Agenda.tsx 75–86 usa caiNoDia sem repeat_until; regras/tarefas.ts 343–348 inclui fim da série no detalhe. Marcador após fi… |
| `IA-028` | P2 | aberto | Pendente | **IA-028 P2 (paridade funcional Agenda)**: dados/compromissos.ts 9–26 e JanelaCompromisso.tsx 66–118 oferecem início, dias múltiplos, repetição anual e visibil… |

## Oportunidades de evolução (19)

Estados: em análise 17, planejada 2. Nada aqui está aprovado só por estar listado. Arquivo: [agenda.yaml](../../evolution/oportunidades/agenda.yaml).

- `EVO-02ATAREFAS-003` [em análise; P2] - **IA-025 P2 (consistência visual)**: Agenda.tsx 75–86 usa caiNoDia sem repeat_until; regras/tarefas.ts…
- `EVO-02ATAREFAS-006` [em análise; P2] - **IA-028 P2 (paridade funcional Agenda)**: dados/compromissos.ts 9–26 e JanelaCompromisso.tsx 66–118…
- `EVO-02ATAREFAS-010` [em análise] Prioridade, tags, filtros salvos, áreas, listas de contexto
- `EVO-02ATAREFAS-011` [em análise] Data planejada separada do prazo real
- `EVO-02ATAREFAS-013` [em análise] Revisão de pendências, replanejamento por capacidade
- `EVO-02ATAREFAS-017` [em análise] Mudar folga/turno
- `EVO-02ATAREFAS-021` [em análise] - Evolutiva: oferecer Hoje/Agenda como espaço de planejamento unificado com timeline e inbox opcional; áreas…
- `EVO-02ATAREFAS-022` [em análise] - Disruptiva (protótipo, não implementar agora): planejar por capacidade de tempo e restrições da vida, não…
- `EVO-02BHOJEROT-004` [em análise] - FamilyWall: https://www.familywall.com/ — calendário, mensageiro, listas e planos de refeição→lista.…
- `EVO-05CPOSICIO-010` [em análise] Com tráfego pequeno, não dividir em 8 A/B simultâneos. Primeiro testes qualitativos e mudanças sequenciais…
- `EVO-IA-025` [em análise; P2] Resolver IA-025: **IA-025 P2 (consistência visual)**: Agenda.tsx 75–86 usa caiNoDia sem repeat_until; regras/tarefas.ts 343–348 inclui…
- `EVO-IA-028` [em análise; P2] Resolver IA-028: **IA-028 P2 (paridade funcional Agenda)**: dados/compromissos.ts 9–26 e JanelaCompromisso.tsx 66–118 oferecem início,…
- … +7 (veja o arquivo)
