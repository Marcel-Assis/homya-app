# 3.1.3 — Lote 04: Musculação, Corrida e Luta

Checkpoint 26/11/2026. Relações temáticas candidatas registradas e cruzamento documental inicial por frente; não deduplicado, aprovado ou certificado tecnicamente.

## Método e cobertura

[Matriz de relações](lote-04-frentes.csv), blob dd1ee13e6836dec54e1721e686583efc94e8aa79: 218 primárias e 381 secundárias; 218 chaves únicas, 24 frentes com primárias. Conferência de cobertura e IDs antes de gravar, releitura e contagem após publicação. [Propostas](../lote-04-propostas.csv) e [frentes](../frentes.csv) preservadas. Classificação manual pelo título e tema central; secundárias representam interfaces e sobreposições candidatas, não dependências confirmadas. Ações e prioridades originais permanecem intactas. Musculação e Luta pertencem ao domínio oficial habitos.treino; não criar novo módulo oficial por inferência.

## Cruzamento inicial por frente

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| ET01 Biblioteca de exercícios e modalidades | 23 | habitos.treino, habitos.corrida | — | IA-042/044 (identidade e entrada) | EVO-03AHABITOS-001/002/003, EVO-IA-042 |
| ET02 Fichas e modelos | 9 | habitos.treino, habitos.corrida | — | IA-042 | EVO-03AHABITOS-001/002/003 |
| ET03 Divisões e ciclos | 4 | habitos.treino, habitos.corrida, rotina | I37 | — | EVO-03AHABITOS-001/002/003 |
| ET04 Identidade de sessões | 9 | habitos.treino, habitos.corrida | I06, I14 | IA-041/042/043/045 | EVO-IA-041, EVO-IA-042/043/045 |
| ET05 Séries, cargas e repetições | 11 | habitos.treino | I06 | IA-042/043/044 | EVO-IA-042/043/044 |
| ET06 Distância, duração e ritmo | 10 | habitos.corrida | I14 | IA-041 | EVO-IA-041 |
| ET07 Rounds e intervalos | 7 | habitos.treino | — | — | EVO-M-002 |
| ET08 Motor de cronômetros | 15 | habitos.treino, habitos.corrida, rotina, notificacoes | I30, I37 | IA-034 (risco análogo no Pomodoro) | EVO-M-002 |
| ET09 Recuperação de sessões | 8 | habitos.treino, habitos.corrida, sync | I29 | IA-034/042 (analogia, não reprodução nestes fluxos) | EVO-M-002, EVO-IA-042 |
| ET10 Progressão configurável | 9 | habitos.treino, habitos.corrida, habitos | I24 | IA-044 | EVO-03AHABITOS-001/002/003 |
| ET11 Planejamento por disponibilidade | 9 | habitos.treino, habitos.corrida, rotina, agenda | I09, I37 | IA-026 | EVO-02ATAREFAS-012/013 |
| ET12 Periodização | 10 | habitos.treino, habitos.corrida | I24, I37 | — | EVO-03AHABITOS-001/002/003 |
| ET13 Recordes e evolução | 13 | habitos.treino, habitos.corrida | — | IA-041/042/044 | EVO-IA-041/042/044 |
| ET14 Volume e frequência | 9 | habitos.treino, habitos.corrida | I24 | IA-041/042 | EVO-IA-041/042 |
| ET15 Esforço e intensidade | 12 | habitos.treino, habitos.corrida, habitos.saude | I16 | IA-041/044 (qualidade de entrada) | EVO-IA-041/044 |
| ET16 Planejado e realizado | 8 | habitos.treino, habitos.corrida, rotina | I06, I37 | IA-042/043 | EVO-IA-042/043 |
| ET17 Diário e aprendizado técnico | 11 | habitos.treino, habitos.corrida, notas, habitos.estudo | I21 (analogia de nota vinculada) | — | EVO-M-002 |
| ET18 Equipamentos e custos | 5 | habitos.treino, habitos.corrida, dinheiro | — | — | — |
| ET19 Energia e Dieta | 3 | habitos.treino, habitos.corrida, habitos.dieta | I14 | IA-045 | EVO-INT-I14, EVO-IA-045, EVO-01COMPRASD-006 |
| ET20 Saúde e Hábitos | 8 | habitos.treino, habitos.corrida, habitos.saude, habitos | I06, I14, I16, I24 | IA-043/045/052 | EVO-IA-043/045/052 |
| ET21 Importação e exportação | 5 | perfil, habitos.treino, habitos.corrida | I31 | — | EVO-03AHABITOS-009 |
| ET22 Dispositivos esportivos | 9 | plataforma, habitos.treino, habitos.corrida | I16 | — | EVO-INT-I16 |
| ET23 Privacidade e offline | 5 | privacidade, sync, habitos.treino, habitos.corrida | I27, I29 | F-011/027, IA-050 (riscos transversais) | EVO-F-011, EVO-IA-050 |
| ET24 Recursos experimentais | 6 | operacao, plataforma, habitos.treino, habitos.corrida | — | — | EVO-FINALREPOR-014 |

Barras repetem prefixos. Traço significa relação não atribuída nesta passagem, não ausência de evidência. EVO-03AHABITOS-001/002/003 são referências amplas do catálogo de treino, não correspondências individuais certificadas. I14 não comprova contabilização correta de todas as sessões. I16 não comprova suporte a todos os dispositivos, modalidades ou campos. I21 não é integração esportiva verificada.

## Conflitos e critérios candidatos

