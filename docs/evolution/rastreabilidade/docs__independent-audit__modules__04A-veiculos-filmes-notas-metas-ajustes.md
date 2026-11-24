# Rastro de `audit/operacao-ci-cd:docs/independent-audit/modules/04A-veiculos-filmes-notas-metas-ajustes.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Inspeção estática de trechos selecionados, benchmark público. Sem execução,… | sem proposta: cabeçalho (data/base do documento) |
| 4 | item | - R003 /carro; J013/J017/J043/J044/J068: dados/carro.ts, regras/carro.ts, Carro.tsx, carro.tsx e dados/dinheiro.ts carroFeito. J018… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 5 | item | - R006/R007, J081/J082: Filmes.tsx (trechos), dados/filmes.ts e regras/filmes.ts (trechos), fila, sessão, confirmação, avaliação e… | EVO-04AVEICULO-001 |
| 6 | item | - R060/R061, J078/J088: Notas.tsx, dados/notas.ts, regras/notas.ts (trechos); criar/editar/sair, checklist, privacidade, lembrete, pasta,… | EVO-04AVEICULO-002 |
| 7 | item | - R028, J011/J027/J053: Guardar.tsx, regras/guardar.ts, dados/dinheiro.ts (trechos). Meta, prazo, vínculo com conta, depósitos/retiradas,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 8 | item | - R032–R035, R042–R044, J028/J075/J089/J093: wrappers de ajustes/avisos/pausa e trechos Ajustes.tsx/Perfil.tsx.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 12 | tabela | ¦ IA-058 ¦ P1 investigação, alta no trecho ¦ regras/carro.ts 214–233: kmPorLitro adiciona quantidade do abastecimento final, mas não seu… | EVO-IA-058 |
| 13 | tabela | ¦ IA-059 ¦ P1, alta ¦ dados/dinheiro.ts 669–684 carroFeito slice(-200) remove gastos antigos; dados/carro.ts 58–77 excluirCarro remove… | EVO-IA-059 |
| 14 | tabela | ¦ IA-060 ¦ P2, alta ¦ regras/filmes.ts 154–160 marcarVisto presume que quem confirmou going assistiu; dados/filmes.ts 83–98. Confirmar… | EVO-IA-060 |
| 15 | tabela | ¦ IA-061 ¦ P0 condicional, alta estática ¦ dados/notas.ts 85–103 paraTarefa private=!!n.private && dados.membros.length>1. Nota privada de… | EVO-IA-061 |
| 16 | tabela | ¦ IA-062 ¦ P1, risco de integridade ¦ Notas.tsx 171–204: ao sair com erro em lembrete/vencimento, avisa que não salvou e permite sair; não… | EVO-IA-062 |
| 17 | tabela | ¦ IA-063 ¦ P2, alta ¦ dados/filmes.ts 83–98 naoVisto limpa watched_by/on/session_at, mas mantém rating em movie_people; regras/filmes.ts 48… | EVO-IA-063 |
| 18 | tabela | ¦ IA-064 ¦ P1, alta na regra, fluxo pendente ¦ regras/guardar.ts 41–50 soma lançamentos manuais e pagamentos da conta vinculada sem… | EVO-IA-064 |
| 19 | tabela | ¦ IA-065 ¦ P1, alta no trecho ¦ Ajustes.tsx 64–81 PausarDias filtra ctx.habitos apenas por criador/status, sem ehHabito; base.ts 56–60… | EVO-IA-065 |
| 20 | tabela | ¦ IA-066 ¦ P2, alta ¦ regras/carro.ts 46,101–129 e 199–209 usa primeiro veículo ativo e converte orçamento em litros pelo último preço;… | EVO-IA-066 |
| 21 | tabela | ¦ IA-067 ¦ P2, alta ¦ dados/notas.ts 85–103 paraTarefa gera novo ID e opts:null, não grava vínculo de origem; repetir ação pode criar… | EVO-IA-067 |
| 25 | tabela | ¦ Veículos: carro/moto, abastecimento, recarga, preço, tanque cheio, km, manutenção por prazo/km, previsão, verba ¦ C/P ¦ corrigir precisão… | EVO-04AVEICULO-003 |
| 26 | tabela | ¦ Múltiplos veículos, arquivo vendido, custo/km total, anexos, import/export, receitas, viagens ¦ NV/P primeiro ativo no cálculo ¦… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 27 | tabela | ¦ Filmes: fila, tipo/gênero, sessão, confirmação, avaliações individuais, histórico ¦ C/P ¦ Letterboxd separa título visto e sessão datada;… | EVO-04AVEICULO-004 |
| 28 | tabela | ¦ Reassistir, progresso episódio, listas, catálogo, disponibilidade streaming e importação ¦ NV/P ¦ modelo… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 29 | tabela | ¦ Notas: texto, checklist, pastas, pin, busca, arquivo, lembrete, prazo, compartilhamento leitura e converter tarefa ¦ C/P ¦ Keep/Apple… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | tabela | ¦ Metas financeiras: prazo, contribuições, conta vinculada, retirada, dívida ¦ C/P ¦ separar previsão, depósito real, transferência,… | EVO-04AVEICULO-005 |
| 31 | tabela | ¦ Metas de vida compostas ¦ NV (metas legadas e J048 pendentes) ¦ Notion relações e Vertex42; meta agrega ações, hábitos, projetos e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 32 | tabela | ¦ Ajustes/perfil: pausa, notificação por categoria, aparência, preço, avatar, exclusão ¦ C/P ¦ revisar matriz de escopos, defaults, status… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 34 | item | - Drivvo https://www.drivvo.com/en-US/faq/ e https://www.drivvo.com/en-US/personal-use/ : combustível, manutenção, custos, receitas,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 35 | item | - Fuelio https://www.fuel.io/pt-BR/features/fuel-log/ ; https://www.fuel.io/features/cost-log/ ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 36 | item | - Letterboxd https://letterboxd.com/home/ ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 37 | item | - Trakt https://roadmap.trakt.tv/changelog/rocket-trakt-product-update-november-2026 e https://forums.trakt.tv/t/trakt-calendar/19099 :… | EVO-04AVEICULO-006 |
| 38 | item | - Google Keep https://support.google.com/keep/answer/2888240 ; https://support.google.com/keep/answer/6101196 ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 39 | item | - Apple Notes https://support.apple.com/en-by/118442 ; https://apps.apple.com/us/app/notes/id1110145109 : pastas, pesquisa, digitalização,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 40 | item | - Notion https://www.notion.com/help/relations-and-rollups ; https://www.notion.com/help/export-your-content ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 41 | item | - Vertex42 https://www.vertex42.com/ExcelTemplates/vehicle-maintenance-log.html ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 44 | item | - Veículo→manutenção→agenda/tarefa→registro realizado→dinheiro: um evento com ID estável, separado da previsão; despesa real conserva… | EVO-04AVEICULO-007 |
| 45 | item | - Filmes→sessão planejada→agenda e rotina→presença real→histórico individual, avaliações e sessão compartilhada; assinaturas de streaming… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 46 | item | - Nota→tarefa/projeto/livro/matéria/compra: referência estável, prévia, copiar vs vincular, privacidade herdada e consentimento explícito… | EVO-04AVEICULO-008 |
| 47 | item | - Meta de vida→projeto, hábito, compromisso, orçamento: múltiplas métricas separadas, sem porcentagem arbitrária. Exemplo comprar veículo:… | EVO-04AVEICULO-009 |
| 49 | paragrafo | Free: registro básico de veículo, notas e filmes, histórico próprio suficiente e exportação básica, privacidade, arquivo e correções. Plus:… | EVO-04AVEICULO-010 |
| 51 | paragrafo | Testes pendentes: combustível misto/EV, custo de veículo vendido, 201 manutenções, rewatch/presença/avaliação, nota privada antes/depois… | EVO-04AVEICULO-011 |
