# FINDINGS — índice consolidado, sem perda de rastreabilidade
Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. 106 registros IA e 44 registros F, total 150 referências, não 150 bugs nem 15 tickets implementáveis. 15 frentes de trabalho (T), cada ID atribuído uma vez como frente primária; dependências cruzadas são esperadas. Prioridade original preservada no índice, prioridade de execução no ROADMAP. Não marcar resolvido sem evidência. F = auditoria Claude, fonte secundária; rótulo Comprovado da fonte não é validação independente. IA = inspeção estática/hipótese/simulações isoladas conforme fonte, nenhum teste ponta a ponta. 

## Frentes e mapeamento integral
| Frente | Escopo | Janela | IA | F |
|---|---|---|---|---|
| T01 | Acesso e exclusão | Gate | IA-002, IA-005, IA-006 | F-002 |
| T02 | Privacidade, autorização e caches | Gate | IA-007, IA-020, IA-029, IA-035, IA-036, IA-038, IA-050, IA-061, IA-069, IA-077, IA-086 | F-009, F-011, F-013, F-014, F-022, F-023 |
| T03 | Fila offline e concorrência | Gate | IA-075, IA-078, IA-079, IA-080, IA-081, IA-085 | F-015, F-027 |
| T04 | App Store, assinatura e entitlements | Gate | IA-003, IA-004, IA-008, IA-098, IA-099, IA-101 | F-003, F-007, F-008 |
| T05 | Compras, dieta, finanças e metas | Gate seletivo | IA-001, IA-009, IA-010, IA-011, IA-013, IA-014, IA-015, IA-016, IA-017, IA-018, IA-019, IA-021, IA-022, IA-064, IA-083 | F-001, F-005, F-006, F-032 |
| T06 | Vínculos de domínio e transações | Gate seletivo | IA-023, IA-037, IA-043, IA-067, IA-084 | F-041 |
| T07 | Recorrência, agenda, rotina, avisos e Hoje | Gate seletivo | IA-024, IA-025, IA-026, IA-028, IA-030, IA-031, IA-032, IA-033, IA-034, IA-053, IA-054, IA-065 | F-019, F-033 |
| T08 | Saúde, treino e precisão dos indicadores | Gate seletivo | IA-012, IA-041, IA-042, IA-044, IA-045, IA-046, IA-048, IA-049, IA-051, IA-052, IA-055, IA-056, IA-057 | F-029, F-037 |
| T09 | Histórico, notas, biblioteca e exportação | Gate seletivo | IA-039, IA-040, IA-059, IA-062, IA-068, IA-082 | F-028 |
| T10 | Veículos e entretenimento | P2/P3 | IA-058, IA-060, IA-063, IA-066 | — |
| T11 | UX, navegação e acessibilidade | Gate seletivo | IA-087, IA-088, IA-089, IA-090, IA-091, IA-092, IA-093, IA-094, IA-095, IA-096, IA-097 | F-010, F-016, F-017, F-018, F-020, F-021, F-030, F-031, F-034, F-035, F-036, F-042, F-043, F-044 |
| T12 | Gamificação, liga e moedas | Gate de ativação/P2 | IA-027, IA-070, IA-071, IA-072, IA-073, IA-074, IA-076 | F-025, F-040 |
| T13 | Ativação, valor Free/Plus, métricas | P1/P2/experimentos | IA-047, IA-102, IA-103, IA-104, IA-105, IA-106 | F-026 |
| T14 | Publicidade | Gate de ativação | IA-100 | F-004, F-024, F-038 |
| T15 | Observabilidade e testes | Gate | — | F-012, F-039 |

## Duplicações e extensões: tratar juntas, sem perder casos de teste
- F-001=IA-001; F-002=IA-002; F-003≈IA-003; F-007≈IA-004/098/099; F-006≈IA-015; F-009≈IA-036; F-010≈IA-094; F-011≈IA-020/050 (base legal não necessariamente consentimento, revisão LGPD); F-015≈IA-077–081; F-027≈IA-075/079/085; F-034≈IA-087; F-041≈IA-009 e propostas de fluxo inverso; F-021≈IA-106; F-025≈IA-071/072/076; F-026≈IA-104. IA-014/018 um núcleo quantidade/preço; IA-023/043/067/084 identidade e transações (casos distintos); IA-020/050/061/069/077/086 autorização e escopo, com gates separados; IA-068/082 histórico e exportação; IA-070/085 idempotência (moedas gate posterior); IA-048/055 jejum; IA-024/025/030 recorrências; IA-039/040 leitura (armazenamento vs atualização); IA-047/103/106 limites e ativação; IA-004/098/099/101 venda. Não somar esforço de itens sobrepostos sem decompor.
- Correção de referência: lote 5C cita IA-008 para web gratuita, mas o registro IA-008 é texto de erro de compra; a referência correta é F-008 e IA-106. Não alterar silenciosamente o documento histórico.
- F-012/F-023/F-039 não foram refutados: elevar verificação antes de liberar. F-004 Android posterior, somente risco compartilhado se afetar iOS. F-042/043/044 cosmético, não gate sem impacto comprovado.

## Registros IA — transcrição dos registros de origem
Os detalhes completos e critérios de aceitação estão nos respectivos arquivos; as linhas abaixo preservam o texto de origem (inclusive barras de tabelas). Cada item permanece aberto/pendente de execução, não uma nova confirmação.
### IA-001
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-001 — P0 — Confirmado no código; F-001 — src/components/compras/Item.tsx: grupo renderiza quando lojas.length OU dados.idas.length e acessa lojas[0].suf. Testar com/sem histórico e sem/com preço; manter possibilidade de anotar preço e fallback, não apenas ocultar grupo. 

### IA-002
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-002 — P0 — Confirmada lacuna estática; F-002 — src/dados/entrar.ts: resetPasswordForEmail aponta à raiz; src/dados/sessao.tsx não distingue PASSWORD_RECOVERY; public/.well-known/apple-app-site-association só convite. Teste e-mail, link expirado/reusado, abertura em iOS/web, senha nova, novo login; não assumir que link funcionou sem teste. 

### IA-003
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-003 — P0 condicional — Confirmada inconsistência documental; F-003 — lojas/ficha.md anuncia ausência de SDK e Anotar, embora app.json e src/dados/anuncios.ts incluam AdMob e SDK_DE_ANUNCIOS=true. Ficha real/flags não verificados. Comparar build exato com metadados, política, IAP, screenshots e App Privacy. 

### IA-004
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-004 — P1 — Confirmado texto; F-007 — src/dados/regras/planos.ts promete aviso 2 dias antes, cancelamento web, trial universal; validar elegibilidade real de intro offer e preço da StoreKit, retirar promessas sem prova. Testar usuário elegível e não elegível. 

### IA-005
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-005 — P0 se ausência confirmada — Novo: risco de revogação Sign in with Apple — src/dados/entrar.ts usa identityToken; src/dados/conta.ts invoca account; implementação localizada em casa-em-dia/supabase/functions/account/index.ts exclui Supabase Auth sem chamada Apple /auth/revoke no arquivo. Não prova ausência no backend implantado; verificar versão e fluxo server-side, revogar tokens de acordo com Apple TN3194; teste de exclusão/reentrada com Apple em conta dedicada. 

### IA-006
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-006 — P1 — Novo: exclusão parcial possível — Mesmo endpoint sai de cada casa sequencialmente, retorna 500 após falha, e não verifica explicitamente errors na consulta de membros e nas duas deleções auxiliares. Se falha intermediária, pode alterar algumas casas sem concluir conta. Testar falhas injetadas/idempotência, último responsável, dados pessoais e compartilhados; não executar em produção. 

### IA-007
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-007 — P1 (P0 se não conforme) — Novo: privacidade dos SDKs / publicidade — src/components/AnuncioNativo.tsx usa requestNonPersonalizedAdsOnly e keywords; regras/anuncios.ts inclui saúde/bem-estar e finanças conforme rota, não conteúdo individual. Não é prova de tracking ou infração. Conferir tráfego/configuração e política; excluir anúncios de telas sensíveis como precaução, validar ATT se houver tracking, privacy manifests e required reason APIs no arquivo final. 

### IA-008
Fonte: [PROGRESS.md](PROGRESS.md).

 IA-008 — P1 — Novo: mensagem de compra pode ser falsa em erro ambíguo — src/dados/loja.ts captura erro não cancelado com 'Nada foi cobrado'; falha de rede após autorização ou compra pendente não garante isso. Validar estados pending, erro, restauração, reconciliação de entitlement e troca de conta. Não prometer ausência de cobrança sem confirmação. 

### IA-009
Fonte: [modules/01-compras-dieta-dinheiro.md](modules/01-compras-dieta-dinheiro.md).

