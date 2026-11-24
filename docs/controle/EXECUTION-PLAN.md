# EXECUTION-PLAN — etapas, atividades, dependências e aceitação

Requisitos: [REQUIREMENTS.md](REQUIREMENTS.md). Progresso: [PROGRESS.md](PROGRESS.md). Lacunas: [GAPS.md](GAPS.md).

| Etapa | Atividades | Depende de | Aceitação | Requisitos |
|---|---|---|---|---|
| A — Assimilação | Ler as branches de auditoria (ChatGPT, Codex, Claude); fixar o SHA da main; listar fontes; separar decisão aprovada × recomendação × hipótese; conferir IA-001 e IA-065 | — | `docs/evolution/fontes.md` lista cada arquivo lido com branch e commit | R03.*, R21.1–3 |
| B — Inventário | Indexar o código (rotas, janelas, componentes, funções, tabelas, RPCs, testes); ler metadados do banco (só esquema); reconciliar com auditorias | A | Índices gerados; contagens; divergências | R05.1, R13.1/3/5/7 |
| C — Documentação viva | HOMYA.md; docs/product (visão, módulos, regras, catálogos de funcionalidades, personalizações, integrações, navegação; temas transversais); docs/evolution | B | docs:check sem erro; cada tema com arquivo | R02, R04–R07, R13.2/8, R14.5–6, R26 |
| D — Recuperação de contexto | `scripts/contexto/`: index, context, impact, docs:check; vocabulário; ligação IDs ↔ símbolos | B, C | Comandos testados (Jest) e documentados | R10, R23, R26.10 |
| E — Instruções | AGENTS.md canônico curto, CLAUDE.md importando, LEIA-ME.md; protocolo de IA; decisões migradas para registro com justificativa | C, D | Tamanho antes/depois; nenhuma regra de segurança perdida | R11, R12, R14.1–4 |
| F — Arquitetura | Diagnóstico com métricas do índice; 9 arquivos; plano incremental com 3 alternativas | B, D | diagnostico.md + plano-modularizacao.md | R08, R09, R13.6 |
| G — Validação | docs:check no CI; testes de reconhecimento antes × depois; medição de contexto | D, E | Testes passam; tabela de medidas | R15, R16, R21.4–7, R24 |
| H — Revisão adversarial e fechamento | 13 perguntas; correções; revisão da curadoria; FINAL-REPORT; matriz final | todas | Revisão final preenchida | R18, R20, R25, R26.12 |

## Regras desta execução
- Só documentação, ferramentas locais, instruções, testes das ferramentas e um passo de CI. Nenhum arquivo em `src/` muda.
- Banco de produção: só metadados de esquema (nomes, colunas, funções, políticas), nunca linhas, nunca segredos.
- Checkpoint (commit + push + PROGRESS) ao fim de cada etapa.
- PR aberto sem merge; nada de deploy (o merge na main publica homya.app).
