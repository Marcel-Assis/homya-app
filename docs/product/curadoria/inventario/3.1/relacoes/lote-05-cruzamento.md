# 3.1.3 — Lote 05: Estudos, Leitura e Concentração

Checkpoint 26/11/2026. Relações temáticas candidatas registradas; cruzamento documental inicial por frente. Não deduplicado, aprovado ou certificado tecnicamente.

## Método e cobertura

[Matriz individual](lote-05-frentes.csv), blob 64c5c63f343efff39c70cccdf8c07975b815230c: 244 primárias, 412 secundárias, 244 chaves únicas, 26 frentes com primárias. Cobertura e IDs conferidos antes de gravar, releitura e contagem após publicação. Fontes [propostas](../lote-05-propostas.csv) e [frentes](../frentes.csv) preservadas. Classificação manual pelo tema central do título; relações secundárias indicam interfaces e sobreposições candidatas, não dependências confirmadas. Estudos e Concentração permanecem no domínio oficial habitos.estudo; não criar módulo oficial novo. Ação e prioridade de origem permanecem intactas.

## Cruzamento documental inicial

| Frente | Primárias | Domínios candidatos | Integrações relacionadas | IA/F relacionados | EVO relacionados (seleção) |
|---|---:|---|---|---|---|
| EA01 Planos de aprendizagem | 3 | habitos.estudo | I24 | IA-047 | EVO-03AHABITOS-004/008, EVO-IA-047 |
| EA02 Matérias, assuntos e conteúdo | 7 | habitos.estudo | — | F-039 (cobertura de teste) | EVO-03AHABITOS-004 |
| EA03 Editais e cobertura | 5 | habitos.estudo | I24 | — | EVO-03AHABITOS-004 |
| EA04 Ciclos de estudos | 8 | habitos.estudo, rotina | I10, I37 | — | EVO-INT-I10 |
| EA05 Planejamento por disponibilidade | 11 | habitos.estudo, habitos.leitura, rotina, agenda | I09, I10, I37 | IA-026 | EVO-INT-I10, EVO-02ATAREFAS-013 |
| EA06 Provas, cursos e certificações | 4 | habitos.estudo, projetos, agenda | I07 (analogia de atividades) | — | EVO-03AHABITOS-004 |
| EA07 Sessões de aprendizagem | 8 | habitos.estudo, habitos | I06 | IA-040/042 (analogia), IA-043 | EVO-03AHABITOS-008, EVO-IA-043 |
| EA08 Motor de concentração | 15 | habitos.estudo, notificacoes, rotina | I30, I37 | IA-034 | EVO-IA-034 |
| EA09 Métodos e modelos de foco | 11 | habitos.estudo | — | — | EVO-03AHABITOS-004 |
| EA10 Interrupções e recuperação | 10 | habitos.estudo, habitos.leitura, sync | I29, I30 | IA-034, IA-081 (persistência transversal) | EVO-IA-034 |
| EA11 Revisões programadas | 9 | habitos.estudo, habitos.leitura, notificacoes | I30 | — | — |
| EA12 Flashcards e memorização | 5 | habitos.estudo, notas, habitos.leitura | I21 (contexto, não geração de cards) | — | EVO-FINALREPOR-014 |
| EA13 Questões e aproveitamento | 6 | habitos.estudo | — | — | EVO-03AHABITOS-004 |
| EA14 Caderno de erros | 3 | habitos.estudo, notas | I21 (contexto) | — | — |
| EA15 Simulados e avaliações | 4 | habitos.estudo | — | — | EVO-03AHABITOS-004 |
| EA16 Biblioteca e metadados | 19 | habitos.leitura | I31 | IA-039 | EVO-IA-039, EVO-VVALIDATION-006 |
| EA17 Estados, formatos e releituras | 12 | habitos.leitura | — | IA-039 | EVO-IA-039 |
| EA18 Sessões e progresso de leitura | 10 | habitos.leitura | I06 | IA-040 | EVO-IA-040 |
| EA19 Metas e previsões | 12 | habitos.estudo, habitos.leitura, habitos | I24 | IA-039/040/047 | EVO-IA-039/040/047 |
| EA20 Anotações e conhecimento | 10 | notas, habitos.estudo, habitos.leitura | I20, I21, I33 | — | EVO-INT-I21 |
| EA21 Exemplares, empréstimos e aquisições | 8 | habitos.leitura, compras, dinheiro, casa | I02/I05 (referências de compra, não fluxo de livros confirmado) | — | — |
| EA22 Estatísticas de aprendizagem | 25 | habitos.estudo, habitos.leitura | I24, I28 | IA-039/040/082 | EVO-IA-039/040, EVO-03AHABITOS-009 |
| EA23 Importação e exportação | 8 | perfil, habitos.estudo, habitos.leitura | I31 | IA-039/082 | EVO-03AHABITOS-009 |
| EA24 Integrações e automações | 13 | habitos.estudo, habitos.leitura, tarefas, projetos, agenda, rotina, notas, widgets | I06/07/09/10/20/21/33/37/38 | IA-023/034/043 | EVO-INT-I10, EVO-INT-I21, EVO-IA-043 |
| EA25 Privacidade e persistência | 7 | sync, privacidade, habitos.estudo, habitos.leitura | I27, I29 | IA-077–081/085, F-027 | EVO-IA-034, EVO-ROAD-R2 |
| EA26 Serviços externos e experimentais | 11 | plataforma, operacao, habitos.estudo, habitos.leitura | — | — | EVO-FINALREPOR-014 |

