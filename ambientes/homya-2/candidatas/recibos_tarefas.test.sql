-- Executado com ON_ERROR_STOP no banco descartável, após upgrade local.
begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','recibos-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','recibos-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
do $$
begin
  if has_function_privilege('anon','public.h2_recibos_tarefas(jsonb)','EXECUTE')
    or has_function_privilege('service_role','public.h2_recibos_tarefas(jsonb)','EXECUTE')
    or has_table_privilege('authenticated','homya_privado.operacoes_tarefas','SELECT')
    or has_schema_privilege('homya_h2_executor','homya_privado','CREATE') then raise exception 'Grants indevidos'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare r jsonb; r2 jsonb; c jsonb; consulta jsonb:='{"versao":1,"limite":1,"cursor":null}';
begin
  r:=public.h2_recibos_tarefas(consulta);
  if r is distinct from '{"versao":1,"estado":"completo","recibos":[]}'::jsonb then raise exception 'Vazio incorreto'; end if;
  if public.h2_executar_primeira_fatia('{"versao":1,"tipo":"criar","operacaoId":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","titulo":"Privado A","dia":"2026-12-01","hora":null}')->>'estado' is distinct from 'confirmado' then raise exception 'Fixture A1'; end if;
  if public.h2_executar_primeira_fatia('{"versao":1,"tipo":"criar","operacaoId":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","titulo":"Privado B","dia":"2026-12-01","hora":null}')->>'estado' is distinct from 'confirmado' then raise exception 'Fixture A2'; end if;
  r:=public.h2_recibos_tarefas(consulta);
  if r->>'estado' is distinct from 'mais' or jsonb_array_length(r->'recibos')<>1 or r->'recibos'->0->>'operacaoId' is distinct from 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' then raise exception 'Página ou desempate incorreto'; end if;
  if (r->'recibos'->0)-array['operacaoId','tipo','estado','criadoEm','revisao'] <> '{}'::jsonb then raise exception 'Campos internos expostos'; end if;
  c:=jsonb_build_object('criadoEm',r->'recibos'->0->>'criadoEm','operacaoId',r->'recibos'->0->>'operacaoId');
  r2:=public.h2_recibos_tarefas(jsonb_build_object('versao',1,'limite',1,'cursor',c));
  if r2->>'estado' is distinct from 'completo' or jsonb_array_length(r2->'recibos')<>1 or r2->'recibos'->0->>'operacaoId' is distinct from 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' then raise exception 'Cursor incorreto'; end if;
  begin
    perform public.h2_recibos_tarefas('{"versao":1,"limite":51,"cursor":null}'); raise exception 'Limite aceito';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.h2_recibos_tarefas('{"versao":1,"limite":1,"cursor":null,"titular":"outro"}'); raise exception 'Campo extra aceito';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.h2_recibos_tarefas('{"versao":1,"limite":1,"cursor":{"criadoEm":"2026-02-30T12:00:00.000000Z","operacaoId":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"}}'); raise exception 'Data inválida aceita';
  exception when invalid_parameter_value then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$
begin
  if public.h2_recibos_tarefas('{"versao":1,"limite":50,"cursor":null}') is distinct from '{"versao":1,"estado":"completo","recibos":[]}'::jsonb then raise exception 'Vazamento entre titulares'; end if;
end $$;
reset role;
update auth.users set raw_app_meta_data='{}' where id='22222222-2222-4222-8222-222222222222';
set local role authenticated;
do $$
begin
  begin
    perform public.h2_recibos_tarefas('{"versao":1,"limite":50,"cursor":null}'); raise exception 'Flag revogada aceita';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
delete from auth.sessions where id='33333333-3333-4333-8333-333333333333';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
begin
  begin
    perform public.h2_recibos_tarefas('{"versao":1,"limite":50,"cursor":null}'); raise exception 'Sessão revogada aceita';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
