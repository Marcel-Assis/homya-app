-- v232 (Gus 13/12/2026, DEC-M-172 a 174): a energia da Mya.
--  Cada pessoa guarda, por dia, quantas coisas fez e a meta daquele dia (o que estava marcado, de 1 a 5). O app grava pela fila
--  (set_mya_day) quando a conta muda; get_mya_days devolve os últimos 14 dias (a semana, como ela terminou ontem) e quantos dias cheios
--  a pessoa já juntou (os prêmios: a cada 5, uma parte nova da Mya). Só a própria pessoa lê e grava: ninguém da casa vê a Mya do outro.
begin;

create table if not exists public.mya_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  done smallint not null default 0 check (done between 0 and 500),
  goal smallint not null default 1 check (goal between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.mya_days enable row level security;
drop policy if exists mya_days_own on public.mya_days;
create policy mya_days_own on public.mya_days for select to authenticated using (user_id = auth.uid());
revoke all on table public.mya_days from public, anon, authenticated;
grant select on table public.mya_days to authenticated;
grant all on table public.mya_days to service_role;

-- gravar o dia: hoje, amanhã (fuso) ou até 2 dias atrás (quem estava sem internet). A meta fica de 1 a 5, as feitas de 0 a 500
CREATE OR REPLACE FUNCTION public.set_mya_day(p_day date, p_done integer, p_goal integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  if p_day is null or p_day > current_date + 1 or p_day < current_date - 2 then raise exception 'dia inválido'; end if;
  insert into mya_days (user_id, day, done, goal) values (auth.uid(), p_day, least(greatest(coalesce(p_done, 0), 0), 500), least(greatest(coalesce(p_goal, 1), 1), 5))
  on conflict (user_id, day) do update set done = excluded.done, goal = excluded.goal, updated_at = now();
  delete from mya_days where user_id = auth.uid() and day < current_date - 400; -- guarda pouco mais de um ano
end $function$;
revoke all on function public.set_mya_day(date, integer, integer) from public, anon;
grant execute on function public.set_mya_day(date, integer, integer) to authenticated, service_role;

-- ler: os dias dos últimos 14 dias ([dia, feitas, meta]) e o total de dias cheios
CREATE OR REPLACE FUNCTION public.get_mya_days()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'days', coalesce((select jsonb_agg(jsonb_build_array(d.day, d.done, d.goal) order by d.day) from mya_days d
                      where d.user_id = auth.uid() and d.day >= current_date - 14), '[]'::jsonb),
    'full', (select count(*) from mya_days d where d.user_id = auth.uid() and d.done >= d.goal)
  );
$function$;
revoke all on function public.get_mya_days() from public, anon;
grant execute on function public.get_mya_days() to authenticated, service_role;

-- (a linha em supabase_migrations.schema_migrations vai só na cópia para colar no SQL Editor: aqui o CLI do Supabase grava sozinho)

commit;
