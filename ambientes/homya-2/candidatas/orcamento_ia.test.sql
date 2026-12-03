begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','ia-a@example.invalid',false,'{"homya_h2":true,"homya_h2_ia":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','ia-b@example.invalid',false,'{"homya_h2":true,"homya_h2_ia":true}','{}'),
 ('77777777-7777-4777-8777-777777777777','authenticated','authenticated','ia-c@example.invalid',false,'{"homya_h2":true}','{"homya_h2_ia":true}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now()),
 ('88888888-8888-4888-8888-888888888888','77777777-7777-4777-8777-777777777777',now(),now());
do $$ begin
 if has_table_privilege('service_role','homya_privado.ia_reservas_h2','SELECT')
 or has_function_privilege('authenticated','public.h2_ia_reservar(uuid,uuid,uuid,bigint,bigint)','EXECUTE')
 or has_function_privilege('anon','public.h2_ia_consumo(uuid,uuid,bigint,bigint)','EXECUTE')
 or has_function_privilege('homya_h2_executor','public.h2_ia_reconciliar(uuid,uuid,int,int,text,boolean)','EXECUTE')
 then raise exception 'Grants indevidos'; end if;
end $$;
set local role service_role;
do $$
declare u uuid:='11111111-1111-4111-8111-111111111111'; s uuid:='33333333-3333-4333-8333-333333333333';
 b uuid:='22222222-2222-4222-8222-222222222222'; bs uuid:='44444444-4444-4444-8444-444444444444';
 q uuid:=gen_random_uuid(); r jsonb; rid uuid; rid2 uuid;
begin
 r:=public.h2_ia_reservar(u,s,q,120000,120000);rid:=(r->>'reserva')::uuid;
 if r->>'estado' is distinct from 'reservada' or rid is null then raise exception 'Reserva %',r; end if;
 if public.h2_ia_reservar(u,s,q,120000,120000)->>'estado' is distinct from 'duplicada' then raise exception 'Replay'; end if;
 if public.h2_ia_reservar(u,s,gen_random_uuid(),120000,60000)->>'estado' is distinct from 'limite' then raise exception 'Teto pessoa'; end if;
 r:=public.h2_ia_reservar(b,bs,gen_random_uuid(),120000,120000);rid2:=(r->>'reserva')::uuid;
 if rid2 is null or public.h2_ia_reservar(u,s,gen_random_uuid(),120000,120000)->>'estado' is distinct from 'limite' then raise exception 'Teto global'; end if;
 if public.h2_ia_reconciliar(rid,b,100,100,'ok',true) then raise exception 'Titular incorreto'; end if;
 if not public.h2_ia_reconciliar(rid,u,100,100,'ok',true) then raise exception 'Reconciliação'; end if;
 if public.h2_ia_reconciliar(rid,u,0,0,'falha',false) then raise exception 'Reconciliação duplicada'; end if;
 if not public.h2_ia_reconciliar(rid2,b,0,0,'falha',false) then raise exception 'Falha sem recibo'; end if;
 r:=public.h2_ia_consumo(u,s,120000,120000);
 if r->>'usadoMicro' is distinct from '900' or r->>'saldoMicro' is distinct from '59100' or r->>'chamadas' is distinct from '1' then raise exception 'Consumo %',r; end if;
 r:=public.h2_ia_consumo(b,bs,120000,120000);
 if r->>'usadoMicro' is distinct from '60000' or r->>'pendentes' is distinct from '1' then raise exception 'Isolamento/reserva sem recibo %',r; end if;
 begin
  perform public.h2_ia_reservar('77777777-7777-4777-8777-777777777777','88888888-8888-4888-8888-888888888888',gen_random_uuid(),120000,120000);
  raise exception 'Metadata do usuário concedeu acesso';
 exception when insufficient_privilege then null; end;
 begin
  perform public.h2_ia_consumo(u,bs,120000,120000);
  raise exception 'Sessão cruzada';
 exception when insufficient_privilege then null; end;
 begin
  perform public.h2_ia_reservar(u,s,gen_random_uuid(),5000001,5000001);
  raise exception 'Teto acima de 5 USD';
 exception when invalid_parameter_value then null; end;
end $$;
reset role;
delete from auth.sessions where id='33333333-3333-4333-8333-333333333333';
set local role service_role;
do $$ begin
 begin
  perform public.h2_ia_consumo('11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',120000,120000);
  raise exception 'Sessão revogada';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
