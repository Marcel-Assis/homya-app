-- v240: hábito deixa de dar ponto na Liga (Gus, 22/12/2026, thread "Deixar o Homya 100% para a casa", DEC-M-228).
-- O Homya passa a ser só da casa: os hábitos vão para o app pessoal (Nivo). Na Liga pontuam só as tarefas (a ida ao mercado inclusive) e as contas pagas.
-- Para não tirar pontos de uma semana já começada, o hábito ainda conta nos dias antes de 28/12/2026 (a segunda da próxima semana).
-- Nada é apagado: goal_entries e goals ficam como estão. Desfazer: private.liga_pontos como na v238.
begin;

create or replace function private.liga_pontos(p_house uuid, p_from date, p_to date)
returns table (user_id uuid, day date, pts integer)
language sql stable security definer set search_path = public as $$
  with t as (
    select v.user_id, v.day, v.pts from private.liga_tarefas(p_house, p_from, p_to) v
  ), c as (
    select bp.paid_by as user_id, bp.paid_on as day, least(3, count(*)) * 10 as pts
    from bill_payments bp join bills b on b.id = bp.bill_id
    where bp.household_id = p_house and bp.paid and bp.paid_by is not null and not coalesce(bp.left_unpaid, false)
      and bp.paid_on >= p_from and bp.paid_on < p_to and (not b.private or b.created_by = bp.paid_by)
    group by 1, 2
  ), h as (
    -- só os dias antes de 28/12/2026: daí em diante o hábito não pontua mais
    select e.user_id, e.on_day as day, least(4, count(distinct e.goal_id)) * 5 as pts
    from goal_entries e join goals g on g.id = e.goal_id
    where e.household_id = p_house and e.user_id is not null and e.on_day >= p_from and e.on_day < least(p_to, date '2026-12-28')
      and g.kind not in ('save', 'debt', 'mood', 'cycle', 'weight', 'number') and coalesce(e.amount, 0) > 0
    group by 1, 2
  ), tudo as (select * from t union all select * from c union all select * from h)
  select x.user_id, x.day, least(60, sum(x.pts))::int from tudo x
  join members m on m.user_id = x.user_id and m.household_id = p_house
  group by 1, 2
$$;
revoke all on function private.liga_pontos(uuid, date, date) from public, anon, authenticated, service_role;

-- (a linha em supabase_migrations.schema_migrations vai só na cópia para colar no SQL Editor: aqui o CLI do Supabase grava sozinho)

commit;