1. **Identidade:** MU03/MU30–33, CO01–02, LU35–36. Separar exercício/modalidade, ficha versionada, sessão, série e ocorrência de hábito. Identidade por ID estável; duas sessões no mesmo dia, mesmo exercício em fichas diferentes e renomeação não devem sobrescrever registros. IA-042 registra limitação arquitetural P2, P1 se houver perda inesperada; não reclassificar nesta etapa.
2. **Entrada de carga:** MU24/MU33/MU42/MU51–56 e IA-044. Distinguir valor ausente, inválido e zero intencional (peso corporal). Aceitar decimal local validado, preservar unidade e incremento do equipamento; não converter entrada inválida em carga zero.
3. **Ritmo de corrida:** CO03–06/13/37–46 e IA-041. Calcular ritmo agregado pela soma do tempo dividido pela soma da distância somente das sessões com ambos válidos. Exemplo histórico: 5 km em 30 min + 5 km sem duração não significa 3 min/km; ritmo da parcela cronometrada é 6 min/km, distância total 10 km e cobertura 5/10 km. Não usar média simples de ritmos nem preencher duração desconhecida com zero.
4. **Fichas e periodização:** MU14–29/53–56, CO20–32, LU04–12. Distinguir modelo reutilizável, plano ativo versionado, calendário e sessão executada. Alterar o plano não reescreve histórico. Sugestão de progressão e deload é opcional, não prescrição nem obrigação.
5. **Cronômetros:** MU45–48, CO33–36/42, LU13–31. Reutilizar semântica de temporização (lotes 02/03); definir intervalos, pausa, retomada, encerramento antecipado, sessão parcial, relógio monotônico/estado persistido e alertas canceláveis. IA-034 é risco análogo no Pomodoro; não alegar reprodução em treino/luta. Validar tela bloqueada, suspensão, reinício e offline por plataforma.
6. **Métricas:** MU57–69, CO47–54/57–58, LU49–54. Distinguir volume carga×repetições, séries de trabalho, frequência, duração efetiva e intensidade; aquecimento não equivale automaticamente a série de trabalho. RPE e RIR são registros subjetivos; 1RM estimada não é recorde medido. Para corrida, ritmo comparável deve considerar modalidade, terreno e cobertura. Para luta, rounds previstos e realizados são diferentes.
7. **Integração energética:** MU73/CO61/LU56, I14, IA-045. Priorizar energia registrada por sessão e estimar apenas sessões restantes quando houver base suficiente; manter origem, cobertura, método e incerteza. Não somar estimativa e energia importada para o mesmo evento; não confundir gasto estimado com autorização para prescrever ingestão calórica.
8. **Conclusão de tarefa/hábito:** MU72/LU57, I06, IA-043. Vínculo explícito por ID, não título; registrar uma série ou round não deve completar a ficha inteira sem critério acordado. Definir regra de conclusão parcial, desfazer e elegibilidade para pontos; não duplicar recompensas.
9. **Disponibilidade e saúde:** MU27/70–76, CO29/59–62, LU07/55–58. Respeitar escalas, descanso, compromissos e preferência de dias; não interpretar sono, peso ou frequência cardíaca como diagnóstico ou garantia de recuperação. Comparações exploratórias devem explicitar dados ausentes e titular (IA-052).
10. **Equipamentos e aprendizado:** CO55–56, MU51–52, LU41–48/59. Quilometragem do tênis depende de sessão vinculada; calculadoras de anilhas e aquecimento precisam de configuração e distinção de unidades. Técnica, graduação, instrutor e diário não são recordes de performance. Custo esportivo referencia Dinheiro sem duplicar despesa; LU59 não constitui integração oficial existente.
11. **Importações e dispositivos:** MU77–82, CO63–67, LU60–63. Arquivo de treino, registro de saúde e dispositivo têm formatos e contratos diferentes; consentimento granular, origem, ID externo, deduplicação, correção manual, revogação, fuso e conflito offline. GPX/TCX/FIT podem conter localização e outros dados pessoais; não compartilhar por padrão. Não presumir API, contrato, custo ou suporte.
12. **Privacidade e experimentação:** MU11/79/83–84, CO68–70, LU34/64. Compartilhar ficha ou modelo não compartilha histórico de saúde automaticamente. GPS próprio, mapas, IA e conteúdo licenciado exigem avaliação de escopo, custo, privacidade, segurança e permissões. Preservar orientação do catálogo EVO-FINALREPOR-014 sobre não implementar GPS antes de justificar demanda; não transformar investigação em aprovação.

## Evidências e estados preservados

- main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed; integrações b063966a2786e5558323c0e0cfe38908ad23fffd; problemas.yaml 177177463ea79dd8ab9c31d093179556c2930784.
- main: oportunidades/habitos.treino.yaml 35247a4e7a4c7313019efe736b865f7a64aad23c; habitos.corrida.yaml 053cc68ac68a3f927cf510a006e95e174ed2f4d4. Referências transversais lidas nos checkpoints anteriores.
- IA-041/043/044/045: P1 histórico; IA-042: P2 com condicionante de perda inesperada. Catálogo indica validação pendente e estado aberto para os cinco. Não reavaliados neste turno. Nenhuma inspeção nova de código, execução de testes, benchmark externo ou validação clínica. Cruzamento individual IA/F/EVO continua pendente.

## Continuidade

1.060/3.002 propostas nominais possuem relação primária (842 anteriores + 218 novas); 1.942 pendentes. Próximo lote 05: Estudos, Leitura e Concentração (244 propostas, 26 frentes). Não iniciar 3.2 antes da cobertura e revisão de conflitos. Nenhum código alterado.
