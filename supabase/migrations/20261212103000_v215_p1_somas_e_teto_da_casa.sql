-- v215 (P1 da avaliação, Gus 12/12/2026): três ajustes de conta, sem apagar nada.
--  1) bills.close_day: o dia em que a fatura do cartão fecha (IA-021). Vazio = 7 dias antes do vencimento, como antes.
--  2) private.task_next_due conta o ritmo da âncora opts.ac (IA-024): adiar "a cada 15 dias" não empurra as próximas.
--  3) a Mya ganha um teto de custo por casa no mês (p_teto_casa), além do teto geral: uma casa que usa muito pausa só a ela.
begin;

-- 1) o fechamento do cartão
alter table public.bills add column if not exists close_day smallint;
alter table public.bills drop constraint if exists bills_close_day_ck;
alter table public.bills add constraint bills_close_day_ck check (close_day is null or close_day between 1 and 31);

-- 2) a âncora do ritmo (o app faz a mesma conta em src/dados/regras/tarefas.ts, proximaData)
create or replace function private.task_next_due(p_due date, p_base date, p_days integer, p_opts jsonb)
 returns date
 language plpgsql
 immutable
 set search_path to 'public'
as $function$
declare d date; ws date; w int[]; n int; m int; i int; last date; a date;
begin
  -- a âncora (opts.ac) vale só se for uma data; senão, a data marcada
  a := case when coalesce(p_opts->>'ac', '') ~ '^\d{4}-\d{2}-\d{2}$' then (p_opts->>'ac')::date else p_due end;
  if p_opts ? 'w' then
    select array_agg(x::int) into w from jsonb_array_elements_text(p_opts->'w') x;
    n := coalesce((p_opts->>'n')::int, 1);
    ws := a - extract(dow from a)::int; -- domingo da semana da âncora: com n > 1, valem as semanas n, 2n… depois dela
    d := p_base + 1;
    for i in 1..(7 * n + 7) loop
      if extract(dow from d)::int = any(w) and ((d - ws) / 7) % n = 0 then return d; end if;
      d := d + 1;
    end loop;
    return p_base + 7 * n;
  elsif p_opts ? 'm' then
    m := (p_opts->>'m')::int;
    d := date_trunc('month', p_base)::date;
    for i in 1..3 loop
      last := (d + interval '1 month' - interval '1 day')::date;
      if m = -1 or d + (m - 1) > last then if last > p_base then return last; end if;
      elsif d + (m - 1) > p_base then return d + (m - 1); end if;
      d := (d + interval '1 month')::date;
    end loop;
    return p_base + 30;
  elsif coalesce((p_opts->>'fix')::boolean, false) then
    -- conta da âncora: mantém o ritmo (ex.: a cada 15 dias a partir do dia 1), pulando o que já passou
    return a + ((p_base - a) / p_days + 1) * p_days;
  end if;
  return p_base + p_days;
end $function$;
revoke all on function private.task_next_due(date, date, integer, jsonb) from public, anon, authenticated, service_role;

-- 3) o teto da casa na reserva de cada pedido da Mya (null = sem teto da casa, igual a antes)
drop function if exists public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer);
create function public.assistente_ia_reservar_pedido(p_owner uuid, p_maximo bigint, p_teto_global bigint, p_gratis integer, p_plus integer,
  p_modelo text, p_teste integer default 10, p_eu integer default 100, p_teto_casa bigint default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_global bigint; v_casa bigint; v_usados integer; v_id bigint; q record; v_motivo text;
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  select * into q from private.cota_da_ia(p_owner, p_gratis, p_plus, p_teste, p_eu);
  select coalesce(sum(u.pedidos), 0)::int into v_usados from private.ai_usage u
    where u.owner_id = any(q.grupo) and u.em >= q.desde and u.resultado in ('ok', 'invalida', 'reservado');
  select coalesce(sum(u.custo_micro), 0) into v_global from private.ai_usage u where u.em >= date_trunc('month', now());
  select coalesce(sum(u.custo_micro), 0) into v_casa from private.ai_usage u
    where u.owner_id = any(q.grupo) and u.em >= date_trunc('month', now());

  v_motivo := case
    when v_global + p_maximo > p_teto_global then 'geral'
    when p_teto_casa is not null and v_casa + p_maximo > p_teto_casa then 'casa'
    when v_usados >= q.limite then 'pessoa'
  end;
  if v_motivo is not null then
    insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, 0, 'limite');
    return jsonb_build_object('id', null, 'usados', v_usados, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste, 'motivo', v_motivo);
  end if;
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, p_maximo, 'reservado')
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'usados', v_usados + 1, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste, 'motivo', null);
end $$;
revoke all on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint) from public, anon, authenticated;
grant execute on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint) to service_role;

insert into supabase_migrations.schema_migrations (version, name)
values ('20261212103000', 'v215_p1_somas_e_teto_da_casa')
on conflict (version) do nothing;

commit;