IA-009 P1, comprovado estaticamente: Registrar.tsx 1158–1161 aplica P.add mas não P.up; dieta.ts 537–576 gera atualizações e mensagem de sucesso. Caso: lista 1 kg, dieta 3 kg, mensagem 1→3 e dado continua 1. Aplicar atualização com confirmação se necessário, desfazer também as mudanças, tratar quantidade incompatível e carrinho. Aceitação: novo/existente/menor/maior/sem quantidade/unidades incompatíveis/carrinho, offline, dois moradores, repetir sem duplicar. Impacto alto, esforço baixo/médio, confiança alta; preservar edição manual.

### IA-010
Fonte: [modules/01-compras-dieta-dinheiro.md](modules/01-compras-dieta-dinheiro.md).

IA-010 P1, risco de produto comprovado no desenho: mercado.tsx 232–290 avisa preço ausente fora do total e permite finalizar; compras.ts 130–161 persiste soma apenas de precificados. Não é bug oculto, mas pode subestimar despesas. Oferecer total real do cupom/caixa e indicador de parcial, conciliar sem criar outro gasto; preço antigo explicitamente estimado. Aceitação: total pago 100, itens somados 70, diferença 30 identificada, fechamento e relatório mostram 100 ou pendência explícita; edição não duplica. Esforço médio, impacto alto, confiança alta no código; integração final do banco pendente.

### IA-011
Fonte: [modules/01-compras-dieta-dinheiro.md](modules/01-compras-dieta-dinheiro.md).

IA-011 P1, distinção econômica: dieta.ts 420–455 usa cost proporcional para totais e pack.v para desembolso potencial; Registrar 1195–1222 usa cost no comparativo de verba. Mostrar custo de consumo, previsão de caixa, sobra/estoque e cobertura de preços; vincular orçamento ao bolso correto, nunca somar as duas medidas como gastos. Aceitação 250g de pacote 1kg R$20: R$5 consumo, R$20 compra, R$15 estoque a custo, sem duplicidade. Esforço médio; risco de complexidade, usar divulgação progressiva.

### IA-012
Fonte: [modules/01-compras-dieta-dinheiro.md](modules/01-compras-dieta-dinheiro.md).

IA-012 P1, novo: histórico nutricional mutável. dieta.ts 458–470 salva IDs de refeições e extras, 801–807 kcalDoDia recalcula usando cfgDieta(g).meals atual; energia.ts 78–89 usa meta atual no diário. Se editar porções ou excluir refeição, registros antigos podem mudar/sumir; validar persistência/versionamento completo. Aceitação: refeição 500 kcal ontem, editar para 700 hoje; ontem continua 500, meta histórica preservada; edição explícita do registro passado é possível. Snapshot/versionamento, migração marcada como estimativa para histórico legado. Impacto alto, esforço médio/alto, confiança alta na leitura, sem execução.

### IA-013
Fonte: [modules/01-compras-dieta-dinheiro.md](modules/01-compras-dieta-dinheiro.md).

IA-013 P2 (P1 para rotulagem): dieta.ts 490–524 chama gastoReal mas calcula apropriação por necessidade planejada e compras no período, não consumo efetivamente registrado; não conta estoque comprado antes, e não prova que foi consumido por quem planejou. Nomear como custo estimado atribuído à dieta, separar gasto efetivo da casa, permitir alocação explícita. dieta.ts 31–34/335 usa 7/15/30 dias fixos proporcional aos dias da semana, enquanto periodoDaDieta usa calendário real; rotular projeção ou calcular intervalo real. Aceitação: fevereiro, mês de 31 dias, mudança de dia da semana, duas dietas e estoque anterior, sem duplicar custo.

### IA-014
Fonte: [modules/01-compras-dieta-dinheiro.md](modules/01-compras-dieta-dinheiro.md).

IA-014 P1 hipótese de precisão: regras/compras.ts 672–683 compara totais com fallback de preço geral e sem usar quantidade nessa função; compras.tsx 140–142 elege menor total. Investigar normalização da quantidade/preço histórico e cobertura igual, preço antigo e unidades; não afirmar mercado mais barato quando baixa cobertura. Aceitação: 1 vs 3 kg, preços ausentes, pacotes diferentes; ranking só com cesta comparável e data/nível de confiança. Impacto alto; esforço médio; confiança alta no trecho, cadeia completa pendente.

### IA-015
Fonte: [modules/01-compras-dieta-dinheiro.md](modules/01-compras-dieta-dinheiro.md).

IA-015 P1, extensão de F-006: gastos.tsx 26–53 não recebe bolso, usa vista (ou tudo) e calcula limites com 'tudo'; categoria/[k].tsx 23–47 idem; Banco.tsx 34–48 aplica vista mas não recebe bolso customizado. Dinheiro.tsx 84 manda mes/vista sem bolso. Análises já possui useFiltroDeBolso; Plano trata bolso específico. Não generalizar para todas as páginas. Critério: contexto único (mês, vista, bolso, regime real/previsto) em todos os links e somas, ajuste lançado no bolso selecionado e escopo visível; testes paridade e RLS. Impacto alto, esforço médio.

### IA-016
Fonte: [modules/01B-cobertura-integridade.md](modules/01B-cobertura-integridade.md).

 IA-016 — P1 — idas.ts 136–148: registrarNota retira todos checked, mesmo não correspondendo a nota; UI avisa e undo devolve apenas carrinho. Comportamento intencional, risco de apagar pendências. — Selecionar correspondências por EAN/nome/unidade/quantidade e confirmar; itens não correspondentes permanecem; undo com escopo explícito. 

### IA-017
Fonte: [modules/01B-cobertura-integridade.md](modules/01B-cobertura-integridade.md).

 IA-017 — P1 — idas.ts 117–146 não recebe bolso; compra manual compras.ts 132–186 aceita. NotaFiscal.tsx 128–144 só encaminha nota, lida e loja. Risco de classificação inconsistente; default do servidor não verificado. — Todos os caminhos oferecem mesmo bolso; uma compra manual, QR ou modo mercado tem mesmo resultado financeiro. 

### IA-018
Fonte: [modules/01B-cobertura-integridade.md](modules/01B-cobertura-integridade.md).

 IA-018 — P1 — regras/compras.ts 92–116: último preço contém qtd mas previsao soma preco sem ajustar. Registrar.tsx 55–81 preenche preço histórico sem ajustar quantidade e pode confirmar como preço da compra. Complementa IA-014, consolidar no roadmap, não contar como defeitos independentes para estimar esforço. — 1 kg R$20 → 3 kg R$60; pacotes, unidade, preço faltante, marca; mostrar estimativa separada do confirmado, evitar promoção automática a preço efetivo. 

### IA-019
Fonte: [modules/01B-cobertura-integridade.md](modules/01B-cobertura-integridade.md).

 IA-019 — P1 — compras.ts 270–328/331–343 e regras/compras.ts 1140–1151: outra lista cria expense sem referência ao item; ao desmarcar procura primeiro gasto com usuário, nome, valor, data iguais. Pode excluir lançamento manual idêntico, não encontrar se preço/nome alterado ou se outro morador desmarcar. Ocultar módulo também altera a criação/remoção (usaDinheiro). — ID estável de origem e ligação explícita; rollback do gasto certo, edição e exclusão com escolha de manter histórico; modo oculto não muda integridade; idempotência e RLS. 

### IA-020
Fonte: [modules/01B-cobertura-integridade.md](modules/01B-cobertura-integridade.md).

 IA-020 — P0 condicional (gate privacidade) — FormDieta.tsx 153–174: rascunho private:true, criação direta private=dados.membros.length<=1, então em casa compartilhada false. dieta.ts 718–738 inclui peso, altura, idade, sexo e objetivo em cfg.body; partes.ts 57–60 consulta cfg/entradas, acesso real depende de RLS. Não afirmar vazamento sem testar. — Dados de saúde individuais privados por padrão, opção separada de compartilhar apenas ingredientes/quantidades; testes cruzados de leitura e edição por duas contas e dependente; política e consentimento. Bloquear submissão se exposição indevida confirmada. 

### IA-021
Fonte: [modules/01B-cobertura-integridade.md](modules/01B-cobertura-integridade.md).

 IA-021 — P2 (P1 se cálculo incorreto no uso) — regras/dinheiro.ts 135–142 fixa fechamento cartão em 7 dias antes do vencimento; não localizado campo de fechamento nesse fluxo. Bancos podem fechar em data diferente; despesa pode cair na fatura errada. — Configuração por cartão de fechamento/vencimento e override de competência; datas de mês curto/virada; não duplicar pagamento e gasto. 

### IA-022
Fonte: [modules/01B-cobertura-integridade.md](modules/01B-cobertura-integridade.md).

 IA-022 — P1 investigação — NotaFiscal.tsx 153 usa pagoNaNota (regras/compras.ts 736 prioriza paid); idas.ts 130–134 persiste soma itens menos desconto. Se valores divergem, UI mostra um e grava outro; se QR primeiro importado total-only, nova importação retorna repetida, sem upgrade dos detalhes pelo mesmo caminho. Não comprovado com NFC-e real. — Reconciliar valor pago, descontos/acréscimos/arredondamentos, indicar diferença, atualizar registro total-only sem duplicar, mesma chave em dois aparelhos, retry. 