Barras repetem prefixos; traço indica vínculo não atribuído, não ausência de evidência. I21 cobre notas vinculadas a estudo/livro/projeto, não criação de flashcards. I10 informa disponibilidade, não aprova algoritmo adaptativo. O cruzamento de questões, simulados e biblioteca é temático, não afirma existência das funcionalidades. IA-040/042 em EA07 são analogias de identidade, não achados reproduzidos em Estudo.

## Conflitos e critérios candidatos

1. **Estrutura curricular:** EST01–16 e EST26/79/80. Distinguir plano, disciplina, tópico, curso, aula, material e edital. Uma disciplina pode integrar planos diferentes sem misturar pesos, progresso ou metas. Edital importado tem versão, origem e revisão humana; reordenar ou alterar conteúdo não deve apagar registros. Cobertura de tópicos não é domínio do assunto.
2. **Planejamento:** EST17–34, LE50–54, FO10/31/32/67. Ciclo ponderado por tempo, prioridade e desempenho não equivale a agenda fixa. Separar prazo de prova, capacidade, horas planejadas e reais; múltiplas provas podem competir por disponibilidade. Reaproveitar lote 02, sem mover compromissos fixos ou extrapolar capacidade. Previsões indicam hipótese e cobertura, não garantia de aprovação.
3. **Identidade de sessão:** EST35–48, LE31–42, FO01/16/43–45. Sessão de foco pode existir sem matéria; sessão de aprendizagem pode ser manual ou originada em timer. Uma sessão vinculada a leitura, projeto e tarefa é um evento com múltiplas referências, não três durações acumuladas. Atualizar pelo ID específico. IA-040: registrar dois livros no mesmo dia e editar o segundo não deve alterar o primeiro. IA-043: conclusão por título é risco transversal.
4. **Cronômetros:** FO02–30, EST38/39/46, LE37/39; reutilizar fundação temporal dos lotes 02–04. IA-034: agendamento assíncrono deve ter token de sessão/fase/conta, cancelar ID que chega depois de pausa/encerramento e evitar avisos fantasmas em logout. Distinguir tempo monotônico, relógio civil, pausa e duração líquida; testar suspensão, reinício, tela bloqueada e offline. Sessão esquecida exige confirmação, não inferência arbitrária de duração.
5. **Revisões:** EST49–62, LE63/64. Revisar tópico, repetir sessão e revisar cartão são eventos diferentes. Registrar data prevista, data efetiva, dificuldade e algoritmo versionado; reagendar após revisão real. Flashcards simples, memorização adaptativa e integração Anki têm escopos distintos; não prometer paridade com especialista. EVO-FINALREPOR-014 recomenda justificar escopo antes de flashcards completos; não aprovar aqui.
6. **Questões e simulados:** EST42/63–75/78. Separar quantidade, acertos, erros e omissões; validar consistência, denominador explícito e resultado ausente. Regras de pontuação por banca e versão de prova não se confundem com percentual de aproveitamento; simulados diferentes exigem comparação contextual. Não duplicar questão entre sessão e simulado; caderno de erros tem vínculo com tentativa, não só texto. Referenciar bancos externos não implica licença para copiar conteúdo.
7. **Biblioteca:** LE01–18 e IA-039. Identidade de obra, edição, exemplar, ISBN e sessão não são equivalentes. Arquivar e ocultar não é excluir; limite de consulta/cache ou plano não pode apagar metadados históricos. Catálogo indica IA-039 reproduzido na regra P1; preservar integridade antes de novas análises. Capas e APIs bibliográficas dependem de direitos, disponibilidade, qualidade e dedupe.
8. **Leituras e releituras:** LE19–44. Estado pertence à experiência/edição conforme regra a definir; releitura precisa preservar ciclo anterior. Página atual, páginas lidas, porcentagem e duração de áudio não são unidades intercambiáveis sem conversão sustentada. Correção de posição não deve criar páginas fictícias; velocidade usa apenas observações com duração e medida válidas; distinguir avanço e regressão intencional.
9. **Metas e estatísticas:** EST23–26/76–85, LE45–55/74–76, FO43–55. Separar objetivo versionado de métricas efetivas; metas anuais de títulos distinguem obras, edições e releituras. Evitar somar sessões sobrepostas duas vezes. Horas líquidas não incluem pausas; interrupção voluntária não significa baixa qualidade. Cobertura incompleta não é zero nem prova de produtividade; IA-082 é alerta transversal sobre truncamento.
10. **Conhecimento e referências:** EST13/44/62/67/86, LE56–65/81, FO35/64. Nota, citação, resenha, resumo, ficha e erro têm funções próprias. Reutilizar domínio notas por vínculo estável, sem duplicar texto e sem capturar material privado em compartilhamento automático. Citações mantêm obra, edição e localização. Importar destaques não implica direito de redistribuir conteúdo.
11. **Exemplares e custos:** LE66–73. Separar obra de exemplar próprio/emprestado, titular, localização, vencimento e aquisição. Empréstimo não altera propriedade; lembrete de devolução é evento, não tarefa duplicada. Futuras aquisições podem gerar demanda em Compras; compra realizada referencia Dinheiro sem repetir despesa. Cruzar Patrimônio e lote 01 posteriormente.
12. **Persistência e conta:** EST47, LE44/82, FO20/26/27/42/66. IA-077 registrado corrigido com backend bloqueado; IA-078–081 reproduzidos na fila. Escopo por usuário/sessão, envelope imutável, persistência durável, confirmação remota e dedupe de retries. Sessão compartilhada exige consentimento e isolamento de notas, interrupções e conteúdo estudado. Não alegar suporte a execução simultânea ou sincronização segura sem testes.
13. **Experimentação:** EST61/75/91/92, LE79/83/84, FO39–41/68. Integrações Anki, bancos de questões, PDF e serviços bibliográficos exigem avaliação de contratos, licença, custo e segurança; texto extraído de edital requer conferência. Modos de foco/bloqueio dependem de permissões e plataforma; manter reversibilidade e não bloquear chamadas de emergência. IA tutora/assistente é investigação, não promessa de correção, resultado ou automação autônoma; dados sensíveis só mediante autorização.
14. **Comercial:** EVO-03AHABITOS-009 e IA-047/106: distinguir limites comerciais e técnicos, não tratar perda de histórico como diferencial premium; preservar acesso e exportação do usuário. Não decidir preços ou limites nesta etapa.

