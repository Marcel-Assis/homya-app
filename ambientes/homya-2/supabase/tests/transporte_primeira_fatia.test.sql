begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(19);
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','api-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','api-b@example.invalid',false,'{}','{"homya_h2":true}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
insert into public.tarefas(titular_id,titulo,dia_planejado) values ('22222222-2222-4222-8222-222222222222','Outro','2026-12-01');
select ok((select not rolcanlogin and not rolbypassrls and not rolsuper from pg_roles where rolname='homya_h2_executor'),'papel sem login/bypass/superuser');
select ok(not pg_has_role('authenticated','homya_h2_executor','MEMBER'),'cliente nao assume papel');
select ok(not has_schema_privilege('homya_h2_executor','homya_privado','CREATE'),'papel nao cria objetos');
select ok(not has_table_privilege('authenticated','public.tarefas','SELECT'),'sem leitura direta');
select ok(not has_function_privilege('anon','public.h2_consultar_primeira_fatia(jsonb)','EXECUTE'),'anon sem RPC');
select ok(not has_function_privilege('service_role','public.h2_executar_primeira_fatia(jsonb,uuid)','EXECUTE'),'service_role sem RPC');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
select is(public.h2_executar_primeira_fatia('{"versao":1,"tipo":"criar","operacaoId":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","titulo":"Minha","dia":"2026-12-01","hora":null}')->>'estado','confirmado','RPC cria pelo papel restrito');
create temporary table leitura_api as select public.h2_consultar_primeira_fatia('{"versao":1,"tipo":"consultar","inicio":"2026-12-01","fim":"2026-12-31","fuso":"UTC"}') r;
select is((select jsonb_array_length(r->'resposta'->'itens') from leitura_api),1,'RPC nao entrega outro titular');
select is((select r->'resposta'->'itens'->0->>'titulo' from leitura_api),'Minha','projecao autorizada');
select is(public.h2_executar_primeira_fatia('{"versao":1,"tipo":"concluir","operacaoId":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","ref":"t1","revisao":0}',(select (r->>'recorte')::uuid from leitura_api))->>'estado','confirmado','RPC conclui');
select throws_ok($$select * from public.tarefas$$,'42501',null,'cliente nao le tabela');
select throws_ok($$select * from homya_privado.recortes$$,'42501',null,'cliente nao le recorte bruto');
select throws_ok($$select homya_privado.executar_primeira_fatia('{}'::jsonb)$$,'42501',null,'executor invoker privado inacessivel');
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444","app_metadata":{"homya_h2":true}}',true);
select throws_ok($$select public.h2_consultar_primeira_fatia('{}')$$,'42501','Acesso H2 não autorizado','flag no token ou user_metadata nao autoriza');
reset role;
update auth.users set raw_app_meta_data='{}' where id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333","app_metadata":{"homya_h2":true}}',true);
select throws_ok($$select public.h2_consultar_primeira_fatia('{}')$$,'42501','Acesso H2 não autorizado','revogacao imediata mesmo com token antigo');
reset role;
update auth.users set raw_app_meta_data='{"homya_h2":true}' where id='11111111-1111-4111-8111-111111111111';
delete from auth.sessions where id='33333333-3333-4333-8333-333333333333';
set local role authenticated;
select throws_ok($$select public.h2_executar_primeira_fatia('{}')$$,'42501','Sessão inválida','sessao revogada');
reset role;
select is((select count(*)::int from public.historico_tarefas),1,'historico persistido pelo RPC');
select is((select estado from public.tarefas where titulo='Minha'),'concluida','estado persistido');
select is((select count(*)::int from public.tarefas where titulo='Outro' and estado='aberta'),1,'outro titular preservado');
select * from finish();
rollback;
