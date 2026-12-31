# Navegação, abas e menu (`shell`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: menu, abas, aba, navegação, rota, voltar, layout, topo, rolagem. Consulta rápida: `npm run context -- shell`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (1)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `shell` | Navegação (menu de baixo, voltar, abas) | — | implementada | todos |

### O que cada uma faz

- **Navegação (menu de baixo, voltar, abas)** (`shell`): Hoje · Pessoal · Casa · Compras · Dinheiro, o + flutuante, tocar na aba aberta volta ao alto, voltar com o nome de onde veio, erro da tela com Tentar de novo.

### Regras

Estado das regras das 1 funcionalidades: 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Código (8 arquivos, 715 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/MenuBrilho.tsx` | 280 | O menu de baixo. | ALTURA_MENU, MenuBrilho |
| `src/app/(abas)/_layout.tsx` | 122 | O menu de baixo (MenuBrilho): | ErrorBoundary, Abas |
| `src/components/MenuLateral.tsx` | 119 | O menu da lateral, no computador (Gus 10/12/2026: | MenuLateral |
| `src/app/_layout.tsx` | 114 | A raiz: | Raiz |
| `src/components/Logo.tsx` | 33 | A marca do Homya: | SIMBOLO_H, Simbolo, Logo |
| `src/lib/porItem.tsx` | 19 | A página de um item (/habito/[id], /conta/[id]…) é uma rota só no menu de baixo, que troca de item pelo ender… | chaveDoItem, porItem |
| `src/dados/regras/link.ts` | 16 | Links que abrem o app (testados em __tests__/link.test.ts). | conviteDoLink |
| `src/lib/caminho.ts` | 12 | O caminho que a pessoa fez entre as páginas, sem tela: | chavesDo, chegouVoltando, nomeDoVoltar |

## Testes

`__tests__/caminho.test.ts`, `__tests__/link.test.ts`, `__tests__/voltar-e-versao.test.ts`. Rodar: `npx jest __tests__/caminho.test.ts __tests__/link.test.ts __tests__/voltar-e-versao.test.ts`.

## Problemas conhecidos (5, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-087` | P1 | aberto | Duplicação confirmada; crash não reproduzido | IA-087 — P1 validar; extensão F-034 — app/(abas)/_layout.tsx 36–39 declara rotina e metas duas vezes e título Metas como Rotina. Pode gerar configuração ambígu… |
| `IA-089` | P1 | aberto | Pendente | IA-089 — P1 validar — MenuBrilho.tsx 115–127 oculta FAB por opacidade/transform e pointerEvents none; não define accessibilityElementsHidden/importantForAccess… |
| `F-013` | P2 | aberto | Bloqueado no backend | Dependente vê a aba Dinheiro, mas o banco devolve tudo vazio |
| `F-017` | P2 | aberto | Pendente | O + cobre o valor à direita em várias páginas e duplica o "Novo gasto" |
| `F-034` | P3 | aberto | Duplicação confirmada; crash não reproduzido | Rotas repetidas no menu de abas (`rotina` e `metas` duas vezes) |

## Oportunidades de evolução (9)

Estados: em análise 8, planejada 1. Nada aqui está aprovado só por estar listado. Arquivo: [shell.yaml](../../evolution/oportunidades/shell.yaml).

- `EVO-05BUXDESIG-003` [em análise] Estética/minimalismo
- `EVO-05BUXDESIG-012` [em análise] - https://developer.apple.com/design/human-interface-guidelines/layout
- `EVO-CODEXHANDO-003` [em análise] 1. Enumerar git ls-files de src/app, src/components, src/dados, __tests__, testes-web, scripts e…
- `EVO-F-013` [em análise; P2] Resolver F-013: Dependente vê a aba Dinheiro, mas o banco devolve tudo vazio
- `EVO-F-017` [em análise; P2] Resolver F-017: O + cobre o valor à direita em várias páginas e duplica o "Novo gasto"
- `EVO-F-034` [em análise; P3] Resolver F-034: Rotas repetidas no menu de abas (`rotina` e `metas` duas vezes)
- `EVO-IA-087` [em análise; P1] Resolver IA-087: app/(abas)/_layout.tsx 36–39 declara rotina e metas duas vezes e título Metas como Rotina. Pode gerar configuração…
- `EVO-IA-089` [em análise; P1] Resolver IA-089: MenuBrilho.tsx 115–127 oculta FAB por opacidade/transform e pointerEvents none; não define…
- `EVO-ROAD-R13` [planejada] Pacote R13 (evolução): navegação personalizável, catálogo, captura universal, painéis e gamificação opcional (T11/T12)

## Decisões do proprietário (6)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-053` Gus, 02/11/2026: Página nova = uma linha `Tabs.Screen` em `src/app/(abas)/_layout.tsx` (sem ela, o endereço aberto na web cai no Hoje); com item (`/habito/[id]`), `export default porItem(Pagina, 'id')` (`src/lib/porItem.tsx`), para o estado não passar de u… (main:CLAUDE.md#L167)
- `DEC-M-161` Gus, 13/12/2026: O título de cada aba é o nome do menu (Casa, Compras, Finanças, Pessoal); o Hoje fica com a saudação. A linha pequena de cima diz de quem é: o nome da casa; no Pessoal, "Só você vê"; em Finanças, o mês. O fim de toda aba se chama "Mais de … (thread "Revisar a UX do app por heurísticas" (projeto Homya): print 6 e print 8 (decisão C), Gus às 11:47Z ("ok aprovado"; "decido tudo o que voce recomendou"))
- `DEC-M-179` Gus, 14/12/2026: O menu de baixo fica na ordem Casa · Compras · Hoje · Finanças · Pessoal, com o Hoje no meio. A casa, que é o foco do produto, abre o menu; o que é da pessoa fica à direita, embaixo da foto do alto. O Pessoal troca o ícone da pessoa pelo b… (thread "Repensar o menu inferior do app" (projeto Homya): o Gus pediu uma avaliação do menu de baixo às 09:46Z e escolheu no cartão o caminho 2, "Ícones + nova ordem", às 09:54Z (prints em project-files/menu-inferior))
- `DEC-M-250` Gus, 28/12/2026: O menu de baixo fica Casa · Compras · Hoje · Finanças · Mya. A aba Mya mostra Sua Mya (o uso em %), o campo para conversar, as conversas e Mais da Mya (Conhecer a Mya do Plus, Conectar a sua IA). No alto de toda aba, o "homya." à esquerda … (thread "Enxugar o Homya para o essencial da casa" (projeto Homya): "PODEMOS COLOCAR O VOCE (DO MENU INFERIOR) NO LUGAR DA MIA (NO MENU SUPERIOR) E TROCAR DE LUGAR OS DOIS?" (00:02Z), "O BOTAO DO MENU INFERIOR DA MYA PODE SER UM ICONE COERENTE" e escolheu no cartão "B: estrelinhas" (00:07Z))
- `DEC-M-251` Gus, 28/12/2026: Cada ícone do menu de baixo fica sempre na cor da sua área: Casa verde, Compras azul, Finanças âmbar, Hoje na cor do texto e Mya rosa (tokens cat-casa, cat-compras, alerta, texto e anel-rosa). A aba aberta ganha uma pílula suave da mesma c… (thread "Enxugar o Homya para o essencial da casa" (projeto Homya): "JA QUE CADA AREA TEM SUA COR, NO MENU INFERIOR SERIA INTERESSANTE TERMOS ESSAS CORES PRA DIFERENCIAR?" (00:12Z), escolheu "B: cada ícone na cor dele" no cartão e deu "OK" ao print 9b-menu-selecionado (aba aberta))
- `DEC-M-252` Gus, 28/12/2026: As 5 abas ficam sem o título escrito (o menu de baixo já diz onde a pessoa está): Finanças fica só com o mês e as setas, e a Casa mostra o nome da casa ao lado dos rostos; as páginas de dentro mantêm o título. O cartão Seu dia do Hoje fica… (thread "Enxugar o Homya para o essencial da casa" (projeto Homya): "PARA GANHARMOS ESPAÇO NA TELA PODEMOS TIRAR ESSE HOJE ESCRITO ... SE QUISER SUGERIR MAIS COISA PRA FICAR MAIS ENXUTA" (00:15Z) e "OK" ao print 4c-hoje-sem-titulo com as 3 sugestões (00:17Z); escolheu no cartão "C: campo abaixo do cartão" (00:22Z))
