# Desfazer registros de Programas — candidato v188
Base independente da main pós #256, não altera o PR #257.
## Contrato
- Operação CAS (compare-and-set): cliente informa estado observado, servidor valida sob o mesmo lock de conta já utilizado pelos RPCs dos programas.
- Marcação: booleano; indicador: número ou null (ausência distinta de zero).
- Compensação: somente última operação confirmada **da conta**, em até 10 minutos, com a mesma identidade de plano, revisão, data e série/atividade e inversa exata. Outra operação de programa, inclusive por cliente anterior, invalida a oferta. Escolha conservadora para a primeira entrega; impede ABA (valor alterado e restaurado por outro aparelho).
- Uma nova chave idempotente para desfazer; repetir a mesma chave se resposta incerta. Sem desfazer até confirmação. Não desfazer o desfazer. Sem valor anterior extra persistido; ledger guarda hash do pedido, não o valor em claro. Tabela privada registra somente último UUID de solicitação por conta. Excluída com a conta.
- Reutiliza RPC existente, revisões, bloqueio de atividade pulada, vínculos, validação de valores e limites.
## Interface planejada
Após confirmação, mostrar Desfazer discretamente (janela curta na interface); conservar rascunho da inversa apenas em memória da conta. Hoje e acompanhamento devem usar CAS para marcações, check-in para registro e remoção. Invalidação por mudança de conta ou registro, sem reversão automática em resposta incerta. Mostrar conflito com atualização, não tentar substituir outra operação. Não confundir com restauração de pulada (v187).
## Estado
Candidato SQL e 30 asserções pgTAP (inclui criação de fixture). Workflow gera migração via CLI e testa sem tocar produção. Após aprovação, integrar migração, tipos, fila privada e interface; validar novamente. Vínculo dinâmico da escala segue separado; necessita contrato prospectivo, fonte de verdade e suporte do banco para as notificações.
