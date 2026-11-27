begin;
create extension if not exists pgtap with schema extensions;
set search_path=public,extensions;
set local timezone='UTC';
select plan(24);
insert into auth.users(id,instance_id,aud,role,email) values
('00000000-0000-4000-b005-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','excecao-a@teste.invalid'),
('00000000-0000-4000-b005-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','excecao-b@teste.invalid');
insert into personal_plans(id,owner_id,status) values('10000000-0000-4000-b005-000000000001','00000000-0000-4000-b005-000000000001','active');
insert into personal_plan_revisions(plan_id,owner_id,revision,effective_on,document) values
('10000000-0000-4000-b005-000000000001','00000000-0000-4000-b005-000000000001',1,current_date-2,jsonb_build_object('format','homya.personal-plan','version',1,'plan',jsonb_build_object('timezone','UTC','startDate',(current_date-2)::text,'durationDays',20,'cycleAnchorDate',(current_date-2)::text,'cycle',jsonb_build_array('dia'),'activities',
'[{"id":"a","time":"08:00","durationMinutes":10,"recordMode":"done","requiresClearance":false,"fromDay":1,"toDay":null,"dayTypeIds":[]},{"id":"b","requiresClearance":true,"fromDay":1,"toDay":null,"dayTypeIds":[]},{"id":"c","requiresClearance":false,"fromDay":10,"toDay":null,"dayTypeIds":[]}]'::jsonb)));
set constraints all immediate;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b005-000000000001','role','authenticated')::text,true);
set local role authenticated;
select ok(not has_table_privilege('anon','public.personal_plan_day_overrides','select'),'anon não lê');
select ok(not has_function_privilege('anon','public.personal_plan_day_override(uuid,uuid,uuid,integer,date,text,integer,boolean,text,integer)','execute'),'anon não executa');
select lives_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000001','10000000-0000-4000-b005-000000000001',1,current_date,'a',0,true,'09:30',20)$q$,'altera horário e duração hoje');
select is((select time_of_day from personal_plan_day_overrides),'09:30','horário alterado');
select is((select duration_minutes from personal_plan_day_overrides),20,'duração alterada');
select is((select version from personal_plan_day_overrides),1,'versão inicial');
select is((select current_revision from personal_plans),1,'revisão permanente intacta');
select is((select document->'plan'->'activities'->0->>'time' from personal_plan_revisions),'08:00','horário permanente intacto');
select lives_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000001','10000000-0000-4000-b005-000000000001',1,current_date,'a',0,true,'09:30',20)$q$,'retry idempotente');
select is((select version from personal_plan_day_overrides),1,'retry não avança versão');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000002','10000000-0000-4000-b005-000000000001',1,current_date,'a',0,true,'09:30',20)$q$,'40001',null,'conflito de versão');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000003','10000000-0000-4000-b005-000000000001',1,current_date-1,'a',1,true,'09:30',20)$q$,'22023',null,'não muda ontem');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000004','10000000-0000-4000-b005-000000000001',1,current_date+1,'a',1,true,'09:30',20)$q$,'22023',null,'não muda amanhã');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000005','10000000-0000-4000-b005-000000000001',1,current_date,'b',0,true,'09:30',20)$q$,'22023',null,'não libera condicionada');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000006','10000000-0000-4000-b005-000000000001',1,current_date,'c',0,true,'09:30',20)$q$,'22023',null,'fora do intervalo');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000007','10000000-0000-4000-b005-000000000001',1,current_date,'a',1,true,'25:00',20)$q$,'22023',null,'horário inválido');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000008','10000000-0000-4000-b005-000000000001',1,current_date,'a',1,true,'09:30',0)$q$,'22023',null,'duração inválida');
select throws_ok($q$update personal_plan_day_overrides set active=false$q$,'42501',null,'sem escrita direta');
select lives_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000009','10000000-0000-4000-b005-000000000001',1,current_date,'a',1,true,null,null)$q$,'sem hora e sem duração explícitos');
select lives_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000010','10000000-0000-4000-b005-000000000001',1,current_date,'a',2,false,null,null)$q$,'restaura programação');
select is((select active from personal_plan_day_overrides),false,'restauração mantém versão de concorrência');
reset role;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b005-000000000002','role','authenticated')::text,true);
set local role authenticated;
select is((select count(*)::int from personal_plan_day_overrides),0,'outra conta não lê');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000002','30000000-0000-4000-b005-000000000011','10000000-0000-4000-b005-000000000001',1,current_date,'a',3,true,'09:30',20)$q$,'42501',null,'outra conta não altera');
reset role;
delete from personal_plans where id='10000000-0000-4000-b005-000000000001';
select is((select count(*)::int from personal_plan_day_overrides),0,'exclusão em cascata');
select * from finish();
rollback;
