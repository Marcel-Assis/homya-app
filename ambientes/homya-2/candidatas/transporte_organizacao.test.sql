begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','transporte-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','transporte-b@example.invalid',false,'{"homya_h2":true}','{}'),
 ('77777777-7777-4777-8777-777777777777','authenticated','authenticated','transporte-c@example.invalid',false,'{}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('55555555-5555-4555-8555-555555555555','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now()),
 ('88888888-8888-4888-8888-888888888888','77777777-7777-4777-8777-777777777777',now(),now());
do $$ begin
  if has_function_privilege('anon','public.h2_consultar_organizacao(date,date,text)','EXECUTE')
    or has_function_privilege('authenticated','homya_privado.confirmar_serie_h2(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int)','EXECUTE')
    or has_table_privilege('authenticated','homya_privado.recorte_series','SELECT')
    or has_table_privilege('authenticated','homya_privado.confirmacoes_series','INSERT')
    or has_schema_privilege('homya_h2_executor','homya_privado','CREATE')
    then raise exception 'Grants'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date; rec uuid; orec uuid; r jsonb;
  op uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'; ed uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
  oc uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
begin
  r:=public.h2_confirmar_serie(op,null,null,null,null,'Série',d,null,time '09:00','UTC','dias',1,null,null,20,'normal',10);
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '0' then raise exception 'Criação %',r; end if;
  if public.h2_confirmar_serie(op,null,null,null,null,'Série',d,null,time '09:00','UTC','dias',1,null,null,20,'normal',10) is distinct from r then raise exception 'Replay'; end if;
  if public.h2_confirmar_serie(op,null,null,null,null,'Série',d,null,time '09:00','UTC','dias',1,null,null,25,'normal',10)->>'estado' is distinct from 'recusado' then raise exception 'Colisão'; end if;
  r:=public.h2_consultar_series(d,d+3,'UTC');
  rec:=(r->>'recorte')::uuid;
  if rec is null or jsonb_array_length(r->'resposta'->'itens')<>1 or r->'resposta'->'itens'->0->>'ref' is distinct from 's1'
    or r->'resposta'->'itens'->0 ? 'id' then raise exception 'Recorte %',r; end if;
  if public.h2_confirmar_serie(ed,rec,'s1',0,d+1,'Nova',d+1,null,time '09:00','UTC','dias',1,null,null,30,'alta',5)->>'estado' is distinct from 'confirmado' then raise exception 'Edição'; end if;
  if public.h2_recibo_serie(ed)->>'estado' is distinct from 'confirmado' then raise exception 'Recibo'; end if;
  r:=public.h2_consultar_organizacao(d,d+1,'UTC');
  if jsonb_array_length(r->'itens')<>2 or r->'itens'->0->>'duracaoMin' is distinct from '20' or r->'itens'->1->>'duracaoMin' is distinct from '30' then raise exception 'Histórico %',r; end if;
  r:=public.h2_consultar_ocorrencias(d,d+1,'UTC');
  orec:=(r->>'recorte')::uuid;
  if public.h2_executar_ocorrencia(oc)->>'estado' is distinct from 'recusado'
    or public.h2_aprovar_ocorrencia(oc,orec,'o1',0,'concluir',null) is distinct from 'aprovada'
    or public.h2_executar_ocorrencia(oc)->>'estado' is distinct from 'confirmado'
    or public.h2_recibo_ocorrencia(oc)->>'estado' is distinct from 'confirmado' then raise exception 'Ocorrência'; end if;
  if public.h2_encerrar_ocorrencia(oc)->>'estado' is distinct from 'confirmado' then raise exception 'Encerramento deve preservar recibo'; end if;
  oc:=gen_random_uuid();
  if public.h2_encerrar_ocorrencia(oc)->>'estado' is distinct from 'recusado' then raise exception 'Selar operação sem aprovação'; end if;
  if public.h2_aprovar_ocorrencia(oc,orec,'o2',0,'concluir',null) is distinct from 'recusado' or public.h2_executar_ocorrencia(oc)->>'estado' is distinct from 'recusado' then raise exception 'Operação selada não pode executar'; end if;
  perform set_config('h2.teste.recorte',rec::text,true);
end $$;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"55555555-5555-4555-8555-555555555555"}',true);
do $$ declare d date:=(statement_timestamp() at time zone 'UTC')::date; rec uuid:=current_setting('h2.teste.recorte')::uuid; begin
  if public.h2_confirmar_serie('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',rec,'s1',0,d+1,'Nova',d+1,null,time '09:00','UTC','dias',1,null,null,30,'alta',5)->>'estado' is distinct from 'pendente'
    or public.h2_recibo_serie('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2')->>'estado' is distinct from 'confirmado' then raise exception 'Sessão'; end if;
end $$;
reset role;
update homya_privado.recortes set criado_em=clock_timestamp()-interval '20 minutes',expira_em=clock_timestamp()-interval '10 minutes' where id=current_setting('h2.teste.recorte')::uuid;
set local role authenticated;
do $$ declare d date:=(statement_timestamp() at time zone 'UTC')::date; rec uuid:=current_setting('h2.teste.recorte')::uuid; op uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4'; r jsonb; begin
  r:=public.h2_confirmar_serie(op,rec,'s1',0,d+1,'Nova',d+1,null,time '09:00','UTC','dias',1,null,null,30,'alta',5);
  if r->>'estado' is distinct from 'recusado' or public.h2_recibo_serie(op) is distinct from r then raise exception 'Recorte expirado deve ter recibo terminal %',r; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
  if public.h2_recibo_serie('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')->>'estado' is distinct from 'pendente'
    or public.h2_recibo_ocorrencia('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3')->>'estado' is distinct from 'pendente'
    or public.h2_consultar_organizacao(current_date,current_date,'UTC')->'itens' is distinct from '[]'::jsonb then raise exception 'Isolamento'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated","is_anonymous":false,"session_id":"88888888-8888-4888-8888-888888888888"}',true);
do $$ begin
  begin
    perform public.h2_consultar_organizacao(current_date,current_date,'UTC');
    raise exception 'Flag ausente aceita';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
delete from auth.sessions where id='33333333-3333-4333-8333-333333333333';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$ begin
  begin
    perform public.h2_recibo_serie('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');
    raise exception 'Sessão revogada aceita';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
