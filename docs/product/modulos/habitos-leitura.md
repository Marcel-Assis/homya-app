# Leitura (`habitos.leitura`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: leitura, livro, livros, páginas, ler, biblioteca, read. Consulta rápida: `npm run context -- habitos.leitura`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [habitos.yaml](../catalogos/funcionalidades/habitos.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `habitos.leitura` | Leitura | — | implementada | todos |

### O que cada uma faz

- **Leitura** (`habitos.leitura`): Páginas por dia, o livro atual, a estante, notas e a meta de livros do ano. _Também: livro, páginas, estante._

## Código (3 arquivos, 486 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/eu/PaginaLeitura.tsx` | 199 | A leitura na página do hábito (Goodreads, StoryGraph): | NOME_ESTANTE, notaTexto, detalheDoLivro, Livros, EvolucaoLeitura |
| `src/dados/regras/habitos/leitura.ts` | 150 | Leitura (js/leitura.js): | LEITURA, PAGINAS_PADRAO, CFG_LEITURA_MAX, livros, livroAtual, paginasDoDia, paginas, terminadosEntre, ritmoLeitura, previsao, paginasDoRegistro, erroDoRegistro… |
| `src/app/(abas)/habito/[id]/livro/[livro].tsx` | 137 | A página de um livro (Goodreads, StoryGraph): |  |

## Testes

`__tests__/estante.test.ts`. Rodar: `npx jest __tests__/estante.test.ts`.

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-039` | P1 | aberto | Reproduzido na regra · P1 | IA-039 P1 (integridade, confiança alta): leitura.ts 63–71 cfgDosLivros usa books.slice(-60), depois remove livros concluídos até cfg <=1700 bytes; registros po… |

## Oportunidades de evolução (10)

Estados: em análise 10. Nada aqui está aprovado só por estar listado. Arquivo: [habitos.leitura.yaml](../../evolution/oportunidades/habitos.leitura.yaml).

- `EVO-01BCOBERTU-001` [em análise] J009 FormDieta
- `EVO-CODEXHANDO-006` [em análise] V05 IA-039
- `EVO-CPROGRESS-001` [em análise] 1. Inventário
- `EVO-FINALREPOR-019` [em análise] Codex (ou ambiente com checkout/browser/testes) em branch separada, partindo da main/base e usando esta…
- `EVO-IA-039` [em análise; P1] Resolver IA-039: IA-039 P1 (integridade, confiança alta): leitura.ts 63–71 cfgDosLivros usa books.slice(-60), depois remove livros…
- `EVO-INT-I21` [em análise] Integração I21: Nota ↔ estudo/livro/projeto
- `EVO-MASTERSPEC-006` [em análise; P0] 8. Revisão adversarial: confrontar inventário independente, procurar páginas/estados omitidos e falsos…
- `EVO-OPERACAOCI-002` [em análise] O Git por HTTPS consegue ler e escrever branches no repositório. A branch de IA-001/F-001 está no remoto. Já…
- `EVO-PRELAUNCH-003` [em análise; P1] - Se um fluxo de nicho tiver problema grave, corrigir ou desativar operação afetada preservando…
- `EVO-VVALIDATION-006` [em análise; P1] V05 · IA-039

## Decisões do proprietário (2)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-023` Gus, 16/11/2026: Tamanhos de letra, um por papel (Gus 16/11: "algumas páginas estão com a fonte maior que outras"): o título de toda aba e página é `tituloGrande` (34; a saudação do Hoje também); (main:CLAUDE.md#L94)
- `DEC-052` Gus, 25/10/2026: Página ou janela (Gus 25/10; o padrão completo no documento "Páginas dedicadas: proposta para o app novo"): o que a pessoa (main:CLAUDE.md#L162)
