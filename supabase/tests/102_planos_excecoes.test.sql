begin;
create extension if not exists pgtap with schema extensions;
set search_path=public,extensions;
set local timezone='UTC';
select plan(55);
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
select ok(not has_table_privilege('anon','public.personal_plan_reminder_settings','select'),'anon não lê lembretes');
select ok(not has_function_privilege('authenticated','public.personal_plan_claim_reminders()','execute'),'cliente não executa claim');
select ok(has_function_privilege('service_role','public.personal_plan_claim_reminders()','execute'),'serviço executa claim');
select is((select count(*)::int from personal_plan_reminder_settings),0,'importação sem opt-in');
select lives_ok($q$select public.personal_plan_set_reminders('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000030','10000000-0000-4000-b005-000000000001',0,true,'20:00')$q$,'ativa explicitamente');
select is((select activity_enabled from personal_plan_reminder_settings),true,'atividades ativadas');
select is((select checkin_time from personal_plan_reminder_settings),'20:00','horário de check-in');
select lives_ok($q$select public.personal_plan_set_reminders('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000030','10000000-0000-4000-b005-000000000001',0,true,'20:00')$q$,'retry preferências');
select is((select version from personal_plan_reminder_settings),1,'retry não avança versão');
select throws_ok($q$select public.personal_plan_set_reminders('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000031','10000000-0000-4000-b005-000000000001',0,false,null)$q$,'40001',null,'conflito de versão');
select throws_ok($q$select public.personal_plan_set_reminders('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000032','10000000-0000-4000-b005-000000000001',1,true,'24:00')$q$,'22023',null,'horário inválido');
select throws_ok($q$update personal_plan_reminder_settings set activity_enabled=false$q$,'42501',null,'sem escrita direta');
reset role;
set local role service_role;
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'sem dispositivo não dispara');
reset role;
set local role authenticated;
select lives_ok($q$select public.personal_plan_set_reminders('00000000-0000-4000-b005-000000000001','30000000-0000-4000-b005-000000000033','10000000-0000-4000-b005-000000000001',1,false,null)$q$,'desliga ambos');
select is((select activity_enabled from personal_plan_reminder_settings),false,'desativado');
reset role;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b005-000000000002','role','authenticated')::text,true);
set local role authenticated;
select is((select count(*)::int from personal_plan_day_overrides),0,'outra conta não lê');
select throws_ok($q$select public.personal_plan_day_override('00000000-0000-4000-b005-000000000002','30000000-0000-4000-b005-000000000011','10000000-0000-4000-b005-000000000001',1,current_date,'a',3,true,'09:30',20)$q$,'42501',null,'outra conta não altera');
select is((select count(*)::int from personal_plan_reminder_settings),0,'outra conta não lê lembretes');
select throws_ok($q$select public.personal_plan_set_reminders('00000000-0000-4000-b005-000000000002','30000000-0000-4000-b005-000000000034','10000000-0000-4000-b005-000000000001',0,true,null)$q$,'42501',null,'outra conta não altera lembretes');
reset role;
-- Fuso fixo com meio-dia local, independente do horário do CI.
-- Somente claim em banco descartável, jamais chama o serviço de push.
create temp table relogio_plano as select name tz,(statement_timestamp() at time zone name)::date dia,to_char(statement_timestamp() at time zone name,'HH24:MI') hora
from pg_timezone_names where name like 'Etc/GMT%' and extract(hour from statement_timestamp() at time zone name)=12 order by name limit 1;
update personal_plan_revisions r set document=jsonb_build_object('format','homya.personal-plan','version',1,'plan',jsonb_build_object(
 'timezone',t.tz,'startDate',(t.dia-2)::text,'durationDays',20,'cycleAnchorDate',(t.dia-2)::text,'cycle',jsonb_build_array('dia'),
 'checkInFrequency','daily','activities',jsonb_build_array(
 jsonb_build_object('id','a','time','06:00','durationMinutes',10,'reminder',true,'recordMode','done','requiresClearance',false,'fromDay',1,'toDay',null,'dayTypeIds','[]'::jsonb),
 jsonb_build_object('id','b','time',t.hora,'reminder',true,'requiresClearance',true,'fromDay',1,'toDay',null,'dayTypeIds','[]'::jsonb),
 jsonb_build_object('id','c','time',t.hora,'reminder',false,'requiresClearance',false,'fromDay',1,'toDay',null,'dayTypeIds','[]'::jsonb),
 jsonb_build_object('id','d','time',t.hora,'reminder',true,'requiresClearance',false,'fromDay',10,'toDay',null,'dayTypeIds','[]'::jsonb))))
 from relogio_plano t where r.plan_id='10000000-0000-4000-b005-000000000001';
