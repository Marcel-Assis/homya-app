-- Isolamento real em banco descartável. Nenhum dado de produção.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(23);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-b001-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','plano-a@teste.invalid'),
  ('00000000-0000-4000-b001-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','plano-b@teste.invalid'),
  ('00000000-0000-4000-b001-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','plano-c@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;

-- A e B dividem uma casa; C fica sem casa.
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;
select pg_temp.entrar('00000000-0000-4000-b001-000000000001');
insert into ids select 'casaA', (public.create_household('Casa de teste', 'A')).id;
select pg_temp.sair();
create temp table convite as select invite_code from households h join ids on h.id = ids.id and ids.nome = 'casaA';
grant select on convite to authenticated;
select pg_temp.entrar('00000000-0000-4000-b001-000000000002');
select public.join_household((select invite_code from convite), 'B');
select pg_temp.sair();

-- O SQL candidato só permite leituras autenticadas. Fixtures escritas pelo dono
-- do banco local não representam uma API de gravação disponível.
insert into personal_plans(id, owner_id) values
 ('10000000-0000-4000-b001-000000000001','00000000-0000-4000-b001-000000000001'),
 ('10000000-0000-4000-b001-000000000002','00000000-0000-4000-b001-000000000002'),
 ('10000000-0000-4000-b001-000000000003','00000000-0000-4000-b001-000000000003');
insert into personal_plan_revisions(plan_id,owner_id,revision,effective_on,document)
 select id,owner_id,1,date '2026-01-01','{"format":"homya.personal-plan","version":1,"plan":{}}'::jsonb from personal_plans;
insert into personal_plan_series(id,plan_id,owner_id,metric_id,introduced_revision,kind,unit,min_value,max_value,direction,low_label,high_label,frequency)
 values ('20000000-0000-4000-b001-000000000001','10000000-0000-4000-b001-000000000001','00000000-0000-4000-b001-000000000001','indicador',1,'rating','pontos',0,10,'neutral','Baixo','Alto','daily');
insert into personal_plan_entries(series_id,plan_id,owner_id,revision,period_start,value)
 values ('20000000-0000-4000-b001-000000000001','10000000-0000-4000-b001-000000000001','00000000-0000-4000-b001-000000000001',1,date '2026-01-01',0);
set constraints all immediate;

select pg_temp.entrar('00000000-0000-4000-b001-000000000001');
select is((select count(*)::int from personal_plans),1,'A lê somente seu plano');
select is((select count(*)::int from personal_plan_revisions),1,'A lê somente sua revisão');
select is((select count(*)::int from personal_plan_series),1,'A lê sua série');
select is((select value from personal_plan_entries),0::numeric,'zero permanece observação');
select throws_ok($$update personal_plans set status='active'$$,'42501',null,'A não grava diretamente');
select throws_ok($$delete from personal_plan_entries$$,'42501',null,'A não apaga diretamente');
select throws_ok($$insert into personal_plans(owner_id) values(auth.uid())$$,'42501',null,'A não cria diretamente');
select pg_temp.sair();

select pg_temp.entrar('00000000-0000-4000-b001-000000000002');
select is((select count(*)::int from personal_plans),1,'B vê seu plano mesmo na casa de A');
select is((select count(*)::int from personal_plans where id='10000000-0000-4000-b001-000000000001'),0,'B não vê plano de A pelo ID');
select is((select count(*)::int from personal_plan_revisions where owner_id='00000000-0000-4000-b001-000000000001'),0,'B não vê revisão de A');
select is((select count(*)::int from personal_plan_series),0,'B não vê série de A');
select is((select count(*)::int from personal_plan_entries),0,'B não vê registros de A');
select set_config('request.headers',json_build_object('x-casa',(select id from ids where nome='casaA'))::text,true);
select is((select count(*)::int from personal_plan_entries),0,'header x-casa não amplia acesso');
select pg_temp.sair();

select pg_temp.entrar('00000000-0000-4000-b001-000000000003');
select is((select count(*)::int from personal_plans),1,'C sem casa pode ler seu próprio plano');
select is((select count(*)::int from personal_plan_entries),0,'C sem casa não lê registros de A');
select pg_temp.sair();

set local role anon;
select throws_ok($$select * from personal_plans$$,'42501',null,'anon não lê planos');
reset role;

select throws_ok($$insert into personal_plan_revisions(plan_id,owner_id,revision,effective_on,document) values
 ('10000000-0000-4000-b001-000000000001','00000000-0000-4000-b001-000000000002',2,current_date,'{"format":"homya.personal-plan","version":1,"plan":{}}')$$,'23503',null,'FK de revisão impede misturar proprietários');
select throws_ok($$insert into personal_plan_entries(series_id,plan_id,owner_id,revision,period_start,value) values
 ('20000000-0000-4000-b001-000000000001','10000000-0000-4000-b001-000000000002','00000000-0000-4000-b001-000000000002',1,date '2026-01-02',1)$$,'23503',null,'FK de série impede misturar proprietários');
select throws_ok($$insert into personal_plan_entries(series_id,plan_id,owner_id,revision,period_start,value) values
 ('20000000-0000-4000-b001-000000000001','10000000-0000-4000-b001-000000000001','00000000-0000-4000-b001-000000000001',1,date '2026-01-01',1)$$,'23505',null,'período duplicado rejeitado');
select throws_ok($$update personal_plan_entries set value='NaN'::numeric$$,'23514',null,'NaN rejeitado');
select lives_ok($$delete from auth.users where id='00000000-0000-4000-b001-000000000003'$$,'exclusão de conta sem casa');
select is((select count(*)::int from personal_plans where owner_id='00000000-0000-4000-b001-000000000003'),0,'plano de C removido por cascata');
select is((select count(*)::int from personal_plan_revisions where owner_id='00000000-0000-4000-b001-000000000003'),0,'revisão de C removida por cascata');
select * from finish();
rollback;
