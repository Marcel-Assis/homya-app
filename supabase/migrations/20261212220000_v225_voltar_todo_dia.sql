-- v225: dar vontade de voltar ao app todo dia (Gus aprovou os prints em 12/12/2026, thread "Dar vontade de voltar ao app todo
-- dia", project-files/voltar-todo-dia; DEC-M-125 a DEC-M-128).
--
-- 1. Resumo da manhã: passa a vir ligado. user_state.morning: null = o padrão (ligado); true = ligou; false = desligou.
--    Quem estava com false nunca escolheu de fato (era o padrão): volta a null (o mesmo caminho da v182 com share_prices).
--    morning_at: a hora escolhida, em minutos do dia (6h a 10h, de meia em meia hora); null = meia hora depois do silêncio.
-- 2. Fechar o dia: evening (null = ligado) e evening_at (20h a 22h; null = 21h). O aviso só sai quando sobrou algo de hoje.
-- 3. A casa se mexendo: house_feed = 'meu' (o padrão, null), 'tudo' ou 'nada'. 'meu' = só o que tem a ver com a pessoa
--    (a conta que ela vê, o item que ela pôs na lista, a tarefa dela ou que ela criou).
-- 4. Dias fechados: day_closes, um por pessoa e dia, gravado por close_day; get_prefs devolve os dos últimos 62 dias.
-- Nada de dado pessoal novo: só horas, escolhas e contagens.

alter table public.user_state alter column morning drop not null;
alter table public.user_state alter column morning drop default;
update public.user_state set morning = null where morning is false;

alter table public.user_state add column if not exists morning_at smallint;
alter table public.user_state add column if not exists evening boolean;
alter table public.user_state add column if not exists evening_at smallint;
alter table public.user_state add column if not exists house_feed text;

alter table public.user_state drop constraint if exists user_state_morning_at_check;
alter table public.user_state add constraint user_state_morning_at_check CHECK (morning_at IS NULL OR (morning_at BETWEEN 360 AND 600 AND morning_at % 30 = 0));
alter table public.user_state drop constraint if exists user_state_evening_at_check;
alter table public.user_state add constraint user_state_evening_at_check CHECK (evening_at IS NULL OR (evening_at BETWEEN 1200 AND 1320 AND evening_at % 30 = 0));
alter table public.user_state drop constraint if exists user_state_house_feed_check;
alter table public.user_state add constraint user_state_house_feed_check CHECK (house_feed IS NULL OR house_feed = ANY (ARRAY['meu'::text, 'tudo'::text, 'nada'::text]));

create table if not exists public.day_closes (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  done smallint not null default 0 check (done between 0 and 500),
  moved smallint not null default 0 check (moved between 0 and 500),
  closed_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.day_closes enable row level security;
drop policy if exists day_closes_own on public.day_closes;
create policy day_closes_own on public.day_closes for select to authenticated using (user_id = auth.uid());
revoke all on table public.day_closes from public, anon, authenticated;
grant select on table public.day_closes to authenticated;
grant all on table public.day_closes to service_role;

-- fechar o dia: só hoje, ontem ou anteontem (quem fecha depois da meia-noite); fechar de novo atualiza as contagens
CREATE OR REPLACE FUNCTION public.close_day(p_day date, p_done integer, p_moved integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  if p_day is null or p_day > current_date + 1 or p_day < current_date - 2 then raise exception 'dia inválido'; end if;
  insert into day_closes (user_id, day, done, moved) values (auth.uid(), p_day, least(greatest(coalesce(p_done, 0), 0), 500), least(greatest(coalesce(p_moved, 0), 0), 500))
  on conflict (user_id, day) do update set done = excluded.done, moved = excluded.moved, closed_at = now();
  delete from day_closes where user_id = auth.uid() and day < current_date - 400; -- guarda pouco mais de um ano
end $function$;
revoke all on function public.close_day(date, integer, integer) from public, anon;
grant execute on function public.close_day(date, integer, integer) to authenticated, service_role;

-- a hora do resumo da manhã (null = o padrão)
CREATE OR REPLACE FUNCTION public.set_morning_at(p_min integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, morning_at) values (auth.uid(), p_min)
  on conflict (user_id) do update set morning_at = excluded.morning_at;
end $function$;
revoke all on function public.set_morning_at(integer) from public, anon;
grant execute on function public.set_morning_at(integer) to authenticated, service_role;

-- fechar o dia: ligado e a hora
CREATE OR REPLACE FUNCTION public.set_evening(p_on boolean, p_min integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, evening, evening_at) values (auth.uid(), coalesce(p_on, true), p_min)
  on conflict (user_id) do update set evening = excluded.evening, evening_at = excluded.evening_at;
end $function$;
revoke all on function public.set_evening(boolean, integer) from public, anon;
grant execute on function public.set_evening(boolean, integer) to authenticated, service_role;

-- o que a casa faz: 'meu', 'tudo' ou 'nada'
CREATE OR REPLACE FUNCTION public.set_house_feed(p_mode text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, house_feed) values (auth.uid(), p_mode)
  on conflict (user_id) do update set house_feed = excluded.house_feed;
end $function$;
revoke all on function public.set_house_feed(text) from public, anon;
grant execute on function public.set_house_feed(text) to authenticated, service_role;

-- set_morning: desligar grava false; ligar grava true
CREATE OR REPLACE FUNCTION public.set_morning(p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, morning) values (auth.uid(), coalesce(p_on, true))
  on conflict (user_id) do update set morning = excluded.morning;
end $function$;

-- get_prefs: o resumo ligado por padrão, as horas, o que a casa faz e os dias fechados (últimos 62 dias)
CREATE OR REPLACE FUNCTION public.get_prefs()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object('nudges', coalesce(s.nudges, true), 'notify_done', coalesce(s.notify_done, true), 'rank_public', coalesce(s.rank_public, true),
    'push_off', coalesce(s.push_off, '{}'), 'guide_done', coalesce(s.guide_done, '{}'),
    'push_cap', coalesce(s.push_cap, 4), 'quiet_from', coalesce(s.quiet_from, 22), 'quiet_to', coalesce(s.quiet_to, 7),
    'hide', coalesce(s.hide, '{}'), 'share_prices', s.share_prices,
    'morning', coalesce(s.morning, true), 'morning_at', s.morning_at,
    'evening', coalesce(s.evening, true), 'evening_at', s.evening_at,
    'house_feed', coalesce(s.house_feed, 'meu'),
    'closed', coalesce((select json_agg(json_build_array(d.day, d.done, d.moved) order by d.day) from day_closes d
                        where d.user_id = auth.uid() and d.day >= current_date - 62), '[]'::json),
    'away', coalesce(s.away, '[]'::jsonb),
    -- nome que o ranking mostra hoje (o escolhido, ou o apelido da casa do perfil)
    'rank_name', coalesce(s.rank_name, (select m.display_name from members m where m.user_id = auth.uid()
                                        order by (m.household_id = s.rank_from) desc nulls last, m.created_at limit 1)))
  from (select 1) x left join user_state s on s.user_id = auth.uid()
$function$
;
