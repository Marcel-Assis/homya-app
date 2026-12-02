-- Candidato, NÃO aplicado. A validação em CI cria a migração com a CLI.
-- Não expor private.ai_usage à API. Somente a função de servidor consulta o agregado.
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

-- Mantém assinatura, checagem de titular, flag e registro idempotente; acrescenta uma intenção.
create or replace function public.assistente_registrar(p_id uuid, p_dia date, p_intencoes text[], p_aplicadas integer, p_falhas integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.assistente_liberado() then raise exception 'assistente indisponível' using errcode = '42501'; end if;
  if not (p_intencoes <@ array['replanejar_dia','adiar_item','criar_tarefa','adicionar_compra','marcar_comprado','pausar_plano','lembrar','criar_habito']) then
    raise exception 'intenção desconhecida' using errcode = '22023';
  end if;
  insert into public.assistant_runs(id, owner_id, dia, intencoes, aplicadas, falhas)
    values (p_id, auth.uid(), p_dia, p_intencoes, p_aplicadas, p_falhas)
    on conflict (id) do nothing;
end $$;
revoke all on function public.assistente_registrar(uuid, date, text[], integer, integer) from public, anon;
grant execute on function public.assistente_registrar(uuid, date, text[], integer, integer) to authenticated;