### IA-023
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-023 P1 (integridade, confiança alta estática)**: regras/projetos.ts 10,23–34,118–125 associa conclusão pelo título mesmo quando o tipo link aceita id; dois projetos com tarefa de mesmo nome podem receber conclusão indevida; renomear pode romper o vínculo. Impacto: progresso falso. Solução: referências estáveis task_id/step_id e ocorrência; migração de casos ambíguos com confirmação. Aceitação: mesmo título em dois projetos, renomear, desfazer, excluir, recorrência, duas pessoas; só etapa vinculada muda. Esforço médio.

### IA-024
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-024 P1 (integridade de recorrência, confiança alta na projeção cliente)**: dados/tarefas.ts 124–143 altera due_date ao adiar; regras/tarefas.ts 103–146 usa due_date como âncora de intervalos fixos e semanas alternadas. Atrasar terça a quarta pode deslocar intervalo de 2 dias; confirmar semântica desejada e RPC. Separar âncora da série, ocorrência e exceção, escolher esta/esta e futuras/todas, opção explícita de recalcular após conclusão. Aceitação: intervalo fixo, semanas alternadas, último dia mês, fim de série, pausa, rodízio, undo. Esforço alto.

### IA-025
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-025 P2 (consistência visual)**: Agenda.tsx 75–86 usa caiNoDia sem repeat_until; regras/tarefas.ts 343–348 inclui fim da série no detalhe. Marcador após fim pode não ter item. Usar mesma projeção em grade/lista; teste série diária até dia 25 e dia 26 vazio. Esforço baixo.

### IA-026
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-026 P1 (planejamento, confiança alta no código, impacto a testar)**: JanelaBloco.tsx 94–123 valida nome/hora; rotina/[tipo].tsx 46–51 salva blocos; regras/rotina.ts 143–164 permite intervalos explícitos sobrepostos e desloca por atraso sem verificar conflito com sono/turno. Não tratar todo overlap como inválido: permitir intencional com indicação. Mostrar conflito, alternativas, replanejamento dos flexíveis sem mover compromissos fixos ou encurtar descanso sem confirmação. Aceitação 18:00–20:00 + 19:00–20:00; turno 19–07, meia-noite e troca de escala; notificação acompanha ocorrência correta. Esforço médio.

### IA-027
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-027 P2 (modelo de justiça doméstica)**: QuemFez.tsx 276–281 define equilíbrio por distância de divisão igual; regras/casa.ts 159–183 estima meta de pontos pela frequência, não esforço/disponibilidade. Igualdade de quantidade não comprova justiça; mensagem pode gerar atrito. Oferecer meta individual por disponibilidade, esforço, tempo e acordo explícito, sem ranking obrigatório; mostrar cobertura da medição. Aceitação: pessoa com menor tempo disponível cumpre meta combinada, não rotular divisão como injusta automaticamente. Esforço médio; hipótese de produto a testar.

### IA-028
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-028 P2 (paridade funcional Agenda)**: dados/compromissos.ts 9–26 e JanelaCompromisso.tsx 66–118 oferecem início, dias múltiplos, repetição anual e visibilidade; não há horário final, recorrência semanal/mensal, local, notas, convidados ou lembrete específico no formulário lido. Não afirmar inexistência global. Evoluir a agenda com duração, dia inteiro, regra de repetição, lembretes configuráveis, exceções, fonte externa. Aceitação: aula toda terça 19–20h, reunião que cruza meia-noite, editar uma ocorrência, timezone e exportação/importação sem duplicar. Esforço alto.

### IA-029
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-029 P1 (escopo e privacidade analítica)**: QuemFez.tsx 346–389 passa dados.conclusoes sem filtrar para tempoGasto; regras/tarefas.ts 373–398 soma registros do período e agrupa por título sem private. Enquanto regras/casa.ts 148–155 exclui private de pontos domésticos. Se dados locais incluem privadas do titular, podem contaminar relatórios da casa; exposição cruzada depende RLS e não comprovada. Separar relatórios pessoal/casa e aplicar filtro antes de qualquer agregação; não exibir nomes/tempos privados de terceiros. Aceitação: tarefa pessoal não altera relatório compartilhado, incluindo exportação e gráfico, com dois usuários. Esforço baixo/médio.

### IA-030
Fonte: [modules/02A-tarefas-projetos-agenda-rotina-casa.md](modules/02A-tarefas-projetos-agenda-rotina-casa.md).

**IA-030 P2 (semântica de previsão)**: regras/tarefas.ts 103–146 calcula próxima data a partir da conclusão quando ad, mas caiNoDia projeta dias futuros pelo intervalo da data atual sem distinguir ad. Ocorrência futura é condicional, não compromisso confirmado. Distinguir estimativas de datas fixas na agenda e não contar como indisponibilidade definitiva. Aceitação: limpeza após 7 dias da execução, adiar conclusão em 2 dias, projeção muda e aparece como estimativa. Consolidar com IA-024 no roadmap.

### IA-031
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-031 P1, comportamento explícito — regras/rotina.ts 249–266 novaEscala filtra escalas e trocas a partir da nova data; MontarRotina.tsx anuncia preservar dias anteriores, não é prova de aviso sobre exceções futuras. Perda planejada, não bug de implementação contra regra existente. — Mostrar diff de exceções, preservar quando possível, revisar conflitos ou descartar com confirmação; undo; testar uma troca de plantão futura e escala subsequente. Esforço médio, confiança alta. 

### IA-032
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-032 P2, limitação histórica — regras/rotina.ts 225–247 limparPassado remove trocas/atrasos anteriores a 60 dias; mudarODia chama com a data selecionada (inclusive futura), antecipando corte; dados/rotina.ts 25–35 também limpa. Registros de execução podem sobreviver, mas não garantem reconstruir planejamento. — Separar configuração ativa de histórico versionado de ocorrências, usar data atual para política de retenção, nunca apagar exceção por editar data futura; registrar limitações históricas e migração; teste 59 dias atrás + edição 14 dias à frente. Esforço médio/alto. 

### IA-033
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-033 P1, consistência de resumo — useHojeDoDia.ts 33–57 remove hábitos/contas da lista mas chama habitosFeitosHoje e contasPagasHoje sem mesma condição; hoje-mais.ts 70–84 interpreta ausência na lista de pendentes como feito para hábitos aplicáveis. Ocultar pode fazer hábito devido parecer feito e contar pagamentos ocultos no resumo. — Definir se personalização só oculta ou muda universo da métrica; calcular completude a partir de registros e mesma população, não ausência visual. Testar hábito não feito, oculto, conta paga/pendente, refeição parcial, widgets. Esforço baixo/médio; confiança alta no fluxo, reprodução pendente. 

### IA-034
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-034 P1, corrida assíncrona de timer — dados/pomodoro.ts 24–75: avisar aguarda scheduleNotificationAsync e só guarda id se atual.t0/sid coincide; ao parar antes da resolução o id não é cancelado, ao pausar t0/sid podem coincidir e id ser reinserido no estado pausado. Risco de aviso fantasma. — Geração/token de agendamento por sessão e fase, cancelar ids obsoletos após await, cancelar em logout/troca conta; testar pause/stop/restart com Promise atrasada, background e permissão negada. Esforço baixo/médio; sem teste iOS. 

### IA-035
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-035 P0 condicional, transparência/privacidade liga — Liga.tsx 92–95 diz só nome/foto/liga/pontos; 160–207 renderiza título, harmonia, medalhas, semanas, apelidos/títulos/níveis de moradores quando retornados. pontos.ts 124–133 altera rank_public da casa; não comprova exposição real ou consentimento individual no servidor. — Opt-in explícito casa e morador, preview dos dados, pseudônimo opcional, exclusão imediata de cache e RPC pública, não expor dependente por padrão, revisar política/App Privacy. Testar duas casas e participante que não consentiu; bloquear se exposição indevida confirmada. Esforço médio. 

### IA-036
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-036 P1, extensão do F-009 — morador.ts 8–18 otimista antes de set_member_access; comentário afirma leitura corrige recusa; regras/acesso.ts 23–29 impede último responsável somente com snapshot. Não prova bypass RLS. — Confirmação de mudança de papel, resumo de capacidades, estado pendente, rollback/mensagem específica de recusa, validação servidor transacional e concorrente; testar dois admins simultaneamente e usuário offline, sem produção. Esforço médio. 

### IA-037
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-037 P1, integridade relacional — comodo/[id].tsx 211–220 exclui apenas cômodo da lista; dados/casa.ts 151–161 grava JSON de cômodos, sem migração explícita de referências. Tarefas/itens com room/opts.c/opts.cs podem ficar órfãos; comportamento do banco não validado. — Mostrar quantos vínculos afetados, arquivar ou reatribuir ao excluir, preservar histórico; testar tarefas multi-cômodo, compras, limpeza, undo e concorrência. Esforço médio. 

