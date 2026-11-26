# 3.1.3 — Lote 12: Monetização e crescimento

Checkpoint 26/11/2026. Cobertura primária nominal completa; cruzamento documental inicial por frente. Não deduplicado, aprovado ou certificado tecnicamente.

## Método e proveniência

[Matriz individual](lote-12-frentes.csv), blob 0e3bd89a0a2d268c49c3afa7c5bcd736bc889f0d: 472 primárias (64 PV + 80 ON + 84 PL + 84 CM + 88 AC + 72 RPR), 1.643 secundárias; 472 chaves únicas, 48 frentes com primárias. Destas, 400 são novas relações primárias, 72 RPR preservam exatamente as relações já registradas no campo frente_primaria_mapeada. RPR01–72 são reconstrução analítica R12.4, não transcrição dos PR históricos perdidos. Fonte [propostas](../lote-12-propostas.csv) blob 863a7a0c2744eabd3ce6ebc0ea3619d3ecb63bf7; [frentes](../frentes.csv) blob f9060eebe56522b89a744f7aa60268645fdf980c. Validação de chaves, IDs, unicidade, primárias RPR e releitura após publicação. Ações, prioridades e critérios originais preservados. Relações secundárias candidatas pelo título e função, não dependências comprovadas.

Complementos reabertos: [12.4](../../../complementos/12.4-precificacao-assinaturas.md) f28cfa81d8dfe6207d16d44bda884774d4fba5c0 e [12.7 revisada](../../../complementos/12.7-consolidacao-comercial-revisada.md) bcdbc5d35b4b7c0ec4134bce9dcacf655cde0c56. A seção 4 de 12.7 reconcilia as 48 CE, e R12.4 fornece critérios de aceitação para as 72 RPR. Não repetir cálculos históricos como projeções reais; preservar correções e hipóteses da revisão. Não alterar preços ou flags.

