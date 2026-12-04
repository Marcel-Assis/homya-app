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

## Código (133 arquivos, 10963 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `__tests__/compras.test.ts` | 477 | Compras: |  |
| `__tests__/planos-pessoais.test.ts` | 469 |  |  |
| `__tests__/ligacoes.test.tsx` | 456 | As ligações entre as áreas (o plano da reconstrução, "Mapa de telas e funções"): |  |
| `__tests__/homya2-blocos.test.ts` | 348 | Homya 2 — os blocos do conector MCP (supabase/functions/homya-mcp/blocos.ts): |  |
| `__tests__/tarefas.test.ts` | 312 | Tarefas: |  |
| `__tests__/contexto.test.ts` | 294 | As ferramentas de contexto (scripts/contexto): |  |
| `__tests__/fila.test.ts` | 284 | Regras da fila de gravação: |  |
| `__tests__/hoje.test.ts` | 241 | O Hoje: |  |
| `__tests__/apoio/casa-falsa.tsx` | 202 | Uma casa de mentira para os testes das ligações: | mockEstado, abrirCasa, tabelasDa |
| `__tests__/rotina.test.ts` | 185 | Rotina (Gus, 12/11): |  |
| `__tests__/dia-escolhido.test.ts` | 170 | Outro dia no Hoje (Gus, 01/11), o Plano sem divisão e o gasto novo num mês que passou: |  |
| `__tests__/widgets.test.ts` | 166 | Os widgets da tela inicial: |  |
| `__tests__/pedidos.test.ts` | 163 | Para você responder: |  |
| `__tests__/casa.test.ts` | 162 | A Casa no app novo: |  |
| `__tests__/notas.test.ts` | 153 | As Anotações da Casa: |  |
| `__tests__/dinheiro.test.ts` | 151 | Dinheiro: |  |
| `testes-web/dados.js` | 150 | Os dados de exemplo das telas (os mesmos dos prints das propostas): |  |
| `__tests__/h2-chat.test.ts` | 143 | Homya 2 — o chat dentro do app (supabase/functions/homya-mcp/chat.ts): |  |
| `__tests__/pontos-pwa.test.ts` | 136 | Pontos e prêmios e Quem fez o quê fecham igual nos dois apps. |  |
| `__tests__/remedios.test.ts` | 129 | Remédio com horário e prazo: |  |
| `__tests__/dinheiro-pwa.test.ts` | 128 | O fechamento de cada mês confere, valor a valor, com o que o homya.app mostra. |  |
| `__tests__/perfil.test.ts` | 127 | O perfil e os planos: |  |
| `__tests__/dinheiro-gasto.test.ts` | 125 | O Novo gasto como no homya.app (js/gastos.js): |  |
| `__tests__/anotar-habitos.test.ts` | 122 | O Anotar registra nos hábitos: |  |
| `testes-web/telas.js` | 121 | Abre todas as telas da web (o dist do `expo export`) num celular, com os dados de exemplo e sem internet, e f… |  |
| `__tests__/compras-registrar.test.ts` | 116 | Registrar compra (o que a pessoa já sabe quanto foi) e preço por mercado. |  |
| `__tests__/liga-mensal.test.ts` | 116 | A liga mensal (Gus, 01/11): |  |
| `__tests__/anotar.test.ts` | 115 | O Anotar: |  |
| `__tests__/filmes.test.ts` | 114 | Os Filmes da casa: |  |
| `__tests__/linhaDoTempo.test.ts` | 110 | A linha do tempo do Hoje (Gus 16/11): |  |
| `__tests__/tokens.test.ts` | 108 | Tokens: |  |
| `__tests__/leitura.test.ts` | 107 | Ler só o que mudou: |  |
| `__tests__/bolsos.test.ts` | 106 | Bolsos (v172): |  |
| `__tests__/paginas-dinheiro.test.ts` | 106 | As páginas dedicadas de Dinheiro (Gus, 25/10): |  |
| `testes-web/rolagem.js` | 103 | A rolagem vem antes do arrastar das linhas (Gus 02/11: |  |
| `__tests__/casa-seda.test.ts` | 95 | A Casa na Homya Seda (Gus, 04/12/2026, mockup v19): |  |
| `__tests__/guardar.test.ts` | 95 | Guardar e quitar: |  |
| `__tests__/paginas-casa.test.ts` | 94 | As páginas da Casa (Gus, 25/10): |  |
| `__tests__/habitos-pwa.test.ts` | 91 | Cada hábito pronto mostra o mesmo progresso que o homya.app. |  |
| `__tests__/energia.test.ts` | 89 | Kcal e proteína: |  |
| … | | +93 arquivos | |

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