### IA-038
Fonte: [modules/02B-hoje-rotina-casa.md](modules/02B-hoje-rotina-casa.md).

 IA-038 P1 investigação, não defeito confirmado — convite.ts 26–45 compartilha link baseado no invite_code corrente; Moradores.tsx 45 impede convite pela UI dependente, não comprova validação de join. Expiração/rotação/revogação não localizadas nesses fluxos. — Revisar join server-side, token de uso limitado/expirável ou código rotacionável com revogação e papel explícito; convite para conta errada e link vazado/reutilizado, revogar, limite de tentativas, deep link pós-login, dependente. Sem acessar contas reais. Esforço depende backend. 

### IA-039
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-039 P1 (integridade, confiança alta): leitura.ts 63–71 cfgDosLivros usa books.slice(-60), depois remove livros concluídos até cfg <=1700 bytes; registros podem permanecer mas metadados e contagem anual (101) desaparecem. Não confundir com mera limitação de interface. Criar tabela de livros e sessões, preservar IDs, migração/backup e exportação. Aceitação: importar 100 livros, adicionar novos, concluir, manter todos títulos, notas, metas anuais e sessões; nenhuma remoção automática. Esforço alto.

### IA-040
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-040 P1 (integridade): Registrar.tsx 1033–1043 busca por livro+dia mas chama definirDia; habitos.ts 97–105 busca primeiro registro por goal/user/dia sem note. Dois livros no mesmo dia, atualizar segundo pode substituir amount/note do primeiro. Usar update por ID exato e chave por livro/sessão; testar duas leituras, duas pessoas, edição retroativa, undo, offline. Esforço baixo/médio.

### IA-041
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-041 P1 (precisão): Registrar.tsx 419–442 soma distância e tempo de corridas no mesmo dia, tempo opcional vira zero; corrida.ts 32–38 calcula pace ponderado sobre distância agregada. 5 km/30 min + 5 km sem tempo gera 3:00/km em vez de 6:00/km da parte cronometrada. Guardar sessões distintas e tempo desconhecido null; pace sobre pares válidos, indicar cobertura. Testar importação, duplicatas, esteira, edição, dois treinos. Esforço médio.

### IA-042
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-042 P2 (limitação arquitetural; P1 se perda inesperada em fluxo): habitos.ts 154–171 chave por exercício/dia, sobrescreve info.s/p; treino.ts 14–38 e 65–66 usa dia e exercício, sem sessão independente. Preservar edição intencional, permitir várias sessões e mesmo exercício em fichas diferentes; guardar template/version e session_id, estado draft/completo; não migrar dados antigos inventando sessões exatas. Aceitação: supino manhã/noite, sessão interrompida, edição de uma não muda outra. Esforço alto.

### IA-043
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-043 P1 (extensão IA-023): habitos/tarefas.ts 75–84 filtra todas as tarefas abertas com título correspondente; habitos.ts 66–73 conclui todas. Pode marcar atividades não vinculadas; registrar uma série com peso >0 pode concluir tarefa do treino sem terminar ficha (comportamento atual intencional, investigar semântica). Vínculos por ID/ocorrência, escolher critério registro parcial ou sessão finalizada, undo consistente. Aceitação: duas tarefas Correr, apenas vinculada conclui; peso corporal 0 kg; sessão parcial, renomear, conclusão retroativa e retry. Esforço médio/alto.

### IA-044
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-044 P1 (validação): treino.ts 153–163 usa num(ler(...)); base.ts 77–85 lerNumero inválido retorna NaN, num(NaN) vira 0. Carga malformada pode ser interpretada como peso corporal. Distinguir vazio intencional (0) de inválido e mostrar erro, aceitar vírgula decimal. Testes: 'abc', '12,3,4', '0', vazio, negativo, 999, limites. Máscara pode bloquear alguns casos na UI; validar entrada colada/importada. Esforço baixo.

### IA-045
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-045 P1 (precisão nutricional): energia.ts 52–74 prioriza qualquer kcal digitada >0 e ignora estimativa das outras sessões do mesmo hábito/dia; corrida agrega sessões em um registro, então parcial também não distinguível. Exemplo duas corridas, relógio só na primeira, total reportado apenas da primeira. Estimar por sessão com cobertura e fonte (manual/sensor/estimado), evitar duplicar atividade em gasto de base e exercício, não recomendar compensação alimentar automática sem escolha explícita. Aceitação: uma sessão medida e outra estimada, total rotulado, fonte única, histórico imutável. Complementa IA-012. Esforço médio.

### IA-046
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-046 P2 (qualidade da informação): sono.ts 8/17–29 assume latência fixa de 15 min ao calcular sono de horários. Estimativa válida como default, mas não equivale a sono medido; conferir rotulagem de cada tela e registro de sono real. Permitir informar latência/despertares, tempo na cama, sono estimado/medido, múltiplos episódios e trabalho noturno. Aceitação: mesma duração na cama com latências diferentes; não apresentar estágios ou precisão clínica sem fonte. Esforço médio.

### IA-047
Fonte: [modules/03A-habitos-treino-corrida-estudos-leitura.md](modules/03A-habitos-treino-corrida-estudos-leitura.md).

IA-047 P2 (estratégia de produto): base.ts 68 MAX_ATIVOS=10 e FormHabito.tsx 120–121 rejeita novos ativos mesmo antes de avaliar Plus no trecho; plano gratuito 3 reportado anteriormente, rever gates atuais e backend. Com 17 tipos especializados, limite global de 10 conflita com substituição de vários apps. Medir custo real, permitir mais ativos via categorização/personalização, não obrigar pausar saúde/rotina. Aceitação: 12 ativos em módulos diversos com desempenho, limites e mensagens coerentes; não afirmar limite Plus servidor sem teste. Esforço dependente de arquitetura.

### IA-048
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-048 — P1, alta estática; gate segurança — jejum.ts 86–107 atribui etapas fisiológicas a horas fixas e calcula próximo horário; form.ts 278–282 aceita janela até 72h. Não há comprovação individual de cetose/autofagia pelo relógio; Cleveland Clinic informa insuficiência de evidência em humanos para timing ideal. Remover afirmações determinísticas e contagem regressiva para autofagia, não incentivar jejum prolongado nem compensação, tratar cronômetro como registro, revisão clínica do conteúdo e contraindicações. Aceitação: nenhuma etapa fisiológica apresentada como medição; parar livremente, sem punição. Apple guideline 1.4.1 se aplicável; não afirmar rejeição certa. 

### IA-049
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-049 — P1, alta — dados/remedios.ts 65–90 associa horários por índice antes.slice e vem[i]; regras/remedios.ts 195–207 ordena por hora. Inserir 14h entre 08h e 20h reutiliza ID de 20h para 14h, pode deslocar histórico/ocorrência. Identidade estável de horário e snapshot de dose/hora prescrita no registro de administração; alterações valem a partir da data escolhida. Aceitação: inserir, remover, reordenar e mudar dose preserva registros anteriores; dois dispositivos e offline, sem duplicar lembrete. Impacto alto, esforço médio/alto. 

### IA-050
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-050 — P0 condicional, alta na configuração, RLS pendente — form.ts 112–135 força private para mood/cycle/quit/fast, mas base permite outros tipos compartilhados (ex. sleep/number); FormHabito inicializa priv false (linha 66). Não afirmar acesso real indevido; revisar dados de saúde privados por padrão, autorização granular por finalidade e revogação, dados no lock screen, analytics e publicidade. Aceitação duas contas/duas casas, dependente, API direta, backup/exportação, logout; bloquear se exposição indevida confirmada. Relacionado IA-020/035/007. 

### IA-051
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-051 — P1, alta na regra, execução pendente — regras/remedios.ts 164–175 só rejeita ate < inicio; 187–225 calcula primeiro dia semanal e, se após fim, substitui por ate, potencialmente criando dose em dia não selecionado. Exemplo começa segunda, só sexta, termina quarta: nenhuma ocorrência deveria existir. Validar intervalo sem ocorrência (mensagem clara), nunca mover dose para fim arbitrariamente; testar final inclusive, cada N dias, dias semana, início/fim iguais e data sem ocorrência. Não recomendar mudança clínica. 

### IA-052
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-052 — P1, alta — humor.ts 24–49 agrupa ausência de sono anotado como fora do horário; água ausente vira 0 via agua.ts 9. Comparação com só 2 observações por grupo e texto introdutório sobre o que muda humor; filtro de entradas do sono não exige user_id. Exigir observações pareadas do titular, desconhecido separado, n de cada grupo, metodologia, linguagem associativa não causal e opt-in. Aceitação: 5 dias de humor, sono em 2 dias, resto sem dado: não comparar como falha; nenhum dado de outro morador; sem diagnóstico. 

