# Rastro de `audit/operacao-ci-cd:docs/independent-audit/monetization/05C-posicionamento-retencao-monetizacao.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data: 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática de regras/planos.ts, regras/loja.ts, loja.ts,… | sem proposta: cabeçalho (data/base do documento) |
| 6 | tabela | ¦ IA-098 ¦ P0 se assinatura ativa; extensão IA-004 ¦ regras/loja.ts 25–26 verifica existência de oferta introdutória, não elegibilidade do… | EVO-IA-098 |
| 7 | tabela | ¦ IA-099 ¦ P1 ¦ Planos.tsx 97,114–122 usa priceString da loja no total mas PLAN_MONEY fixo no equivalente anual e desconto; pode misturar… | EVO-IA-099 |
| 8 | tabela | ¦ IA-100 ¦ P1 se recurso ativo ¦ Plus.tsx 116 onPress={() => {}} no CTA de vídeo; existe hook useVideoPremiado em admob.ts, não conectado… | EVO-IA-100 |
| 9 | tabela | ¦ IA-101 ¦ P1 investigação ¦ Planos.tsx 50–57 e 68–79 reconsulta perfil imediatamente e 4s depois, fecha e diz Plus ativo baseado no… | EVO-IA-101 |
| 10 | tabela | ¦ IA-102 ¦ P2 ¦ Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da casa,… | EVO-IA-102 |
| 11 | tabela | ¦ IA-103 ¦ P2 ¦ regras/boasvindas.ts 75–94,119–124 e boasvindas.ts 83–105: 3 tarefas prontas recorrentes, opção começa ligada quando… | EVO-IA-103 |
| 12 | tabela | ¦ IA-104 ¦ P1 produto/medição ¦ Planos.tsx 46–47,59–69 mede planos/plan_want inclusive sem pacote ou loja; não registra resultados… | EVO-IA-104 |
| 13 | tabela | ¦ IA-105 ¦ P2, extensão IA-078/081 ¦ uso.ts 20–62,91–105 mantém fila e ultimaAbertura globais, fila volátil, reenvio só erro sem status,… | EVO-IA-105 |
| 14 | tabela | ¦ IA-106 ¦ P2 hipótese comercial ¦ planos.ts 16–19,24–32,48–63 trava meses anteriores e limita 3 hábitos, 3 recorrências, 60 gastos.… | EVO-IA-106 |
| 16 | paragrafo | Não reduzir Homya a casa nem prometer paridade absoluta com todos especialistas. Categoria: organização integrada da vida pessoal e da… | EVO-05CPOSICIO-001 |
| 18 | paragrafo | Preservar escolhas de morar sozinho/compartilhado, objetivos, primeiros passos e possibilidade de dispensar; testar entrada individual sem… | EVO-05CPOSICIO-002 |
| 21 | tabela | ¦ Finanças ¦ registrar gasto e verba ¦ saldo/estimativa atualiza; próxima compra se relaciona ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | tabela | ¦ Compras ¦ criar lista real e concluir compra ¦ despesa e histórico atualizam sem recadastro ¦ | EVO-05CPOSICIO-003 |
| 23 | tabela | ¦ Rotina ¦ cadastrar próximo compromisso/tarefa ¦ Hoje apresenta plano acionável ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 24 | tabela | ¦ Casa ¦ convidar e atribuir uma tarefa ¦ segundo morador aceita e realiza ação; não exigir convite para solo ¦ | EVO-05CPOSICIO-004 |
| 25 | tabela | ¦ Treino ¦ criar ficha ou registrar sessão ¦ histórico e rotina vinculados (quando corrigidos) ¦ | EVO-05CPOSICIO-005 |
| 26 | tabela | ¦ Estudo ¦ matéria e sessão ¦ tempo e próxima revisão ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 27 | paragrafo | Alvo operacional inicial: primeira ação em <3 min após cadastro em testes moderados, não benchmark comprovado. Onboarding por módulo… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 29 | paragrafo | D0 ação significativa, D1 lembrete só se compromisso/ação acordada, D7 resumo e revisão opcional, D30 visão de histórico e metas;… | EVO-05CPOSICIO-006 |
| 31 | paragrafo | Atual código: R$14,90/mês, R$119,90/ano (equivale R$9,99/mês, 32,94% desconto sobre 12 mensais, aproximadamente 33%), individual até 3… | EVO-05CPOSICIO-007 |
| 34 | paragrafo | App Store Brasil: TickTick mensal R$14,90, anual R$137,90… | EVO-05CPOSICIO-008 |
| 38 | paragrafo | Fonte de verdade: confirmação de operação domínio para ação significativa, eventos de produto para visualização/interação,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 41 | tabela | ¦ signup_completed ¦ conta criada com sucesso, não tentativa ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 42 | tabela | ¦ onboarding_completed/dismissed ¦ objetivo macro não sensível se necessário, duração e etapa ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 43 | tabela | ¦ first_value ¦ primeira ação de domínio real confirmada, sem seed/import automático ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 44 | tabela | ¦ meaningful_action ¦ ação concluída por usuário, classe ampla e identificador dedupe ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 45 | tabela | ¦ integration_used ¦ efeito cross-module confirmado, sem payload sensível ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 46 | tabela | ¦ invite_sent/accepted/activated ¦ funil convite com ID opaco, sem contatos ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 47 | tabela | ¦ paywall_view/dismiss ¦ porta estável enum, versão, plano e elegibilidade ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 48 | tabela | ¦ checkout_started/failed/cancelled/pending ¦ produto e resultado categórico, não texto de erro livre ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 49 | tabela | ¦ trial_started/paid_started/renewed/expired/refunded ¦ eventos loja confirmados, dedupe por transação ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 50 | tabela | ¦ sync_failed/recovered ¦ código categórico, duração e recuperação ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 51 | paragrafo | Métricas: ativação D0/24h = contas novas com first_value / contas novas; D1/D7/D30 ação significativa por coorte de cadastro (dias exatos,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 55 | tabela | ¦ E01 ¦ onboarding por objetivo reduz tempo até valor ¦ ativação 24h ¦ não reduzir privacidade/qualidade; 5–8 testes moderados por fluxo… | EVO-05CPOSICIO-009 |
| 56 | tabela | ¦ E02 ¦ histórico básico livre melhora confiança e D30 ¦ D30 ação significativa ¦ receita por novo usuário D60, export e churn ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 57 | tabela | ¦ E03 ¦ limites ampliados permitem experiência integrada ¦ % usuários com integração na semana ¦ custo/ativo, D7, conversão D35 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 58 | tabela | ¦ E04 ¦ paywall depois de valor melhora receita sustentável ¦ D60 receita líquida por cadastro ¦ D7/D30, cancelamento e reclamações;… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 59 | tabela | ¦ E05 ¦ 7d vs 14d trial ¦ trial→paid por coorte madura ¦ D60 receita, refund e cancelamento; só elegíveis ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 60 | tabela | ¦ E06 ¦ mensal 14,90 vs valor superior testado depois ¦ margem D90 por coorte ¦ churn, preço transparente, não variar termos para mesmo… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 61 | tabela | ¦ E07 ¦ revisão semanal opt-in ¦ D30 significativo ¦ opt-out, notificações por usuário, sem conteúdo privado ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 62 | tabela | ¦ E08 ¦ convite pós benefício compartilhado ¦ convidados ativados em 7d ¦ spam, revogação, privacidade e qualidade ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 63 | paragrafo | Com tráfego pequeno, não dividir em 8 A/B simultâneos. Primeiro testes qualitativos e mudanças sequenciais com coorte e baseline; só… | EVO-05CPOSICIO-010 |
| 65 | paragrafo | Recomendação: ads desligados no lançamento; moedas flag false conforme 4B. Ads atuais aparecem após 7 dias, Free e não dependente, mas… | EVO-05CPOSICIO-011 |
| 67 | paragrafo | 10.000 usuários ativos mensais (não downloads), 1/3/5% pagantes = 100/300/500. Se 100% mensal R$14,90: MRR bruto R$1.490/4.470/7.450. Se… | EVO-05CPOSICIO-012 |
| 69 | paragrafo | Priorizar ASO Brasil, screenshots por benefício real, site com páginas específicas (rotina, finanças+compras, casa), vídeos curtos… | EVO-05CPOSICIO-013 |
| 71 | paragrafo | Antes de lançamento: P0/P1 críticos e segurança, trial e preço reais, restore/cancelar, entitlement e webhook, conta/demo, privacidade,… | EVO-05CPOSICIO-014 |
| 73 | paragrafo | Consolidar IA-001–106, separar duplicações e hipóteses, cruzar achados Claude, priorizar por risco/dependência e criar roadmap, critérios… | EVO-05CPOSICIO-015 |
