# PROGRESS — checkpoint persistente

**Ao retomar:** leia este arquivo, depois [REQUIREMENTS.md](REQUIREMENTS.md) e [GAPS.md](GAPS.md). Não refaça o que está marcado como feito; confira o último commit da branch `docs/product-knowledge-architecture`.

- Pedido: Gus, 24/11/2026 16:58Z (26 seções). Thread do projeto Homya "Documentar o Homya para trabalho com IAs".
- Base: `main` = `35ebd247863ca21dfb2acd26e37479aede6a43ea` (24/11 11:18 -03, merge do PR #227).
- Proibido nesta etapa: merge na main, deploy, mudar `src/`, banco, infraestrutura, lojas.

## Checkpoints
| Quando (UTC) | Etapa | Feito | Próximo |
|---|---|---|---|
| 24/11 17:20 | A (início) | Requisitos (134) decompostos; plano de execução; fontes das 6 branches extraídas para leitura | Terminar A (fontes.md, decisões), B (indexador) |
| 24/11 (996d73b) | B | Indexador por AST (CODE-MAP, DEPENDENCIES, TEST-MAP, FEATURE-MAP…); metadados do banco de produção | catálogos |
| 24/11 (8734338) | A/C | Importador das auditorias: 150 problemas, 523 oportunidades, rastro de 2.268 trechos, 78 decisões | catálogos de funcionalidades |
| 24/11 (119da79) | C | 154 funcionalidades, 43 integrações, 28 personalizações; docs:check | ferramentas de consulta |
| 24/11 (63272ec) | D | npm run context e impact; membros dos hooks; testes | páginas dos módulos |
| 24/11 (2431334) | C | 38 páginas de módulo, mapa, inventário, COVERAGE, banco.md | temas, arquitetura |
| 24/11 (58ab028) | C/F/G | HOMYA.md, 21 temas, ADRs, diagnóstico, plano, medição, reconhecimento, docs:check no CI; correções da revisão | instruções |
| 24/11 (67718cd) | E | AGENTS.md fonte única; CLAUDE.md só importa; 59 regras realocadas | revisão adversarial, relatório, PR |
| 24/11 (d646f17) | H | Revisão adversarial, GAPS final, REQUIREMENTS (128 concluídos, 6 parciais), FINAL-REPORT | PR pronto para revisão |
| 24/11 (478953e) | revisão | Achados do Codex: símbolo pedido sempre com as linhas; impacto segue o barril | revisão independente |
| 24/11 (e64d387) | revisão, ponto 1 | Importação não destrutiva: fontes por SHA, registro de IDs, só acrescenta e relata, 17 testes | ponto 2 |
| 24/11 (c05a52b) | revisão, ponto 2 | docs:check: lacuna nova trava, relações e fontes, índice para membro de hook; workflow Documentação | ponto 3 |
| 24/11 (6343806) | revisão, ponto 3 | context e impact: linhas exatas, homônimos, JSX, modo compacto; testes às cegas; medição contra `rg -n` | ponto 4 |
| 24/11 (efdd04a) | revisão, ponto 4 | 14 campos cortados completados; 59 trechos sem proposta revisados; G8 | regras |
| 24/11 (6e7023e) | revisão, ponto 4 | regras_estado e evidência; verificacao das integrações; cobertura-semantica.md | matriz e relatório |
| 24/11 (este commit) | revisão | REQUIREMENTS (126 + 8; RV 17 + 3), GAPS, FINAL-REPORT, revisão adversarial com a resposta ponto a ponto | nova revisão independente, sem merge |

## Para retomar
- Tudo está na branch `docs/product-knowledge-architecture` e no PR dela. O que falta está em [GAPS.md](GAPS.md) (G1–G8 dependem do Gus ou de outra thread; D1–D11 são da documentação).
- Refazer os gerados: `npm run docs:gerar && npm run docs:check`. Conferir a importação das auditorias (só relata; `--aplicar` acrescenta): `python3 scripts/contexto/importacao/auditorias.py`.
