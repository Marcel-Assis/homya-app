-- Candidato pgTAP, somente banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path=public,extensions;
select plan(24);
insert into auth.users(id,instance_id,aud,role,email) values
('00000000-0000-4000-b003-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','favoritos-a@teste.invalid'),
('00000000-0000-4000-b003-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','favoritos-b@teste.invalid');
insert into personal_plans(id,owner_id,status) values ('10000000-0000-4000-b003-000000000001','00000000-0000-4000-b003-000000000001','active'),('10000000-0000-4000-b003-000000000002','00000000-0000-4000-b003-000000000002','active');
insert into personal_plan_revisions(plan_id,owner_id,revision,effective_on,document)
 select id,owner_id,1,date '2026-01-01','{"format":"homya.personal-plan","version":1,"plan":{}}'::jsonb from personal_plans;
insert into personal_plan_series(id,plan_id,owner_id,metric_id,introduced_revision,kind,unit,min_value,max_value,direction,low_label,high_label,frequency) values
('20000000-0000-4000-b003-000000000001','10000000-0000-4000-b003-000000000001','00000000-0000-4000-b003-000000000001','m1',1,'rating','pontos',0,10,'neutral','Baixo','Alto','daily'),
('20000000-0000-4000-b003-000000000002','10000000-0000-4000-b003-000000000001','00000000-0000-4000-b003-000000000001','m2',1,'quantity','ml',0,null,'neutral','','','daily'),
('20000000-0000-4000-b003-000000000003','10000000-0000-4000-b003-000000000002','00000000-0000-4000-b003-000000000002','m1',1,'rating','pontos',0,10,'neutral','Baixo','Alto','daily');
set constraints all immediate;
select ok((select relrowsecurity from pg_class where oid='public.personal_plan_preferences'::regclass),'RLS ativo');
select ok(not has_table_privilege('anon','public.personal_plan_preferences','select'),'anon sem leitura');
select ok(not has_function_privilege('anon','public.personal_plan_set_favorites(uuid,uuid,uuid,integer,uuid[])','execute'),'anon sem RPC');
select ok(not has_function_privilege('anon','private.personal_plan_set_favorites(uuid,uuid,uuid,integer,uuid[])','execute'),'anon sem RPC privada');
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b003-000000000001','role','authenticated')::text,true);
set local role authenticated;
select is((select count(*)::int from personal_plan_preferences),0,'sem preferências iniciais');
select lives_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000001','10000000-0000-4000-b003-000000000001',0,array['20000000-0000-4000-b003-000000000002','20000000-0000-4000-b003-000000000001']::uuid[])$q$,'criação');
select is((select version from personal_plan_preferences),1,'versão inicial');
select is((select favorite_series from personal_plan_preferences),array['20000000-0000-4000-b003-000000000002','20000000-0000-4000-b003-000000000001']::uuid[],'ordem explícita');
select lives_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000001','10000000-0000-4000-b003-000000000001',0,array['20000000-0000-4000-b003-000000000002','20000000-0000-4000-b003-000000000001']::uuid[])$q$,'retry idempotente');
select is((select version from personal_plan_preferences),1,'retry não incrementa');
select throws_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000001','10000000-0000-4000-b003-000000000001',0,array['20000000-0000-4000-b003-000000000001']::uuid[])$q$,'22023',null,'request reutilizado');
select throws_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000002','10000000-0000-4000-b003-000000000001',0,array['20000000-0000-4000-b003-000000000001']::uuid[])$q$,'40001',null,'versão obsoleta');
select throws_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000003','10000000-0000-4000-b003-000000000001',1,array['20000000-0000-4000-b003-000000000003']::uuid[])$q$,'22023',null,'série de outro plano');
select throws_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000004','10000000-0000-4000-b003-000000000001',1,array['20000000-0000-4000-b003-000000000001','20000000-0000-4000-b003-000000000001']::uuid[])$q$,'22023',null,'série duplicada');
select throws_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000005','10000000-0000-4000-b003-000000000001',1,array[null::uuid])$q$,'22023',null,'série nula');
select throws_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000002','30000000-0000-4000-b003-000000000006','10000000-0000-4000-b003-000000000001',1,array['20000000-0000-4000-b003-000000000001']::uuid[])$q$,'42501',null,'conta forjada');
select throws_ok($q$update personal_plan_preferences set version=8$q$,'42501',null,'sem escrita direta');
select lives_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000001','30000000-0000-4000-b003-000000000007','10000000-0000-4000-b003-000000000001',1,'{}'::uuid[])$q$,'limpar favoritos');
select is((select favorite_series from personal_plan_preferences),'{}'::uuid[],'lista vazia');
reset role;
select set_config('request.jwt.claims',json_build_object('sub','00000000-0000-4000-b003-000000000002','role','authenticated')::text,true);
set local role authenticated;
select is((select count(*)::int from personal_plan_preferences),0,'B não lê A');
select throws_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000002','30000000-0000-4000-b003-000000000008','10000000-0000-4000-b003-000000000001',2,'{}'::uuid[])$q$,'42501',null,'B não altera A');
select lives_ok($q$select public.personal_plan_set_favorites('00000000-0000-4000-b003-000000000002','30000000-0000-4000-b003-000000000009','10000000-0000-4000-b003-000000000002',0,array['20000000-0000-4000-b003-000000000003']::uuid[])$q$,'B pode alterar seu próprio plano');
select is((select count(*)::int from personal_plan_preferences),1,'B lê só seu plano');
reset role;
delete from personal_plans where id='10000000-0000-4000-b003-000000000001';
select is((select count(*)::int from personal_plan_preferences where plan_id='10000000-0000-4000-b003-000000000001'),0,'exclusão em cascata');
select * from finish();
rollback;