## Cruzamento documental inicial por frente

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| CE01 Posicionamento | 7 | transversal, plus | — | IA-003/004, F-003 | EVO-P-04 |
| CE02 Segmentação | 12 | onboarding, personalizacao | I26 | IA-102 | EVO-FINALREPOR-008 |
| CE03 Portas de entrada | 6 | onboarding, busca, transversal | I33/34 | IA-097/102 | EVO-FINALREPOR-008 |
| CE04 Integrações como diferencial | 9 | transversal | I01/02/06/07/20/33/34 | IA-067/083/084 | EVO-MASTERSPEC-004 |
| CE05 Pesquisa de mercado | 16 | transversal | — | — | — |
| CE06 Validação de valor | 11 | onboarding, observabilidade | — | IA-102/104 | EVO-ROAD-R11 |
| CE07 Cadastro e recuperação | 11 | auth, perfil, sync | I27/29 | IA-002/005/006, F-002/015 | EVO-ROAD-R3, EVO-IA-002/005 |
| CE08 Configuração inicial | 12 | onboarding, personalizacao | I26 | IA-102/103 | EVO-IA-103 |
| CE09 Primeiro valor | 8 | onboarding, hoje | I34 | IA-102/103 | EVO-FINALREPOR-008 |
| CE10 Modelos e demonstrações | 13 | onboarding, plus, transversal | I28 | IA-102/103 | EVO-IA-103 |
| CE11 Onboarding colaborativo | 12 | casa, onboarding, auth | I27 | IA-036/038/102, F-026 | EVO-IA-036/038 |
| CE12 Descoberta | 10 | onboarding, busca, personalizacao | I26/33 | IA-095/097 | EVO-FINALREPOR-008 |
| CE13 Continuidade e recuperação | 5 | onboarding, sync, perfil | I29/31 | IA-077/081 | EVO-ROAD-R1 |
| CE14 Instrumentação de ativação | 11 | onboarding, observabilidade | — | IA-102–105 | EVO-IA-104/105 |
| CE15 Grátis essencial | 4 | plus, transversal | I28 | IA-047/106 | EVO-IA-106, EVO-CFINALREPOR-002 |
| CE16 Cotas comerciais | 19 | plus, transversal | I28 | IA-047/103/106 | EVO-IA-103/106 |
| CE17 Catálogo de benefícios | 9 | plus, transversal | I28 | IA-004/106 | EVO-P-04 |
| CE18 Histórico e portabilidade | 3 | plus, perfil, sync | I28/31 | IA-068/082/106 | EVO-04AVEICULO-010 |
| CE19 Análises avançadas | 11 | plus, transversal | I28 | IA-029/082/106 | EVO-IA-106 |
| CE20 Planejamento premium | 7 | plus, rotina, transversal | I28 | IA-026 | EVO-P-04 |
| CE21 Automações e conveniências | 5 | plus, transversal | I28/29 | IA-085 | EVO-P-04 |
| CE22 Capacidade técnica | 5 | plus, operacao, plataforma | I28 | IA-039/082/106 | EVO-IA-106 |
| CE23 Oferta contextual | 9 | plus, onboarding | I28 | IA-004/098/099/104 | EVO-IA-098/099/104 |
| CE24 Dados após cancelamento | 3 | plus, perfil, privacidade | I28/31 | IA-068/071/106 | EVO-IA-071/106 |
| CE25 Preço individual | 9 | plus, observabilidade | I28 | IA-099/106 | EVO-IA-099/106 |
| CE26 Mensal e anual | 9 | plus | I28 | IA-099, F-007 | EVO-IA-099 |
| CE27 Trial e elegibilidade | 10 | plus | I28 | IA-004/098, F-007 | EVO-IA-004/098 |
| CE28 Contratação e ciclo | 10 | plus, auth, perfil | I28 | IA-004/008/101 | EVO-IA-004/008/101 |
| CE29 Reconciliação de direitos | 14 | plus, auth, sync | I28/29 | IA-008/077/101, F-008 | EVO-IA-008/101, EVO-F-008 |
| CE30 Plus Casa | 9 | plus, casa | I28/27 | IA-106 (decisão) | EVO-ROAD-R14 |
| CE31 Titularidade residencial | 9 | casa, plus, privacidade | I27/28 | IA-036/038/077 | EVO-IA-036/038 |
| CE32 Integridade financeira | 9 | plus, operacao, observabilidade | I28/29 | IA-008/101/104/105 | EVO-IA-101/104/105 |
| CE33 Publicidade | 14 | plus, plataforma, privacidade | — | IA-003/007, F-003/004/024/038 | EVO-PRELAUNCH-002 |
| CE34 Vídeo premiado | 12 | plus, gamificacao | I32 (contexto) | IA-100 | EVO-IA-100 |
| CE35 Moedas Plus | 16 | plus, gamificacao | I32 | IA-069–072/076, F-025 | EVO-IA-069/070/071/072/076 |
| CE36 Afiliados | 8 | plus, compras, privacidade | — | IA-007 (analogia) | EVO-ROAD-R14 |
| CE37 Cupons e parcerias | 6 | plus, compras | — | — | EVO-ROAD-R14 |
| CE38 Clube de benefícios | 2 | plus, gamificacao | I28/32 (contexto) | IA-071/076 | EVO-ROAD-R14 |
| CE39 Indicações comerciais | 12 | plus, casa, observabilidade | I27 (convite distinto) | F-026, IA-104 | EVO-IA-104 |
| CE40 Privacidade e conformidade | 10 | privacidade, operacao, plus | I27/28 | IA-003/007/035/077, F-003/011 | EVO-IA-003/007 |
| CE41 ASO | 14 | operacao, perfil, plus | I43 | IA-003, F-003 | EVO-IA-003 |
| CE42 SEO e ferramentas públicas | 16 | transversal, operacao | — | — | — |
| CE43 Conteúdo | 14 | transversal, operacao | — | IA-003 (promessas) | — |
| CE44 Colaboração | 14 | casa, onboarding, observabilidade | I27 | IA-038/102, F-026 | EVO-IA-038 |
| CE45 Comunidades e influenciadores | 12 | transversal, observabilidade | — | — | — |
| CE46 Aquisição paga | 11 | observabilidade, operacao | — | IA-104/105 | EVO-ROAD-R11 |
| CE47 Métricas e experimentação | 8 | observabilidade, plus | — | IA-104/105, F-012 | EVO-IA-104/105 |
| CE48 Sustentabilidade | 6 | operacao, plus, observabilidade | — | IA-104/105/106 | EVO-ROAD-R11/14 |

Barras repetem prefixos. Traço = vínculo não atribuído. Integrações documentadas são contextos, não evidência de execução de propostas comerciais. IA/F/EVO têm correspondências candidatas por frente, não por proposta; IDs transversais vêm dos checkpoints anteriores. CE25–32 mantêm os nove RPR por frente, somando PL70, PL76, PL71–74 e PL80 onde há sobreposição. Não duplicar na deduplicação.

## Conflitos e critérios candidatos

