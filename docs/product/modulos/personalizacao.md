# Personalizar e aparência (`personalizacao`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: personalizar, aparência, tema, escuro, claro, cor, paleta, ordem, atalhos, esconder, mostrar, editar tela, ícone do app. Consulta rápida: `npm run context -- personalizacao`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (6)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `personalizacao` | Personalizar (uma porta só) | — | implementada | todos |
| · `personalizacao.aparencia` | Aparência (tema, cor da casa, ícone do app) | — | implementada | todos |
| · `personalizacao.atalhos` | Atalhos editáveis das seções | — | implementada | todos |
| · `personalizacao.blocos` | Blocos de cada tela (Compras) | — | implementada | todos |
| · `personalizacao.ordem` | Ordenar (arrastar) | — | implementada | todos |
| · `personalizacao.partes` | O que você usa (partes ligadas) e o que o Homya mostra primeiro | — | implementada | todos |

### O que cada uma faz

- **Personalizar (uma porta só)** (`personalizacao`): A porta é uma só, Ajustes › O que aparece nas telas (DEC-M-120; a linha "Personalizar esta tela" saiu da Rotina, a última que tinha, DEC-M-161); lá ficam Aparência, cada tela e O que você usa.
- **Aparência (tema, cor da casa, ícone do app)** (`personalizacao.aparencia`): Redesenho etapa 2 (Gus, 10/12/2026, print 18): Sua Mya no alto, o tema em pílulas (Automático, Escuro, Claro), a cor da casa em bolinhas, o fundo e o ícone do app. Tudo fica só neste aparelho.

### Regras

Estado das regras das 6 funcionalidades: 1 nos-filhos, 5 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

## Personalizações (13)

| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |
|---|---|---|---|---|---|
| `P-APARENCIA-TEMA` | Tema (Automático, Claro, Escuro) | auto (segue o sistema) | aparelho, chave homya-aparencia | aparelho | não |
| `P-APARENCIA-COR` | Cor da casa (Homya Seda, no lugar da cor de destaque) | Verde | aparelho, chave homya-aparencia (campo cor; a paleta antiga vira a cor mais perto) | aparelho | não |
| `P-APARENCIA-MYA` | Sua Mya (a cara da IA) | Seixo, olhos em traço, sem bochechas, sem enfeite, brilho em cima, cor da casa, estouro, calma, direta | aparelho, chave homya-mya | aparelho | não |
| `P-APARENCIA-FUNDO` | Fundo (Vidro ou Luz; Homya Seda) | Vidro | aparelho, chave homya-aparencia (campo fundo) | aparelho | não |
| `P-APARENCIA-DALTONISMO` | Cores para daltonismo | off | aparelho, chave homya-aparencia | aparelho | — |
| `P-APARENCIA-ICONE` | Ícone do app | H preto | sistema do celular (ícone alternativo) | aparelho | não |
| `P-FOCO-EU` | O Homya mostra primeiro (O que é meu) | desligado | banco, set_tela (tela "hoje", chave foco) | pessoa | sim |
| `P-COMPRAS-BLOCOS` | O que aparece no Mercado (dia do mercado, verba, previsão, sugestões de repetir) | todos ligados (BLOCOS_COMPRAS) | banco, set_tela (tela "compras") | pessoa | sim |
| `P-ATALHOS-PESSOAL` | Atalhos do alto do Pessoal | — | banco, set_tela (tela "hoje", com prefixo da seção; set_tela só aceita hoje, casa e compras) | pessoa | sim |
| `P-ATALHOS-DINHEIRO` | Atalhos do alto do Dinheiro (Análises, Gastos, Plano…) | — | banco, set_tela (tela "hoje", com prefixo) | pessoa | sim |
| `P-ATALHOS-CASA` | Linhas de Mais da casa | — | banco, set_tela (tela "casa") | pessoa | sim |
| `P-ORDEM` | Ordem que a pessoa escolhe (arrastar) | — | banco, função set_order (por pessoa) | pessoa | sim |
| `P-PARTES` | O que você usa (Dinheiro, Hábitos, jogo da casa) | tudo ligado | banco, função set_hide (lida por get_prefs como hide) | pessoa | sim |

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I26` | personalizacao → transversal | existente | Blocos e atalhos ligados por pessoa (set_tela, telaDe, ligadoNa) e as partes desligadas em O que você usa (perfil.ocultos). |

## Código (16 arquivos, 741 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/atalhos.ts` | 108 | Atalhos editáveis de uma seção (a fileira de fichas logo abaixo do resumo; Gus 02/11, o padrão da Casa levado… | chaveDoAtalho, nomeDoAtalho, ligadoNaSecao, naOrdemDaSecao, aVistaNaSecao, comOrdemNaSecao, ATALHOS_DO_DINHEIRO, atalhosDoDinheiro, ATALHOS_DO_PESSOAL, atalhos… |
| `src/components/eu/IconeDoApp.tsx` | 105 | Ajustes › Aparência › Ícone do app: | IconeDoApp |
| `src/components/comum/AtalhosEditaveis.tsx` | 66 | A fileira de atalhos de uma seção com a ficha "Editar" no fim (o padrão dos atalhos da Casa, Gus 01/11, levad… | AtalhosEditaveis, EscolherAtalhosDaSecao |
| `src/dados/ordem.ts` | 60 | A ordem do jeito da pessoa (L7 do PWA): | useOrdem |
| `src/dados/regras/icone.ts` | 55 | Os ícones do app (Ajustes › Aparência › Ícone do app). | ICONES_APP, iconeDaMya, ehIconeDaMya, ICONES_A_ESCOLHER, FRASE_ICONE, iconeDe, podeUsarIcone |
| `src/components/comum/ErroDaTela.tsx` | 50 | Quando uma tela quebra (o ErrorBoundary das abas, src/app/(abas)/_layout.tsx), no lugar da tela inteira em br… | ErroDaTela |
| `src/dados/icone.ts` | 43 | Trocar o ícone do app no celular (expo-alternate-app-icons). | iconeDisponivel, iconeNoCelular, trocarIcone |
| `src/app/(abas)/eu/personalizar/[secao].tsx` | 37 | Personalizar uma seção (projeto de UX, Gus 12/11): |  |
| `src/components/comum/Personalizar.tsx` | 35 | Uma porta só para personalizar (projeto de UX, Gus 12/11): | SECOES_PERSONALIZAR, ehSecaoPersonalizar, EscolherCompras |
| `src/components/comum/iconesDosAtalhos.ts` | 33 | os ícones das fichas dos atalhos editáveis (Pessoal e Finanças): | ICONES_DO_PESSOAL, ICONES_DO_DINHEIRO |
| `src/dados/regras/ordem.ts` | 32 | A ordem do jeito da pessoa (sortByOrder e saveOrder em js/ui.js do PWA), sem tela e sem rede (testado em __te… | CHAVES_ORDEM, ordenar, ordemNova, mover |
| `src/dados/telas.ts` | 31 | Editar Hoje: | useTela, useFocoEu |
| `src/app/(abas)/eu/personalizar/index.tsx` | 30 | Ajustes › O que aparece nas telas (era Ajustes › Personalizar; Homya Seda, lote 2, Gus 04/12/2026): | Pagina |
| `src/dados/regras/telas.ts` | 29 | Editar Hoje (G23 do PWA: | BLOCOS_COMPRAS, telaDe, ligadoNa, mudarNa |
| `src/components/comum/ForaDoHomya.tsx` | 15 | Leva para a aba Você quem abre uma página do que era só da pessoa (DEC-M-228, regras/soCasa.ts ehDoNivo) | ForaDoHomya |
| `src/app/(abas)/eu/aparencia.tsx` | 12 | Ajustes › Aparência (Homya Seda, redesenho etapa 2): | Pagina |

## Banco (o que o código deste módulo lê e grava)

Funções do banco: `get_orders`, `set_order`, `set_tela`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/atalhos-casa.test.ts`, `__tests__/atalhos.test.ts`, `__tests__/icone.test.ts`, `__tests__/plano.test.ts`, `__tests__/telas.test.ts`. Rodar: `npx jest __tests__/atalhos-casa.test.ts __tests__/atalhos.test.ts __tests__/icone.test.ts __tests__/plano.test.ts __tests__/telas.test.ts`.

## Problemas conhecidos (2, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-031` | P3 | corrigido | Pendente | Personalizar repete a lista (ordem e chaves) |
| `F-033` | P3 | obsoleto | Pendente | "O Homya mostra primeiro" começa em "A casa toda", contra o "você primeiro" |

## Oportunidades de evolução (9)

Estados: em análise 9. Nada aqui está aprovado só por estar listado. Arquivo: [personalizacao.yaml](../../evolution/oportunidades/personalizacao.yaml).

- `EVO-04BGAMIFIC-001` [em análise] - R045/R046: wrappers personalizar, components/comum/Personalizar.tsx, dados/telas.ts, regras/telas.ts;…
- `EVO-04BGAMIFIC-005` [em análise] Separar quatro níveis: módulos ativos, composição/ordem da navegação, painéis e filtros,…
- `EVO-05BUXDESIG-004` [em análise] Hick: agrupar e priorizar escolhas sem esconder recursos; Fitts: alvos confortáveis e sem sobreposição;…
- `EVO-CBENCHMARK-010` [em análise] - **O que aprender**: o que é de organização pessoal não deve mexer na vista do outro (o Homya já faz isso…
- `EVO-CROADMAP-001` [em análise] Ordem por impacto e esforço. Itens com mudança de layout precisam do print e do ok do Gus antes de ir para a…
- `EVO-F-031` [em análise; P3] Resolver F-031: Personalizar repete a lista (ordem e chaves)
- `EVO-F-033` [em análise; P3] Resolver F-033: "O Homya mostra primeiro" começa em "A casa toda", contra o "você primeiro"
- `EVO-OPERACAOCI-024` [em análise] Antes de certificar backend
- `EVO-P-08` [em análise] P-08 Personalização

## Decisões do proprietário (16)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-002` Gus, 01/11/2026: Identidade "Suave" (Gus 01/11, inspirada no Lóvi; substitui o estilo Ticto): fundo branco quente `#FEFCFB` (Prussian Blue `#0A1128` no escuro, Gus 01/11), itens em pílulas (main:CLAUDE.md#L15)
- `DEC-004` Gus, 01/11/2026: Cores (Gus 01/11): a cor de destaque a pessoa escolhe em Aparência (`PALETAS`: Índigo `#545CE7`, Verde `#25A18E`, Rosa `#C96480`; no (main:CLAUDE.md#L21)
- `DEC-005` Gus, 01/11/2026: Nenhuma seção tem cor própria (Gus 01/11): o ícone e o círculo de (main:CLAUDE.md#L24)
- `DEC-011` Gus, 01/11/2026: Aparência (Gus 01/11): o tema (Automático, Claro ou Escuro), a cor de destaque (`EscolherPaleta`) e as Cores do Plus; o daltonismo segue desligado (`TemaProvider`). (main:CLAUDE.md#L45)
- `DEC-012` Gus, 01/11/2026: Um tema só (Gus 01/11): Pôr do sol e Noite calma saíram. (main:CLAUDE.md#L46)
- `DEC-028` Gus, 12/11/2026: Uma porta só para personalizar (projeto de UX, Gus 12/11): toda seção termina com "Personalizar esta tela" (`PersonalizarTela`, `comum/Personalizar.tsx`), (main:CLAUDE.md#L102)
- `DEC-044` Gus, 02/11/2026: A fileira é editável (Gus 02/11, como a da Casa): `AtalhosEditaveis` (`components/comum`) com a ficha "Editar" no fim, que abre Personalizar da seção; quais aparecem e a ordem (main:CLAUDE.md#L142)
- `DEC-045` Gus, 12/11/2026: por pessoa (`EscolherAtalhosDaSecao`); ficha só com contorno, sem fundo (Gus 12/11); seção nova = uma `Secao` em `regras/atalhos.ts` (prefixo próprio na tela "hoje" de `set_tela`, que só aceita hoje, casa e compras). (main:CLAUDE.md#L143)
- `DEC-049` Gus, 02/11/2026: (o que pede atenção no detalhe, em vermelho), no fim do Hoje por padrão (Gus 02/11); Personalizar › Hoje (`EscolherResumo`) escolhe quais cartões, a ordem (main:CLAUDE.md#L154)
- `DEC-051` Gus, 16/11/2026: Atalhos: até 4 à vista (Gus 16/11, lei de Hick): `Atalhos` com `aVista={4}` mostra 4 e um "Mais", que abre o resto ali mesmo (o "Editar" (main:CLAUDE.md#L160)
- `DEC-069` Gus, 01/11/2026: A grade Ícone do app fica abaixo do Tema: Preto (o padrão do `app.json`, Gus 01/11), Branco, as 6 cores de destaque no branco quente com o brilho do alto (Índigo claro…), as mesmas lisas e a Noite (lilás, azul e violeta), (main:LEIA-ME.md#L297)
- `DEC-M-039` Gus, 06/12/2026: O ícone do app passa a ser o "homya." escrito, branco no preto com o ponto verde (o H sai do padrão). Em Aparência dá para escolher o ponto nas outras cores da casa (azul, âmbar, ametista; Plus), o "homya." no fundo branco e o H no preto e… (thread "Ajustar visual, ícone e guia de uso" (projeto Homya), retornos de teste e mensagem do Gus às 12:56Z ("gostei das versoes menos das do fundo verde, pode tirar elas e prosseguir"), prints em project-files/ajustes-visual-icone/6-icone-candidatos-v2-liso.png)
- `DEC-M-044` Gus, 06/12/2026: Além da Luz, o fundo da Seda pode ser um de dois papéis de parede "dobras" bem escuros, Curva e Dobra: quase tudo preto, a luz só na borda das folhas, sem traço solto, na cor da casa (o fio de luz é laranja no verde, azul e ametista, e azu… (thread "Criar papéis de parede no estilo das dobras" (projeto Homya), mensagens do Gus às 13:51Z ("siga o padrão que eu enviei da apple, com aquele gradiente e uma escuridão profunda pra só aparecer detalhes no wallpaper, sem traços avulsos") e 14:01Z ("gostei da versão bem escuro, das duas, pode pôr essas duas como opção no app? dá pra ter variações de cores delas?"), 14:13Z ("ok mas pode escurecer mais") e 14:40Z ("nível 1 está bom"); prints em project-files/papeis-de-parede-dobras/v2 e no-app-real/mais-escuro)
- `DEC-M-055` Gus, 07/12/2026: O ícone padrão do app volta a ser o H branco no preto (o de antes do "homya.", os mesmos arquivos). O "homya." escrito fica para escolher em Aparência: o ponto verde (o que foi padrão por um dia) e o fundo branco para todo mundo, o ponto a… (thread "Voltar o ícone do H como padrão" (projeto Homya), mensagem do Gus às 00:21Z ("vou querer o icone anterior como padrao, somente o H"))
- `DEC-M-176` Gus, 13/12/2026: No tema escuro, o fundo padrão passa a ser o papel de parede Vidro, um por cor da casa (ametista: arcos de vidro fumê; verde: curvas com reflexo esmeralda; âmbar: planos grafite e âmbar; azul: planos azuis), no lugar da Curva e da Dobra (D… (thread "Trocar os papéis de parede pelos novos" (projeto Homya), mensagem do Gus às 22:19Z ("substitua os papeis de parede atuais por esse"), com 4 imagens anexadas: "Arcos de vidro fumê em ametista", "Curvas de vidro e reflexo esmeralda", "Planos de vidro grafite e âmbar" e "Planos de vidro azul no escuro")
- `DEC-M-195` Gus, 14/12/2026: O papel de parede Vidro passa a valer também no tema claro: planos de vidro perolado com a luz embaixo, um por cor da casa (âmbar, verde, ametista e azul), no lugar da Luz. O claro deixa de cair sempre na Luz; a Luz continua à escolha em A… (thread "Fazer o papel de parede Vidro aparecer" (projeto Homya), mensagem do Gus às 11:08Z ("vou te mandar os papeis de parede do claro tambem"), com 4 imagens anexadas: "Escultura de vidro em luz suave" (âmbar), "Escultura de vidro perolado com reflexo esmeralda" (verde), "Escultura de vidro em luz pérola" (ametista) e "Escultura de vidro em luz perolada" (azul))
