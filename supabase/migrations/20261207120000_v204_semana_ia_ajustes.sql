-- v204: ajustes da semana com a IA (v203), achados na revisão do PR #398.
-- 1. resumo_da_semana: "contas pagas" conta só as contas que a pessoa pode ver no app (a conta privada de outro morador não entra;
--    o dependente sem a permissão de contas não vê nenhuma), igual às regras bill_payments_all e billpay_dep_read.
-- 2. semana_ia_gasto_mes: quanto o mês já gastou, para a função semana-ia parar no teto do mês e não só no da rodada.
-- 3. semana_ia_gravar aceita texto vazio (resposta cobrada que veio sem o formato): o custo conta no teto e o app ignora.
-- 4. semana_ia_alvos ganha p_so_plus (true: só quem tem o Plus).
-- Desfazer: recriar as três funções como na v203 e apagar semana_ia_gasto_mes.

create or replace function private.resumo_da_semana(p_user uuid, p_de date)
returns jsonb language sql stable security definer set search_path = '' as $$
  with casas as (select m.household_id from public.members m where m.user_id = p_user),
  -- as casas em que a pessoa pode ver as contas (o dependente precisa da permissão 'bills', como em my_perm)
  casas_contas as (select m.household_id from public.members m where m.user_id = p_user
                     and (m.role is distinct from 'dependent' or coalesce((m.perms ->> 'bills')::boolean, false))),
  sem as (select p_de as de, p_de + 6 as ate)
  select jsonb_build_object(
    'tarefas_feitas', (select count(*) from public.completions c, sem where c.user_id = p_user and c.completed_at::date between sem.de and sem.ate),
    'tarefas_no_prazo', (select count(*) from public.completions c, sem where c.user_id = p_user and c.on_time and c.completed_at::date between sem.de and sem.ate),
    'tarefas_da_casa', (select count(*) from public.completions c, sem where c.household_id in (select household_id from casas) and not c.private and c.completed_at::date between sem.de and sem.ate),
    'tarefas_atrasadas', (select count(*) from public.tasks t, sem where t.household_id in (select household_id from casas) and t.status <> 'done'
                            and coalesce(t.assigned_to, t.created_by) = p_user and t.due_date < sem.ate),
    'contas_pagas', (select count(*) from public.bill_payments b join public.bills bl on bl.id = b.bill_id, sem
                       where b.household_id in (select household_id from casas_contas) and (not bl.private or bl.created_by = p_user)
                         and b.paid and b.paid_on between sem.de and sem.ate),
    'gastos', (select count(*) from public.expenses e, sem where e.user_id = p_user and e.day between sem.de and sem.ate),
    'gastos_total', (select coalesce(sum(e.amount), 0) from public.expenses e, sem where e.user_id = p_user and e.day between sem.de and sem.ate),
    'gastos_semana_anterior', (select coalesce(sum(e.amount), 0) from public.expenses e, sem where e.user_id = p_user and e.day between sem.de - 7 and sem.de - 1),
    'categoria_que_mais_gastou', (select e.category from public.expenses e, sem where e.user_id = p_user and e.day between sem.de and sem.ate and e.category is not null
                                    group by e.category order by sum(e.amount) desc limit 1),
    'habitos', coalesce((select jsonb_agg(jsonb_build_object('nome', left(g.title, 40), 'registros', (select count(*) from public.goal_entries x, sem
                            where x.goal_id = g.id and x.user_id = p_user and x.on_day between sem.de and sem.ate)))
                         from (select * from public.goals g where g.created_by = p_user and g.status = 'active' and g.kind not in ('meta', 'rotina')
                               order by g.created_at limit 8) g), '[]'::jsonb)
  )
$$;
revoke all on function private.resumo_da_semana(uuid, date) from public, anon, authenticated;

create or replace function public.semana_ia_gasto_mes()
returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum(s.custo_micro), 0)::bigint from public.semanas_ia s where s.criado_em >= date_trunc('month', now())
$$;
revoke all on function public.semana_ia_gasto_mes() from public, anon, authenticated;
grant execute on function public.semana_ia_gasto_mes() to service_role;

drop function if exists public.semana_ia_alvos(date, bigint, integer);
create or replace function public.semana_ia_alvos(p_de date, p_teto_micro bigint, p_limite integer default 500, p_so_plus boolean default false)
returns table (user_id uuid, plus boolean, objetivos text[], resumo jsonb)
language plpgsql security definer set search_path = '' as $$
begin
  if public.semana_ia_gasto_mes() >= p_teto_micro then
    return;
  end if;
  return query
    select p.user_id, private.plus_de(p.user_id), p.objetivos, private.resumo_da_semana(p.user_id, p_de)
    from private.semana_pref p
    where p.ligada and not exists (select 1 from public.semanas_ia s where s.user_id = p.user_id and s.semana = p_de)
      and (not p_so_plus or private.plus_de(p.user_id))
    order by p.user_id limit p_limite;
end $$;
revoke all on function public.semana_ia_alvos(date, bigint, integer, boolean) from public, anon, authenticated;
grant execute on function public.semana_ia_alvos(date, bigint, integer, boolean) to service_role;

create or replace function public.semana_ia_gravar(p_user uuid, p_semana date, p_texto jsonb, p_completo boolean, p_custo bigint)
returns void language sql security definer set search_path = '' as $$
  insert into public.semanas_ia (user_id, semana, texto, completo, custo_micro)
    values (p_user, p_semana, coalesce(p_texto, 'null'::jsonb), p_completo, greatest(0, p_custo))
    on conflict (user_id, semana) do nothing
$$;
revoke all on function public.semana_ia_gravar(uuid, date, jsonb, boolean, bigint) from public, anon, authenticated;
grant execute on function public.semana_ia_gravar(uuid, date, jsonb, boolean, bigint) to service_role;
