# Ambiente isolado H2 — candidato inicial

Preparação autorizada em 01/12/2026; **não autoriza aplicação remota**. Não executar `link`, `db push`, `migration repair` ou comandos com ref do H1/H2 real. Este diretório não usa baseline, tipos, seeds ou credenciais H1. CLI fixada 2.58.5, como no workflow H1; config TOML local, portas distintas, cadastros e anônimo desativados. 

## Validação
Workflow banco-h2.yml cria a migração com `supabase migration new primeira_fatia` e copia a candidata de propostas/primeira-fatia.sql para o arquivo gerado no runner. Rebuild descartável e pgTAP com duas contas fictícias; gera tipos e artefato. Depois de conferir execução, promover o arquivo gerado e tipos ao histórico H2, remover etapa de geração temporária e validar novamente. Nenhuma migração versionada/aplicada até esse gate. Não inventar timestamp. O workflow não tem segredos nem ligação remota.

## Dicionário e fronteiras
| Entidade | Finalidade | Chave e relações | Acesso |
|---|---|---|---|
| tarefas | tarefa simples pessoal, dia planejado não equivale a prazo | UUID, titular FK Auth, revisão | SELECT titular não anônimo; escrita negada |
| compromissos | compromisso de um dia, hora/fim/fuso | UUID, titular FK Auth | SELECT titular não anônimo; escrita negada |
| historico_tarefas | conclusão/reabertura, evento e revisão | titular+tarefa+revisão, FK composta ao recibo e tarefa | SELECT titular; escrita negada |
| recortes | janela de referências do contexto confiável | UUID, titular, sessão, expiração | schema privado sem grants |
| recorte_tarefas | ref efêmera para tarefa e revisão | titular+recorte+ref, FK composta para ambos | privado; sem refs cruzadas |
| operacoes_tarefas | recibo terminal de operação | titular+UUID de operação; fingerprint 32 bytes, alvo e revisão | privado; não confundir unicidade com replay implementado |

Todos os registros são pessoais/confidenciais; nada real nas fixtures. A sessão deve ser conferida no executor e não é FK para permitir expiração/revogação sem apagar histórico; retenção de recortes e recibos ainda precisa de política (não limpar antes de definir janela offline e replay). Cascade só em refs filhas de recorte efêmero; dados de negócio, histórico e Auth têm RESTRICT intencional. Exclusão de conta/exportação exigirá fluxo explícito antes de liberar. Título, datas, instantes e relações em colunas; fingerprint não é criptografia dos dados. Fuso IANA e normalização idêntica ao contrato devem ser revalidados no executor; constraint inicial só verifica tamanho. Não representar recorrência, agenda multi-dia, compartilhamento, prazos ou lembretes como equivalentes aos simples. H1: mapear tarefa/due_date, conclusão/histórico, eventos/intervalos e respectivos UUIDs e titulares conforme ficha de paridade; campos sem destino exigem registro de lacuna e migração posterior, não perda. 

A primeira proposta é **fechada para escrita via API** por decisão técnica: sem RPC nem executor validado, sem grants DML, sem service_role na aplicação, sem SECURITY DEFINER. A API manual ainda não usa estas tabelas. O executor futuro precisa verificar sessão, titularidade, revisão, fingerprint, identidade imutável, replay antes de estado, concorrência real de dois clientes, histórico atômico, e rejeitar alterações diretas. O teste de UNIQUE demonstra apenas a restrição de chave, não idempotência transacional. A aprovação deste SQL não é aprovação para expor o Lab ou afirmar E2EE.
