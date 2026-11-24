# Rastro de `main:docs/audit/DESIGN-SYSTEM.md`

Autor: Claude (auditoria de lançamento, PR #227). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, fix/ia-001-compras-sem-preco, audit/operacao-ci-cd, audit/backend-r0-r1, claude/project-thread-jxnte6, main.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | Referência: o `CLAUDE.md` do homya-app (tema Suave, tokens em `src/tema/tokens.ts`, régua 4 · 8 · 12 · 16 · 24 · 32, Lucide, AA). Método:… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 10 | tabela | ¦ Cor só por token ¦ busca por cor hexadecimal nos `.tsx` fora de `src/tema`, widgets, bordas e logotipos ¦ 5 ocorrências: 4 são as cores… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 11 | tabela | ¦ Peso da letra pela família ¦ `font-bold` no código ¦ 0 ocorrências ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 12 | tabela | ¦ Tamanho de letra por papel ¦ `fontSize` solto ¦ 0; 8 `text-[n]` (números que encolhem quando longos no `Cartao` e no anel, avatar de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 13 | tabela | ¦ Ícones do Lucide ¦ emoji e símbolos em `src/app` e `src/components` ¦ emoji só no avatar e no símbolo da casa (conteúdo da pessoa,… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 14 | tabela | ¦ Contraste AA ¦ `__tests__/tokens.test.ts` confere cada par em todas as paletas ¦ passa (suíte verde: 111 arquivos, 936 testes) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 15 | tabela | ¦ Papel de acessibilidade em tudo que se toca ¦ 224 `Pressable`, 223 com `accessibilityRole` (falta 1 em `LinhaItem.tsx`, que é a linha… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 16 | tabela | ¦ Rótulos para leitor de tela ¦ 269 `accessibilityLabel` ¦ bom; o dia da semana do Hoje lê "Hoje, segunda, 24, com algo feito" ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 17 | tabela | ¦ Área de toque ¦ 17 `hitSlop` nos ícones pequenos; nenhum `Pressable` com altura abaixo de 44 px achado ¦ bom ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 18 | tabela | ¦ Tema escuro ¦ todas as rotas em 344 px escuro ¦ nenhum texto ilegível visto; brilho do alto discreto ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 19 | tabela | ¦ Larguras pequenas ¦ 320, 344 e 375 px ¦ nenhuma página mais larga que a tela (CI e esta auditoria) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 20 | tabela | ¦ Fichas numa linha só ¦ todas as fileiras rolam para o lado ¦ confere nos prints ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 26 | tabela | ¦ D-1 ¦ Margem de 20 px (`mb-5`, `px-5`, `mt-5`…) fora da régua 4 · 8 · 12 · 16 · 24 · 32 ¦ 107 ocorrências; `mb-5` em 78 (ex.:… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 27 | tabela | ¦ D-2 ¦ Sombra com cor fixa `#3C3C6E` ¦ `src/app/(abas)/index.tsx:536` (dia escolhido na semana do Hoje) ¦ F-043 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 28 | tabela | ¦ D-3 ¦ "★" como caractere nas notas de filmes, no lugar do ícone ¦ `src/components/casa/Filmes.tsx:221,257,331,388` ¦ F-044 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 29 | tabela | ¦ D-4 ¦ Barra cheia sempre verde, também para limite estourado ¦ `ui/Graficos.tsx:301` ¦ F-005 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 30 | tabela | ¦ D-5 ¦ Duas camadas de fichas iguais em Tarefas (Todas · Hoje e Seu · Da casa · Tudo) ¦ `tarefas.tsx` ¦ F-018 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 31 | tabela | ¦ D-6 ¦ Personalizar repete a lista para ordem e para ligar ¦ `eu/personalizar/[secao].tsx` ¦ F-031 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 32 | tabela | ¦ D-7 ¦ Rodapé translúcido sobre a lista no Mercado ¦ `mercado.tsx` ¦ F-030 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 33 | tabela | ¦ D-8 ¦ O + cobre o valor à direita no fim de algumas listas ¦ `MenuBrilho.tsx` ¦ F-017 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 34 | tabela | ¦ D-9 ¦ Mesma medida com dois valores ("Em dia" 88% e 96%) ¦ Casa e Quem fez o quê ¦ F-019 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 40 | tabela | ¦ 1.4.3 Contraste ¦ atende (teste automático) ¦ `tokens.test.ts` ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 41 | tabela | ¦ 1.4.4 Redimensionar texto ¦ não verificado; alturas fixas em cartões e no anúncio ¦ F-010 (BLOQUEADO na web) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 42 | tabela | ¦ 1.4.10 Reflow ¦ atende até 320 px ¦ PDF 07 ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 43 | tabela | ¦ 2.5.5 Tamanho do alvo (AAA, referência da Apple 44 pt) ¦ atende nos itens vistos ¦ `hitSlop`, `CaixaDoIcone` 44 px ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 44 | tabela | ¦ 4.1.2 Nome, papel, valor ¦ atende na maioria; chaves com `role="switch"` ¦ varredura ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 45 | tabela | ¦ 2.3.3 Movimento ¦ o Reanimated respeita "reduzir movimento" ¦ `ui/Movimento.tsx` ¦ | EVO-CDESIGNSYST-001 |
| 46 | tabela | ¦ 1.3.1 Estrutura ¦ títulos de bloco pela `Divisoria`; conferir se o leitor anuncia como cabeçalho (`accessibilityRole="header"`) ¦… | EVO-CDESIGNSYST-002 |
| 47 | tabela | ¦ 3.3.1 Identificação de erro ¦ erro embaixo do campo, em texto ¦ padrão do `Campo` ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 48 | tabela | ¦ Leitor de tela real (VoiceOver, TalkBack) ¦ não testado ¦ BLOQUEADO (aparelho) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 52 | item | 1. Acrescentar a `Barra` um `sentido` (meta ou limite) e um teste de cor (F-005). | EVO-CDESIGNSYST-003 |
| 53 | item | 2. Trocar `mb-5` e parentes por `mb-4` ou `mb-6` conforme a régua, com uma regra do lint que avise `-5`, `-7`, `-10` em margens (F-042). | EVO-CDESIGNSYST-004 |
| 54 | item | 3. Um token de sombra (`sombra-suave`) para os poucos lugares com elevação (F-043). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 55 | item | 4. Ícone `Star` do Lucide nas notas (F-044). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 56 | item | 5. Espaço no fim da `Tela` igual à altura do + quando ele aparece (F-017). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 57 | item | 6. Um teste de "letra grande" nas telas do CI com o zoom de texto do navegador em 200%, como aproximação do Dynamic Type (F-010). | sem proposta: contexto, evidência ou método (sem ação proposta) |