## Evidências e estados preservados

- main: módulos cd939ded5a2c1159ca97825c1e6ee3160fd925ed; integrações b063966a2786e5558323c0e0cfe38908ad23fffd; problemas.yaml 177177463ea79dd8ab9c31d093179556c2930784.
- main: oportunidades/habitos.estudo.yaml e50ad12f1bce5276c8cb26f94eb4ffb400daf0a1; habitos.leitura.yaml dfe980c91146bd0e348078364e2fb73834eb3cbd; referências transversais consultadas nos lotes anteriores.
- IA-039 reproduzido na regra P1; IA-034/040/043 pendentes, P1 históricos; F-039 confirmado estático/manifesto P3. IA-077 corrigido no catálogo, backend bloqueado; IA-078–081 reproduzidos na fila P1; IA-082 confirmado no seletor P1. Não reavaliados neste turno. Não houve nova inspeção de código, testes de app, verificação de API/licenças, benchmarks ou validação pedagógica. Cruzamento individual de IA/F/EVO e revisão semântica ainda pendentes.

## Continuidade

1.304/3.002 propostas nominais possuem relação primária registrada (1.060 anteriores + 244 novas); 1.698 pendentes. Próximo lote 06: Casa, Moradores e Manutenção (240 propostas, 32 frentes). Não iniciar 3.2 antes da cobertura e revisão de conflitos. Nenhum código alterado.
