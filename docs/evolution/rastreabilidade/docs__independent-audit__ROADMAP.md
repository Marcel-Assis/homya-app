# Rastro de `audit/operacao-ci-cd:docs/independent-audit/ROADMAP.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. 24/11/2026. Escopo iOS primeiro. Este é um plano para aprovação/execução separada, não uma… | sem proposta: cabeçalho (data/base do documento) |
| 4 | paragrafo | P0 = impede liberação por falha crítica confirmada ou gate condicional não verificado; P1 = antes de lançamento se afeta fluxo essencial,… | EVO-ROADMAP-001 |
| 7 | tabela | ¦ R0 ¦ preparação ¦ checkout base, inventário, fixtures, CI, ambiente backend descartável, logs/sanitização (T15, F-012/039) ¦ — ¦ M ¦… | EVO-ROAD-R0 |
| 8 | tabela | ¦ R1 ¦ gate ¦ isolamento de sessão, cache e autorização; T02 IA-020/035/050/061/069/077/086, F-011/022/023 ¦ R0 ¦ G ¦ A/B/C, dependente,… | EVO-ROAD-R1 |
| 9 | tabela | ¦ R2 ¦ gate ¦ fila in-flight, troca conta, 409, armazenamento, retries; T03 IA-078–081/085, F-015/027 ¦ R0,R1 ¦ G ¦ sem perda/duplicidade… | EVO-ROAD-R2 |
| 10 | tabela | ¦ R3 ¦ gate ¦ login, recuperação, exclusão e Apple revoke; T01 IA-002/005/006 ¦ R0,R1 ¦ M/G ¦ e-mail/link expirado, Apple e demais login… | EVO-ROAD-R3 |
| 11 | tabela | ¦ R4 ¦ gate ¦ crash Compras, preço/quantidade/bolso e transações mais críticas T05/T06… | EVO-ROAD-R4 |
| 12 | tabela | ¦ R5 ¦ gate seletivo ¦ segurança saúde e histórico: IA-012/039/040/048/049/051/052/056/059/062, IA-050 e F-011; demais T08/T09 após triagem… | EVO-ROAD-R5 |
| 13 | tabela | ¦ R6 ¦ gate ¦ assinatura e ficha: T04 IA-003/004/008/098/099/101, F-003/007/008 ¦ R0,R1,R2 ¦ M/G ¦ preço/termos/eligibilidade reais,… | EVO-ROAD-R6 |
| 14 | tabela | ¦ R7 ¦ gate seletivo ¦ usabilidade de tarefas críticas, calendário/avisos, erros, permissões, acessibilidade: T07/T11… | EVO-ROAD-R7 |
| 15 | tabela | ¦ R8 ¦ gate de release ¦ T15; suite real, revisão da versão, privacidade, documentação, testes iOS e backend, conta review, suporte,… | EVO-ROAD-R8 |
| 16 | tabela | ¦ R9 ¦ primeira versão pós-release ¦ histórico/export/paginação e identidades especializadas (T09/T06/T08), T05 restante:… | EVO-ROAD-R9 |
| 17 | tabela | ¦ R10 ¦ primeiras versões ¦ rotina/recorrências, agenda, notificações e planejamento (T07), UX componentes (T11), veículos/filmes (T10) ¦… | EVO-ROAD-R10 |
| 18 | tabela | ¦ R11 ¦ ativação e receita ¦ T13: métricas mínimas antes de lançar (IA-104), depois E01–E08, limites/free, revisão semanal, aquisição ASO ¦… | EVO-ROAD-R11 |
| 19 | tabela | ¦ R12 ¦ evolução ¦ paridade de especialistas e integrações com maior demanda; tabela de capacidades nos lotes ¦ R9/R10/R11 ¦ G ¦… | EVO-ROAD-R12 |
| 20 | tabela | ¦ R13 ¦ evolução ¦ navegação personalizável, catálogo, captura universal, painéis e gamificação opcional (T11/T12) ¦ R7/R10/R11 ¦ G ¦… | EVO-ROAD-R13 |
| 21 | tabela | ¦ R14 ¦ gate futuro ¦ anúncios/rewarded/coins (T12/T14), parceria, plano Casa se demanda ¦ R6/R11 e jurídico/economia ¦ G ¦ sem ativar até… | EVO-ROAD-R14 |
| 22 | paragrafo | R0–R8 são pacotes de triagem e validação, não exigência de reescrever módulos inteiros pré-release. R9/R10/R11 podem avançar paralelamente… | EVO-ROADMAP-002 |
| 26 | tabela | ¦ Compras/dieta/dinheiro ¦ quantidades/unidades/estoque opcional, gasto confirmado, bolso e histórico, receitas e diário livre,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 27 | tabela | ¦ Tarefas/agenda/projetos ¦ prazo vs data planejada, exceções de séries, filtros/etiquetas, links estáveis ¦ dependências, templates,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 28 | tabela | ¦ Rotina/casa ¦ turnos, exceções, planejamento por disponibilidade, colaboração e escopo ¦ replanejamento confirmado, manutenção… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 29 | tabela | ¦ Hábitos/treino/corrida ¦ sessões, séries, fontes, tempo desconhecido, biblioteca/histórico preservados ¦ RPE/RIR, templates, HealthKit… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | tabela | ¦ Estudos/leitura ¦ diário por sessão, biblioteca persistente, matérias e revisões ¦ anotações vinculadas, importação, ciclo por… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 31 | tabela | ¦ Saúde ¦ lembretes e registro seguros, dados privados, estimativa rotulada ¦ integração de medições e estoque, cuidador autorizado,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 32 | tabela | ¦ Veículos ¦ arquivo e histórico real, múltiplos filtros, custo/km e manutenção ¦ recibos/documentos, previsão e importação, viagens ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 33 | tabela | ¦ Filmes/séries ¦ sessão e presença reais, estado consistente ¦ episódios, catálogo/licenças, importação e rewatch ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 34 | tabela | ¦ Notas/metas ¦ rascunho, vínculo e privacidade, contribuições conciliadas ¦ tags, anexos e versões, metas compostas, captura universal ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 35 | paragrafo | A matriz competitiva está nos módulos. Não marcar NV como ausente; antes de construir, localizar feature no código, testar concorrente em… | EVO-ROADMAP-003 |
| 37 | paragrafo | Cada pacote vira issues/PRs pequenos com escopo, IDs, arquivos, caso reproduzível, teste falha antes/passa depois, migração/rollback,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 39 | paragrafo | 0–30: validar uso inicial de finanças/compras, rotina e casa; acompanhar ações significativas, entrevistar públicos solo/compartilhado;… | EVO-ROADMAP-004 |
