# Widgets da tela inicial (`widgets`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: widget, widgets, tela inicial. Consulta rápida: `npm run context -- widgets`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Widgets da tela inicial** (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com
  as cores dos tokens); o desenho fica em `src/widgets/ios.tsx` e `android.tsx`, só com as peças do Expo UI que o widget tem, e o toque
  abre o app no lugar (`homya://`). Valor de dinheiro vai escondido por padrão. Mudou o `app.json` dos widgets: build novo das lojas.
- **Na Homya Seda e no foco da casa** (Gus 05/12/2026, DEC-M-032; prints em project-files/homya-widgets-seda/v1): Hoje, Contas da casa
  (o widget interno continua `Dinheiro`, para não sumir com o que a pessoa já pôs na tela), Mercado (`Compras`) e Hábitos. As cores vêm de
  `src/tema/seda.ts` pela cor da casa (`coresDoWidget`); a luz do canto é um degradê radial só no iPhone, fraca o bastante para o texto
  ficar AA em cada parada (o teste confere as 4 cores nos 2 temas). Sem círculo de marcar no widget: quem grava é o app, pela fila.
  Ícones: no widget só há SF Symbols (iPhone); o Android não desenha ícone. O widget só atualiza quando o app abre naquele celular.
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `widgets` | Widgets da tela inicial | — | implementada (não testado no aparelho (memória do projeto)) | celular (build novo das lojas) |

### O que cada uma faz

- **Widgets da tela inicial** (`widgets`): Na Homya Seda (DEC-M-032): Hoje (Seu dia e a agenda; o grande com o Amanhã e o Peça ao Homya), Contas da casa (falta pagar, quem paga, quem pagou na semana e o acerto, valores escondidos por padrão), Mercado (itens e quanto deve dar) e Hábitos, no iPhone (tela inicial e bloqueada) e no Android. O toque abre o app no lugar; nada se marca no widget.

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Personalizações (1)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-WIDGET-VALORES` | Mostrar valores de dinheiro no widget | escondido (R$ •••) | aparelho, chave homya-widget-valores | aparelho | não |

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I38` | widgets → transversal | existente | Uma foto pelas mesmas regras da aba (fotoHoje com a agenda e o Amanhã, fotoCompras com a previsão do mercado, fotoDinheiro com a vista da casa, quem paga, quem pagou e o acerto de quemDeve) vai para … |

## Código (5 arquivos, 943 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/widgets/ios.tsx` | 416 | Os widgets no iPhone (SwiftUI pelo Expo UI), na Homya Seda (Gus 05/12/2026, prints em project-files/homya-wid… | Hoje, Habito, Compras, Dinheiro |
| `src/widgets/fotos.ts` | 224 | Os widgets da tela inicial do celular (Gus, 31/10; na Homya Seda e com o foco na casa, Gus 05/12/2026, prints… | FORCA_DA_LUZ, misturar, coresDoWidget, paresDeCores, URL, diaCurto, fotoHoje, habitoW, fotoHabito, fotoCompras, itensTexto, ESCONDIDO, fotoDinheiro |
| `src/widgets/android.tsx` | 142 | Os widgets no Android (Glance pelo Expo UI, as peças do Jetpack Compose), na Homya Seda (Gus 05/12/2026). | Hoje, Habito, Compras, Dinheiro |
| `src/widgets/Widgets.tsx` | 130 | Manda para os widgets da tela inicial do celular a foto do que cada um mostra (fotos.ts), sempre que ela muda: | Widgets |
| `src/widgets/preferencia.ts` | 31 | "Mostrar valores no widget" (Seu perfil › Ajustes › Widgets): | useValoresNoWidget |

## Testes

`__tests__/widgets.test.ts`. Rodar: `npx jest __tests__/widgets.test.ts`.

## Decisões do proprietário (2)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-058` Gus, 31/10/2026: Widgets da tela inicial (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com (main:CLAUDE.md#L172)
- `DEC-M-032` Gus, 05/12/2026: Os widgets da tela inicial passam à Homya Seda e ao foco na casa: Hoje (o Seu dia com a barra em segmentos e a agenda com a hora à esquerda e a faixa da categoria; o grande com o Amanhã e o "Peça ao Homya…", só com a IA liberada), Contas d… (thread "Repensar os widgets no visual novo" (projeto Homya), prints em project-files/homya-widgets-seda/v1 e escolha "Aprovar, mantendo hábitos" às 00:39Z)
