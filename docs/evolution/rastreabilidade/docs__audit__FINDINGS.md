# Rastro de `main:docs/audit/FINDINGS.md`

Autor: Claude (auditoria de lançamento, PR #227). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, fix/ia-001-compras-sem-preco, audit/operacao-ci-cd, audit/backend-r0-r1, claude/project-thread-jxnte6, main.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | Auditoria de 24/11/2026, feita sobre a `main` do `homya-app` (commit da branch `claude/project-thread-jxnte6`). Cada achado tem os 16… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 7 | paragrafo | **Como ler o tipo de cada achado** | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 8 | item | - **Comprovado**: reproduzido na tela, no banco ou no código com o caminho exato. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 9 | item | - **Hipótese**: o código ou o comportamento sugere o problema, mas falta um teste com pessoas ou num aparelho. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 10 | item | - **Preferência**: opinião de design sem dano medido; fica registrada, nunca como prioridade alta. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 12 | paragrafo | **Prioridades**: P0 impede o lançamento · P1 resolver antes de lançar · P2 logo depois (primeiras semanas) · P3 próximo ciclo · P4 ideia… | EVO-CFINDINGS-001 |
| 21 | tabela | ¦ F-001 ¦ P0 ¦ MELHORAR ¦ Comprovado ¦ Abrir um item das Compras sem preço por mercado quebra a tela (em produção desde 02/11) ¦ | EVO-F-001 |
| 22 | tabela | ¦ F-002 ¦ P0 ¦ REDESENHAR ¦ Comprovado ¦ "Esqueci a senha" não leva a lugar nenhum: não há tela de nova senha ¦ | EVO-F-002 |
| 23 | tabela | ¦ F-003 ¦ P0 ¦ MELHORAR ¦ Comprovado ¦ Ficha das lojas e respostas de privacidade contradizem o app (anúncios e compras no app) ¦ | EVO-F-003 |
| 24 | tabela | ¦ F-004 ¦ P1 ¦ MELHORAR ¦ Comprovado ¦ Android com o ID de exemplo do AdMob na configuração ¦ | EVO-F-004 |
| 25 | tabela | ¦ F-005 ¦ P1 ¦ MELHORAR ¦ Comprovado ¦ Barra que passa de 100% fica verde (verba estourada parece "tudo certo") ¦ | EVO-F-005 |
| 26 | tabela | ¦ F-006 ¦ P1 ¦ REDESENHAR ¦ Comprovado ¦ Números de Dinheiro mudam de uma página para outra sem dizer o filtro ¦ | EVO-F-006 |
| 27 | tabela | ¦ F-007 ¦ P1 ¦ MELHORAR ¦ Comprovado ¦ Textos do Plus prometem o que o app não faz (aviso 2 dias antes; cancelar no site) ¦ | EVO-F-007 |
| 28 | tabela | ¦ F-008 ¦ P1 ¦ INVESTIGAR ¦ Comprovado ¦ Na web todo mundo é Plus de graça; precisa de decisão para o lançamento ¦ | EVO-F-008 |
| 29 | tabela | ¦ F-009 ¦ P1 ¦ MELHORAR ¦ Comprovado ¦ Um responsável rebaixa outro adulto a dependente num toque, sem aviso nem desfazer ¦ | EVO-F-009 |
| 30 | tabela | ¦ F-010 ¦ P1 ¦ INVESTIGAR ¦ Hipótese ¦ Letra ampliada do sistema (Dynamic Type) não foi conferida e há alturas fixas ¦ | EVO-F-010 |
| 31 | tabela | ¦ F-011 ¦ P1 ¦ INVESTIGAR ¦ Hipótese ¦ Dados sensíveis (ciclo, humor, remédios) sem consentimento próprio (LGPD art. 11) ¦ | EVO-F-011 |
| 32 | tabela | ¦ F-012 ¦ P1 ¦ INVESTIGAR ¦ Comprovado ¦ Erros da web não chegam ao Sentry (só um erro de teste lá; o erro F-001 está só no banco) ¦ | EVO-F-012 |
| 33 | tabela | ¦ F-013 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ Dependente vê a aba Dinheiro, mas o banco devolve tudo vazio ¦ | EVO-F-013 |
| 34 | tabela | ¦ F-014 ¦ P2 ¦ INVESTIGAR ¦ Hipótese ¦ Dependente não consegue excluir o próprio gasto ¦ | EVO-F-014 |
| 35 | tabela | ¦ F-015 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ Sair é um toque só, sem avisar do que ainda não subiu, e deixa a cópia no aparelho ¦ | EVO-F-015 |
| 36 | tabela | ¦ F-016 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ Ajuda aponta caminhos antigos; Novidades paradas na versão 0.1 de 21/10 ¦ | EVO-F-016 |
| 37 | tabela | ¦ F-017 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ O + cobre o valor à direita em várias páginas e duplica o "Novo gasto" ¦ | EVO-F-017 |
| 38 | tabela | ¦ F-018 ¦ P2 ¦ SIMPLIFICAR ¦ Comprovado ¦ Tarefas com três camadas de filtro ¦ | EVO-F-018 |
| 39 | tabela | ¦ F-019 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ "Em dia" mostra 88% na Casa e 96% em Quem fez o quê ¦ | EVO-F-019 |
| 40 | tabela | ¦ F-020 ¦ P3 ¦ SIMPLIFICAR ¦ Comprovado ¦ "Sequência" quer dizer duas coisas (dias no app e hábito) ¦ | EVO-F-020 |
| 41 | tabela | ¦ F-021 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ Análises inteiras borradas no Grátis: a pessoa não vê nem o próprio mês ¦ | EVO-F-021 |
| 42 | tabela | ¦ F-022 ¦ P2 ¦ INVESTIGAR ¦ Comprovado ¦ Compartilhar preços das notas vem ligado ¦ | EVO-F-022 |
| 43 | tabela | ¦ F-023 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ Avisos de segurança do banco (senha vazada, search_path, tabelas sem regra) ¦ | EVO-F-023 |
| 44 | tabela | ¦ F-024 ¦ P2 ¦ INVESTIGAR ¦ Comprovado ¦ Anúncio acima do cartão principal do Hoje ¦ | EVO-F-024 |
| 45 | tabela | ¦ F-025 ¦ P2 ¦ INVESTIGAR ¦ Comprovado ¦ Grátis vê "Como ganhar moedas" com progresso (moedas são só do Plus) ¦ | EVO-F-025 |
| 46 | tabela | ¦ F-026 ¦ P2 ¦ ACRESCENTAR ¦ Comprovado ¦ Sem convite com recompensa nem medição do funil ¦ | EVO-F-026 |
| 47 | tabela | ¦ F-027 ¦ P2 ¦ ACRESCENTAR ¦ Comprovado ¦ Conflito entre moradores: a última gravação vence sem aviso ¦ | EVO-F-027 |
| 48 | tabela | ¦ F-028 ¦ P2 ¦ MELHORAR ¦ Comprovado ¦ Página de item que não existe diz "foi excluído" ¦ | EVO-F-028 |
| 49 | tabela | ¦ F-029 ¦ P3 ¦ MELHORAR ¦ Comprovado ¦ "Meta" na Dieta, contra o glossário ¦ | EVO-F-029 |
| 50 | tabela | ¦ F-030 ¦ P3 ¦ MELHORAR ¦ Comprovado ¦ Rodapé translúcido do Mercado sobre a lista ¦ | EVO-F-030 |
| 51 | tabela | ¦ F-031 ¦ P3 ¦ SIMPLIFICAR ¦ Comprovado ¦ Personalizar repete a lista (ordem e chaves) ¦ | EVO-F-031 |
| 52 | tabela | ¦ F-032 ¦ P3 ¦ ACRESCENTAR ¦ Comprovado ¦ Página Bolsos não cria bolso ¦ | EVO-F-032 |
| 53 | tabela | ¦ F-033 ¦ P3 ¦ MELHORAR ¦ Comprovado ¦ "O Homya mostra primeiro" começa em "A casa toda", contra o "você primeiro" ¦ | EVO-F-033 |
| 54 | tabela | ¦ F-034 ¦ P3 ¦ REMOVER ¦ Comprovado ¦ Rotas repetidas no menu de abas (`rotina` e `metas` duas vezes) ¦ | EVO-F-034 |
| 55 | tabela | ¦ F-035 ¦ P3 ¦ INVESTIGAR ¦ Hipótese ¦ Prévia "Como funciona" não apareceu no primeiro acesso sem internet ¦ | EVO-F-035 |
| 56 | tabela | ¦ F-036 ¦ P3 ¦ MELHORAR ¦ Comprovado ¦ Análises vazias pedem "use a seta" ¦ | EVO-F-036 |
| 57 | tabela | ¦ F-037 ¦ P3 ¦ MELHORAR ¦ Comprovado ¦ Sono "0 de 7 noites" ambíguo ¦ | EVO-F-037 |
| 58 | tabela | ¦ F-038 ¦ P3 ¦ MELHORAR ¦ Comprovado ¦ Comentário de `anuncios.ts` diz que o SDK não entrou (entrou) ¦ | EVO-F-038 |
| 59 | tabela | ¦ F-039 ¦ P3 ¦ ACRESCENTAR ¦ Comprovado ¦ CI de telas não tem dados para corrida, matéria, projeto, nota e filme ¦ | EVO-F-039 |
| 60 | tabela | ¦ F-040 ¦ P4 ¦ ACRESCENTAR ¦ Hipótese ¦ Dia livre da sequência no app novo ¦ | EVO-F-040 |
| 61 | tabela | ¦ F-041 ¦ P4 ¦ INTEGRAR ¦ Hipótese ¦ Lista de compras a partir da Dieta e da Rotina no Hoje ¦ | EVO-F-041 |
| 62 | tabela | ¦ F-042 ¦ P3 ¦ MELHORAR ¦ Comprovado ¦ Margem de 20 px fora da régua de espaço (107 lugares) ¦ | EVO-F-042 |
| 63 | tabela | ¦ F-043 ¦ P4 ¦ MELHORAR ¦ Comprovado ¦ Sombra com cor fixa na semana do Hoje ¦ | EVO-F-043 |
| 64 | tabela | ¦ F-044 ¦ P4 ¦ MELHORAR ¦ Comprovado ¦ Estrela como caractere nas notas de filmes, não ícone ¦ | EVO-F-044 |
| 65 | tabela | ¦ M-001 a M-010 ¦ — ¦ MANTER ¦ Comprovado ¦ O que funciona bem e deve ficar (fim do arquivo) ¦ | EVO-CFINDINGS-002 |
| 71 | bloco | ### F-001 · P0 · MELHORAR · Comprovado - **Localização**: Compras › tocar no nome de um item da lista (janela Item). - **Arquivo**:… | EVO-F-001 |
| 87 | bloco | ### F-002 · P0 · REDESENHAR · Comprovado - **Localização**: Entrar › Esqueci a senha. - **Arquivo**: `src/dados/entrar.ts:46`… | EVO-F-002 |
| 103 | bloco | ### F-003 · P0 · MELHORAR · Comprovado - **Localização**: textos das lojas e respostas de privacidade. - **Arquivo**: `lojas/ficha.md`;… | EVO-F-003 |
| 121 | bloco | ### F-004 · P1 · MELHORAR · Comprovado - **Localização**: configuração do app Android. - **Arquivo**: `app.json` (`androidAppId:… | EVO-F-004 |
| 137 | bloco | ### F-005 · P1 · MELHORAR · Comprovado - **Localização**: barras de progresso (verba das Compras, limites do Dinheiro, verba da Dieta,… | EVO-F-005 |
| 153 | bloco | ### F-006 · P1 · REDESENHAR · Comprovado - **Localização**: Dinheiro (capa), Dinheiro › Gastos, Plano e Análises. - **Arquivo**:… | EVO-F-006 |
| 169 | bloco | ### F-007 · P1 · MELHORAR · Comprovado - **Localização**: Plus › Perguntas. - **Arquivo**: `src/dados/regras/planos.ts:68` ("Avisamos 2… | EVO-F-007 |
| 185 | bloco | ### F-008 · P1 · INVESTIGAR · Comprovado - **Localização**: web (homya.app). - **Arquivo**: `src/dados/regras/planos.ts`… | EVO-F-008 |
| 201 | bloco | ### F-009 · P1 · MELHORAR · Comprovado - **Localização**: Casa › Quem mora › morador › Nível de acesso. - **Arquivo**:… | EVO-F-009 |
| 217 | bloco | ### F-010 · P1 · INVESTIGAR · Hipótese - **Localização**: todo o app. - **Arquivo**: `tailwind.config.js` (tamanhos fixos); nenhum uso de… | EVO-F-010 |
| 233 | bloco | ### F-011 · P1 · INVESTIGAR · Hipótese - **Localização**: hábitos de ciclo, humor e remédios; privacidade. - **Arquivo**:… | EVO-F-011 |
| 249 | bloco | ### F-012 · P1 · INVESTIGAR · Comprovado - **Localização**: monitoramento de erros. - **Arquivo**: `src/dados/erros.ts`,… | EVO-F-012 |
| 267 | bloco | ### F-013 · P2 · MELHORAR · Comprovado - **Localização**: menu de baixo, para dependente. - **Arquivo**:… | EVO-F-013 |
| 282 | bloco | ### F-014 · P2 · INVESTIGAR · Hipótese - **Localização**: Dinheiro › gasto › Excluir, para dependente com `bills` ligado. - **Arquivo**:… | EVO-F-014 |
| 296 | bloco | ### F-015 · P2 · MELHORAR · Comprovado - **Localização**: Seu perfil › Sair. - **Arquivo**: `src/dados/sessao.tsx:138`;… | EVO-F-015 |
| 312 | bloco | ### F-016 · P2 · MELHORAR · Comprovado - **Localização**: Seu perfil › Ajuda e Novidades. - **Arquivo**: `src/dados/regras/ajuda.ts:78-94`… | EVO-F-016 |
| 328 | bloco | ### F-017 · P2 · MELHORAR · Comprovado - **Localização**: Carro, Dieta, Cômodo (Feito aqui), Dinheiro › Categoria. - **Arquivo**:… | EVO-F-017 |
| 344 | bloco | ### F-018 · P2 · SIMPLIFICAR · Comprovado - **Localização**: Tarefas. - **Arquivo**: `src/app/(abas)/tarefas.tsx`. - **Situação atual**:… | EVO-F-018 |
| 360 | bloco | ### F-019 · P2 · MELHORAR · Comprovado - **Localização**: Casa (capa) e Casa › Quem fez o quê. - **Situação atual**: "Em dia 88%" na Casa;… | EVO-F-019 |
| 376 | bloco | ### F-020 · P3 · SIMPLIFICAR · Comprovado - **Localização**: Casa › Pontos e prêmios ("Sua sequência"), página do hábito (bloco… | EVO-F-020 |
| 392 | bloco | ### F-021 · P2 · MELHORAR · Comprovado - **Localização**: Dinheiro › Análises no Grátis. - **Situação atual**: a página inteira fica… | EVO-F-021 |
| 408 | bloco | ### F-022 · P2 · INVESTIGAR · Comprovado - **Localização**: Ajustes › Compartilhar os preços das notas. - **Situação atual**: vem ligado. -… | EVO-F-022 |
| 424 | bloco | ### F-023 · P2 · MELHORAR · Comprovado - **Localização**: banco (Supabase homya-app). - **Situação atual**: os avisos do Supabase listam:… | EVO-F-023 |
| 439 | bloco | ### F-024 · P2 · INVESTIGAR · Comprovado - **Localização**: alto de toda seção no Grátis do celular (`AnuncioDaTela`). - **Situação… | EVO-F-024 |
| 454 | bloco | ### F-025 · P2 · INVESTIGAR · Comprovado - **Localização**: Seu perfil › Recompensas › Como ganhar moedas, no Grátis. - **Situação atual**:… | EVO-F-025 |
| 469 | bloco | ### F-026 · P2 · ACRESCENTAR · Comprovado - **Localização**: convite e medição. - **Situação atual**: `usage_events` em produção: 15… | EVO-F-026 |
| 485 | bloco | ### F-027 · P2 · ACRESCENTAR · Comprovado - **Localização**: gravações da fila. - **Arquivo**: `src/dados/fila.ts:115-150`,… | EVO-F-027 |
| 501 | bloco | ### F-028 · P2 · MELHORAR · Comprovado - **Localização**: páginas com `[id]` (conta, objetivo, filme, nota). - **Situação atual**: endereço… | EVO-F-028 |
| 517 | bloco | ### F-029 · P3 · MELHORAR · Comprovado - **Localização**: hábito Dieta. **Arquivo**: `src/components/eu/Registrar.tsx` e `FormDieta.tsx`. -… | EVO-F-029 |
| 523 | bloco | ### F-030 · P3 · MELHORAR · Comprovado - **Localização**: Compras › Mercado. **Arquivo**: `src/app/(abas)/mercado.tsx`. - **Situação… | EVO-F-030 |
| 529 | bloco | ### F-031 · P3 · SIMPLIFICAR · Comprovado - **Localização**: Seu perfil › Ajustes › Personalizar › seção. **Arquivo**:… | EVO-F-031 |
| 535 | bloco | ### F-032 · P3 · ACRESCENTAR · Comprovado - **Localização**: Dinheiro › Bolsos. **Arquivo**: `src/app/(abas)/financas/bolsos.tsx`. -… | EVO-F-032 |
| 541 | bloco | ### F-033 · P3 · MELHORAR · Comprovado - **Localização**: Personalizar › O que você usa › "O Homya mostra primeiro". **Arquivo**:… | EVO-F-033 |
| 546 | bloco | ### F-034 · P3 · REMOVER · Comprovado - **Localização**: `src/app/(abas)/_layout.tsx`. **Situação atual**: `Tabs.Screen` de `rotina` e… | EVO-F-034 |
| 549 | bloco | ### F-035 · P3 · INVESTIGAR · Hipótese - **Localização**: primeira visita a cada seção (`Previa`). **Situação atual**: no roteiro "novo"… | EVO-F-035 |
| 552 | bloco | ### F-036 · P3 · MELHORAR · Comprovado - **Localização**: Análises sem dados. **Evidência**: E05-027, Q novo (E05-039). **Situação atual**:… | EVO-F-036 |
| 555 | bloco | ### F-037 · P3 · MELHORAR · Comprovado - **Localização**: hábito Sono. **Evidência**: E02-031. **Situação atual**: "0 de 7 noites".… | EVO-F-037 |
| 558 | bloco | ### F-038 · P3 · MELHORAR · Comprovado - **Localização**: `src/dados/anuncios.ts` (comentário do alto diz que o SDK não entrou;… | EVO-F-038 |
| 561 | bloco | ### F-039 · P3 · ACRESCENTAR · Comprovado - **Localização**: `testes-web/dados.js` e `testes-web/telas.js`. **Situação atual**: corrida,… | EVO-F-039 |
| 564 | bloco | ### F-040 · P4 · ACRESCENTAR · Hipótese - **Localização**: sequências de hábitos e tarefas. **Situação atual**: o PWA tinha "dia livre da… | EVO-F-040 |
| 567 | bloco | ### F-041 · P4 · INTEGRAR · Hipótese - **Localização**: Dieta, Rotina, Compras, Hoje. **Situação atual**: a Dieta já põe itens na lista; a… | EVO-F-041 |
| 570 | bloco | ### F-042 · P3 · MELHORAR · Comprovado - **Localização**: várias peças e telas. **Arquivo**: 107 usos de `-5`, `-7`, `-10`, `-14` em… | EVO-F-042 |
| 574 | bloco | ### F-043 · P4 · MELHORAR · Comprovado - **Localização**: Hoje, semana, dia escolhido. **Arquivo**: `src/app/(abas)/index.tsx:536`… | EVO-F-043 |
| 577 | bloco | ### F-044 · P4 · MELHORAR · Comprovado - **Localização**: Casa › Para assistir (notas). **Arquivo**:… | EVO-F-044 |
| 584 | tabela | ¦ M-001 ¦ Fila de gravação offline com Desfazer, selo "Sem internet" e "Entre de novo para enviar" ¦ Nada se perde sem sinal; espera… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 585 | tabela | ¦ M-002 ¦ Vazios que ensinam no primeiro acesso ¦ Todas as telas do roteiro "novo" dizem o que fazer e oferecem o toque ¦ E01-021, E01-022,… | EVO-CFINDINGS-003 |
| 586 | tabela | ¦ M-003 ¦ Tokens com teste de contraste AA ¦ Cada par de cor conferido em `__tests__/tokens.test.ts` ¦ DESIGN-SYSTEM.md ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 587 | tabela | ¦ M-004 ¦ Papéis de acessibilidade ¦ 223 de 224 `Pressable` com `accessibilityRole`; 269 rótulos ¦ varredura do código ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 588 | tabela | ¦ M-005 ¦ Excluir o cadastro dentro do app ¦ Atende a Apple 5.1.1(v) ¦ E06-066 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 589 | tabela | ¦ M-006 ¦ Entrar com Apple ¦ Atende a Apple 4.8 ¦ E06-003 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 590 | tabela | ¦ M-007 ¦ CI que abre todas as telas da web ¦ Nenhuma rota quebra sem dados; 182 prints sem erro e sem rolagem lateral ¦ PDF 01 a 06 ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 591 | tabela | ¦ M-008 ¦ Cabe em 320, 344 e 375 px ¦ Nenhuma página mais larga que a tela ¦ E07-013 a E07-020 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 592 | tabela | ¦ M-009 ¦ Tema escuro ¦ Todas as rotas no escuro em 344 px sem texto ilegível ¦ PDFs, prints pares ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 593 | tabela | ¦ M-010 ¦ "Esta tela não abriu" com Tentar de novo e Ir para o Hoje ¦ A quebra não deixa a pessoa presa ¦ E04-020 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
