# Widgets da tela inicial (`widgets`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: widget, widgets, tela inicial. Consulta rápida: `npm run context -- widgets`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Widgets da tela inicial** (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com
  as cores dos tokens); o desenho fica em `src/widgets/ios.tsx` e `android.tsx`, só com as peças do Expo UI que o widget tem, e o toque
  abre o app no lugar (`homya://`). Valor de dinheiro vai escondido por padrão. Mudou o `app.json` dos widgets: build novo das lojas.
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `widgets` | Widgets da tela inicial | — | implementada (não testado no aparelho (memória do projeto)) | celular (build novo das lojas) |

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Personalizações (1)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-WIDGET-VALORES` | Mostrar valores de dinheiro no widget | escondido (R$ •••) | aparelho, chave homya-widget-valores | aparelho | não |

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I38` | widgets → transversal | existente | Uma foto pelas mesmas regras da aba (fotoHoje, fotoCompras, fotoDinheiro) vai para o widget; valores de dinheiro escondidos por padrão. |

## Código (5 arquivos, 666 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/widgets/ios.tsx` | 271 | Os widgets no iPhone (SwiftUI pelo Expo UI). | Hoje, Habito, Compras, Dinheiro |
| `src/widgets/android.tsx` | 131 | Os widgets no Android (Glance pelo Expo UI, as peças do Jetpack Compose). | Hoje, Habito, Compras, Dinheiro |
| `src/widgets/fotos.ts` | 131 | Os widgets da tela inicial do celular (Gus, 31/10): | coresDoWidget, URL, diaCurto, fotoHoje, habitoW, fotoHabito, fotoCompras, itensTexto, ESCONDIDO, fotoDinheiro |
| `src/widgets/Widgets.tsx` | 102 | Manda para os widgets da tela inicial do celular a foto do que cada um mostra (fotos.ts), sempre que ela muda: | Widgets |
| `src/widgets/preferencia.ts` | 31 | "Mostrar valores no widget" (Seu perfil › Ajustes › Widgets): | useValoresNoWidget |

## Testes

`__tests__/widgets.test.ts`. Rodar: `npx jest __tests__/widgets.test.ts`.

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-058` Gus, 31/10/2026: Widgets da tela inicial (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com (main:CLAUDE.md#L172)
