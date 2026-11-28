# Escala vinculada — evolução após v187
## Decisão de arquitetura
A rotina vive em goals.cfg, com datas efetivas, IDs de tipos, semana/ciclo e trocas. O programa possui revisões privadas e o servidor aplica elegibilidade e lembretes sobre a revisão efetiva. Copiar escala manualmente já existe. Não projetar vínculo apenas na UI: causaria divergência com a validação do servidor e os pushes.
## Primeira entrega (regras puras)
Mapeamento explícito de ID do tipo de origem para ID do programa; aceita vários tipos de origem associados ao mesmo destino por escolha explícita. Não usa nome como identidade. Mantém data de início, tipos, atividades, séries e fases; altera apenas ciclo e âncora. Fuso fixado no vínculo; divergência exige revisão. Nova escala futura só entra na projeção na data efetiva. Tipo novo sem associação, escala inválida ou fonte ausente não remapeiam automaticamente. Sem importar blocos, atrasos ou trocas pontuais nesta primeira etapa.
## Próximos passos
1. Persistência privada por programa/conta, fonte própria de rotina ativa, versão e associação de tipos, opt-in e desvinculação explícitos.
2. Projeção equivalente no servidor; materializar revisão prospectiva idempotente por mudança da escala regular. Não antecipar revisão de escala futura antes de sua vigência, nem reescrever histórico.
3. Definir comportamento de alteração durante o dia, início de escala futura, programação do reconciliador, fonte removida/pausada e mudanças concorrentes. Última escala válida permanece até confirmação de correção; informar divergência ao usuário. Não criar revisão repetida quando ciclo e âncora coincidem.
4. Integrar Hoje, acompanhamento, calendário e claim de lembretes à revisão efetiva. Testar troca de conta, idempotência, limites, fusos, edição simultânea e revogação.
5. Avaliar trocas pontuais separadamente: só ocorrências futuras, regra explícita de preservação de marcações e exceções.
## Estado
Regra TypeScript e teste adicionados, sem alteração de banco nem ativação automática. PR independente do desfazer v188, partindo da main após #257.

## Candidato de servidor v189
Base reconciliada com #258 (v188). Tabela personal_plan_schedule_links com RLS de leitura própria e sem escrita direta, versão monotônica e FK composta ao programa. RPC link/sync/unlink sob lock da conta e ledger idempotente. Confere rotina ativa, privada, individual e própria; fonte removida ou compartilhada não altera programa; desvinculação mantém última escala materializada. Projeta somente escala regular vigente amanhã, preserva início e séries via RPC edit existente. Não ultrapassa revisão futura já programada. O candidato ainda não possui reconciliador automático: sync é solicitado explicitamente, e uma mudança de escala futura exige sincronização no dia anterior à vigência. UI, agendamento de reconciliação e política de trocas pontuais permanecem pendentes. 28 asserções SQL iniciais, execução descartável via CLI; produção intocada pela v189.

## Painel de vinculação (branch de interface)
Componente VincularEscalaPrograma recebe programa, fonte e estado confirmado; associação explícita por tipo, prévia de amanhã, ações atualizar/desvincular, confirmação de revogação, sem gravação automática nem efeito colateral de render. Rascunho local reinicia por versão/fonte. Não aparece na navegação até integrar leitura e RPC após aprovação do candidato.

## Fechamento do escopo de lançamento
Candidato aprovado em 333 asserções (29 novas), integrado à migração v189 gerada pelo CLI. Interface em Gerenciar, vínculo/atualização/desvínculo explícitos, retorno de estado do servidor e exportação da associação. Reconciliação automática e trocas pontuais ficam para pós-lançamento. Validar PR consolidado antes de produção; depois congelar expansão dos Programas e retomar curadorias de lançamento.
