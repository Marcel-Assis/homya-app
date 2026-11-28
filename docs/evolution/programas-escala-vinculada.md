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
