# Problemas conhecidos

> Não é uma auditoria nova: reaproveita os **106 IA** (ChatGPT, auditoria independente), os **44 F** (Claude, auditoria de 24/11, `docs/audit/FINDINGS.md`)
> e os resultados do Codex (validação executável), confrontados com a `main` 35ebd24. Catálogo: [catalogos/problemas.yaml](catalogos/problemas.yaml) (150 itens).

## Estado na `main` (24/11)
| Estado | Quantos | Observação |
|---|---|---|
| aberto | 147 | **sem evidência de correção na `main`**; não quer dizer reproduzido de novo nesta etapa (o Codex reproduziu ou confirmou parte; 87 estão "Pendente" nele). Os arquivos citados existem na `main` (conferido pelo `docs:check`) |
| corrigido fora da main | 2 | **IA-001 e F-001** (o mesmo defeito: `compras/Item.tsx` quebra com histórico sem preço): corrigidos e testados na branch `fix/ia-001-compras-sem-preco` (commit b62ad8a), **sem PR e sem merge**; na `main` o defeito continua |
| refutado | 1 | **IA-065** (pausa global atingiria projeto/rotina): refutado pelo Codex no fluxo atual (`ctxDe` preserva só água). Não tratar como defeito |

Campos: `origem` (quem achou), `fonte` (branch:arquivo), `prioridade_original`, `validacao_codex` + `validacao_evidencia` (o que o Codex reproduziu), `estado_na_main`, `nota`, `oportunidade` (a melhoria em evolution).
A prioridade é a do autor: **o Gus não aprovou a ordem**. O roadmap de estabilização (R0–R14) é proposta da auditoria ([roadmap.md](roadmap.md)).

## Como usar
- Por ID: `npm run context -- IA-079` (o problema, o código citado, a funcionalidade e os testes).
- Por módulo: `npm run context -- compras` (bloco "Problemas conhecidos").
- Lacunas do próprio trabalho de documentação: [GAPS](../controle/GAPS.md).
