# 3.1.3 — Cruzamento individual: lote 08

Checkpoint 26/11/2026. Aplicação do [protocolo](protocolo-evidencias-individuais.md), sem aprovação ou validação técnica nova.

[Matriz de evidências](lote-08-evidencias.csv), blob 1efb96fb09ca0b6872d59713d287b594746b0d33; [cobertura](lote-08-cobertura-evidencias.csv), blob 31ad020ae2ef1f30c71c1af701f21557729dc5f0. Fonte [propostas](../lote-08-propostas.csv) blob 987478630fa3ea1aa598b4c64b658cefa832b565; [cruzamento por frente](lote-08-cruzamento.md) blob 4fb775c789cbc34528b70f8cb7703ba08ce42b5d. Releitura de oportunidades/filmes.yaml (cf352b10cb24b672c7f2afd22685203b7d76b3ba) e resumos específicos de problemas.yaml da main. Índices e FT conforme protocolo.

156/156 propostas (84 FS, 72 JL), 690 pares únicos: 84 IA, 4 F, 51 EVO, 50 I, 501 FT; 80 diretas, 102 analogias, 508 hipóteses. Sem correspondência selecionada: 81 IA/F, 109 EVO, 115 I, zero FT. 43 somente FT candidata: FS04/07/09/11/12/22/23/25/26/42/43/66/74/84; JL01/03–11/14/21/23–25/28/41/42/48–50/52/61/63/64/69–72. Ausência nesta passagem não prova inexistência de evidência. Não forçar vínculos.

## Conciliações específicas

| Propostas | Evidência | Critério |
|---|---|---|
| FS01/08/16 | EVO-04AVEICULO-001 | Registro manual deixa campos externos nulos no fluxo observado; não prova ausência de TMDB em todos os fluxos. |
| FS02/13, JL13 | F-028 (analogia) | Diferenciar inexistente, inacessível e excluído; não comprova defeito de dedupe. |
| FS29/30/39/40/44–46 | IA-063/EVO-IA-063 | Separar fila, experiência, avaliação e histórico; voltar à fila não apaga sessão ou nota. |
| FS31–38/41 | EVO-04AVEICULO-006 | Progresso por temporada/episódio como referência competitiva, não capacidade comprovada do Homya. |
| FS47–53/58 | IA-060 | Confirmar presentes efetivos, não registrar quem apenas confirmou intenção; cancelamento não é realização. |
| FS56 | I10 | Disponibilidade autorizada, sem revelar compromissos privados. |
| FS59/60/67/68 | IA-063, I27, F-044 (conforme matriz) | Avaliação por titular e alvo; média com denominador e participação explícitos, nota acessível. |
| FS64/65, JL36/38 | I21/IA-061 (analogia) | Referência estável e privacidade de origem; não copiar conteúdo automaticamente. |
| FS69/72/73/81 | IA-082/068 (conforme matriz) | Limite de 500 filmes no seletor não é histórico completo; portabilidade autorizada. |
| FS78 | I19/I34 | Projetar sessão no Hoje/Agenda, não contabilizar intenção como visto. |
| JL29–35 | IA-040/042/034 (conforme matriz, analogias) | Identidade da sessão, correção exata e timer cancelável, não defeitos reproduzidos em jogos. |
| JL45–47 | IA-060 (analogia) | Encontro planejado e partida realizada são eventos distintos; presença efetiva confirmada. |
| FS75/76, JL54/57/58/60 | I02/IA-064 (analogias) | Direito de acesso, assinatura, pagamento e despesa canônica distintos. |
| FS77/JL59 | IA-082/060 (analogias) | Custo por utilização requer cobertura e tempo efetivo; indicador descritivo, não meta de consumo. |

IA-060/063 P2 pendentes; IA-068/082 P1 confirmados no seletor; F-028 P2 e F-044 P4 pendentes. IA-061 correção registrada com backend bloqueado, não defeito audiovisual demonstrado. F-039 confirmado estaticamente/manifesto, permanece referência de cobertura de testes por frente, sem vínculo individual forçado. Estados não reavaliados. I19 documenta filmes e Agenda/Hoje, não jogos. I40 não prova catálogo completo, disponibilidade regional ou licença. Jogos e lazer permanecem domínios candidatos, não novos módulos oficiais. Catálogo externo, streaming, conquistas, preços e recomendação generativa exigem viabilidade, autorização, origem, custo e licença; nenhuma API validada. Cadastro manual independente. Nenhum paywall aprovado; preservar histórico e correções essenciais. Não duplicar duração de sessão coletiva por participante ou conteúdo na métrica global.

Releitura após publicação confirmou 156 chaves, 690 pares únicos, IDs válidos por tipo, modalidades, justificativas, primárias e contagens coerentes. Agrupamentos por função e escopo documental, não herança automática da frente. Revisão semântica definitiva pendente. Nenhuma inspeção de código, teste de aplicação, backend ou validação externa. Nenhum código alterado.

Acumulado nominal: 1.628/3.002 propostas com cruzamento individual candidato, 6.462 pares, 1.374 pendentes. 82 variantes PM e 188 pares continuam fora do total nominal. Próximo lote 09 — Anotações, Listas e Captura (254 propostas).
