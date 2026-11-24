# Fontes lidas

Lidas direto do git (sem cópia manual), em 24/11/2026, pelo importador `scripts/contexto/importacao/auditorias.py`.

| Branch | Commit lido | Autor | O que tem |
|---|---|---|---|
| `docs/independent-audit` | 7723125 | ChatGPT | auditoria independente (MASTER-SPEC, FINAL-REPORT, FINDINGS, COVERAGE, ROADMAP, PRE-LAUNCH, PROGRESS, CODEX-HANDOFF, CODEX-REVIEW, relatórios por módulo, integrações, UX, monetização) |
| `audit/operacao-ci-cd` | 135bc36 | ChatGPT + Codex | **superconjunto** da anterior + OPERACAO-CI-CD; usada como fonte principal da auditoria independente |
| `audit/independent-validation` | 425a20c | Codex | validação executável: VALIDATION-RUN, FINDING-RESULTS, COVERAGE-RESULTS, RELEASE-GATES, IA-001-F-001 |
| `audit/backend-r0-r1` | 6239d6c | Codex | BACKEND-R0-R1 (151 migrações até a v165 em Postgres descartável) |
| `fix/ia-001-compras-sem-preco` | b62ad8a | Codex | correção de IA-001/F-001 (2 arquivos), sem PR e sem merge |
| `claude/project-thread-jxnte6` | 9666a0b | Claude | a auditoria de lançamento antes do merge (mesmo conteúdo que entrou na `main` pelo PR #227) |
| `main` | 35ebd24 | Claude | `docs/audit/` (auditoria de 24/11: FINDINGS F-001…F-044, INVENTORY, BENCHMARK, PROPOSTAS, ROADMAP, USER-JOURNEYS, DESIGN-SYSTEM, PRE-LAUNCH), CLAUDE.md e LEIA-ME.md (decisões) |

**40 arquivos .md** processados, 2.268 trechos; a lista por arquivo, com quantos viraram oportunidade e quantos não (e por quê), está em [rastreabilidade/README.md](rastreabilidade/README.md).

## Fora do processamento, com motivo
- **7 PDFs** de `docs/audit/evidencias/` (prints das telas por módulo): são evidência visual das auditorias, descritas nos .md que as citam; não têm propostas novas em texto. Ficam intactos.
- Arquivos que não são relatório (imagens, JSON de evidência bruta): não contêm propostas.
- Nenhuma fonte foi editada: as branches de auditoria e o `docs/audit` ficam como estavam.
