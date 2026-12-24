# Widgets da tela inicial (`widgets`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: widget, widgets, tela inicial. Consulta rápida: `npm run context -- widgets`.

## Notas (escritas à mão)

<!-- manual -->
**Regras e decisões vigentes** (vieram do CLAUDE.md em 24/11/2026, sem mudança de conteúdo; valem como antes):

- **Widgets da tela inicial** (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com
  as cores dos tokens); o desenho fica em `src/widgets/ios.tsx` e `android.tsx`, só com as peças do Expo UI que o widget tem, e o toque
  abre o app no lugar (`homya://`). Valor de dinheiro à vista desde a DEC-M-057 (antes, escondido por padrão). Mudou o `app.json` dos widgets: build novo das lojas.
- **Na Homya Seda e no foco da casa** (Gus 05/12/2026, DEC-M-032; prints em project-files/homya-widgets-seda/v1): Hoje, Contas da casa
  (o widget interno continua `Dinheiro`, para não sumir com o que a pessoa já pôs na tela), Mercado (`Compras`) e Hábitos. As cores vêm de
  `src/tema/seda.ts` pela cor da casa (`coresDoWidget`); a luz do canto é um degradê radial só no iPhone, fraca o bastante para o texto
  ficar AA em cada parada (o teste confere as 4 cores nos 2 temas). O círculo de marcar voltou em 21/12 (DEC-M-214, abaixo).
  Ícones: no widget só há SF Symbols (iPhone); o Android não desenha ícone. O widget só atualiza quando o app abre naquele celular.
- **Android refeito** (08/12/2026, print do Gus num Huawei; prints em project-files/homya-widgets-seda/v2): o widget do Android (Glance)
  ignora em silêncio espaço entre peças (`spacedBy`), `spaceBetween`, peso de letra de 100 a 600 e, em alguns aparelhos, a cor da
  barra de progresso e o canto arredondado. Por isso: o espaço é `Spacer`, o que vai à direita é uma `Row` alinhada ao fim por cima
  (numa `Box`), título em `'bold'`, a barra em segmentos de `Box`, e o fundo é uma imagem pronta com a luz da Seda e os cantos
  (`assets/widgets/android`, gerada por `scripts/widgets-android/gerar.js` com as cores de `coresDoWidget`; mudou a cor, gere de novo).
  O plugin `plugins/widgets-abrem-o-app.js` copia as imagens e liga a prévia no seletor (`android:previewImage`). O teste confere.
- **Valores à vista** (Gus 08/12/2026, DEC-M-057): o widget mostra os valores; "Esconder valores no widget" em Seu perfil esconde.
- **Marcar e adicionar pelo widget** (Gus 21/12/2026, DEC-M-214; prints em project-files/widget-adicionar-marcar): o círculo das
  tarefas do Hoje é um botão com o alvo `marcar:<id>` e o `onPress`/`onClick` que o expo-widgets roda no próprio widget, sem o app
  (iOS 17+ pelo AppIntent; Android pelo broadcast): ele devolve a foto com a marca em `marcadas`, e a linha risca. O widget não grava
  no banco: o app lê as marcas (iPhone: `getTimeline`; Android: `getProps`, que o `patches/expo-widgets` acrescenta, com uma
  identidade por botão no PendingIntent) ao abrir, ao voltar para a frente e no `addUserInteractionListener`, e grava pela fila com
  `planoDasMarcas` (`src/widgets/marcadas.ts`). Antes de mandar uma foto nova do Hoje, relê as marcas, para não apagar um toque. Os
  botões de adicionar são `homya:///adicionar?tipo=...` (`src/app/(abas)/adicionar.tsx`), que abre a janela rápida do + (DEC-M-217)
  no tipo. Widget novo `Adicionar` no `app.json` (prévia do Android em `assets/widgets/android`): build novo das lojas.
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `widgets` | Widgets da tela inicial | — | implementada (não testado no aparelho (memória do projeto)) | celular (build novo das lojas) |

### O que cada uma faz

