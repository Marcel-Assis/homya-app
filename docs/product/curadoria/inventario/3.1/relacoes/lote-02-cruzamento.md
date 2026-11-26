# 3.1.3 — Lote 02: Tarefas, Projetos, Agenda e Rotina

Checkpoint 26/11/2026. Estado: relações temáticas candidatas registradas; cruzamento documental inicial por frente; não deduplicado, aprovado ou certificado tecnicamente.

## Método

[Relações individuais](lote-02-frentes.csv), blob 57be16f352eea9759cdf788f5cf748a3212abf80: 209 primárias e 192 secundárias, chaves únicas, cobertura e existência dos IDs conferidas antes de gravar, releitura após publicação. Fontes [propostas](../lote-02-propostas.csv) e [frentes](../frentes.csv) preservadas. Classificação manual pelo título e tema central; secundárias representam sobreposições e interfaces candidatas, não dependências técnicas confirmadas. Todas as 22 frentes receberam primárias. Nenhum ID oficial novo.

## Cruzamento inicial por frente

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| EP01 Captura e organização | 10 | tarefas, projetos, agenda, busca | I20, I33 | F-018 | EVO-02ATAREFAS-020 |
| EP02 Categorias, áreas, etiquetas | 7 | tarefas, projetos, agenda, personalizacao | I26 | F-018 | EVO-02ATAREFAS-010, EVO-F-018 |
| EP03 Prioridades e estados | 8 | tarefas, projetos | I07 | — | EVO-02ATAREFAS-020 |
| EP04 Estrutura de datas e horários | 15 | tarefas, projetos, agenda, rotina, notificacoes | I09, I30, I34 | IA-025/028 | EVO-02ATAREFAS-011, EVO-IA-028 |
| EP05 Recorrências | 11 | tarefas, agenda, rotina | I06, I09, I30 | IA-024/025/028/030 | EVO-IA-024, EVO-IA-025, EVO-IA-028, EVO-IA-030 |
| EP06 Exceções e alterações futuras | 9 | tarefas, agenda, rotina | I09, I10 | IA-024/031 | EVO-IA-024, EVO-IA-031 |
| EP07 Escalas e tipos de dia | 6 | rotina | I09, I10, I37 | IA-031/032 | EVO-02ATAREFAS-012, EVO-IA-031, EVO-IA-032 |
| EP08 Disponibilidade e capacidade | 10 | rotina, agenda, tarefas, projetos, casa | I10, I27 | IA-026/027/029 | EVO-02BHOJEROT-006, EVO-02ATAREFAS-013 |
| EP09 Dependências | 6 | tarefas, projetos, rotina | I07 | IA-023 | EVO-IA-023 |
| EP10 Planejamento e blocos | 20 | tarefas, projetos, agenda, rotina, hoje, habitos | I06, I09, I34, I37 | IA-026/028, F-041 | EVO-02ATAREFAS-012/013/021/022, EVO-02BHOJEROT-005 |
| EP11 Conflitos e restrições | 9 | agenda, rotina, tarefas | I09, I10 | IA-026 | EVO-IA-026 |
| EP12 Replanejamento adaptativo | 11 | tarefas, projetos, agenda, rotina | I09, I10, I37 | IA-024/026/031 | EVO-02ATAREFAS-013/017, EVO-IA-031 |
| EP13 Execução guiada e cronômetros | 10 | tarefas, rotina, habitos.estudo, projetos | I37 | — | EVO-02ATAREFAS-009 (execução de tarefas, não certifica temporizadores) |
| EP14 Projetos, etapas e entregas | 14 | projetos, tarefas, notas | I07, I21 | IA-023 | EVO-IA-023, EVO-02ATAREFAS-016, EVO-INT-I07 |
| EP15 Orçamentos e recursos | 9 | projetos, compras, dinheiro, casa | I08 | — | EVO-INT-I08 |
| EP16 Colaboração e responsabilidades | 15 | tarefas, projetos, agenda, casa | I10, I11, I27, I36 | IA-027/029, F-019/027 | EVO-02ATAREFAS-009/018, EVO-02BHOJEROT-006 |
| EP17 Permissões e privacidade | 2 | casa, privacidade, projetos, agenda | I27, I29 | IA-029, F-027 | EVO-02BHOJEROT-009 |
| EP18 Histórico e rastreabilidade | 6 | tarefas, projetos, rotina, sync | I07, I29 | IA-023/032, F-027 | EVO-IA-023, EVO-IA-032 |
| EP19 Modelos reutilizáveis | 7 | tarefas, projetos, agenda, rotina | — | — | EVO-02ATAREFAS-012 |
| EP20 Importação e exportação | 5 | perfil, agenda, plataforma, rotina, projetos, tarefas | I31, I42 | — | — |
| EP21 Análises e previsões | 10 | tarefas, projetos, agenda, rotina, casa | I07, I10, I11 | IA-023/027/029/030/032, F-019 | EVO-IA-023, EVO-IA-030, EVO-IA-032 |
| EP22 Serviços externos e IA | 9 | plataforma, operacao, busca, agenda, rotina | I33, I42 | — | — |