### IA-053
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-053 — P1, alta — sono.ts 41–55 limita pedido de registro no Hoje a 04h–14h independente do horário planejado; usa entradasDe sem filtro de usuário e noHorario com plano atual. Impacto em turnos diurnos/noturnos e histórico. Configurar janela relativa ao despertar, múltiplos episódios com data/hora e fuso, titular/versão de meta, ausência não equivale a zero. Aceitação: acordar 16h, 12x36 alternado, cochilo e alteração da meta sem reclassificar histórico; evitar dupla contagem de episódios sobrepostos. 

### IA-054
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-054 — P2, alta — form.ts 163–172 rejeita to<=from, portanto janela água cruzando meia-noite não configurável. agua.ts 28 estima por peso e limita 6L; não tratar sugestão como prescrição, respeitar limites individualizados e não estimular excesso. Aceitação: 19h–07h com mudança de dia, quiet hours, stop quando meta atingida, integração com escala opt-in; consumo manual e HealthKit sem duplicar. 

### IA-055
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-055 — P2, alta — jejum.ts 33–39 rotula todo término fora de hoje como amanhã; janelas >24h ou já vencidas tornam mensagem imprecisa; diasBatidos 49–54 usa janela atual para históricos. Mostrar data correta/vencido, guardar meta na sessão, não recompensar maior duração. Aceitação prazo em dois dias, fim ontem, mudar janela depois; vincular com IA-048, não promover jejuns prolongados. 

### IA-056
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-056 — P1, risco de produto — ciclo.ts 110–158 estima ovulação 14 dias antes da próxima previsão e janela fixa, calcula com poucos ciclos e exclui gaps fora de 18–50; AVISO_CICLO linha 60 já explicita não ser contracepção (ponto positivo). Sem validação clínica, não inferir segurança/infertilidade. Mostrar faixa e quantidade de observações, permitir excluir ciclo atípico com justificativa e sem apagar registros, ocultar previsão fértil por opção, reforçar aviso em cada contexto. Aceitação ciclos irregulares, lacuna, contraceptivo, dado insuficiente; nenhuma afirmação de ovulação confirmada. Revisão clínica e privacidade antes de submissão. 

### IA-057
Fonte: [modules/03B-saude-sono-medicamentos.md](modules/03B-saude-sono-medicamentos.md).

 IA-057 — P2, média — parar.ts 45–49 calcula dias sem x custo atual menos saved, não é saldo financeiro real, mudanças no custo recalculam passado e várias recaídas no mesmo dia podem reduzir mais de um dia. Regra de dedupe do formulário não verificada. Nomear economia potencial, confirmar transferência real, ID único ligado à meta/bolso, versionar custo e contar dias únicos; não punir recaídas. Aceitação 2 recaídas mesmo dia, alterar custo, transferir/reverter sem duplicidade. 

### IA-058
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-058 — P1 investigação, alta no trecho — regras/carro.ts 214–233: kmPorLitro adiciona quantidade do abastecimento final, mas não seu combustível ao conjunto tipos antes de validar. A semântica tanque-cheio depende da mistura residual e de qual combustível foi consumido, não simplesmente do tipo do abastecimento final; não corrigir só com inclusão mecânica. Validar sequência gasolina→etanol, parcial, cheio, troca de combustível, híbrido/kWh, tanque incompleto, preço ausente; excluir trechos ambíguos ou identificar como mistos, separar km/L e km/kWh; mostrar amostra. Esforço médio. 

### IA-059
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-059 — P1, alta — dados/dinheiro.ts 669–684 carroFeito slice(-200) remove gastos antigos; dados/carro.ts 58–77 excluirCarro remove todos fuel_logs/car_items no cliente; regras/carro.ts 112–129 calcula mês apenas pelo primeiro veículo ativo e itens ativos. Exclusão explicitamente anunciada na UI, não bug silencioso nesse caminho, mas sem arquivo histórico pode alterar relatórios. Separar eventos financeiros imutáveis das configurações de manutenção; arquivar vendido, manter histórico e opção de exclusão real com confirmação; transações idempotentes. Testar 201 registros, venda, exclusão/undo, mês antigo e dois veículos. Esforço alto. 

### IA-060
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-060 — P2, alta — regras/filmes.ts 154–160 marcarVisto presume que quem confirmou going assistiu; dados/filmes.ts 83–98. Confirmar presentes efetivos e horário real, distinguir intenção/visto/sessão; não registrar por terceiros sem confirmação. Testar 3 confirmados, 1 ausente e 1 não confirmado presente. Esforço baixo/médio. 

### IA-061
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-061 — P0 condicional, alta estática — dados/notas.ts 85–103 paraTarefa private=!!n.private && dados.membros.length>1. Nota privada de pessoa sozinha gera tarefa não privada; convite posterior pode expor título/checklist. RLS real pendente. Preservar escopo de origem sem depender de número de moradores, prévia do que compartilha; teste antes/depois convite, API direta, duas casas. Bloquear se exposição indevida confirmada. Esforço baixo. 

### IA-062
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-062 — P1, risco de integridade — Notas.tsx 171–204: ao sair com erro em lembrete/vencimento, avisa que não salvou e permite sair; não há persistência explícita do rascunho nesse trecho. Texto digitado pode se perder por erro em campo secundário, inclusive navegar outra aba. Salvar rascunho local segregado, indicar sincronização/erro e opção de descartar; teste nota nova/editada, prazo inválido, app morto, offline, volta; jamais guardar rascunho de outro usuário após logout. Esforço médio. 

### IA-063
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-063 — P2, alta — dados/filmes.ts 83–98 naoVisto limpa watched_by/on/session_at, mas mantém rating em movie_people; regras/filmes.ts 48 quemViu inclui qualquer pessoa com avaliação. Estado contraditório após voltar para fila. Separar watchlist, histórico por sessão/usuário e avaliação; esclarecer se voltar fila significa rever ou desfazer; não apagar avaliações de terceiros. Testar avaliação + voltar fila, rewatch, undo e duas pessoas. Esforço médio. 

### IA-064
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-064 — P1, alta na regra, fluxo pendente — regras/guardar.ts 41–50 soma lançamentos manuais e pagamentos da conta vinculada sem associação para dedupe; Guardar.tsx 259–275 permite Paguei. Se a mesma dívida for registrada nos dois caminhos, saldo pode superestimar amortização. Não afirmar duplicidade sempre ocorre; reconciliar origem, ID e valor de principal vs juros; permitir contribuição sem movimentação fictícia. Testar conta R$200 paga e lançamento manual correspondente, estorno, troca da conta, meta compartilhada. Esforço médio. 

### IA-065
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-065 — P1, alta no trecho — Ajustes.tsx 64–81 PausarDias filtra ctx.habitos apenas por criador/status, sem ehHabito; base.ts 56–60 vaiEmHabitos inclui steps/meta/rotina. Se contexto contém esses tipos ativos, pausa global pode atingir projeto/meta/rotina além de hábitos. Rastrear montagem de ctx antes de afirmar efeito. Separar pausa de gamificação/hábitos, escopo explícito e nunca suspender medicamentos, contas ou avisos essenciais por consequência. Testar projeto/rotina/objetivo, pausa já ativa, fim e volta antecipada. Esforço baixo/médio. 

### IA-066
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-066 — P2, alta — regras/carro.ts 46,101–129 e 199–209 usa primeiro veículo ativo e converte orçamento em litros pelo último preço; orçamento variável em reais não é teto fixo. Reavaliar suporte multiveículo e filtros; mostrar volume previsto x real e teto monetário separado; guardar histórico do orçamento e distinguir L/kWh. Testar dois veículos, alteração de preço, privado/compartilhado. Esforço médio/alto. 

### IA-067
Fonte: [modules/04A-veiculos-filmes-notas-metas-ajustes.md](modules/04A-veiculos-filmes-notas-metas-ajustes.md).

 IA-067 — P2, alta — dados/notas.ts 85–103 paraTarefa gera novo ID e opts:null, não grava vínculo de origem; repetir ação pode criar duplicatas e mudanças no checklist não se refletem. Permitir criar cópia explicitamente ou tarefa vinculada com ID, origem, escopo, prevenção de duplicidade e navegação de volta; não impor sincronização bidirecional sem escolha. Testar conversão duas vezes, mudança de privacidade, exclusão/undo. Esforço médio. 

### IA-068
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-068 — P1 — Conta.tsx 20–38 usa dados locais da casa aberta; regras/exportar.ts 8–24,27–47 lista campos limitados. Não inclui notas, filmes, carro, configurações completas e info de entradas (séries etc.), pagamentos e demais casas em detalhe. Corrige classificação anterior NV: export JSON já existe, parcial. Separar export da casa com consentimento e export dos próprios dados em todas casas, servidor paginado e snapshot, schema versionado, IDs/relações, JSON e CSV úteis. Não prometer restaurabilidade até testar. Teste conta em 2 casas, registro antigo não carregado, notas/treino/veículo e nenhum dado privado alheio; relatório do que foi exportado. Esforço alto. 

