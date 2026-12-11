# Scripts e ferramentas (`ferramentas`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: script, ferramenta, índice, contexto, build. Consulta rápida: `npm run context -- ferramentas`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Código (23 arquivos, 3031 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `scripts/contexto/checar-docs.js` | 310 |  |  |
| `scripts/contexto/contexto.js` | 302 |  |  |
| `scripts/contexto/gerar-docs.js` | 292 |  |  |
| `scripts/contexto/lib/analisar.js` | 249 | Lê um arquivo TypeScript/JavaScript pelo AST do compilador e devolve o que o índice guarda: |  |
| `scripts/contexto/lib/indice.js` | 249 | Monta os índices do código a partir do AST (sem executar o app) e dos catálogos semânticos: |  |
| `scripts/contexto/lib/consulta.js` | 227 | O motor das consultas (npm run context e npm run impact): |  |
| `scripts/contexto/impacto.js` | 191 |  |  |
| `scripts/contexto/catalogo-testes.js` | 160 |  |  |
| `scripts/contexto/verificar.js` | 147 |  |  |
| `scripts/widgets-android/gerar.js` | 143 | As imagens dos widgets do Android (Gus 08/12/2026): |  |
| `scripts/contexto/medir-contexto.js` | 110 | Medição de contexto (docs/product/medicao-contexto.md): |  |
| `scripts/contexto/lib/base.js` | 101 | Peças comuns das ferramentas de contexto: |  |
| `scripts/contexto/lib/verificacao.js` | 80 | Leitura dos resultados do npm run verificar (scripts/contexto/verificar.js), separada para ser testada sem ro… |  |
| `scripts/contexto/diagnostico.js` | 73 | Os números do diagnóstico da arquitetura (docs/product/arquitetura/diagnostico.md): |  |
| `scripts/contexto/plano-ci.js` | 70 |  |  |
| `plugins/widgets-abrem-o-app.js` | 66 | O toque no widget do Android abre o Homya no lugar certo (no iPhone, o widgetURL já faz isso). |  |
| `scripts/banco/tipos.js` | 52 |  |  |
| `scripts/contexto/testar-plano-ci.js` | 50 |  |  |
| `scripts/sourcemaps-sentry.js` | 37 | Depois do expo export da web (npm run build:web, o comando do Workers Builds): |  |
| `plugins/http-da-sefaz.js` | 35 | O Android só deixa o app pedir páginas em https. |  |
| `plugins/recursos-opcionais.js` | 35 | A Play esconde o app dos aparelhos que não têm um recurso que o app "exige". |  |
| `scripts/contexto/indexar.js` | 30 |  |  |
| `scripts/config-do-painel.js` | 22 | O painel do admin (public/admin.html, a página que veio do PWA) lê o endereço e a chave pública do Supabase d… |  |

## Testes

Nenhum teste importa os arquivos deste módulo (lacuna).
