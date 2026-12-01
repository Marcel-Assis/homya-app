begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(26);

insert into auth.users (id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','a@example.invalid','{}','{}',now(),now()),
       ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','b@example.invalid','{}','{}',now(),now());
insert into public.tarefas(id,titular_id,titulo,dia_planejado,estado,revisao) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','A','2026-12-01','concluida',1),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','B','2026-12-01','aberta',0);
insert into public.compromissos(titular_id,titulo,dia,hora,fim,fuso) values
 ('11111111-1111-4111-8111-111111111111','A','2026-12-01','10:00','11:00','UTC'),
 ('22222222-2222-4222-8222-222222222222','B','2026-12-01','10:00','11:00','UTC');
insert into homya_privado.recortes(id,titular_id,sessao_id,expira_em) values
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',now()+interval '5 minutes');
insert into homya_privado.recorte_tarefas values ('11111111-1111-4111-8111-111111111111','cccccccc-cccc-4ccc-8ccc-cccccccccccc','t1','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1);
insert into homya_privado.operacoes_tarefas(titular_id,operacao_id,sessao_id,tipo,fingerprint,resultado,tarefa_id,revisao)
values ('11111111-1111-4111-8111-111111111111','dddddddd-dddd-4ddd-8ddd-dddddddddddd','33333333-3333-4333-8333-333333333333','concluir',decode(repeat('ab',32),'hex'),'confirmado','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1);
insert into public.historico_tarefas(titular_id,tarefa_id,revisao,tipo,operacao_id)
values ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1,'concluir','dddddddd-dddd-4ddd-8ddd-dddddddddddd');

select is((select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where ((n.nspname='public' and c.relname in ('tarefas','compromissos','historico_tarefas')) or
 (n.nspname='homya_privado' and c.relname in ('recortes','recorte_tarefas','operacoes_tarefas'))) and c.relrowsecurity),6,'RLS em seis tabelas');
select throws_ok($$insert into public.tarefas(titular_id,titulo,dia_planejado) values ('11111111-1111-4111-8111-111111111111','  ','2026-12-01')$$,'23514',null,'titulo vazio');
select throws_ok($$insert into public.tarefas(titular_id,titulo,dia_planejado,hora) values ('11111111-1111-4111-8111-111111111111','A','2026-12-01','24:00')$$,'23514',null,'hora 24 rejeitada');
select throws_ok($$update public.tarefas set revisao=-1 where titulo='A'$$,'23514',null,'revisao negativa');
select throws_ok($$update public.compromissos set fim='09:00' where titulo='A'$$,'23514',null,'intervalo invertido');
select throws_ok($$insert into homya_privado.recorte_tarefas values ('11111111-1111-4111-8111-111111111111','cccccccc-cccc-4ccc-8ccc-cccccccccccc','t2','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',0)$$,'23503',null,'recorte nao vincula tarefa alheia');
select throws_ok($$insert into homya_privado.recorte_tarefas values ('11111111-1111-4111-8111-111111111111','cccccccc-cccc-4ccc-8ccc-cccccccccccc','t2','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1)$$,'23505',null,'mesma tarefa nao ganha duas refs no recorte');
select throws_ok($$insert into homya_privado.operacoes_tarefas select * from homya_privado.operacoes_tarefas$$,'23505',null,'UUID de replay unico por titular');
select throws_ok($$update homya_privado.operacoes_tarefas set fingerprint=decode('ab','hex')$$,'23514',null,'fingerprint com tamanho fixo');
select throws_ok($$insert into public.historico_tarefas(titular_id,tarefa_id,revisao,tipo,operacao_id) values ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',2,'reabrir','eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee')$$,'23503',null,'historico exige recibo correspondente');
select throws_ok($$delete from public.tarefas where titulo='A'$$,'23503',null,'nao apagar tarefa com historico e referencias');

set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false}',true);
select set_config('homya.teste.rls_1',(select count(*)::text from public.tarefas),true);
reset role;
select is(current_setting('homya.teste.rls_1')::int,1,'A le apenas propria tarefa');
set local role homya_h2_executor;
select set_config('homya.teste.rls_2',(select count(*)::text from public.compromissos),true);
reset role;
select is(current_setting('homya.teste.rls_2')::int,1,'A le apenas proprio compromisso');
set local role homya_h2_executor;
select set_config('homya.teste.rls_3',(select count(*)::text from public.historico_tarefas),true);
reset role;
select is(current_setting('homya.teste.rls_3')::int,1,'A le proprio historico');
set local role homya_h2_executor;
select set_config('homya.teste.rls_4',(select count(*)::text from public.tarefas where titulo='B'),true);
reset role;
select is(current_setting('homya.teste.rls_4')::int,0,'ID de outro titular nao amplia leitura');
set local role homya_h2_executor;
reset role;
set local role authenticated;
select throws_ok($$insert into public.tarefas(titular_id,titulo,dia_planejado) values ('11111111-1111-4111-8111-111111111111','X','2026-12-01')$$,'42501',null,'cliente sem INSERT');
select throws_ok($$update public.tarefas set estado='aberta' where titulo='A'$$,'42501',null,'cliente sem UPDATE');
select throws_ok($$delete from public.tarefas where titulo='A'$$,'42501',null,'cliente sem DELETE');
select throws_ok($$select * from homya_privado.operacoes_tarefas$$,'42501',null,'recibos privados');
select throws_ok($$select * from homya_privado.recortes$$,'42501',null,'recortes privados');
reset role;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false}',true);
select set_config('homya.teste.rls_5',(select count(*)::text from public.tarefas where titulo='A'),true);
reset role;
select is(current_setting('homya.teste.rls_5')::int,0,'B nao le tarefa A');
set local role homya_h2_executor;
select set_config('homya.teste.rls_6',(select count(*)::text from public.historico_tarefas),true);
reset role;
select is(current_setting('homya.teste.rls_6')::int,0,'B nao le historico A');
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":true}',true);
select set_config('homya.teste.rls_7',(select count(*)::text from public.tarefas),true);
reset role;
select is(current_setting('homya.teste.rls_7')::int,0,'sessao anonima autenticada nao le');
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false}',true);
select set_config('homya.teste.rls_8',(select count(*)::text from public.tarefas),true);
reset role;
select is(current_setting('homya.teste.rls_8')::int,0,'sem identidade nao le');
set local role homya_h2_executor;
reset role;
set local role anon;
select throws_ok($$select * from public.tarefas$$,'42501',null,'anon sem acesso');
reset role;
set local role service_role;
select throws_ok($$select * from homya_privado.recortes$$,'42501',null,'service_role sem grant privado');
reset role;
select * from finish();
rollback;