1. **Posicionamento e aquisição:** PV01–64. Uma marca, múltiplas entradas por necessidade; vantagem de integração precisa de demonstração real, não superioridade presumida. Segmentos são hipóteses de necessidades, não perfis fixos; validar compreensão, ativação e retenção. Benchmark histórico não é evidência de mercado atual. Não expandir só porque concorrente tem recurso.
2. **Cadastro e primeiro valor:** ON01–80. Testar login, recuperação, retomada, casa existente, convite e contexto pós-instalação. Ativação do convidado é individual; presença de registros na residência não comprova ação útil individual (IA-102). Modelos precisam ser selecionados explicitamente, editáveis, com origem e uso de cota; não esgotar cota antes da primeira ação própria (IA-103). Demonstrações fictícias separadas dos dados reais. Não condicionar uso individual a convite. Consentimento e permissões contextuais.
3. **Grátis e Plus:** PL01–84, CE15–24. Modelo inicial de um nível pago com dois períodos é recomendação histórica, não aprovação. Separar acesso, visibilidade, cota comercial, limite técnico, retenção de dados e profundidade analítica; IA-047/106. Garantir organização essencial, privacidade, integridade e recuperação do próprio histórico; avaliar exportação básica e análises avançadas separadamente. Não vender ilimitado onde há limite técnico. Reconciliar cotas, arquivados/concluídos, concorrência e modelos antes de decidir paywall. Catálogo de benefício por plataforma deve corresponder à entrega real; não travar uso por recusa de oferta.
4. **Preços:** RPR01–18, CE25/26. Referências históricas de R$14,90 mensal e R$119,90 anual para individual são hipóteses de teste, não preço vigente ou aprovado. Usar preços reais da loja, moeda e produtos comparáveis; destacar cobrança total anual, equivalente subordinado e desconto calculado sem misturar fallback (IA-099). Não mudar contrato existente automaticamente; medir receita por elegível, conversão e renovação de coortes maduras; não alterar pacote e preço simultaneamente no mesmo teste.
5. **Oferta e trial:** RPR19–27, PL70. Existência de oferta não prova elegibilidade individual; não afirmar sete dias universais, gratuidade nem lembrete de cancelamento não implementado (IA-004/098, F-007). Informar duração, preço após oferta, ciclo e canal real de gerenciamento. Trial iniciado não é assinante pago. Acesso demonstrativo sem cobrança é alternativa experimental.
6. **Contratação e ciclo:** RPR28–45, PL71–76/80. Identidade estável, sessão, submissão única e restauração; estados distintos iniciado, cancelado pelo usuário, falha ambígua, pendente, confirmado, sincronização pendente, direito ativo, renovação, carência, expirado, reembolso e revogação. Não afirmar nada cobrado diante de erro indeterminado (IA-008). SDK indica andamento; autorização de operação protegida no servidor, reconciliar com user_plans sem prometer ativação antes de comprovar (IA-101). Webhook autenticado, ambiente isolado, idempotência, eventos fora de ordem, reconciliação e cache isolado. F-008 web liberada temporariamente é decisão comercial, não defeito automaticamente resolvido. Não realizar compra.
7. **Downgrade:** PL77–79, RPR34–36, IA-071. Cancelar renovação não equivale a perder direito imediatamente; preservar dados, registros próprios, benefícios adquiridos conforme condições claras e acesso essencial. Excesso de armazenamento/cota exige política transparente, não descarte automático. Suspender automação paga sem apagar regra ou histórico; retomar conforme autorização.
8. **Plus Casa:** RPR46–63. Preços R$24,90/mês e R$199,90/ano são hipóteses históricas. Individual recomendado primeiro, Casa posterior condicionado a demanda e valor coletivo incremental. Pagador, administrador, beneficiário, casa e titular de dados são distintos. Direito residencial não concede acesso privado; revogação após saída, troca de casa, saída do pagador, múltiplas casas, dependentes e Family Sharing exigem política testada. Não criar combo automático, cobrança duplicada ou transferência de contrato. Piloto separado e canibalização medida por receita incremental por casa, não número de contratos.
9. **Integridade financeira:** RPR64–72. Razão de transações externas, deduplicação, valor/moeda/período, impostos, comissão, reembolso, receita líquida, custos e reconciliação por canal. MRR anual normalizado em 12 meses não é caixa recebido; custo RevenueCat segundo MTR e contrato efetivo, não limiar MRR presumido. Margem incremental, ponto de equilíbrio e CAC com dados observados; hipóteses da 12.7 permanecem simulações. Não tratar tabela histórica como orçamento, preço ou margem validada.
10. **Anúncios e vídeo premiado:** CM01–26/71–84. Preservar recomendação histórica de lançamento com anúncios e moedas desativados; flag UI não prova gate servidor/SDK. F-004 configuração Android, F-003/038 divergência documental, IA-007 limitada ao código; auditar tráfego real, palavras-chave, tela sensível, dependentes, termos de loja e opt-out antes de ativar. Vídeo voluntário exige recompensa explicitada, conclusão validada, idempotência, indisponibilidade e saída sem prejuízo; IA-100 CTA sem ação P1 condicional. Separar receita publicitária de retenção e conversão, interromper se prejudicar valor/privacidade.
11. **Moedas e benefícios:** CM27–42, GR36, IA-069–072/076. Economia comercial separada de mérito e pontos domésticos; orçamento, estoque, validade, obrigações, extrato, débito/resgate atômico por intenção persistente e restituição/reembolso. Não ativar por rota direta, fixture ou inferência de saldo. Preservar benefício legítimo e esclarecer expiração/cancelamento. Não incentivar comportamento prejudicial ou compra por dependentes.
12. **Afiliados, cupons, clube:** CM43–58. Oferta comercial identificada e voluntária; ranking orgânico independente de comissão. Validar contrato, disponibilidade, estoque, preço, validade, atribuição, dados enviados, reconciliação e margem. Não presumir parceiros, aprovação de programa, API ou receita. Clube posterior, não dependência de lançamento. Não misturar lista de compras do usuário com carrinho externo sem confirmação.
13. **Convites e indicações:** CM59–70, AC45–58. Convite residencial concede possibilidade de participação conforme autorização; indicação comercial mede atribuição e eventual benefício, não acesso. Separar eventos, consentimento, revogação, dedupe, elegibilidade por conversão confirmada, limites de custo e antifraude. Não recompensar spam ou avaliações positivas; compartilhamento de modelo/conquista não expõe conteúdo privado.
14. **ASO, SEO, conteúdo:** AC01–44. Materiais devem refletir build e benefício entregue, não promessas. ASO/SEO por necessidade; ferramentas públicas (12x36, divisão de despesas, preço/unidade, checklists) candidatas, reutilizar regras sem exigir instalação, minimizar dados, definir manutenção. Conteúdo educativo, demonstração real, autoria/transparência e calendário sustentável; não pressupor obrigação de expor desenvolvedor. Medir atribuição e primeira ação útil, não só visualizações. I43 contexto de avaliação na loja, não permissão para incentivo.
15. **Comunidades e aquisição paga:** AC59–88. Divulgação autorizada, audiência adequada, patrocínio transparente, custo e retenção por canal. Começar orgânico conforme recomendação histórica; aquisição paga só com prontidão, funil instrumentado, retenção, capacidade de suporte e caixa. CAC por assinante pago, LTV de margem com coorte madura e premissas explícitas, payback, orçamento limite e critérios de interrupção. Não inventar taxa de conversão ou CAC, nem iniciar campanha. 
16. **Instrumentação e gates:** PV56–64, ON73–80, PL81–84, CM80–84, AC83–88, RPR71/72. Eventos deduplicados, coortes por canal/segmento/indivíduo/casa, abertura ≠ intenção ≠ ativação ≠ trial ≠ pagamento ≠ renovação; IA-104/105 limitam conclusões. Dados de conteúdo privado não são necessários. Gates históricos R6/R8 para venda individual, R14 independente para anúncios/moedas/parcerias/Casa; validar preço, termos, recuperação, direito e privacidade antes de vender. Nenhum gate aprovado nesta classificação.