update personal_plan_reminder_settings set activity_enabled=true,checkin_time=null,updated_at=now()-interval '1 hour' where plan_id='10000000-0000-4000-b005-000000000001';
insert into push_subscriptions(endpoint,user_id,kind) values('ExpoPushToken[fixture-excecoes]','00000000-0000-4000-b005-000000000001','expo');
insert into user_state(user_id,nudges,push_cap,quiet_from,quiet_to) values('00000000-0000-4000-b005-000000000001',true,4,22,7)
 on conflict(user_id) do update set nudges=true,push_cap=4,quiet_from=22,quiet_to=7;
set local role service_role;
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'sem atividade elegível no horário original');
reset role;
delete from personal_plan_day_overrides where plan_id='10000000-0000-4000-b005-000000000001';
insert into personal_plan_day_overrides(plan_id,owner_id,revision,activity_id,on_day,version,active,time_of_day,duration_minutes)
select '10000000-0000-4000-b005-000000000001','00000000-0000-4000-b005-000000000001',1,'a',dia,1,true,hora,20 from relogio_plano;
set local role service_role;
select is((select reminder_kind from public.personal_plan_claim_reminders()),'activity','usa horário da exceção');
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'não duplica claim');
select ok((select count(*)=1 and bool_and(kind ~ '^pp:[0-9a-f]{64}'10000000-0000-4000-b005-000000000001';
select is((select count(*)::int from personal_plan_day_overrides),0,'exclusão em cascata');
select is((select count(*)::int from personal_plan_reminder_settings),0,'cascata de preferências de lembretes');
select * from finish();
rollback;
) from push_log where user_id='00000000-0000-4000-b005-000000000001'),'log contém hash, não dados privados');
reset role;
delete from push_log where user_id='00000000-0000-4000-b005-000000000001';
insert into personal_plan_activity_entries(plan_id,owner_id,revision,activity_id,on_day) select '10000000-0000-4000-b005-000000000001','00000000-0000-4000-b005-000000000001',1,'a',dia from relogio_plano;
set local role service_role;
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'atividade marcada não avisa');
reset role;
delete from personal_plan_activity_entries where plan_id='10000000-0000-4000-b005-000000000001';
update personal_plans set status='paused' where id='10000000-0000-4000-b005-000000000001';
set local role service_role;
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'plano pausado não avisa');
reset role;
update personal_plans set status='active' where id='10000000-0000-4000-b005-000000000001';
update user_state set nudges=false where user_id='00000000-0000-4000-b005-000000000001';
set local role service_role;
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'lembretes desligados globalmente');
reset role;
update user_state set nudges=true,push_cap=2 where user_id='00000000-0000-4000-b005-000000000001';
insert into push_log(user_id,kind,day,sent_at) values('00000000-0000-4000-b005-000000000001','test-a',(now() at time zone 'America/Sao_Paulo')::date,now()),('00000000-0000-4000-b005-000000000001','test-b',(now() at time zone 'America/Sao_Paulo')::date,now());
set local role service_role;
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'respeita limite geral');
reset role;
delete from push_log where user_id='00000000-0000-4000-b005-000000000001';
update user_state set push_cap=4 where user_id='00000000-0000-4000-b005-000000000001';
update personal_plan_reminder_settings s set activity_enabled=false,checkin_time=t.hora,updated_at=now()-interval '1 hour' from relogio_plano t where s.plan_id='10000000-0000-4000-b005-000000000001';
set local role service_role;
select is((select reminder_kind from public.personal_plan_claim_reminders()),'checkin','check-in diário no horário escolhido');
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'check-in não duplica');
reset role;
delete from push_log where user_id='00000000-0000-4000-b005-000000000001';
update personal_plan_reminder_settings set checkin_time=null where plan_id='10000000-0000-4000-b005-000000000001';
set local role service_role;
select is((select count(*)::int from public.personal_plan_claim_reminders()),0,'opt-out não dispara');
reset role;
delete from personal_plans where id='10000000-0000-4000-b005-000000000001';
select is((select count(*)::int from personal_plan_day_overrides),0,'exclusão em cascata');
select is((select count(*)::int from personal_plan_reminder_settings),0,'cascata de preferências de lembretes');
select * from finish();
rollback;
