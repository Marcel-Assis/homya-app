# Revisão adversarial (seção 18) — 24/11/2026

Cada ponto: a pergunta, o que procurei, o que achei e o que mudou. "Corrigido" cita o commit da branch `docs/product-knowledge-architecture`.

| # | Ponto | O que conferi | Achado | Resultado |
|---|---|---|---|---|
| 1 | **Omissões** | inventário automático × catálogos ([COVERAGE.json](COVERAGE.json)); 30 temas × oportunidades; 40 fontes × rastro | rotas 67/67 ligadas; nada "sem classificação"; todos os 30 temas com itens; 40/40 fontes com rastro. Omissões reais listadas em [GAPS](GAPS.md) (D1–D4, D9) | lacunas declaradas, não escondidas |
| 2 | **Superficialidade** | amostra de 10 funcionalidades sorteadas: o símbolo bate com o nome? | 10/10 plausíveis. Mas `regras` existe em poucas funcionalidades (D1) e os campos finos das integrações estão parciais (D2) | declarado; o `context` mostra os símbolos de `regras/` com linhas, o que cobre parte |
| 3 | **Integração ignorada** | 32 da auditoria + busca no código | 11 integrações novas achadas (I33–I43). "Registro de água" não citava o `Registrar.tsx#Agua` (onde o copo é registrado) nem "calorias" o `KcalDeHoje` | **corrigido** (catálogo de hábitos, 58ab028) |
| 4 | **Estados confundidos** | implementada × validada; problema aberto × reproduzido; oportunidade sugerida × aprovada | "aberto" em 147 problemas podia ser lido como "reproduzido na main" | **corrigido**: o texto diz "sem evidência de correção", não "reproduzido" ([problemas-conhecidos.md](../product/problemas-conhecidos.md)); nenhuma oportunidade `aprovada` sem decisão citada |
| 5 | **Proposta tratada como atual** | docs/product × docs/evolution; plano de modularização e backend versionado | propostas ficam em `docs/evolution`, ADRs 0002–0004 como "proposta", plano "não executado" | ok |
| 6 | **Regra histórica como verdade** | CLAUDE.md e LEIA-ME contra o estado real | a regra "o banco é o do PWA" estava errada desde 01/11; o LEIA-ME dizia "banco de testes" e citava a função `revenuecat` que não existe em produção | **corrigido** (67718cd) e G1 em GAPS |
| 7 | **Referência errada** | `docs:check` (arquivo, símbolo, ID, link) | 0 erros. Achados no caminho: `regras/pontos.ts#equilibrio` (era `casa.ts`), símbolos `#default` em rotas, links do texto das auditorias que viravam links quebrados nas páginas geradas | **corrigidos**; o gerador agora tira links do texto importado |
| 8 | **Dependência mal lida** | `impact` em funções usadas só dentro do próprio arquivo | o custo da dieta mostrava 1 arquivo afetado: `listaDaDieta` é chamada por outra função de `dieta.ts`, e o impacto parava | **corrigido**: sobe pelos importadores quando o símbolo não tem chamador fora do arquivo (58ab028) |
| 9 | **Leitura excessiva** | medição em 9 casos ([medicao-contexto.md](../product/medicao-contexto.md)) | problema já localizado (IA-001, IA-079): o `context` devolve mais que o arquivo citado | **parcialmente corrigido**: trechos citados pelo problema vêm primeiro e o resto cai para 3 arquivos; o documento diz que nesses casos não há economia |
| 10 | **Índice caro** | tempo e tamanho | ~1,5 s por consulta; JSON salvos ~4 MB, que nenhuma IA precisa ler; saída padrão 4–15 mil caracteres | ok; [ADR 0001](../product/decisoes/0001-indice-gerado.md) evita conflito entre PRs |
| 11 | **Complexidade desnecessária** | quantas peças novas uma IA precisa conhecer | 4 comandos (`context`, `impact`, `docs:check`, `docs:gerar`), 1 protocolo; scripts de medição são opcionais | ok; o AGENTS.md cita só os 2 primeiros no fluxo |
| 12 | **Duplicação** | mesma informação em dois lugares | CLAUDE.md × AGENTS.md (resolvido: importa); regras no CLAUDE e descritas no LEIA-ME (a regra ficou na nota do módulo; o LEIA-ME é histórico); temas marcados errado por palavra-chave ("→" e "ci" casavam com tudo: 523/523 em integração) | **corrigidos** (58ab028, 67718cd) |
| 13 | **Manutenção manual excessiva** | o que alguém precisa escrever à mão por PR | só o catálogo da funcionalidade mudada (e a decisão, se houver); páginas, mapa, inventário e cobertura são gerados; o CI acusa referência quebrada | ok; risco: as notas manuais e as `regras` envelhecerem sem erro (só revisão humana pega) |

## Escopo (seção 19)
Conferido com `git diff --stat 35ebd24..HEAD`: nenhum arquivo em `src/`, `app.json`, `eas.json`, `wrangler.jsonc` ou no banco mudou.
Mudaram: `docs/`, `scripts/contexto/`, `AGENTS.md`, `CLAUDE.md`, `HOMYA.md`, `LEIA-ME.md` (introdução e uma nota), `package.json` (scripts e o `yaml` de desenvolvimento),
`__tests__/contexto.test.ts` e um passo no `.github/workflows/testes.yml`. `docs/audit` e as branches de auditoria ficaram intactos.
