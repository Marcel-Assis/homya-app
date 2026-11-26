# 3.1.3 — Lote 08: Entretenimento

Checkpoint 26/11/2026. Relações temáticas candidatas registradas; cruzamento documental inicial por frente. Não deduplicado, aprovado ou certificado tecnicamente.

## Método e cobertura

[Matriz individual](lote-08-frentes.csv), blob 2f107580992065757e8049bcf71a4124a9ba488f: 156 primárias (84 FS + 72 JL), 420 secundárias, 156 chaves únicas e 24 frentes com primárias. Cobertura, unicidade e IDs conferidos antes de gravar; releitura e contagem após publicação. [Propostas](../lote-08-propostas.csv) e [frentes](../frentes.csv) preservadas. Classificação manual pelo título e função central; relações secundárias são interfaces e sobreposições temáticas, não dependências confirmadas. FS e JL têm domínio de origem filmes; jogos e lazer são domínios candidatos, não módulos oficiais criados.

## Cruzamento documental inicial por frente

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| EE01 Biblioteca de conteúdos | 4 | filmes | — | IA-082, F-039 | EVO-04AVEICULO-004 |
| EE02 Identidade e metadados | 19 | filmes, busca | — | F-028 | EVO-04AVEICULO-004, EVO-F-028 |
| EE03 Interesses pessoais | 7 | filmes | — | IA-063 | EVO-04AVEICULO-004, EVO-IA-063 |
| EE04 Interesses compartilhados | 3 | filmes, casa, privacidade | I27 | IA-077 (transversal) | EVO-04AVEICULO-004 |
| EE05 Coleções e favoritos | 9 | filmes, busca, personalizacao | I26 | IA-082 | EVO-04AVEICULO-004 |
| EE06 Estados e progresso individual | 12 | filmes | — | IA-060/063 | EVO-IA-060/063 |
| EE07 Temporadas e episódios | 8 | filmes | — | IA-063 (semântica análoga) | EVO-04AVEICULO-004 |
| EE08 Campanhas e progresso de jogos | 4 | filmes (jogos candidatos) | — | IA-063 (analogia) | — |
| EE09 Sessões e histórico | 11 | filmes, habitos, agenda | I19 | IA-060/063/082 | EVO-IA-060/063 |
| EE10 Experiências repetidas | 2 | filmes | — | IA-063 | EVO-IA-063 |
| EE11 Planejamento coletivo | 4 | filmes, agenda, rotina | I19, I09 | IA-060 | EVO-04AVEICULO-004 |
| EE12 Convites e participação efetiva | 6 | filmes, agenda, casa | I19, I27 | IA-060 | EVO-IA-060 |
| EE13 Compatibilidade de interesses | 3 | filmes, casa | I27 | — | EVO-04AVEICULO-004 |
| EE14 Escolha conforme disponibilidade | 7 | filmes, rotina, agenda | I10, I19 | IA-026 (restrições temporais) | EVO-02ATAREFAS-013 |
| EE15 Jogos de tabuleiro e partidas | 6 | filmes (jogos candidatos), casa | I19 (analogia) | IA-060 (analogia) | — |
| EE16 Atividades culturais e recreativas | 3 | filmes (lazer candidato), agenda | I19 (analogia) | — | — |
| EE17 Avaliações e reflexões | 11 | filmes, notas | I21 (analogia de nota vinculada) | IA-061/063, F-044 | EVO-IA-063, EVO-F-044 |
| EE18 Estatísticas | 8 | filmes, dinheiro | I28 | IA-060/063/082 | EVO-IA-060/063 |
| EE19 Aquisições e orçamento | 9 | filmes, compras, dinheiro, casa | I02/I05 (referências financeiras), I08 (analogia) | IA-064 (dedupe análogo) | — |
| EE20 Assinaturas e despesas recorrentes | 5 | filmes, dinheiro | I22 (contexto financeiro) | IA-064 (analogia) | — |
| EE21 Integrações entre módulos | 3 | filmes, agenda, hoje, rotina, compras | I19, I09, I34 | IA-060 | EVO-04AVEICULO-004 |
| EE22 Importação e exportação | 3 | perfil, filmes | I31 | IA-068/082 | EVO-04AVEICULO-010 |
| EE23 Privacidade e integridade | 2 | filmes, privacidade, sync | I27, I29 | IA-061/077–081, F-027 | EVO-04AVEICULO-010 |
| EE24 Recursos experimentais | 7 | filmes, plataforma, operacao | — | — | EVO-04AVEICULO-006, EVO-FINALREPOR-014 |

