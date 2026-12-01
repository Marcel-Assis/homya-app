begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(15);
insert into auth.users(id,aud,role,email,is_anonymous) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','exec-a@example.invalid',false),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','exec-b@example.invalid',false);
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
create temporary table pedidos(nome text primary key, pedido jsonb not null);
insert into pedidos values
 ('criar','{"versao":1,"tipo":"criar","operacaoId":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","titulo":"Ler","dia":"2026-12-01","hora":null}'),
 ('concluir','{"versao":1,"tipo":"concluir","operacaoId":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","ref":"t1","revisao":0}'),
 ('conflito','{"versao":1,"tipo":"concluir","operacaoId":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","ref":"t1","revisao":0}'),
 ('reabrir','{"versao":1,"tipo":"reabrir","operacaoId":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","ref":"t1","revisao":1}');
select is(homya_privado.executar_primeira_fatia((select pedido from pedidos where nome='criar'))->>'estado','confirmado','cria com recibo');
select is(homya_privado.executar_primeira_fatia((select pedido from pedidos where nome='criar'))->>'revisao','0','replay retorna revisão original');
select is((select count(*)::int from public.tarefas),1,'replay não duplica');
select is(homya_privado.executar_primeira_fatia((select pedido||'{"titulo":"Outro"}'::jsonb from pedidos where nome='criar'))->>'estado','recusado','UUID reutilizado com conteúdo diferente');
insert into homya_privado.recortes(id,titular_id,sessao_id,expira_em) values
 ('55555555-5555-4555-8555-555555555555','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',now()+interval '5 minutes');
insert into homya_privado.recorte_tarefas select titular_id,'55555555-5555-4555-8555-555555555555','t1',id,revisao from public.tarefas;
select is(homya_privado.executar_primeira_fatia((select pedido from pedidos where nome='concluir'),'55555555-5555-4555-8555-555555555555')->>'estado','confirmado','conclui');
select is(homya_privado.executar_primeira_fatia((select pedido from pedidos where nome='conflito'),'55555555-5555-4555-8555-555555555555')->>'estado','conflito','revisão obsoleta');
select is((select count(*)::int from public.historico_tarefas),1,'histórico único');
delete from homya_privado.recortes;
select is(homya_privado.executar_primeira_fatia((select pedido from pedidos where nome='concluir'),'55555555-5555-4555-8555-555555555555')->>'estado','confirmado','replay após recorte removido');
select is((select count(*)::int from public.historico_tarefas),1,'replay não duplica histórico');
insert into homya_privado.recortes(id,titular_id,sessao_id,expira_em) values
 ('66666666-6666-4666-8666-666666666666','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',now()+interval '5 minutes');
insert into homya_privado.recorte_tarefas select titular_id,'66666666-6666-4666-8666-666666666666','t1',id,revisao from public.tarefas;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
select is(homya_privado.executar_primeira_fatia((select pedido from pedidos where nome='reabrir'),'66666666-6666-4666-8666-666666666666')->>'estado','recusado','recorte de outro titular');
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
select is(homya_privado.executar_primeira_fatia((select pedido from pedidos where nome='reabrir'),'66666666-6666-4666-8666-666666666666')->>'revisao','2','reabertura não apaga histórico');
select is((select count(*)::int from public.historico_tarefas),2,'dois eventos');
select is((select estado from public.tarefas),'aberta','estado após reabrir');
delete from auth.sessions where id='33333333-3333-4333-8333-333333333333';
select throws_ok($$select homya_privado.executar_primeira_fatia('{}'::jsonb)$$,'42501','Sessão inválida','sessão revogada não executa nem replay');
set local role authenticated;
select throws_ok($$select homya_privado.executar_primeira_fatia('{}'::jsonb)$$,'42501',null,'cliente não acessa executor privado');
reset role;
select * from finish();
rollback;
