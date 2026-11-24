# Rastro de `audit/operacao-ci-cd:docs/independent-audit/modules/03B-saude-sono-medicamentos.md`

Autor: ChatGPT (auditoria independente). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, audit/operacao-ci-cd, audit/backend-r0-r1.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 2 | paragrafo | Data 2026-11-24. Base 35ebd247863ca21dfb2acd26e37479aede6a43ea. Complementa 3A e IA-020/034/045/046. Inspeção estática e fontes oficiais.… | sem proposta: cabeçalho (data/base do documento) |
| 4 | paragrafo | R051 e J010: regras/habitos/form.ts, tipos.ts, sono.ts, agua.ts, humor.ts, ciclo.ts, jejum.ts, respirar.ts, luta.ts, parar.ts, progresso.ts… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 8 | tabela | ¦ IA-048 ¦ P1, alta estática; gate segurança ¦ jejum.ts 86–107 atribui etapas fisiológicas a horas fixas e calcula próximo horário; form.ts… | EVO-IA-048 |
| 9 | tabela | ¦ IA-049 ¦ P1, alta ¦ dados/remedios.ts 65–90 associa horários por índice antes.slice e vem[i]; regras/remedios.ts 195–207 ordena por hora.… | EVO-IA-049 |
| 10 | tabela | ¦ IA-050 ¦ P0 condicional, alta na configuração, RLS pendente ¦ form.ts 112–135 força private para mood/cycle/quit/fast, mas base permite… | EVO-IA-050 |
| 11 | tabela | ¦ IA-051 ¦ P1, alta na regra, execução pendente ¦ regras/remedios.ts 164–175 só rejeita ate < inicio; 187–225 calcula primeiro dia semanal… | EVO-IA-051 |
| 12 | tabela | ¦ IA-052 ¦ P1, alta ¦ humor.ts 24–49 agrupa ausência de sono anotado como fora do horário; água ausente vira 0 via agua.ts 9. Comparação… | EVO-IA-052 |
| 13 | tabela | ¦ IA-053 ¦ P1, alta ¦ sono.ts 41–55 limita pedido de registro no Hoje a 04h–14h independente do horário planejado; usa entradasDe sem… | EVO-IA-053 |
| 14 | tabela | ¦ IA-054 ¦ P2, alta ¦ form.ts 163–172 rejeita to<=from, portanto janela água cruzando meia-noite não configurável. agua.ts 28 estima por… | EVO-IA-054 |
| 15 | tabela | ¦ IA-055 ¦ P2, alta ¦ jejum.ts 33–39 rotula todo término fora de hoje como amanhã; janelas >24h ou já vencidas tornam mensagem imprecisa;… | EVO-IA-055 |
| 16 | tabela | ¦ IA-056 ¦ P1, risco de produto ¦ ciclo.ts 110–158 estima ovulação 14 dias antes da próxima previsão e janela fixa, calcula com poucos… | EVO-IA-056 |
| 17 | tabela | ¦ IA-057 ¦ P2, média ¦ parar.ts 45–49 calcula dias sem x custo atual menos saved, não é saldo financeiro real, mudanças no custo recalculam… | EVO-IA-057 |
| 19 | paragrafo | C = observado no código, P = parcial/risco, NV = não verificado. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | tabela | ¦ Medicamentos ¦ C nome/dose por horário, recorrência, prazo, aviso, parar tratamento, privacidade inicial; P identidade e datas ¦ registro… | EVO-03BSAUDESO-001 |
| 23 | tabela | ¦ Sono ¦ C metas, hora deitar/acordar, dias, dívida, variação, histórico; P janela fixa/estimativa ¦ episódios, cochilos, qualidade… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 24 | tabela | ¦ Água ¦ C meta e copo, somas/delta RPC, lembrete, histórico; P janela noturna ¦ medidas favoritas, bebidas/volume real e origem, ajuste… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 25 | tabela | ¦ Ciclo ¦ C fluxo, sintomas customizados, humor, temperatura, muco, contraceptivo, estimativas; P incerteza ¦ diário privado, previsões com… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 26 | tabela | ¦ Humor ¦ C escala 1–5, tags, histórico, associação sono/água; P amostra e faltantes ¦ diário livre opcional, atividades/tags… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 27 | tabela | ¦ Peso/medidas ¦ C hábito numérico genérico, valor inicial, meta e evolução; NV múltiplas medidas e unidades ¦ série por métrica/unidade,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 28 | tabela | ¦ Respiração ¦ C ciclo fixo, aterramento, meditação, duração, contador; NV background ¦ ritmo confortável configurável, haptics/áudio… | EVO-03BSAUDESO-002 |
| 29 | tabela | ¦ Luta ¦ C presets rounds/trabalho/descanso, contador e meta semanal; NV timer bloqueado ¦ templates, pausa, tempo efetivo/sessão, alertas… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 30 | tabela | ¦ Jejum ¦ C cronômetro, janela, histórico e metas; P alegações e data ¦ registro neutro, corrigir data e histórico, não gamificar privação… | EVO-03BSAUDESO-003 |
| 31 | tabela | ¦ Abandono ¦ C dias sem, recaídas, recorde, economia; P semântica financeira ¦ recuperação sem culpa, gatilhos e plano de apoio opcional,… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 33 | item | - Apple Saúde medicamentos https://support.apple.com/en-in/105064 e https://support.apple.com/en-asia/guide/iphone/iph811670c81/ios :… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 34 | item | - Medisafe https://help-center.medisafe.com/en/articles/8103161-can-i-get-reminded-when-it-is-time-to-refill-my-med e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 35 | item | - Sleep Cycle https://support.sleepcycle.com/hc/en-us/articles/7858653607580-About-Sleep-Tracking ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 36 | item | - WaterMinder https://waterminder.com/ : personalização e lembretes, Apple Watch. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 37 | item | - Clue https://support.helloclue.com/hc/en-us/articles/214434406-How-are-my-predictions-and-averages-calculated ;… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 38 | item | - Daylio https://daylio.net/faq/activity-and-mood-statistics/ ; https://daylio.net/faq/docs/daylio-faq/tutorials/pdf-export/ : diário… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 39 | item | - Apple Mindfulness https://support.apple.com/en-gb/guide/watch/apd371dfe3d7/26/watchos/26 : duração, ritmo e haptics configuráveis. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 40 | item | - Boxing Timer https://apps.apple.com/us/app/boxing-timer-rounds-hiit/id1551528539 : timers, alertas, Live Activity, Apple Watch, histórico… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 41 | item | - quitSTART https://smokefree.gov/tools-tips/quitstart : apoio para retomar após recaída. Não tratar como comprovação de eficácia do Homya. | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 42 | item | - Segurança: https://my.clevelandclinic.org/health/articles/24058-autophagy ; https://developer.apple.com/app-store/review/guidelines/br/… | EVO-03BSAUDESO-004 |
| 45 | paragrafo | Rotina → horários relativos ao despertar → sono/água/atividade; nunca alterar horários de medicamento automaticamente por mudança de turno.… | EVO-03BSAUDESO-005 |
| 47 | paragrafo | Free: segurança, lembrete essencial, dados históricos próprios/exportação básica, privacidade, correção, stop/pausa, registros essenciais.… | EVO-03BSAUDESO-006 |
| 49 | paragrafo | P1 IA-048/049/051/052/053/056, P0 condicional IA-050. Testar tratamento sem ocorrência, alteração de horário sem reescrever história,… | EVO-03BSAUDESO-007 |