- **Widgets da tela inicial** (`widgets`): Na Homya Seda (DEC-M-032): Hoje (Seu dia e a agenda; o médio com o + de nova tarefa, o grande com o Amanhã e os botões Tarefa, Gasto e Compra), Contas da casa (falta pagar, quem paga, quem pagou na semana e o acerto, valores à vista, com Esconder valores no widget em Seu perfil, DEC-M-057), Mercado (itens e quanto deve dar) e Adicionar (só os três botões; o widget Hábitos saiu com o Homya só da casa, DEC-M-228, 24/12/2026), no iPhone (tela inicial e bloqueada) e no Android (fundo com a luz da Seda numa imagem pronta e prévia no seletor de widgets). O toque abre o app no lugar; os botões de adicionar abrem a janela Adicionar no tipo (homya:///adicionar). As tarefas do Hoje têm o círculo de marcar (DEC-M-214): risca na hora no widget, sem abrir o app, e o app grava pela fila quando abrir; a tarefa que outra pessoa da casa já fez não é marcada de novo (só avisa), e o toque de mais de 7 dias abre a tarefa.

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Personalizações (1)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-WIDGET-VALORES` | Esconder valores de dinheiro no widget (DEC-M-057) | valores à vista (ligada, vira R$ •••) | aparelho, chave homya-widget-esconder-valores | aparelho | não |

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I38` | widgets → transversal | existente | Uma foto pelas mesmas regras da aba (fotoHoje com a agenda e o Amanhã, fotoCompras com a previsão do mercado, fotoDinheiro com a vista da casa, quem paga, quem pagou e o acerto de quemDeve) vai para … |

## Código (7 arquivos, 1224 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/widgets/ios.tsx` | 418 | Os widgets no iPhone (SwiftUI pelo Expo UI), na Homya Seda (Gus 05/12/2026, prints em project-files/homya-wid… | Hoje, Compras, Dinheiro, Adicionar |
| `src/widgets/fotos.ts` | 241 | Os widgets da tela inicial do celular (Gus, 31/10; na Homya Seda e com o foco na casa, Gus 05/12/2026, prints… | FORCA_DA_LUZ, misturar, coresDoWidget, paresDeCores, ESCONDIDO, URL, URLS_ADICIONAR, diaCurto, fotoHoje, fotoAdicionar, fotoCompras, itensTexto, fotoDinheiro |
| `src/widgets/android.tsx` | 234 | Os widgets no Android (Glance pelo Expo UI, as peças do Jetpack Compose), na Homya Seda (Gus 05/12/2026; refe… | Hoje, Compras, Dinheiro, Adicionar |
| `src/widgets/Widgets.tsx` | 206 | Manda para os widgets da tela inicial do celular a foto do que cada um mostra (fotos.ts), sempre que ela muda: | Widgets |
| `src/widgets/marcadas.ts` | 66 | O círculo de marcar do widget Hoje (Gus 21/12/2026, DEC-M-214, prints em project-files/widget-adicionar-marca… | ALVO_MARCAR, DIAS_PARA_TRAS, juntarMarcas, planoDasMarcas, avisoDasMarcas |
| `src/widgets/preferencia.ts` | 34 | Os valores no widget (Ajustes › Ajustes › Widgets): | useValoresNoWidget |
| `src/app/(abas)/adicionar.tsx` | 25 | homya:///adicionar?tipo=tarefa\|gasto\|compra: | Adicionar |

## Testes

`__tests__/widgets.test.ts`. Rodar: `npx jest __tests__/widgets.test.ts`.

## Decisões do proprietário (4)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-058` Gus, 31/10/2026: Widgets da tela inicial (Gus 31/10): o que o widget mostra sai das mesmas regras da aba (uma foto em `src/widgets/fotos.ts`, com (main:CLAUDE.md#L172)
- `DEC-M-032` Gus, 05/12/2026: Os widgets da tela inicial passam à Homya Seda e ao foco na casa: Hoje (o Seu dia com a barra em segmentos e a agenda com a hora à esquerda e a faixa da categoria; o grande com o Amanhã e o "Peça ao Homya…", só com a IA liberada), Contas d… (thread "Repensar os widgets no visual novo" (projeto Homya), prints em project-files/homya-widgets-seda/v1 e escolha "Aprovar, mantendo hábitos" às 00:39Z)
- `DEC-M-057` Gus, 08/12/2026: Os widgets mostram os valores das contas, como o app. Quem não quer que se vejam na tela inicial liga "Esconder valores no widget" em Seu perfil (desligada para todo mundo, inclusive para quem já tinha o widget). Revê o "valores escondidos… (thread "Consertar os widgets no Android" (projeto Homya), mensagem do Gus às 11:08Z ("fica ... sempre com os valores ocultos"), com prints de um Huawei)
- `DEC-M-214` Gus, 21/12/2026: O widget Hoje volta a ter o círculo de marcar, à direita e só nas tarefas (a conta e o compromisso não se marcam por ali). O toque risca na hora no widget, sem abrir o app, e o app grava pela fila quando abrir: a tarefa que outra pessoa da… (thread "Adicionar e marcar pelo widget" (projeto Homya): "da pra adicionar pelo widget?" e "o widget pode ficar com o circulo de marcar sim" às 07:46Z; às 07:50Z escolheu "Quando o Homya abrir" no cartão de decisão e deu ok aos prints (project-files/widget-adicionar-marcar))
