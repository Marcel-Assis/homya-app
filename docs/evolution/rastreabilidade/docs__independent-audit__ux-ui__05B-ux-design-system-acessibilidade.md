# Rastro de `audit/operacao-ci-cd:docs/independent-audit/ux-ui/05B-ux-design-system-acessibilidade.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática dos componentes reutilizáveis e referências públicas… | sem proposta: cabeçalho (data/base do documento) |
| 4 | paragrafo | Inspecionados trechos de app/_layout, app/(abas)/_layout, MenuBrilho, CriarJanela, regras/busca, tema/tokens e TemaProvider, ui/Tela,… | EVO-05BUXDESIG-001 |
| 8 | tabela | ¦ IA-087 ¦ P1 validar; extensão F-034 ¦ app/(abas)/_layout.tsx 36–39 declara rotina e metas duas vezes e título Metas como Rotina. Pode… | EVO-IA-087 |
| 9 | tabela | ¦ IA-088 ¦ P2 ¦ tokens.ts 98,111,118,127 e Campo.tsx 38,43: exemplo claro #86869A sobre card #F5F2F0 = 3,20:1; escuro #7A7F98 sobre #141C38… | EVO-IA-088 |
| 10 | tabela | ¦ IA-089 ¦ P1 validar ¦ MenuBrilho.tsx 115–127 oculta FAB por opacidade/transform e pointerEvents none; não define… | EVO-IA-089 |
| 11 | tabela | ¦ IA-090 ¦ P1 ¦ Aviso.tsx 28–37 usa estado único, nova mensagem substitui a anterior e timeout 6s com ação/3,5s sem; gesto pausa… | EVO-IA-090 |
| 12 | tabela | ¦ IA-091 ¦ P2 ¦ Ordenar.tsx 89–115 oferece ações subir/descer para leitor de tela (positivo), mas usuário de toque comum só alça… | EVO-IA-091 |
| 13 | tabela | ¦ IA-092 ¦ P2 ¦ Graficos.tsx 263–273 sobrepõe Pressables w-11 centrados em cada ponto; distâncias menores que 44 unidades geram… | EVO-IA-092 |
| 14 | tabela | ¦ IA-093 ¦ P1 ¦ Lista.tsx 153–183 exibe detalhe, mas label padrão do Pressable é título+valor, omite detalhe (pode conter prazo/status);… | EVO-IA-093 |
| 15 | tabela | ¦ IA-094 ¦ P1 validar ¦ Janela.tsx 65–84 lados w-24 e título uma linha; Ordenar.tsx 12,109–111 altura 56 e título uma linha; MenuBrilho… | EVO-IA-094 |
| 16 | tabela | ¦ IA-095 ¦ P2 ¦ Previa.tsx 178–191 marca vista ao abrir, independentemente de conclusão; palco 162–172 oculto de acessibilidade (pode ser… | EVO-IA-095 |
| 17 | tabela | ¦ IA-096 ¦ P2 ¦ Botao.tsx 41–43 disabled semântico só !!disabled, funcional disabled¦¦enviando; Segmentado.tsx 46–49 radio usa selected em… | EVO-IA-096 |
| 18 | tabela | ¦ IA-097 ¦ P2 hipótese produto; extensão F-003/P05 ¦ CriarJanela.tsx 1–3, 42–50, 145–158 remove campo e mostra 4 sugestões + mais;… | EVO-IA-097 |
| 20 | paragrafo | Fórmula WCAG: (Lclara+0,05)/(Lescura+0,05), canais sRGB linearizados. Tokens base índigo: #14141A/#FEFCFB 17,94; #F4F5FA/#0A1128 17,16;… | EVO-05BUXDESIG-002 |
| 24 | tabela | ¦ Visibilidade status ¦ IA-078–081/090: persistência/sync, recibo e erro acionável ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 25 | tabela | ¦ Correspondência mundo real ¦ IA-011/021/057/064: consumo ≠ pagamento, prazo ≠ execução, economia potencial ≠ saldo; glossário ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 26 | tabela | ¦ Controle/liberdade ¦ IA-031/090/091: desfazer persistente, arquivo, revisão de série ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 27 | tabela | ¦ Consistência/padrões ¦ IA-015/087/096: filtro e navegação, componentes semânticos ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 28 | tabela | ¦ Prevenção de erros ¦ IA-009/019/049/083: prévia de integração, confirmação de impacto e validação ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 29 | tabela | ¦ Reconhecer em vez de lembrar ¦ IA-097: busca, catálogo, atalhos, rótulos, origem do dado ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 30 | tabela | ¦ Flexibilidade/eficiência ¦ personalização, captura, filtros e edição em lote, alternativas a gestos ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 31 | tabela | ¦ Estética/minimalismo ¦ hierarquia por ação e relevância, não remover profundidade; reduzir adornos redundantes ¦ | EVO-05BUXDESIG-003 |
| 32 | tabela | ¦ Recuperar erros ¦ IA-081/090: rascunho, retry, estado explícito e histórico ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 33 | tabela | ¦ Ajuda/documentação ¦ IA-095/F-016: ajuda no contexto, índice com links reais ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 34 | paragrafo | Hick: agrupar e priorizar escolhas sem esconder recursos; Fitts: alvos confortáveis e sem sobreposição; Jakob: convenções de plataforma e… | EVO-05BUXDESIG-004 |
| 36 | paragrafo | A conservadora (pré-lançamento): manter Hoje/Pessoal/Casa/Compras/Dinheiro; destacar Tarefas/Agenda/Rotina, busca e catálogo de módulos em… | EVO-05BUXDESIG-005 |
| 38 | paragrafo | Preservar índigo e identidade atual como base; distinguir ação principal, conteúdo informativo e estado. Hierarquia: título contextual,… | EVO-05BUXDESIG-006 |
| 40 | paragrafo | Tela: safe area, título/retorno, posição/escopo, foco, scroll restore, deep link. Janela: título flexível, botão de salvar único e estado… | EVO-05BUXDESIG-007 |
| 42 | paragrafo | Cada rota/janela do inventário anterior (67/93 provisórios): estado inicial, vazio com CTA, loading, erro/retry, offline, cache… | EVO-05BUXDESIG-008 |
| 44 | item | - https://www.nngroup.com/articles/ten-usability-heuristics/ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 45 | item | - https://developer.apple.com/design/human-interface-guidelines/accessibility | EVO-05BUXDESIG-009 |
| 46 | item | - https://developer.apple.com/design/tips/ | EVO-05BUXDESIG-010 |
| 47 | item | - https://developer.apple.com/design/human-interface-guidelines/typography | EVO-05BUXDESIG-011 |
| 48 | item | - https://developer.apple.com/design/human-interface-guidelines/layout | EVO-05BUXDESIG-012 |
| 49 | item | - https://developer.apple.com/design/human-interface-guidelines/tab-bars | EVO-05BUXDESIG-013 |
| 50 | item | - https://developer.apple.com/design/human-interface-guidelines/gestures/ | EVO-05BUXDESIG-014 |
| 51 | item | - https://www.w3.org/TR/WCAG22/ (1.4.3, 1.4.11, 2.2.1, 2.4.11, 2.5.7, 2.5.8, 4.1.2) WCAG é padrão web usado também como referência; HIG… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 54 | paragrafo | Lote 5C: retenção, onboarding, posicionamento, comportamento, métricas e monetização (Plus, paywalls, preço, trial, ads, moedas); depois… | EVO-05BUXDESIG-015 |
