begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(9);
insert into auth.users(id,aud,role,email,is_anonymous) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','query-a@example.invalid',false),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','query-b@example.invalid',false);
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now());
insert into public.tarefas(titular_id,titulo,dia_planejado,hora) values
 ('11111111-1111-4111-8111-111111111111','A','2026-12-01','09:00'),
 ('22222222-2222-4222-8222-222222222222','B','2026-12-01','08:00'),
 ('11111111-1111-4111-8111-111111111111','Fora','2027-01-01',null);
insert into public.compromissos(titular_id,titulo,dia,hora,fim,fuso) values
 ('11111111-1111-4111-8111-111111111111','C','2026-12-01','11:00','12:00','UTC');
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
create temporary table leituras as select homya_privado.consultar_primeira_fatia('{"versao":1,"tipo":"consultar","inicio":"2026-12-01","fim":"2026-12-31","fuso":"UTC"}'::jsonb) as r;
select is((select r->'resposta'->>'estado' from leituras),'completo','consulta completa');
select is((select jsonb_array_length(r->'resposta'->'itens') from leituras),2,'somente próprios e no período');
select is((select r->'resposta'->'itens'->0 from leituras),'{"tipo":"tarefa","ref":"t1","titulo":"A","dia":"2026-12-01","hora":"09:00","revisao":0,"estado":"aberta"}'::jsonb,'projeção ordenada sem ID interno');
select is((select r->'resposta'->'itens'->1->>'fim' from leituras),'12:00','compromisso e fim civil');
select is((select count(*)::int from homya_privado.recorte_tarefas),1,'somente tarefa ganha ref editável');
select is(homya_privado.consultar_primeira_fatia('{"versao":1,"tipo":"consultar","inicio":"2026-11-01","fim":"2026-11-30","fuso":"UTC"}')->'resposta'->'itens','[]'::jsonb,'vazio confirmado');
insert into public.tarefas(titular_id,titulo,dia_planejado) select '11111111-1111-4111-8111-111111111111','Extra','2026-12-02' from generate_series(1,201);
select is(homya_privado.consultar_primeira_fatia('{"versao":1,"tipo":"consultar","inicio":"2026-12-01","fim":"2026-12-31","fuso":"UTC"}')->'resposta'->>'estado','limite','limite não equivale a completo');
select throws_ok($$select homya_privado.consultar_primeira_fatia('{"versao":1,"tipo":"consultar","inicio":"2026-12-01","fim":"2026-12-31","fuso":"America/Sao_Paulo"}')$$,'22023','Conversão de fuso não disponível','não converter compromisso silenciosamente');
set local role authenticated;
select throws_ok($$select homya_privado.consultar_primeira_fatia('{}')$$,'42501',null,'consulta privada inacessível ao cliente');
reset role;
select * from finish();
rollback;
