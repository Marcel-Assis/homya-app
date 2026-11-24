# ADR 0002: documentação viva em catálogos, páginas geradas e um AGENTS.md canônico

- **Estado:** proposta (24/11/2026), no PR desta branch.
- **Contexto:** o CLAUDE.md tinha 31,6 KB e era lido em toda sessão; o LEIA-ME tinha 66,7 KB; regras de módulo, decisões e padrões se misturavam. Duas IAs (Claude e ChatGPT/Codex) leem arquivos diferentes (CLAUDE.md, AGENTS.md).
- **Alternativas:** (a) um documento grande por módulo escrito à mão; (b) wiki fora do repositório; (c) catálogos estruturados + páginas geradas + instruções globais curtas.
- **Decisão:** (c). O semântico (o que é, por quê, regras, integrações) mora em YAML com IDs (`docs/product/catalogos`), conferido pelo `docs:check`; as páginas dos módulos são geradas (`npm run docs:gerar`) com um bloco manual preservado; o AGENTS.md é a fonte única das instruções globais, e o CLAUDE.md o importa.
- **Consequências:** mudança funcional atualiza o catálogo no mesmo PR (o `docs:check` acusa referência quebrada); regras de módulo saem das instruções globais; a IA carrega o resto sob demanda (`npm run context`).
- **Revisar quando:** a manutenção dos catálogos passar a atrasar PRs, ou o `docs:check` gerar alarme falso com frequência.