## Evidências e limitações

- main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed, integrações b063966a2786e5558323c0e0cfe38908ad23fffd, problemas 177177463ea79dd8ab9c31d093179556c2930784. IDs de módulos/integrações relidos no lote 09.
- main: oportunidades/plus.yaml 10e6119141b0faa302dbb239454b11e6f11c5e0b; onboarding.yaml bcf32bcec192549fc952a0603662b0490bad342c; auth.yaml a88f4d1dcd730b89351ddf5813b181ac8201e9d7; observabilidade.yaml d62411b16bf22b8e0819b7351ea9c8b9384feae8; gamificacao.yaml 958683f7035e8ff4ffbda2a8195d681a17e69db3 (lote 11).
- IA-003/F-003 P0 condicional confirmados em parte; IA-004/F-007 P1 confirmados em parte; IA-007 limitado ao código; IA-008 pendente; IA-098 P0 condicional confirmado no predicado/consumidor, IA-099 P1 confirmado no consumidor, IA-100 P1 condicional confirmado no consumidor, IA-101 risco condicional P1; IA-102/103/105 P2 e IA-104 P1 pendentes, IA-106 confirmado no plano efetivo/decisão de produto; F-008 decisão comercial, F-004 confirmado configuração Android; estados históricos não revalidados.
- Nenhum teste de compra, backend/RLS, API, loja, campanha, mercado, custo atual ou regra jurídica atual. Nenhum novo benchmarking necessário para este mapeamento; os complementos são históricos, não verificação atual. Cruzamento individual IA/F/EVO e revisão semântica permanecem pendentes. Não aprovar preço, funcionalidades, plano, vendas ou alteração de código.

## Continuidade

3.002/3.002 propostas nominais com primária (2.602 anteriores + 400 novas); zero pendentes de primária. 2.930 originais + 72 RPR reconstruídos. 82 variantes PM fora do denominador. Fechamento da cobertura primária não é conclusão integral da etapa 3.1.3; revisão de referências e cruzamento individual antes da deduplicação 3.2. Lote 07 requer cruzamento por frente e secundárias na mesma convenção, sem recontagem.
