-- pgTAP descartável: somente dados sintéticos.
begin;
create extension if not exists pgtap with schema extensions;
set search_path=public,extensions;
set local timezone='UTC';
select plan(20);
insert into auth.users(id,instance_id,aud,role,email) values
('00000000-0000-4000-b004-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agua-a@teste.invalid'),
('00000000-0000-4000-b004-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','agua-b@teste.invalid');
create temp table ids(nome text primary key,id uuid);
grant all on ids to authenticated;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b004-000000000001','role','authenticated')::text,true);
set local role authenticated;
insert into ids select 'casa',(public.create_household('Casa teste água','A')).id;
reset role;
create temp table convite as select invite_code from households h join ids on h.id=ids.id;
grant select on convite to authenticated;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b004-000000000002','role','authenticated')::text,true);
set local role authenticated;
select public.join_household((select invite_code from convite),'B');
reset role;
insert into personal_plans(id,owner_id,status) values('10000000-0000-4000-b004-000000000001','00000000-0000-4000-b004-000000000001','active');
insert into personal_plan_revisions(plan_id,owner_id,revision,effective_on,document)
 values('10000000-0000-4000-b004-000000000001','00000000-0000-4000-b004-000000000001',1,current_date-10,jsonb_build_object('format','homya.personal-plan','version',1,'plan',jsonb_build_object('timezone','UTC','startDate',(current_date-10)::text,'durationDays',null)));
insert into personal_plan_series(id,plan_id,owner_id,metric_id,introduced_revision,kind,unit,min_value,max_value,direction,low_label,high_label,frequency)
 values('20000000-0000-4000-b004-000000000001','10000000-0000-4000-b004-000000000001','00000000-0000-4000-b004-000000000001','agua',1,'quantity','ml',0,5000,'neutral','','','daily');
set constraints all immediate;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b004-000000000001','role','authenticated')::text,true);
set local role authenticated;
insert into goals(id,household_id,title,kind,private) select '40000000-0000-4000-b004-000000000001',id,'Água teste','water',true from ids where nome='casa';
select ok(not has_table_privilege('anon','public.personal_plan_habit_links','select'),'anon sem leitura');
select ok(not has_function_privilege('anon','public.personal_plan_habit_values(uuid,uuid[],date,date)','execute'),'anon sem leitura RPC');
select lives_ok($q$select public.personal_plan_habit_link('00000000-0000-4000-b004-000000000001','30000000-0000-4000-b004-000000000001','10000000-0000-4000-b004-000000000001','20000000-0000-4000-b004-000000000001','40000000-0000-4000-b004-000000000001',1,null,'UTC')$q$,'cria vínculo');
select is((select starts_on from personal_plan_habit_links),current_date+1,'início prospectivo');
select lives_ok($q$select public.personal_plan_habit_link('00000000-0000-4000-b004-000000000001','30000000-0000-4000-b004-000000000001','10000000-0000-4000-b004-000000000001','20000000-0000-4000-b004-000000000001','40000000-0000-4000-b004-000000000001',1,null,'UTC')$q$,'retry idempotente');
select is((select count(*)::int from personal_plan_habit_links),1,'retry não duplica');
select is((select count(*)::int from public.personal_plan_habit_values('10000000-0000-4000-b004-000000000001',array['20000000-0000-4000-b004-000000000001']::uuid[],current_date,current_date)),0,'não retroage');
select throws_ok($q$update personal_plan_habit_links set starts_on=current_date$q$,'42501',null,'sem escrita direta');
reset role;
-- Antecipar fixture para exercitar o intervalo efetivo sem esperar um dia.
update personal_plan_habit_links set id='50000000-0000-4000-b004-000000000001',starts_on=current_date-1;
select throws_ok($q$insert into personal_plan_entries(series_id,plan_id,owner_id,revision,period_start,value) values('20000000-0000-4000-b004-000000000001','10000000-0000-4000-b004-000000000001','00000000-0000-4000-b004-000000000001',1,current_date,100)$q$,'22023',null,'bloqueia registro manual duplicado');
set local role authenticated;
select is((select estado from public.personal_plan_habit_values('10000000-0000-4000-b004-000000000001',array['20000000-0000-4000-b004-000000000001']::uuid[],current_date,current_date)),'sem-registro','ausência não é zero');
insert into goal_entries(goal_id,household_id,user_id,on_day,amount) select '40000000-0000-4000-b004-000000000001',id,'00000000-0000-4000-b004-000000000001',current_date,1200 from ids where nome='casa';
select is((select valor from public.personal_plan_habit_values('10000000-0000-4000-b004-000000000001',array['20000000-0000-4000-b004-000000000001']::uuid[],current_date,current_date)),1200::numeric,'lê total sem copiar');
select is((select count(*)::int from personal_plan_entries),0,'nenhuma cópia');
reset role;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b004-000000000002','role','authenticated')::text,true);
set local role authenticated;
select is((select count(*)::int from personal_plan_habit_links),0,'B da mesma casa não lê vínculo');
select is((select count(*)::int from public.personal_plan_habit_values('10000000-0000-4000-b004-000000000001',array['20000000-0000-4000-b004-000000000001']::uuid[],current_date,current_date)),0,'B não lê valores');
select throws_ok($q$select public.personal_plan_habit_link('00000000-0000-4000-b004-000000000002','30000000-0000-4000-b004-000000000002','10000000-0000-4000-b004-000000000001','20000000-0000-4000-b004-000000000001','40000000-0000-4000-b004-000000000001',1,null,'UTC')$q$,'42501',null,'B não altera vínculo A');
reset role;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b004-000000000001','role','authenticated')::text,true);
set local role authenticated;
update goals set private=false where id='40000000-0000-4000-b004-000000000001';
select is((select valor from public.personal_plan_habit_values('10000000-0000-4000-b004-000000000001',array['20000000-0000-4000-b004-000000000001']::uuid[],current_date,current_date)),null::numeric,'fonte compartilhada não fornece valor');
select is((select estado from public.personal_plan_habit_values('10000000-0000-4000-b004-000000000001',array['20000000-0000-4000-b004-000000000001']::uuid[],current_date,current_date)),'indisponivel','fonte compartilhada indisponível');
select lives_ok($q$select public.personal_plan_habit_link('00000000-0000-4000-b004-000000000001','30000000-0000-4000-b004-000000000003','10000000-0000-4000-b004-000000000001','20000000-0000-4000-b004-000000000001',null,1,'50000000-0000-4000-b004-000000000001','UTC')$q$,'pode desvincular fonte indisponível');
select is((select ends_before from personal_plan_habit_links),current_date+1,'encerramento prospectivo');
reset role;
delete from personal_plans where id='10000000-0000-4000-b004-000000000001';
select is((select count(*)::int from personal_plan_habit_links),0,'cascata exclui vínculos');
select * from finish();
rollback;