Barras repetem prefixos; traço significa não atribuído nesta passagem, não ausência de evidência. Catálogo de problemas confirma estados históricos, não revalidados aqui. I42 (exportação calendário) não prova sincronização bidirecional. I21 cobre notas ligadas a projeto, livro ou estudo; confirmar cobertura de anexos separadamente.

## Conflitos e fronteiras candidatas

1. T14/T15/PR07/AG01–03/R15–19: separar prazo, data planejada, intervalo reservado, duração estimada e realizada. Compromisso de dia inteiro e turno atravessando meia-noite não são blocos equivalentes. Guardar referência de fuso; tratar mudanças de dia e horários locais sem alterar histórico.
2. T28–34, AG13–19, R03–04: recorrência fixa, após conclusão e por tipo de dia são semânticas distintas. IA-024/025/030: adiar ocorrência não deve deslocar âncora sem intenção; projeção pós-conclusão é estimativa. Respeitar fim, contagem e exceções em todas as visualizações.
3. R08–12/R38–46: distinguir troca de plantão, exceção pontual e mudança futura de escala; preservar passado e mostrar impacto nas exceções futuras (IA-031/032). Simulação não deve gravar uma alteração antes da confirmação.
4. T22/T26/T36/T42, AG25–31, R20–28: disponibilidade não equivale a capacidade. Separar compromisso fixo, bloco flexível, descanso protegido e deslocamento; considerar sobreposições intencionais, não proibir todas (IA-026). R47 e AG37 não devem expor detalhes privados.
5. T17/PR13/PR14/PR20/PR21/R24: vínculo por ID estável, não por título (IA-023). Dependência de execução, espera externa e etapa hierárquica não são a mesma relação; impedir ciclos quando aplicável. Progresso por entrega e por esforço devem ser distintos.
6. T18/T37–44, PR02/34–36, AG34–40, R48: autoria, responsável, permissão, confirmação e visibilidade são independentes. IA-027/029 e F-027: não inferir justiça por quantidade de tarefas; excluir dados privados das análises domésticas; conflitos de edição exigem estratégia própria.
7. T45/T46/PR19/R29–37: sessão de execução e ocorrência planejada não equivalem. Recuperação de sessão, pausa e salto não devem duplicar conclusão, tempo nem pontos; separar histórico de duração.
8. PR25–33 e lote 01: orçamento e despesa real permanecem conceitos financeiros; lista de materiais é demanda de compra, não desembolso. Reservas, fornecedores e estoque requerem propriedade e vínculo, não cópias independentes.
9. T01–13, AG33/45/46, EP01/02/19/22: captura, busca, filtro, categoria e modelo têm fronteiras. F-018 indica simplificação a avaliar; linguagem natural e voz não implicam contratação de IA. T13 primária de captura com EP22 secundária.
10. AG04–07, AG11, T35, R52 têm primária EP04 por metadados/temporalidade da ocorrência; relação externa apenas candidata (AG04/06, T35). EP04 não é um requisito único nem autorização de API.
11. AG41/42/43/44: exportar, assinar, importar e sincronizar bidirecionalmente exigem contratos diferentes; distinguir leitura externa de escrita e reconciliação de identidade. Consentimento, exclusão e atualização de ocorrências pendentes.
12. R49–51: integrar preferências por tipo de dia sem copiar dados especialistas; I09/I37 projetam atividades no Hoje. F-041 é hipótese parcialmente validada em contexto histórico, não prova implementação de Rotina→Compras. EP10 é candidata primária; preservar alternativas de arquitetura até definição de escopo.

## Evidências e limitações

- main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed; integrações b063966a2786e5558323c0e0cfe38908ad23fffd; problemas.yaml 177177463ea79dd8ab9c31d093179556c2930784; FINDINGS.md a337c7f7009ba8e48031d521021271c2250ec596 (lido no checkpoint anterior).
- main: oportunidades/tarefas.yaml 689da1e8d7f9c497025df905beafaaf5a0e52f76; projetos.yaml 9dc4a733b126688614112ad34ddf419be618c474; agenda.yaml 60d404c553f262ce2a5f874967adf45f05dba8f1; rotina.yaml ac2ac5088d892fdca07e33f2405ca89e95431cb9.
- Relatório independente 02A não está no caminho tentado em main (404); a fonte é referida em outra branch no catálogo. Usados os registros explícitos IA-023–032 de problemas.yaml e os EVO consultados; não alegar leitura integral do relatório original nesta rodada.
- Nenhuma inspeção nova de código/produção, nenhuma alteração funcional. Cruzamento individual e revisão de equivalência semântica de cada IA/F/EVO pendentes. Não assumir que registros catalogados são defeitos atuais ou aprovações.

## Continuidade

516/3.002 propostas nominais possuem relação primária registrada (168 históricas + 139 lote 01 + 209 lote 02); 2.486 pendentes. Próximo lote 03: Hábitos, Saúde e Bem-estar (326 propostas, 28 frentes). Não iniciar deduplicação global antes de completar relações e revisar conflitos/cobertura.