### IA-069
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-069 — P1 investigação — dados/pontos.ts 143–161 cache da loja global por casa, saldo potencialmente individual; não usa uid, hook depende de casaId/ligada. Logout pode limpar por outra via, não verificado. Cache por uid+casa+sessão, cancelar resposta obsoleta, invalidar na troca. Testar A→B mesma casa em 10s e offline. Risco privacidade; P0 se exposição confirmada. 

### IA-070
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-070 — P1 gate ativação moedas — dados/moedas.ts 67–85 novoId() por chamada de coin_redeem; retry após resposta perdida terá nova chave. RPC pode ter outra proteção, não verificado. Persistir ID por intenção de resgate até resultado definitivo, reconciliar extrato, impedir débito duplo, permitir outra troca só após confirmação. Teste resposta perdida depois de commit, retry, dois dispositivos, estoque final. 

### IA-071
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-071 — P1 gate ativação — eu/moedas.tsx 94 diz saldo guardado após cancelamento; eu/recompensas.tsx 118–148 substitui estado real por exemplo quando Free e impede JanelaDoItem. Mostrar saldo/validade/extrato e códigos já resgatados independentemente do plano; regras de resgate pós-cancelamento transparentes, verificar contrato e RPC. Testar downgrade/expiração, trial, Plus concedido, compra restaurada. 

### IA-072
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-072 — P1 gate ativação — dados/moedas.ts 14 flag false só oculta linha no perfil (voce.tsx 59); comentário diz página abre via endereço; 37–46 usa chave local homya-moedas-exemplo e 69–75 simula resgate com HOMYA-EXEMPLO. Não comprova fixture ativável em produção, nem RPC disponível. Gate também na rota e servidor, fixture somente build de desenvolvimento/teste; catálogo vazio, flag desligada, deep link e chave residual, código falso jamais exibido como real. 

### IA-073
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-073 — P2 — regras/perfil.ts 260–293 barra usa 15 por tipo/dia, teto 90, mas usosDe produz apenas tasks/goals/shop/bills (máximo 60/dia a partir da função); banco pode usar outros eventos, divergência não validada. Confirmar contrato private.gift_points, não obrigar abrir áreas desnecessárias; progresso consistente offline/online, informar origem e regra. Testar só ações significativas, 4 tipos, servidor e perda de resposta. 

### IA-074
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-074 — P1 investigação — regras/pontos.ts 24–33 fallback local para semanas, 36–52 compara metaDa atual/histórica; 230–248 recomputa harmonia até 104 semanas com map[ws] —  — 0. Dados ausentes tratados como zero se incompletos; pode reduzir nível/alterar histórico. Verificar cobertura house_stats e metaDa (histórico disponível); não afirmar perda efetiva. Mostrar estado desconhecido/cache com data e não rebaixar por falha de rede; snapshots semanais, testes histórico longo, offline, sincronização. 

### IA-075
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-075 — P2 — dados/telas.ts 13–20 envia configuração completa da seção, dados/perfil.ts 109–117 envia array completo ocultos. Risco last-write-wins com aparelhos concorrentes; RPC merge não verificada. Atualização por operação/campo ou versão + merge determinístico; undo/reset e compatibilidade PWA. Testar A oculta contas, B altera rotina, ambas preservadas; alternância rápida e offline. 

### IA-076
Fonte: [modules/04B-gamificacao-personalizacao-conta.md](modules/04B-gamificacao-personalizacao-conta.md).

 IA-076 — P2 hipótese de produto — regras/moedas.ts 6–34 prevê até 400/mês, 7 dias pendente, 12 meses validade; marcos 100/300/1000 e várias regras simultâneas. Como teto afeta marco de 365 dias não comprovado; regra de 'dia ativo' aceita tarefa/hábito, desafios por pontos podem excluir quem usa só módulos pessoais ou escala diferente. Exigir explicação de caps e exceções, definir eventos elegíveis (sem saúde sensível), antiabuso justo e economia sustentável. Teste marco acima do teto, ausência de casa compartilhada, uso de um módulo, devolução, mudança de plano. Não ativar até validar custo, regras, jurídico e contratos. 

### IA-077
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-077 — P0 condicional — dados.tsx 190–212,219–234,278–294: cache/revs por casa, leitura e descarte de resposta por casa, sem uid/sessão no escopo. Perfil e dados privados podem ser reutilizados entre membros da mesma casa; a sessão/shell e RLS podem limitar a exposição, não testados. Cache por uid+casa+geração de sessão, invalidar antes de renderizar nova conta, bloquear leitura obsoleta, limpar dados sensíveis e revogar acesso. Teste A/B mesma casa e conta removida, offline, cache antigo e resposta atrasada; nenhum dado privado de A visível a B. Bloquear submissão se exposição confirmada. 

### IA-078
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-078 — P1 (P0 se efeito entre contas confirmado) — fila.ts 48–57 muda uid e log enquanto enviar 118–153 aguarda mandar; depois usa log global, slice(1), salvar pela chave uid atual. carregarFila também não guarda geração após await ler. Pode perder entrada de B ou executar operação sob sessão errada em troca concorrente. Vincular worker a uid/sessão, pausar/barreira antes da troca, resultado só afeta operação exata, não reusar auth de B, persistir fila de A separadamente e reconciliar. Teste A→B durante request, duas trocas rápidas, logout e relogin, fila pendente em duas casas. 

### IA-079
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-079 — P1 — fila.ts 59–69 enfileira mesmo enquanto enviando; fila-regras.ts 27–41 pode juntar na posição zero, sem distinguir in-flight; fila.ts 140 remove primeira após resposta. Ex.: patch quantity=2 enviado, novo patch=3 funde, confirmação 2 remove 3. Criar envelope imutável por operação, nunca compactar in-flight, remover por id confirmado, manter ordem/dependência. Teste patch durante insert/patch/delete, compactação e undo antes/depois da resposta. 

### IA-080
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-080 — P1 — fila.ts 130–131 trata todo 409 de insert como ok. PostgREST mapeia 23503 (foreign key) e 23505 (unique) para 409; mesmo 23505 pode ser outra constraint. Reconhecer idempotência apenas quando ID/constraint e payload correspondem ou servidor retorna resultado da operação; caso contrário recusa recuperável. Testar FK inválida, conflito de chave não correspondente e replay genuíno. 

### IA-081
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-081 — P1 — guardado.ts 5–22 retorna default/false em erro de storage, fila.ts 29–36 não aguarda/inspeciona gravar; UI otimista pode indicar sucesso apesar de fila não durável. Distinguir pendente em memória, persistido localmente e confirmado; oferecer retry/export de rascunho e aviso de falha; garantir ordenação de writes e teste encerramento do app, storage cheio/indisponível, corrupção. Não afirmar ausência de criptografia em nível de plataforma; revisar armazenamento de tokens, saúde/finanças e proteção de dispositivo, minimizar cache. 

### IA-082
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-082 — P1 — partes.ts 29–37 todas limita 20 mil sem indicar truncamento e metas ordenadas ascendente; 95–115 tarefas feitas 90d, conclusões 120d, pagamentos 12m; 145–155 compras 80 últimas; 200–207 despesas 4m; 278–286 notas 1000 e filmes 500. Limites legítimos para tela/cache, mas não podem representar universo de relatório histórico ou exportação (IA-068). Não afirmar que dados foram apagados no banco. Paginação por cursor e agregados servidor, indicar período/cobertura, carregar mais e distinguir zero/desconhecido, testes 81 compras, 5 meses, 501 filmes, 20001 entradas. 

### IA-083
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-083 — P1 — compras.ts 130–158 e 166–186 finish_purchase seguido de patch bolso em operação separada; idas.ts 119–148 nota+desconto+remoção carrinho em operações separadas. Se etapa posterior falhar, classificação/total/carrinho podem divergir; RPC real não validada. Comando transacional com compra, itens, bolso, desconto, escopo e efeitos consistentes; retry por chave, retorno canônico, compensação explícita. Testar falha em cada etapa, retry, offline, privacidade e 2 moradores. 

### IA-084
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-084 — P1 — dados.tsx 409–424: fecha tarefa mãe antes de complete_task e insere registros de hábitos depois, em comandos distintos; 425–436 undo combina exclusão/undo independente. Se conclusão recusada, registro relacionado ainda pode ser enviado, ou mãe fechada indevidamente. Além de IA-023/043 (título), usar comando único com IDs e ocorrência, autorização e política de undo, validar servidor transacional. Teste recusa de conclusão, filho final, pausa/retry, duas pessoas, conclusão retroativa. 

### IA-085
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-085 — P1 investigação — fila.ts 118–147 repete RPC em rede/5xx e não exige identificador de operação universal. Alguns já têm p_op/p_id (goal_day_add, finish_purchase) e podem ser idempotentes; complete_task envia p_task_id/p_done_at, sem p_op explícito. Não concluir duplicação real sem ver RPC. Inventariar idempotência de cada comando com efeito acumulativo e validar resposta perdida após commit, recorrência e saldo. 

