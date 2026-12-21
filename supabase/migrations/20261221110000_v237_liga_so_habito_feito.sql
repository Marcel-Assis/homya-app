-- v237: só hábito feito dá ponto na Liga (revisão do Codex no PR #515). A v236 contava todo registro de goal_entries, e essa tabela
-- também recebe o dinheiro guardado ou tirado dos objetivos (save, debt), o humor, o ciclo e as medidas. Agora entram só os
-- registros positivos dos hábitos. Desfazer: private.liga_pontos como na v236.

-- os pontos da Liga de cada pessoa por dia: as tarefas (house_valid_points, como sempre), as contas pagas e os hábitos registrados
create or replace function private.liga_pontos(p_house uuid, p_from date, p_to date)
returns table (user_id uuid, day date, pts integer)
language sql stable security definer set search_path = public as $$
  with t as (
    select v.user_id, v.day, v.pts from private.house_valid_points(p_house, p_from, p_to) v
  ), c as (
    -- conta paga por quem pagou, no dia em que pagou (não conta a conta "só eu" de outra pessoa nem a deixada no mês)
    select bp.paid_by as user_id, bp.paid_on as day, least(3, count(*)) * 10 as pts
    from bill_payments bp join bills b on b.id = bp.bill_id
    where bp.household_id = p_house and bp.paid and bp.paid_by is not null and not coalesce(bp.left_unpaid, false)
      and bp.paid_on >= p_from and bp.paid_on < p_to and (not b.private or b.created_by = bp.paid_by)
    group by 1, 2
  ), h as (
    -- hábito registrado: um por hábito por dia, até 4 (o que é registrado é só o fato de ter feito, nunca o que foi)
    select e.user_id, e.on_day as day, least(4, count(distinct e.goal_id)) * 5 as pts
    from goal_entries e join goals g on g.id = e.goal_id
    where e.household_id = p_house and e.user_id is not null and e.on_day >= p_from and e.on_day < p_to
      -- só hábito feito: dinheiro guardado ou tirado (save, debt), humor, ciclo e medidas (peso, número) não são hábito
      and g.kind not in ('save', 'debt', 'mood', 'cycle', 'weight', 'number') and coalesce(e.amount, 0) > 0
    group by 1, 2
  ), tudo as (select * from t union all select * from c union all select * from h)
  select x.user_id, x.day, least(60, sum(x.pts))::int from tudo x
  join members m on m.user_id = x.user_id and m.household_id = p_house
  group by 1, 2
$$;
revoke all on function private.liga_pontos(uuid, date, date) from public, anon, authenticated, service_role;
