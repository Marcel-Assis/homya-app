# Testes

| Camada | Onde | Roda |
|---|---|---|
| Tipos | `tsc --noEmit` (`npm run tipos`) | CI e local |
| Lint (só regras que acham bug) | `eslint.config.mjs` (`npm run lint`) | CI e local |
| Unidade (regras puras, hooks, peças) | `__tests__/` (114 arquivos, Jest com jest-expo) | CI (`npx jest --ci`) e local |
| Tokens e contraste AA | `__tests__/tokens.test.ts` | idem |
| Documentação viva | `npm run docs:check` + `__tests__/contexto.test.ts` | CI e local |
| Web: todas as rotas no claro e no escuro, sem internet | `testes-web/telas.js` (Playwright) | CI |
| Web: rolagem antes do arrastar | `testes-web/rolagem.js` | CI |

O CI classifica cada atualização; PR funcional pronto e execução manual exigem regressão completa. Consulte [testes por impacto](testes-por-impacto.md) e [padrão de testes web](padroes/testes-web.md). Contagens históricas abaixo/acima não são denominador atual; conferir relatório do SHA.

## Achar o teste certo
`npm run context -- <funcionalidade>` imprime o `npx jest …` dos testes que importam o código dela; `npm run impact` lista os testes diretos e indiretos.
O mapa inteiro: `docs/index/TEST-MAP.json` (gerado por `npm run index`).

## O que falta (das auditorias)
Testes de componente das janelas grandes; testes contra um banco real (RLS, RPC, cron), que dependem de um ambiente descartável ([infraestrutura.md](infraestrutura.md));
testes no aparelho (widgets, nota fiscal, compras pela loja); VoiceOver/TalkBack. Ver gate R0 e R8 em [roadmap.md](roadmap.md).