### IA-086
Fonte: [integrations/05A-integracoes-arquitetura-sync.md](integrations/05A-integracoes-arquitetura-sync.md).

 IA-086 — P1 investigação segurança — supabase.ts 13–25 usa x-casa global; comentário indica fallback para casa padrão quando não membro; partes.ts várias consultas sem filtro explícito de household_id, dependem de RLS e contexto. Header controlável não é autorização. Validar RLS e grants/SECURITY DEFINER, falhar fechado em casa inválida/revogada, escopo explícito por requisição e token, não confiar em user_metadata. Não afirmar vulnerabilidade backend sem teste. Dois usuários/casas, membro removido, header errado, ID de outro escopo, Realtime e RPC com acesso direto; nenhum dado cruzado ou fallback silencioso para escrita. 

### IA-087
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-087 — P1 validar; extensão F-034 — app/(abas)/_layout.tsx 36–39 declara rotina e metas duas vezes e título Metas como Rotina. Pode gerar configuração ambígua/aviso/erro dependendo da versão Expo Router; não reproduzido. Remover duplicatas, canonicalizar aliases e preservar deep links legados; teste build, abertura de rota, retorno, notificações e rota antiga. 

### IA-088
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-088 — P2 — tokens.ts 98,111,118,127 e Campo.tsx 38,43: exemplo claro #86869A sobre card #F5F2F0 = 3,20:1; escuro #7A7F98 sobre #141C38 = 4,24:1. Texto corpo 17, referência AA 4,5:1; comentário adota 3:1 indevidamente para texto comum. Ajustar token sem confundir exemplo com preenchido; labels continuam visíveis. Testar cada tema/estado, placeholder, texto e borda não textual. 

### IA-089
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-089 — P1 validar — MenuBrilho.tsx 115–127 oculta FAB por opacidade/transform e pointerEvents none; não define accessibilityElementsHidden/importantForAccessibility quando escondido. Pode permanecer focável por VoiceOver/teclado e acionar indevidamente. Testar ao rolar, aba e teclado; excluir foco quando invisível e restaurar quando reaparece. Não afirmar comportamento nativo confirmado. 

### IA-090
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-090 — P1 — Aviso.tsx 28–37 usa estado único, nova mensagem substitui a anterior e timeout 6s com ação/3,5s sem; gesto pausa temporizador, não há no trecho fila/histórico ou ajuste. Usuário lento ou com leitor pode perder undo/aviso crítico. Manter feedback breve para não crítico; histórico de operações recuperáveis, fila/agrupamento, tempo estendido configurável, pausar com foco, erros persistentes. Testar 2 exclusões rápidas, recusa posterior, leitor de tela e troca de tela; undo de origem exata. 

### IA-091
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-091 — P2 — Ordenar.tsx 89–115 oferece ações subir/descer para leitor de tela (positivo), mas usuário de toque comum só alça PanResponder; não há botões visíveis para mover sem arrastar. WCAG 2.5.7 para web e HIG gestos como referência nativa. Oferecer menu Mover para cima/baixo ou setas no modo ordenação, limites e foco preservado; testar toque, mouse, teclado, VoiceOver. 

### IA-092
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-092 — P2 — Graficos.tsx 263–273 sobrepõe Pressables w-11 centrados em cada ponto; distâncias menores que 44 unidades geram sobreposição; Barras 164 distribui flex-1 sem mínimo. Em gráfico de 340 unidades, 20 pontos uniformes têm intervalo ~17,9, não comportam alvos independentes 44. Não afirmar que todo gráfico usa 20 pontos ou largura real 340. Oferecer seleção por índice/slider acessível ou paginação, tabela de valores e texto de tendência; teste 7/30/90 pontos, toque nas extremidades e VoiceOver. 

### IA-093
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-093 — P1 — Lista.tsx 153–183 exibe detalhe, mas label padrão do Pressable é título+valor, omite detalhe (pode conter prazo/status); rótulo customizado pode sanar casos. Auditar chamadores críticos; incluir informação decisiva e separar ação secundária, não ler decoração. Testar conta vencida, remédio, item com escopo e prazo. 

### IA-094
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-094 — P1 validar — Janela.tsx 65–84 lados w-24 e título uma linha; Ordenar.tsx 12,109–111 altura 56 e título uma linha; MenuBrilho 164–187 altura 70 e micro uma linha; Rosca Graficos.tsx 65–84 reduz texto a 14/16 conforme comprimento e adjustsFontSizeToFit. Não declarar clipping sem render. Adaptar layout por fontScale, permitir quebra, coluna e valores completos, tamanho mínimo confortável; testar Dynamic Type máximo, 320/375/430, texto longo, moeda alta, teclado e safe area. 

### IA-095
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-095 — P2 — Previa.tsx 178–191 marca vista ao abrir, independentemente de conclusão; palco 162–172 oculto de acessibilidade (pode ser correto se decorativo, verificar equivalência textual). Diferenciar visto/iniciado/concluído/dispensado, retomar ou ajuda contextual, não obrigar repetir. Testar fechamento no passo 1, retorno, leitor de tela e primeira ação. 

### IA-096
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-096 — P2 — Botao.tsx 41–43 disabled semântico só !!disabled, funcional disabled —  — enviando; Segmentado.tsx 46–49 radio usa selected em vez de checked e min-h 40, abaixo de 44 preferencial (não é prova WCAG fail); Barras role adjustable sem ações explícitas no wrapper. Alinhar roles/checked/busy/disabled, ações acessíveis e alvos; testar VoiceOver, TalkBack, teclado web; não presumir ausência de feedback nativo. 

### IA-097
Fonte: [ux-ui/05B-ux-design-system-acessibilidade.md](ux-ui/05B-ux-design-system-acessibilidade.md).

 IA-097 — P2 hipótese produto; extensão F-003/P05 — CriarJanela.tsx 1–3, 42–50, 145–158 remove campo e mostra 4 sugestões + mais; regras/busca.ts 1–36 preserva índice de funções e alguns destinos amplos. Não afirmar inexistência de busca em toda aplicação. Testar captura universal opcional e pesquisa de função/registros, sem remover formulários estruturados; evitar inferência automática sensível, confirmar valores/datas/escopo antes de salvar. Comparar tempo, erros e descoberta. 

### IA-098
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-098 — P0 se assinatura ativa; extensão IA-004 — regras/loja.ts 25–26 verifica existência de oferta introdutória, não elegibilidade do usuário nem duração; Planos.tsx 89,109,139,153 usa 7 dias fixos, inclusive sem pacote e na renovação de oferta não elegível. Receita potencialmente cobrada sem expectativa correta. RevenueCat documenta checkTrialOrIntroductoryPriceEligibility no iOS; confirmar versão SDK, status elegível/ineligível/desconhecido, duração real do produto, preço e renovação. CTA só de trial confirmado; oferta indisponível/carregando sem prometer trial. Teste conta nova, já usou, elegibilidade desconhecida, oferta sem trial e restauração. Gate antes da venda. 

### IA-099
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-099 — P1 — Planos.tsx 97,114–122 usa priceString da loja no total mas PLAN_MONEY fixo no equivalente anual e desconto; pode misturar preços e moeda. Calcular ambos dos produtos reais na mesma moeda, total anual em destaque e equivalente subordinado; não mostrar economia se comparável indisponível. Teste outro storefront, preço alterado, pacote ausente. 

### IA-100
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-100 — P1 se recurso ativo — Plus.tsx 116 onPress={() => {}} no CTA de vídeo; existe hook useVideoPremiado em admob.ts, não conectado nesse componente. Ocultar CTA até integrar, testar ganhou/saiu/erro/sem estoque e concessão 24h com persistência. Não cobrar, não prometer benefício inexistente. Ads desativados recomendado inicialmente. 

### IA-101
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-101 — P1 investigação — Planos.tsx 50–57 e 68–79 reconsulta perfil imediatamente e 4s depois, fecha e diz Plus ativo baseado no entitlement SDK, enquanto plano da UI lê user_plans (perfil.ts 38). Se webhook tardar, benefícios podem continuar bloqueados; não afirmar atraso real. Implementar estado confirmação/pendente, reconsulta com backoff e reconciliação segura pelo servidor, restore, sem liberar pela declaração cliente. Testar webhook atrasado 60s, rede, compra pendente, troca conta, expiração, reembolso e restore. 

### IA-102
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-102 — P2 — Blocos.tsx 87–128: chaves de boas-vindas por casa; tarefas, compras, contas, gastos e agenda avaliam existência da casa, não ação do novo usuário. regras/boasvindas.ts 164–181 usa essa existência como feito (dividir e lembrar mesma variável). Tarefa inicial criada pelo onboarding pode concluir passo; compras dependem de registros compras/idas, não inferir que itens iniciais marcam concluído. Distinguir casa pronta de ativação individual; permitir dispensa e retomar por objetivo; eventos reais do titular, não contar seed/demo. Teste convite em casa usada e nova. 

