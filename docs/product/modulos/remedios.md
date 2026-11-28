# Remédios (`remedios`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: remédio, remédios, medicamento, dose, tratamento, tomar, pílula, medicação. Consulta rápida: `npm run context -- remedios`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Remédio** (Gus 16/11): Criar › Remédio (`JanelaRemedio`) grava uma tarefa por horário (todo dia, dias da semana com `opts.w` ou a cada N dias com `opts.fix`), com o fim em `repeat_until` e a marca `opts.rem = { g, s, d, i }` (o remédio, a dose de sempre, a deste horário, como tomar) (`regras/remedios.ts`); sem tabela. Tudo que abre uma tarefa com `opts.rem` abre a janela do remédio (os horários juntos); no Hoje, a linha é `LinhaRemedio` (hora e dose). Parar tratamento fecha os horários (`status` done, `repeat_until` hoje) sem apagar, para as doses tomadas (`completions`) continuarem ligadas. Não gasta o limite de tarefas que se repetem.
<!-- /manual -->

## Funcionalidades (2)

Catálogo: [tarefas.yaml](../catalogos/funcionalidades/tarefas.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `remedios` | Remédio | + › Remédio; Hoje › linha do remédio | implementada | todos |
| · `remedios.parar` | Parar tratamento | — | implementada | todos |

### O que cada uma faz

- **Remédio** (`remedios`): Uma tarefa por horário (todo dia, dias da semana ou a cada N dias) até o fim do tratamento; parar fecha os horários sem apagar as doses tomadas. _Também: medicamento, dose, remédios, tratamento._

### Regras

Estado das regras das 2 funcionalidades: 2 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Não gasta o limite de tarefas que se repetem. (`remedios`; sem evidência)
- v179: chave rem em tasks_opts_ok (aplicada 16/11). (`remedios`; sem evidência)
- O formulário mantém o ID do horário editado mesmo quando a hora muda de posição. Um novo horário recebe outro ID. (`remedios`; sem evidência)
- Um prazo semanal sem ocorrência no intervalo é recusado. O último dia pode ser escolhido se atender à regra. (`remedios`; sem evidência)

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I12` | remedios → tarefas | existente | Cada horário do remédio é uma tarefa com opts.rem; a linha no Hoje é LinhaRemedio. |
| `I13` | remedios → compras | proposta | reposição só se a pessoa quiser; despesa só com compra real; nome privado |

## Código (4 arquivos, 709 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/tarefas/JanelaRemedio.tsx` | 309 | A janela do remédio (Gus, 15/11: | JanelaRemedio, lerData |
| `src/dados/regras/remedios.ts` | 240 | Remédio com horário e prazo (Gus, 15/11: | doseDe, remedioDe, ehRemedio, horariosDoRemedio, MODOS, CADA, INTERVALOS, MAX_HORARIOS, COMO_TOMAR, textoComoTomar, lerHorario, horariosAPartir, intervaloDe, p… |
| `src/dados/remedios.ts` | 135 | As gravações do remédio: | useRemedios |
| `src/components/tarefas/LinhaRemedio.tsx` | 25 | A linha do remédio no Hoje (e na linha do tempo, que desenha pela mesma linha(i)): | LinhaRemedio |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `tasks` (altera, exclui, insere).

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/ligacoes.test.tsx`, `__tests__/remedios.test.ts`. Rodar: `npx jest __tests__/ligacoes.test.tsx __tests__/remedios.test.ts`.

## Problemas conhecidos (2, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-049` | P1 | aberto | Reproduzido no cliente · P1 | IA-049 — P1, alta — dados/remedios.ts 65–90 associa horários por índice antes.slice e vem[i]; regras/remedios.ts 195–207 ordena por hora. Inserir 14h entre 08h… |
| `IA-051` | P1 | aberto | Reproduzido no cliente · P1 | IA-051 — P1, alta na regra, execução pendente — regras/remedios.ts 164–175 só rejeita ate < inicio; 187–225 calcula primeiro dia semanal e, se após fim, substi… |

## Oportunidades de evolução (9)

Estados: em análise 9. Nada aqui está aprovado só por estar listado. Arquivo: [remedios.yaml](../../evolution/oportunidades/remedios.yaml).

- `EVO-02BHOJEROT-007` [em análise] - Notificações: registro central por evento/ocorrência/casa/usuário, dedupe local/remoto,…
- `EVO-CUSERJOURNE-003` [em análise] J9
- `EVO-FINALREPOR-014` [em análise] 4. Produto: não implementar GPS, Open Finance, rede social de filmes, editor Notion ou flashcards completos…
- `EVO-IA-049` [em análise; P1] Resolver IA-049: dados/remedios.ts 65–90 associa horários por índice antes.slice e vem[i]; regras/remedios.ts 195–207 ordena por hora.…
- `EVO-IA-051` [em análise; P1] Resolver IA-051: regras/remedios.ts 164–175 só rejeita ate < inicio; 187–225 calcula primeiro dia semanal e, se após fim, substitui por…
- `EVO-INT-I12` [em análise] Integração I12: Remédio → tarefas/Hoje
- `EVO-INT-I13` [em análise] Integração I13: Remédio → estoque/compras/dinheiro
- `EVO-VVALIDATION-004` [em análise; P1] V03 · IA-080
- `EVO-VVALIDATION-011` [em análise; P1] V11 · IA-051

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-027` Gus, 16/11/2026: Remédio (Gus 16/11): Criar › Remédio (`JanelaRemedio`) grava uma tarefa por horário (todo dia, dias da semana com `opts.w` ou a cada N dias com `opts.fix`), com o fim em `repeat_until` e a marca `opts.rem = { g, s, d, i }` (o remédio, a do… (main:CLAUDE.md#L101)
