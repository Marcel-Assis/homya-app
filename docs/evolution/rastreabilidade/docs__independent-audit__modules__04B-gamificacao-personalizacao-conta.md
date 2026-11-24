# Rastro de `audit/operacao-ci-cd:docs/independent-audit/modules/04B-gamificacao-personalizacao-conta.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática selecionada e fontes oficiais. Sem execução, RLS, RPC,… | sem proposta: cabeçalho (data/base do documento) |
| 4 | item | - R040/R048 moedas e recompensas Plus: regras/moedas.ts, dados/moedas.ts, eu/recompensas.tsx, eu/moedas.tsx, components/eu/Moedas.tsx.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 5 | item | - R042–044, J028/J075/J089/J093: regras/perfil.ts, dados/perfil.ts, Perfil.tsx (lote 4A), níveis/títulos/bordas/surpresa. R008/J077 liga,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 6 | item | - R045/R046: wrappers personalizar, components/comum/Personalizar.tsx, dados/telas.ts, regras/telas.ts; configurações de Hoje/Casa/Compras,… | EVO-04BGAMIFIC-001 |
| 7 | item | - R067 /voce, Conta.tsx, regras/exportar.ts e Ajustes.tsx (4A): exportação e rotas de perfil/conta. R031 ajuda, R036 benefícios, R037… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 11 | tabela | ¦ IA-068 ¦ P1 ¦ Conta.tsx 20–38 usa dados locais da casa aberta; regras/exportar.ts 8–24,27–47 lista campos limitados. Não inclui notas,… | EVO-IA-068 |
| 12 | tabela | ¦ IA-069 ¦ P1 investigação ¦ dados/pontos.ts 143–161 cache da loja global por casa, saldo potencialmente individual; não usa uid, hook… | EVO-IA-069 |
| 13 | tabela | ¦ IA-070 ¦ P1 gate ativação moedas ¦ dados/moedas.ts 67–85 novoId() por chamada de coin_redeem; retry após resposta perdida terá nova… | EVO-IA-070 |
| 14 | tabela | ¦ IA-071 ¦ P1 gate ativação ¦ eu/moedas.tsx 94 diz saldo guardado após cancelamento; eu/recompensas.tsx 118–148 substitui estado real por… | EVO-IA-071 |
| 15 | tabela | ¦ IA-072 ¦ P1 gate ativação ¦ dados/moedas.ts 14 flag false só oculta linha no perfil (voce.tsx 59); comentário diz página abre via… | EVO-IA-072 |
| 16 | tabela | ¦ IA-073 ¦ P2 ¦ regras/perfil.ts 260–293 barra usa 15 por tipo/dia, teto 90, mas usosDe produz apenas tasks/goals/shop/bills (máximo 60/dia… | EVO-IA-073 |
| 17 | tabela | ¦ IA-074 ¦ P1 investigação ¦ regras/pontos.ts 24–33 fallback local para semanas, 36–52 compara metaDa atual/histórica; 230–248 recomputa… | EVO-IA-074 |
| 18 | tabela | ¦ IA-075 ¦ P2 ¦ dados/telas.ts 13–20 envia configuração completa da seção, dados/perfil.ts 109–117 envia array completo ocultos. Risco… | EVO-IA-075 |
| 19 | tabela | ¦ IA-076 ¦ P2 hipótese de produto ¦ regras/moedas.ts 6–34 prevê até 400/mês, 7 dias pendente, 12 meses validade; marcos 100/300/1000 e… | EVO-IA-076 |
| 21 | item | - Todoist Karma https://www.todoist.com/help/todoist/features/introduction-to-karma-OgWkWy ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | item | - Finch https://help.finchcare.com/hc/en-us/articles/42149821015693-New-User-Guide ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 23 | item | - Habitica https://habitica.com/static/features ; https://habitica.com/static/faq : recompensas próprias, desafios, missões em grupo.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 24 | item | - Duolingo https://www.duolingo.com/help/what-is-a-streak ; https://blog.duolingo.com/how-duolingo-streak-builds-habit/ ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 25 | item | - Apple https://developer.apple.com/app-store/review/guidelines/ : 3.1.1 odds de itens virtuais aleatórios para compra, regras IAP e cupons… | EVO-04BGAMIFIC-002 |
| 28 | paragrafo | Três camadas distintas: (1) progresso pessoal (marcos objetivos e consistência flexível), (2) cooperação doméstica (pontos domésticos,… | EVO-04BGAMIFIC-003 |
| 30 | paragrafo | Manter MOEDAS_LIGADAS=false até validação de ledger, expiração, idempotência, reversão, elegibilidade, catálogo real e suporte. Custo… | EVO-04BGAMIFIC-004 |
| 32 | paragrafo | Separar quatro níveis: módulos ativos, composição/ordem da navegação, painéis e filtros, aparência/acessibilidade. Perfis iniciais… | EVO-04BGAMIFIC-005 |
| 34 | paragrafo | Onboarding: escolher objetivo → primeira ação relevante → feedback e primeira integração → convite opcional. Medir ativação, D1/D7/D30 por… | EVO-04BGAMIFIC-006 |
| 36 | paragrafo | Lote 5A: integrações transversais, modelo de dados, sincronização/filas, permissões e consistência; preparar inventário e matriz de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
