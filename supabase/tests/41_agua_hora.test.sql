-- v208: goal_day_add guarda a hora de cada copo em info.h. Banco descartável, nenhum dado de produção.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a208-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agua@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;

select pg_temp.entrar('00000000-0000-4000-a208-000000000001');
select public.create_household('Casa da água', 'A');
insert into goals (id, household_id, title, kind, target, unit, period)
  values ('20800000-0000-4000-a208-000000000001', my_household(), 'Beber água', 'water', 2000, 'ml', 'day');

select is((public.goal_day_add('20800000-0000-4000-a208-000000000001', current_date, 250, null, null, 480)).info->'h', '[480]'::jsonb,
  'o 1º copo guarda a hora');
select is((public.goal_day_add('20800000-0000-4000-a208-000000000001', current_date, 250, null, null, 600)).info->'h', '[480, 600]'::jsonb,
  'o 2º copo soma a hora');
select is((public.goal_day_add('20800000-0000-4000-a208-000000000001', current_date, 250)).info->'h', '[480, 600]'::jsonb,
  'sem a hora (app antigo) a lista fica igual');
select is((public.goal_day_add('20800000-0000-4000-a208-000000000001', current_date, -250)).info->'h', '[480]'::jsonb,
  'tirar um copo apaga a última hora');
select is((public.goal_day_add('20800000-0000-4000-a208-000000000001', current_date, -250)).amount, 250::numeric(12,2),
  'a soma continua certa');
select throws_ok($$select public.goal_day_add('20800000-0000-4000-a208-000000000001', current_date, 250, null, null, 1440)$$,
  'hora inválida', 'minuto fora do dia é recusado');

-- 30 copos no máximo: o mais antigo sai
select public.goal_day_add('20800000-0000-4000-a208-000000000001', current_date, 10, null, null, m) from generate_series(1, 35) m;
select is(jsonb_array_length((select info->'h' from goal_entries where goal_id = '20800000-0000-4000-a208-000000000001')), 30,
  'guarda só as 30 horas mais novas');
select is((select info->'h'->>29 from goal_entries where goal_id = '20800000-0000-4000-a208-000000000001'), '35',
  'a última é a mais nova');

select * from finish();
rollback;
