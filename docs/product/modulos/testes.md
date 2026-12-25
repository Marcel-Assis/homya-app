# Testes (`testes`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: teste, testes, jest, ci, telas web. Consulta rápida: `npm run context -- testes`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Telas da web no CI** (`testes-web/telas.js`): depois da compilação web, abre todas as rotas de `src/app` com os dados de exemplo
  (`testes-web/dados.js`) e sem internet, no claro (375 px) e no escuro (344 px), e falha com erro na página, tela de erro ou página
  mais larga que a tela. Página nova com `[id]` no caminho: um exemplo em `EXEMPLOS`. `testes-web/rolagem.js` confere, com toque de verdade, que subir começando numa linha que desliza rola a tela. Local: `npx expo export --platform web` e `node testes-web/telas.js pasta-dos-prints`.
<!-- /manual -->

## Código (206 arquivos, 20260 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `__tests__/homya2-blocos.test.ts` | 1091 | Homya 2 — os blocos do conector MCP (supabase/functions/homya-mcp/blocos.ts): |  |
| `__tests__/mcp-nucleo.test.ts` | 533 | Homya — a camada comum do conector (supabase/functions/homya-mcp/nucleo.ts, lote 1 do MCP ampliado): |  |
| `__tests__/mcp-casa.test.ts` | 508 | Homya 2 — os blocos da Casa do conector (supabase/functions/homya-mcp/modulos-casa.ts, lote 2B): |  |
| `__tests__/mcp-pessoal.test.ts` | 501 | Homya 2 — os blocos do lado pessoal do conector (supabase/functions/homya-mcp/modulos-pessoal.ts): |  |
| `__tests__/compras.test.ts` | 477 | Compras: |  |
| `__tests__/planos-pessoais.test.ts` | 469 |  |  |
| `__tests__/h2-chat.test.ts` | 388 | Homya 2 — o chat dentro do app (supabase/functions/homya-mcp/chat.ts): |  |
| `__tests__/fila.test.ts` | 381 | Regras da fila de gravação: |  |
| `__tests__/widgets.test.ts` | 362 | Os widgets da tela inicial: |  |
| `__tests__/ligacoes.test.tsx` | 357 | As ligações entre as áreas (o plano da reconstrução, "Mapa de telas e funções"): |  |
| `__tests__/tarefas.test.ts` | 336 | Tarefas: |  |
| `__tests__/mcp-mais.test.ts` | 332 | Homya — paridade do conector com o app (Gus 14/12/2026, DEC-M-202 e DEC-M-203): |  |
| `__tests__/contexto.test.ts` | 296 | As ferramentas de contexto (scripts/contexto): |  |
| `__tests__/mcp-novidades.test.ts` | 295 | As novidades de 13/12/2026 no conector e na Mya (thread "Pôr as novidades no conector e na Mya"): |  |
| `__tests__/dinheiro.test.ts` | 287 | Finanças: |  |
| `__tests__/chat-pedido.test.ts` | 245 | O pedido por frase (Peça ao Homya, 04/12/2026): |  |
| `__tests__/hoje.test.ts` | 241 | O Hoje: |  |
| `__tests__/mya.test.ts` | 207 | A Mya (docs/product/mya/README.md): |  |
| `__tests__/apoio/casa-falsa.tsx` | 206 | Uma casa de mentira para os testes das ligações: | mockEstado, abrirCasa, tabelasDa |
| `__tests__/cartao-da-ia.test.ts` | 198 | O cartão de sugestão da IA logo abaixo do cartão principal de cada tela (EST-31, Gus 10/12/2026): |  |
| `__tests__/mcp-receitas.test.ts` | 196 | Receitas completas no conector e na Mya (DEC-M-170, 13/12/2026): |  |
| `__tests__/cardapio.test.ts` | 195 | O cardápio da semana (v228, Gus 13/12/2026): |  |
| `__tests__/resultado-plus.test.ts` | 186 | a prévia do Plus em cada aba (estratégia do Plus, Gus 05/12/2026): |  |
| `__tests__/p1-somas.test.ts` | 185 | P1 da avaliação (Gus 12/12/2026): |  |
| `__tests__/pets.test.ts` | 185 | Os pets da casa (v229): |  |
| `__tests__/rotina.test.ts` | 185 | Rotina (Gus, 12/11): |  |
| `__tests__/boasvindas.test.ts` | 168 | Boas-vindas: |  |
| `testes-web/dados.js` | 167 | Os dados de exemplo das telas (os mesmos dos prints das propostas): |  |
| `__tests__/pedidos.test.ts` | 165 | Para você responder: |  |
| `__tests__/casa.test.ts` | 162 | A Casa no app novo: |  |
| `__tests__/energiaMya.test.ts` | 161 | A energia da Mya (Gus 13/12/2026, DEC-M-172 a 174): |  |
| `__tests__/notas.test.ts` | 153 | As Anotações da Casa: |  |
| `__tests__/hoje-junto.test.ts` | 149 | Hoje junto com o Nivo (DEC-M-241, src/dados/regras/hojeJunto.ts e supabase/functions/homya-mcp/nivo-hoje.ts): |  |
| `__tests__/resumo.test.ts` | 146 | O resumo da semana e do mês por regra fixa (P2 da avaliação crítica, 12/12/2026; desenho C-06): |  |
| `__tests__/dupla.test.ts` | 145 | Fazer um hábito junto (Gus 12/12/2026, DEC-M-121 e DEC-M-122): |  |
| `__tests__/plus-dois-planos.test.ts` | 136 | Os dois planos do Plus (Casa e Só Eu), o cartão "Seu plano" e o que fica guardado no Grátis (Gus, 06/12/2026,… |  |
| `__tests__/pontos-pwa.test.ts` | 136 | Pontos e prêmios e Quem fez o quê fecham igual nos dois apps. |  |
| `__tests__/nivo-levar.test.ts` | 135 | Entrar com o Homya para o Nivo (supabase/functions/homya-mcp/nivo.ts, combinado integracao-homya v4): |  |
| `__tests__/remedios.test.ts` | 129 | Remédio com horário e prazo: |  |
| `__tests__/dinheiro-pwa.test.ts` | 128 | O fechamento de cada mês confere, valor a valor, com o que o homya.app mostra. |  |
| … | | +166 arquivos | |

## Testes

Nenhum teste importa os arquivos deste módulo (lacuna).

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-039` | P3 | aberto | Confirmado estático e no manifesto | CI de telas não tem dados para corrida, matéria, projeto, nota e filme |

## Oportunidades de evolução (1)

Estados: em análise 1. Nada aqui está aprovado só por estar listado. Arquivo: [testes.yaml](../../evolution/oportunidades/testes.yaml).

- `EVO-F-039` [em análise; P3] Resolver F-039: CI de telas não tem dados para corrida, matéria, projeto, nota e filme