Barras repetem prefixos; traço indica vínculo não atribuído, não ausência de evidência. I19 cobre filmes→agenda/sessões, não prova suporte a jogos ou eventos culturais. I21 cobre notas ligadas a estudo/livro/projeto, não integração audiovisual existente; relação por analogia. Referências financeiras são candidatas; não presumir integração pronta. IA/F e EVO são correspondências temáticas iniciais, não equivalências individuais.

## Conflitos e critérios candidatos

1. **Catálogo versus biblioteca:** FS01–16, JL01–14/41. Obra, edição, plataforma, temporada, episódio, DLC, exemplar e direito de acesso são conceitos distintos. ID interno estável e identificador externo opcional com namespace; não deduplicar só por título. Capas e metadados devem respeitar direitos/licenças. F-028: não confundir registro inacessível, inexistente e excluído.
2. **Interesse e histórico:** FS17–30/39–44, JL15–28. Desejo, fila, prioridade, progresso e experiência concluída são estados relacionados mas não equivalentes. IA-063: voltar à fila não deve gerar estado contraditório com avaliação ou apagar histórico involuntariamente. Reassistida/rejogada tem identidade própria; arquivamento não é exclusão.
3. **Progresso especializado:** FS31–43, JL20–25. Episódio marcado, temporada concluída e série encerrada não significam a mesma coisa; ordem e especiais exigem regras explícitas. Campanha e jogo contínuo não compartilham obrigatoriamente estado final. Percentual informado é distinto de medida verificável; estimativas de tempo restante devem mostrar origem e cobertura. Não marcar episódios em lote sem seleção e possibilidade de desfazer.
4. **Sessões:** FS45–55/58, JL29–36/46. Reutilizar identidade, registro retrospectivo, duração efetiva, correção e temporização dos lotes 02–05. Uma sessão pode conter vários episódios ou jogos; não duplicar duração por conteúdo nem por participante nas métricas coletivas. Duração nominal da obra não equivale a tempo assistido. Sessão cancelada não conta como realizada.
5. **Presença efetiva:** FS47–58, JL44–50, IA-060. Convite, interesse, presença planejada, presença efetiva e confirmação individual são independentes. Três pessoas confirmadas, uma ausente e uma não confirmada que compareceu devem permitir registrar somente os presentes efetivos, com autorização; não alterar histórico de quem não assistiu. Reagendamento mantém referência, não nova conclusão. Sessão particular não entra automaticamente no histórico da casa.
6. **Interesses compartilhados e seleção:** FS18/24–28/56/57, JL02/26–28/51/66. Lista pessoal não se torna compartilhada por vínculo doméstico. Compatibilidade exige interesses explicitamente autorizados; voto e sorteio são mecanismos distintos, sem inferir consentimento à participação. Disponibilidade não revela agenda privada; respeitar capacidade e descanso. Cruzar regras de decisão do lote 06.
7. **Jogos e lazer:** JL41–51/63–66. Exemplar de jogo de tabuleiro, encontro planejado, partida efetiva, participante e resultado são diferentes. Pontuação opcional, vitória cooperativa e ausência de resultado não devem virar derrota ou ranking obrigatório. Passeio e evento recreativo podem usar Agenda/Projetos sem replicar toda a gestão de eventos. Não aprovar novo módulo nesta fase.
8. **Avaliações e anotações:** FS59–68, JL36–38. Avaliação de obra, temporada, episódio, sessão ou campanha precisa explicitar alvo e titular. Privacidade e compartilhamento voluntário; média coletiva só com participantes autorizados e denominador claro, sem imputar zero. IA-063: separar estado atual de avaliações e histórico. Nota/resenha usa vínculo estável, preservando escopo (IA-061 registrado corrigido, backend bloqueado). Spoiler é controle de apresentação, não autorização de acesso.
9. **Estatísticas:** FS69–73/77, JL39/40/59/60. Distinguir pessoa, casa, período, modalidade, sessões efetivas e quantidade de obras. IA-082 alerta para limites de consulta (filmes 500); não interpretar histórico truncado como total vitalício. Não inferir tempo real de consumo pelo comprimento de conteúdo. Custo por utilização deve informar cobertura, período e denominador, não medir valor pessoal do lazer.
10. **Aquisições, empréstimos e assinaturas:** FS74–77/80, JL52–62. Integrar Patrimônio, Compras e Dinheiro por referência; desejo de compra, preço observado, pagamento, assinatura, aquisição, direito de acesso e equipamento não equivalem. Não duplicar despesa em entretenimento; separar jogos próprios, emprestados e disponíveis por assinatura. Custo por hora é indicador descritivo opcional, não recomendação de aumentar consumo. Streaming utilizado não prova assinatura ativa.
11. **Portabilidade e privacidade:** FS81, JL67/68, IA-068/082, IA-077–081. Exportação deve explicitar escopo, formatos, completude e titular; não limitar histórico ao cache da casa ativa nem incluir dados alheios sem autorização. Importar com origem, ID externo, conflito e dedupe; não sobrescrever avaliações manuais silenciosamente. Reutilizar contratos de sincronização e isolamento sem alegar testes novos. IA-068 confirmado no seletor, P1.
12. **Serviços externos:** FS82–84 e JL69–72. Catálogo, disponibilidade regional de streaming, conquistas, preços e recomendações têm contratos, atualização, custo e licenças próprios. Manter cadastro manual independente, preservar origem e data; nenhuma API, cobertura de plataforma ou disponibilidade é validada aqui. Evitar reprodução de rede social especializada antes de justificar demanda (EVO-FINALREPOR-014); recomendação generativa não é autorização para enviar histórico pessoal.
13. **Comercial:** EVO-04AVEICULO-010: preservar registro funcional, histórico próprio suficiente e exportação básica; avaliar valor de análises e integrações avançadas posteriormente. Não decidir limites, planos ou preço, nem confundir limitação de tela com perda de dados.

## Evidências e limitações

- main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed; integrações b063966a2786e5558323c0e0cfe38908ad23fffd; problemas.yaml 177177463ea79dd8ab9c31d093179556c2930784; oportunidades/filmes.yaml cf352b10cb24b672c7f2afd22685203b7d76b3ba. Referências transversais consultadas em lotes anteriores.
- IA-060/063 P2, pendentes; IA-068/082 P1, confirmados no seletor; F-028 P2 e F-044 P4 pendentes; F-039 P3 confirmado estaticamente/manifesto. IA-061/077 registrados corrigidos com backend bloqueado; IA-078–081 reproduzidos na fila, conforme catálogo histórico. Não reavaliados.
- Nenhuma inspeção nova de código, teste da aplicação, validação de API/licença ou benchmark externo. Mapeamento individual IA/F/EVO e revisão semântica continuam pendentes. Nenhum requisito aprovado.

## Continuidade

1.700/3.002 propostas nominais com primária (1.544 anteriores + 156 novas); 1.302 pendentes. Lote 07 mantém 96 relações históricas sem dupla contagem. Próximo lote 09: Anotações, Listas e Captura (254 propostas, 36 frentes). Não iniciar 3.2 antes da cobertura e revisão de conflitos. Nenhum código alterado.
