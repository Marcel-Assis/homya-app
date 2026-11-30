# Inventário inicial de capacidades — 30/11/2026

Leitura estática de contrato.ts, revisao.ts, src/dados/assistente.ts e docs/product/modulos/{tarefas,habitos}.md na branch padrão. Não é validação funcional; catálogos gerados podem estar defasados. Executar context/impact antes de implementar.

| Capacidade | Manual / fonte | Assistente atual | Próximo passo |
|---|---|---|---|
| Tarefa título/data/hora | formDe, useTarefas | criação e reagendamento | preservar |
| Recorrência tarefa | regras/tarefas.ts: regraDe, proximaData, caiNoDia; diária, semanal, N dias, mensal | não exposta na criação | mapear campos reais, reutilizar regras, testar IA-024/IA-030 antes de ampliar |
| Aviso, passos, cômodo, responsável, pontos | JanelaTarefa, useTarefas | defaults; criação pessoal | expor primeiro aviso e passos, preservar escopo pessoal |
| Hábito | regras/habitos/form.ts: montarHabito, formDe; useHabitos | sem criação | adaptar formulário existente, respeitar limites e tipos |
| Métrica e frequência de hábito | regras/habitos/progresso.ts, numero.ts, agenda.ts | sem ferramenta | usar tipos existentes, não inventar motor genérico |
| Agenda de hábito | agendaEmTarefas, planoDaAgenda | não exposta | preservar vínculo e evitar tarefas duplicadas |
| Compromisso | useCompromissos | criação por título/dia/hora; ate vazio, todoAno false | duração pendente de decisão de banco; não prometer persistência |
| Compra | useCompras.anotarItem, alternar | adicionar e marcar comprado | preservar deduplicação; pesquisar fonte em lote separado |
| Memória | RPC assistente_memoria_salvar/apagar | salvar com confirmação | preservar RLS e direito de apagar |
| Plano/atividade | revisao.ts | observação, não executável | integrar gravações reais antes de expor |

## Achados para revisão técnica
- Contrato v1 aceita até cinco intenções; criação de tarefa só título/data/hora. FERRAMENTAS declara oito operações, APLICAVEIS contém seis. Catálogo futuro deve distinguir declarado, executável e disponível no contexto.
- riscoDe usa operador in em objeto comum: verificar chaves herdadas (constructor, toString) e substituir por teste de propriedade própria se confirmado.
- validarPedido verifica formato de data, mas não existência no calendário (ex. 31/02); acrescentar teste e validação sem alterar semântica de fuso.
- aplicar usa referência em memória para última execução; verificar repetição A/B/A, remontagem e aprovação de operações fora da revisão. Registro posterior não comprova idempotência das gravações. Testar antes de ampliar ferramentas.
- Contexto de memória enviado usa slice(0,20); avaliar seleção relevante e validade temporal no ponto de envio, sem transmitir perfil integral.

## Sequência proposta
1. Testes negativos e paridade de tarefa; mapear campos reais de formDe e useTarefas, sem criar persistência paralela.
2. Catálogo derivado de contratos e disponibilidade real; schemas compartilhados para capacidades compatíveis, sem DSL universal.
3. Adaptador Gemini e benchmark sintético; depois hábitos e planos usando gravações existentes.

Nenhum achado foi reproduzido em runtime nesta sessão. Sem alteração funcional, migração ou deploy. Coordenação Claude/Gus e reconciliação do escopo permanecem necessárias.
