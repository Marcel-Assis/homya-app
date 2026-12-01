# Migração v191 do assistente — validada em banco descartável, não aplicada em produção

Marcel aprovou o painel de consumo, alertas de 50/80/90/100% e o teto de US$5/mês. Preparação conjunta com a criação de hábitos. Candidato gerado no CI 46534352386 pela CLI e validado (338 testes); versão oficial em supabase/migrations/20261130231203_v191_assistente_consumo_habitos.sql e testes em supabase/tests/111_assistente_consumo_habitos.test.sql. Tipos incorporados a partir do diff gerado. Obter autorização de produção conforme AGENTS. Não editar v190 nem reparar histórico por aqui.

## 1. Consulta de consumo

Usar a Edge Function autenticada, com flag verificada via getUser, para uma rota de leitura sem chamar IA e sem reservar custo. A RPC interna recebe somente o owner obtido da sessão pelo servidor, nunca um ID enviado pelo cliente. Não expor private.ai_usage à Data API nem conceder acesso à tabela. Usar o mesmo intervalo mensal e fuso do cálculo de reservas. Retornar dados agregados do titular e teto individual efetivo calculado pelo gateway; não devolver linhas, IDs, dados de outras contas ou valores agregados de terceiros. Em múltiplas contas o teto global pode bloquear antes do individual; mostrar isso como estado de indisponibilidade, não como consumo pessoal. No MVP pessoal há uma única conta habilitada.

SQL candidato para revisão local (não executar em produção):

```sql
create or replace function public.assistente_ia_consumo(p_owner uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'custoMicro', coalesce(sum(custo_micro), 0),
    'reservadoMicro', coalesce(sum(custo_micro) filter (where resultado = 'reservado'), 0),
    'chamadas', count(*) filter (where resultado <> 'limite'),
    'falhas', count(*) filter (where resultado in ('falha','invalida')),
    'bloqueadas', count(*) filter (where resultado = 'limite'),
    'tokensEntrada', coalesce(sum(tokens_in), 0),
    'tokensSaida', coalesce(sum(tokens_out), 0),
    'diasDecorridos', extract(day from now())::int,
    'diasMes', extract(day from date_trunc('month', now()) + interval '1 month - 1 day')::int
  )
  from private.ai_usage
  where owner_id = p_owner and em >= date_trunc('month', now())
    and em < date_trunc('month', now()) + interval '1 month'
$$;
revoke all on function public.assistente_ia_consumo(uuid) from public, anon, authenticated;
grant execute on function public.assistente_ia_consumo(uuid) to service_role;
```

Gateway acrescenta tetoMicro, não faz chamadas ao provedor neste caminho; cliente valida com validarConsumo e calcula metricasConsumo. Falha de leitura mostra indisponível, nunca zero. A reserva pendente está incluída no custo; média/projeção são estimativas, não fatura. A reserva pode bloquear antes de 100% se o saldo não comportar a próxima chamada. Mostrar bloqueio imediatamente. Projeção no dia atual é parcial. Alertas persistidos por titular/mês/faixa; não disparar todos os níveis ao abrir o app; não usar push sem consentimento. Elevar teto requer decisão explícita e configuração do Google, sem desbloqueio automático. Histórico e detalhamento por funcionalidade ficam pendentes de dados confiáveis (v190 não possui campo de funcionalidade).

## 2. Hábitos

Adaptador puro criado em src/dados/regras/assistente/habitos.ts: frequência, corrida, contador, medida. Privado por padrão. Contrato e schema incorporados ao gateway e executor no PR #298; aguarda CI consolidado e publicação coordenada. Ampliar apenas a allowlist de public.assistente_registrar com criar_habito; preservar assinatura, ownership, flag, idempotência, validação e grants originais. Não modificar a função antiga por edição da migração v190. Antes de ligar: esquema da IA, validação estrita de campos, executor existente useHabitos.criar, limite MAX_ATIVOS e meusAtivos(ctx) com contagem das operações aprovadas no lote, revisão e desfazer. Não prometer horário ou integração de agenda que não foi gravada. Conferir compatibilidade de cliente/servidor; novas intenções nunca devem chegar ao registro antigo.

## 3. Testes e entrega

- pgTAP: anon e authenticated não executam RPC interna; somente service_role. Agregados de duas contas sintéticas separados; sem dados devolve zeros; mês anterior excluído; custo inclui reserva/falha; bloqueio não conta como chamada. Validar consulta com limites e concorrência da reserva.
- pgTAP: nova intenção aceita com flag; sem flag e desconhecida recusadas; repetição mantém uma execução; feedback e isolamento permanecem.
- Jest: faixas, média, projeção, ausência de dados, paridade de hábitos e limites; integrar testes de executor e agenda.
- Segurança: sem novos grants de tabela, sem segredos no cliente, sem dados reais no teste; executar advisors e gerar tipos de banco. Verificar rollback por flag e fallback.
- UI: aprovar captura do painel e revisão antes de merge. Notificação não pode aumentar orçamento; sem ação automática no Google.

Somente depois de CI verde, regressão completa, validação em banco descartável e aprovação de publicação, ligar a rota e criar hábitos pelo assistente.
