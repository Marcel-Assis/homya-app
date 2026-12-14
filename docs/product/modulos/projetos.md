# Projetos (`projetos`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: projeto, projetos, etapa, etapas, meta grande, steps. Consulta rápida: `npm run context -- projetos`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [tarefas.yaml](../catalogos/funcionalidades/tarefas.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `projetos` | Projetos com etapas | Tarefas › Mais › Projetos; /projeto/[id] | implementada | todos |

### O que cada uma faz

- **Projetos com etapas** (`projetos`): Algo grande em etapas (quadro, prazos, atividade, notas); as etapas de hoje vão para o Hoje. _Também: projeto, etapas, quadro, kanban, meta grande._

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Integrações (2)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I07` | tarefas → projetos | existente | A etapa do projeto vive em goals (kind projeto) e a tarefa liga pelo título; projetoDaTarefa e etapasDeHoje levam ao Hoje. |
| `I08` | projetos → dinheiro | proposta | orçamento e gasto vinculados, sem contar duas vezes |

## Código (4 arquivos, 768 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/app/(abas)/projeto/[id].tsx` | 348 | A página do projeto (Gus 25/10, "Páginas dedicadas": |  |
| `src/components/tarefas/Projetos.tsx` | 179 | Projetos (Tarefas › Projetos, SHEETS.projetos do PWA): | JanelaProjetos, NovaEtapa |
| `src/dados/regras/projetos.ts` | 138 | Projetos (Tarefas › Mais › Projetos do PWA, js/agenda.js e o kind "steps" de js/goals.js): | projetosDe, estadoDaEtapa, progressoDoProjeto, lerProjeto, quadroDoProjeto, trocarEtapa, textoDoPrazo, PRAZOS, diaDoPrazo, atividadeDoProjeto, ritmoDoProjeto, … |
| `src/components/tarefas/Etapa.tsx` | 103 | A janela de uma etapa do projeto (a página do projeto, Gus 25/10): | JanelaEtapa, AbrirOProjeto |

## Testes

`__tests__/mcp-mais.test.ts`, `__tests__/projetos.test.ts`. Rodar: `npx jest __tests__/mcp-mais.test.ts __tests__/projetos.test.ts`.

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-023` | P1 | aberto | Pendente | **IA-023 P1 (integridade, confiança alta estática)**: regras/projetos.ts 10,23–34,118–125 associa conclusão pelo título mesmo quando o tipo link aceita id; doi… |

## Oportunidades de evolução (8)

Estados: em análise 8. Nada aqui está aprovado só por estar listado. Arquivo: [projetos.yaml](../../evolution/oportunidades/projetos.yaml).

- `EVO-02ATAREFAS-001` [em análise; P1] - **IA-023 P1 (integridade, confiança alta estática)**: regras/projetos.ts 10,23–34,118–125 associa conclusão…
- `EVO-02ATAREFAS-016` [em análise] Uma ação, várias visualizações. Fonte única tarefa/ocorrência ou evento, vínculo estável de…
- `EVO-FINALREPOR-001` [em análise] Reabertos 12 relatórios/índices de achados independentes, MASTER-SPEC, e…
- `EVO-FINALREPOR-010` [em análise] Não usar contagens anteriores como dado atual independente; não acessar produção nesta etapa.
- `EVO-IA-023` [em análise; P1] Resolver IA-023: **IA-023 P1 (integridade, confiança alta estática)**: regras/projetos.ts 10,23–34,118–125 associa conclusão pelo título…
- `EVO-INT-I07` [em análise] Integração I07: Tarefas ↔ projetos
- `EVO-INT-I08` [em análise] Integração I08: Projetos → compras/finanças
- `EVO-VVALIDATION-012` [em análise; P1] V11 · IA-048
