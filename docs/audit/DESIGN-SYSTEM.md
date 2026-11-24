# Consistência visual, design system e acessibilidade (passada 6)

Referência: o `CLAUDE.md` do homya-app (tema Suave, tokens em `src/tema/tokens.ts`, régua 4 · 8 · 12 · 16 · 24 · 32, Lucide, AA).
Método: varredura do código em 24/11/2026 e leitura dos 306 prints (claro 375, escuro 344, 320 px).

## O que está consistente (MANTER)

| Regra | Como foi conferido | Resultado |
|---|---|---|
| Cor só por token | busca por cor hexadecimal nos `.tsx` fora de `src/tema`, widgets, bordas e logotipos | 5 ocorrências: 4 são as cores oficiais do logotipo do Google (correto) e 1 sombra fixa (F-043) |
| Peso da letra pela família | `font-bold` no código | 0 ocorrências |
| Tamanho de letra por papel | `fontSize` solto | 0; 8 `text-[n]` (números que encolhem quando longos no `Cartao` e no anel, avatar de emoji): aceitáveis e documentados |
| Ícones do Lucide | emoji e símbolos em `src/app` e `src/components` | emoji só no avatar e no símbolo da casa (conteúdo da pessoa, permitido); "★" como texto nas notas de Filmes (F-044) |
| Contraste AA | `__tests__/tokens.test.ts` confere cada par em todas as paletas | passa (suíte verde: 111 arquivos, 936 testes) |
| Papel de acessibilidade em tudo que se toca | 224 `Pressable`, 223 com `accessibilityRole` (falta 1 em `LinhaItem.tsx`, que é a linha toda e já tem o círculo com papel) | bom |
| Rótulos para leitor de tela | 269 `accessibilityLabel` | bom; o dia da semana do Hoje lê "Hoje, segunda, 24, com algo feito" |
| Área de toque | 17 `hitSlop` nos ícones pequenos; nenhum `Pressable` com altura abaixo de 44 px achado | bom |
| Tema escuro | todas as rotas em 344 px escuro | nenhum texto ilegível visto; brilho do alto discreto |
| Larguras pequenas | 320, 344 e 375 px | nenhuma página mais larga que a tela (CI e esta auditoria) |
| Fichas numa linha só | todas as fileiras rolam para o lado | confere nos prints |

## O que foge do padrão

| ID | O quê | Onde | Achado |
|---|---|---|---|
| D-1 | Margem de 20 px (`mb-5`, `px-5`, `mt-5`…) fora da régua 4 · 8 · 12 · 16 · 24 · 32 | 107 ocorrências; `mb-5` em 78 (ex.: `ui/Etapas.tsx:90`, `ui/Excluir.tsx:29`) | F-042 |
| D-2 | Sombra com cor fixa `#3C3C6E` | `src/app/(abas)/index.tsx:536` (dia escolhido na semana do Hoje) | F-043 |
| D-3 | "★" como caractere nas notas de filmes, no lugar do ícone | `src/components/casa/Filmes.tsx:221,257,331,388` | F-044 |
| D-4 | Barra cheia sempre verde, também para limite estourado | `ui/Graficos.tsx:301` | F-005 |
| D-5 | Duas camadas de fichas iguais em Tarefas (Todas · Hoje e Seu · Da casa · Tudo) | `tarefas.tsx` | F-018 |
| D-6 | Personalizar repete a lista para ordem e para ligar | `eu/personalizar/[secao].tsx` | F-031 |
| D-7 | Rodapé translúcido sobre a lista no Mercado | `mercado.tsx` | F-030 |
| D-8 | O + cobre o valor à direita no fim de algumas listas | `MenuBrilho.tsx` | F-017 |
| D-9 | Mesma medida com dois valores ("Em dia" 88% e 96%) | Casa e Quem fez o quê | F-019 |

## Acessibilidade (WCAG 2.1 AA e Apple HIG)

| Critério | Situação | Evidência |
|---|---|---|
| 1.4.3 Contraste | atende (teste automático) | `tokens.test.ts` |
| 1.4.4 Redimensionar texto | não verificado; alturas fixas em cartões e no anúncio | F-010 (BLOQUEADO na web) |
| 1.4.10 Reflow | atende até 320 px | PDF 07 |
| 2.5.5 Tamanho do alvo (AAA, referência da Apple 44 pt) | atende nos itens vistos | `hitSlop`, `CaixaDoIcone` 44 px |
| 4.1.2 Nome, papel, valor | atende na maioria; chaves com `role="switch"` | varredura |
| 2.3.3 Movimento | o Reanimated respeita "reduzir movimento" | `ui/Movimento.tsx` |
| 1.3.1 Estrutura | títulos de bloco pela `Divisoria`; conferir se o leitor anuncia como cabeçalho (`accessibilityRole="header"`) | INVESTIGAR no aparelho |
| 3.3.1 Identificação de erro | erro embaixo do campo, em texto | padrão do `Campo` |
| Leitor de tela real (VoiceOver, TalkBack) | não testado | BLOQUEADO (aparelho) |

## Recomendações para o design system

1. Acrescentar a `Barra` um `sentido` (meta ou limite) e um teste de cor (F-005).
2. Trocar `mb-5` e parentes por `mb-4` ou `mb-6` conforme a régua, com uma regra do lint que avise `-5`, `-7`, `-10` em margens (F-042).
3. Um token de sombra (`sombra-suave`) para os poucos lugares com elevação (F-043).
4. Ícone `Star` do Lucide nas notas (F-044).
5. Espaço no fim da `Tela` igual à altura do + quando ele aparece (F-017).
6. Um teste de "letra grande" nas telas do CI com o zoom de texto do navegador em 200%, como aproximação do Dynamic Type (F-010).