### IA-103
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-103 — P2 — regras/boasvindas.ts 75–94,119–124 e boasvindas.ts 83–105: 3 tarefas prontas recorrentes, opção começa ligada quando aplicável; regras/planos.ts 24–29,106–108 limita 3 recorrentes Free criadas pelo titular (com flags ligadas). Pode esgotar cota antes de criar tarefa própria, conforme colunas geradas e regra de servidor. Mostrar prévia e escolha explícita, templates editáveis e aumentar cota em experimento, seed não contar como ativação; testar criação de quarto recorrente. 

### IA-104
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-104 — P1 produto/medição — Planos.tsx 46–47,59–69 mede planos/plan_want inclusive sem pacote ou loja; não registra resultados detalhados nesse trecho. uso.ts mede open/tab, busca identificou avaliar/abertura e paywall; não comprova inexistência de eventos backend. Não confundir clique/interesse com trial ou venda. Funil com event_id e paywall_id, aquisição/eligibilidade/checkout/resultado; RevenueCat webhook fonte de verdade de transações, dedupe e renovação/estorno. Teste evento de compra cancelada, trial pago, restore, webhook duplicado. 

### IA-105
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-105 — P2, extensão IA-078/081 — uso.ts 20–62,91–105 mantém fila e ultimaAbertura globais, fila volátil, reenvio só erro sem status, corta 200; troca uid não limpa/isola eventos antigos no trecho e throttle 30s não é por uid. RLS pode recusar lote misto. Métrica incompleta, não contabilidade financeira. Fila analítica segregada, event IDs, retry limitado, sem conteúdo sensível, exclusão e consentimento conforme finalidade; origem de campanha sanitizada, revisar mensagens de erro livres. Teste troca conta, app morto, 429/5xx, eventos duplicados. 

### IA-106
Fonte: [monetization/05C-posicionamento-retencao-monetizacao.md](monetization/05C-posicionamento-retencao-monetizacao.md).

 IA-106 — P2 hipótese comercial — planos.ts 16–19,24–32,48–63 trava meses anteriores e limita 3 hábitos, 3 recorrências, 60 gastos. planoNoAparelho 122–124 web tudo Plus intencional temporário (IA-008). Plano promete ilimitado mas MAX_ATIVOS 10 (IA-047) e limites técnicos de leitura/dados (IA-039/059/082). Testar retenção e receita por coorte, liberar leitura básica de histórico próprio e integrações essenciais; premium em análises/automação, limites transparentes. Rever comunicação ilimitado com limites reais. 

## Registros F — tabela original de resumo
Fonte: [Claude FINDINGS](https://github.com/Marcel-Assis/homya-app/blob/claude/project-thread-jxnte6/docs/audit/FINDINGS.md).
| ID | Prioridade original | Classificação | Evidência declarada | Resumo |
|---|---|---|---|---|
| F-001 | P0 | MELHORAR | Comprovado | Abrir um item das Compras sem preço por mercado quebra a tela (em produção desde 02/11) |
| F-002 | P0 | REDESENHAR | Comprovado | "Esqueci a senha" não leva a lugar nenhum: não há tela de nova senha |
| F-003 | P0 | MELHORAR | Comprovado | Ficha das lojas e respostas de privacidade contradizem o app (anúncios e compras no app) |
| F-004 | P1 | MELHORAR | Comprovado | Android com o ID de exemplo do AdMob na configuração |
| F-005 | P1 | MELHORAR | Comprovado | Barra que passa de 100% fica verde (verba estourada parece "tudo certo") |
| F-006 | P1 | REDESENHAR | Comprovado | Números de Dinheiro mudam de uma página para outra sem dizer o filtro |
| F-007 | P1 | MELHORAR | Comprovado | Textos do Plus prometem o que o app não faz (aviso 2 dias antes; cancelar no site) |
| F-008 | P1 | INVESTIGAR | Comprovado | Na web todo mundo é Plus de graça; precisa de decisão para o lançamento |
| F-009 | P1 | MELHORAR | Comprovado | Um responsável rebaixa outro adulto a dependente num toque, sem aviso nem desfazer |
| F-010 | P1 | INVESTIGAR | Hipótese | Letra ampliada do sistema (Dynamic Type) não foi conferida e há alturas fixas |
| F-011 | P1 | INVESTIGAR | Hipótese | Dados sensíveis (ciclo, humor, remédios) sem consentimento próprio (LGPD art. 11) |
| F-012 | P1 | INVESTIGAR | Comprovado | Erros da web não chegam ao Sentry (só um erro de teste lá; o erro F-001 está só no banco) |
| F-013 | P2 | MELHORAR | Comprovado | Dependente vê a aba Dinheiro, mas o banco devolve tudo vazio |
| F-014 | P2 | INVESTIGAR | Hipótese | Dependente não consegue excluir o próprio gasto |
| F-015 | P2 | MELHORAR | Comprovado | Sair é um toque só, sem avisar do que ainda não subiu, e deixa a cópia no aparelho |
| F-016 | P2 | MELHORAR | Comprovado | Ajuda aponta caminhos antigos; Novidades paradas na versão 0.1 de 21/10 |
| F-017 | P2 | MELHORAR | Comprovado | O + cobre o valor à direita em várias páginas e duplica o "Novo gasto" |
| F-018 | P2 | SIMPLIFICAR | Comprovado | Tarefas com três camadas de filtro |
| F-019 | P2 | MELHORAR | Comprovado | "Em dia" mostra 88% na Casa e 96% em Quem fez o quê |
| F-020 | P3 | SIMPLIFICAR | Comprovado | "Sequência" quer dizer duas coisas (dias no app e hábito) |
| F-021 | P2 | MELHORAR | Comprovado | Análises inteiras borradas no Grátis: a pessoa não vê nem o próprio mês |
| F-022 | P2 | INVESTIGAR | Comprovado | Compartilhar preços das notas vem ligado |
| F-023 | P2 | MELHORAR | Comprovado | Avisos de segurança do banco (senha vazada, search_path, tabelas sem regra) |
| F-024 | P2 | INVESTIGAR | Comprovado | Anúncio acima do cartão principal do Hoje |
| F-025 | P2 | INVESTIGAR | Comprovado | Grátis vê "Como ganhar moedas" com progresso (moedas são só do Plus) |
| F-026 | P2 | ACRESCENTAR | Comprovado | Sem convite com recompensa nem medição do funil |
| F-027 | P2 | ACRESCENTAR | Comprovado | Conflito entre moradores: a última gravação vence sem aviso |
| F-028 | P2 | MELHORAR | Comprovado | Página de item que não existe diz "foi excluído" |
| F-029 | P3 | MELHORAR | Comprovado | "Meta" na Dieta, contra o glossário |
| F-030 | P3 | MELHORAR | Comprovado | Rodapé translúcido do Mercado sobre a lista |
| F-031 | P3 | SIMPLIFICAR | Comprovado | Personalizar repete a lista (ordem e chaves) |
| F-032 | P3 | ACRESCENTAR | Comprovado | Página Bolsos não cria bolso |
| F-033 | P3 | MELHORAR | Comprovado | "O Homya mostra primeiro" começa em "A casa toda", contra o "você primeiro" |
| F-034 | P3 | REMOVER | Comprovado | Rotas repetidas no menu de abas (`rotina` e `metas` duas vezes) |
| F-035 | P3 | INVESTIGAR | Hipótese | Prévia "Como funciona" não apareceu no primeiro acesso sem internet |
| F-036 | P3 | MELHORAR | Comprovado | Análises vazias pedem "use a seta" |
| F-037 | P3 | MELHORAR | Comprovado | Sono "0 de 7 noites" ambíguo |
| F-038 | P3 | MELHORAR | Comprovado | Comentário de `anuncios.ts` diz que o SDK não entrou (entrou) |
| F-039 | P3 | ACRESCENTAR | Comprovado | CI de telas não tem dados para corrida, matéria, projeto, nota e filme |
| F-040 | P4 | ACRESCENTAR | Hipótese | Dia livre da sequência no app novo |
| F-041 | P4 | INTEGRAR | Hipótese | Lista de compras a partir da Dieta e da Rotina no Hoje |
| F-042 | P3 | MELHORAR | Comprovado | Margem de 20 px fora da régua de espaço (107 lugares) |
| F-043 | P4 | MELHORAR | Comprovado | Sombra com cor fixa na semana do Hoje |
| F-044 | P4 | MELHORAR | Comprovado | Estrela como caractere nas notas de filmes, não ícone |

## Regra de fechamento
Para cada ID: reproduzido/refutado/mitigado por flag/corrigido/aceito com justificativa; evidência na base e no commit corrigido, teste positivo/negativo, riscos restantes, responsável. Sem exceção de privacidade, perda de dado, cobrança enganosa ou falha crítica de saúde confirmada. Nenhuma frente equivale a cobertura integral.