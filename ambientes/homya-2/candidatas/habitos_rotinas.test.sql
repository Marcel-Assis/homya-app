begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','habito-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','habito-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
do $$ begin
  if has_function_privilege('authenticated','homya_privado.registrar_habito_h2(uuid,uuid,date,bigint,numeric)','EXECUTE')
    or has_function_privilege('authenticated','homya_privado.alterar_rotina_h2(uuid,uuid,bigint,text,text,uuid,uuid)','EXECUTE')
    or has_any_column_privilege('homya_h2_executor','homya_privado.registros_habitos','UPDATE')
    or has_table_privilege('homya_h2_executor','homya_privado.atividades_rotinas','DELETE')
    then raise exception 'Grants'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date;
  h uuid; med uuid; rot uuid; serie uuid; sucessora uuid; atividade uuid;
  op uuid:=gen_random_uuid(); reg uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); s uuid:=gen_random_uuid();
  r jsonb;
begin
  r:=homya_privado.criar_habito_h2(op,'Beber água','contador',8,'copos',null,0,d,'UTC');
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '0' then raise exception 'Criação %',r; end if;
  if homya_privado.criar_habito_h2(op,'Beber água','contador',8.00,'copos',null,0.00,d,'UTC') is distinct from r then raise exception 'Replay decimal'; end if;
  select habito_id into h from homya_privado.operacoes_habitos where operacao_id=op;
  r:=homya_privado.registrar_habito_h2(reg,h,d,0,2);
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '1' then raise exception 'Registro %',r; end if;
  if homya_privado.registrar_habito_h2(reg,h,d,0,2.00) is distinct from r then raise exception 'Replay registro'; end if;
  if homya_privado.registrar_habito_h2(reg,h,d,0,3)->>'estado' is distinct from 'recusado' then raise exception 'UUID divergente'; end if;
  if homya_privado.registrar_habito_h2(gen_random_uuid(),h,d,0,3)->>'estado' is distinct from 'conflito' then raise exception 'Revisão'; end if;
  if homya_privado.registrar_habito_h2(gen_random_uuid(),h,d,1,3)->>'revisao' is distinct from '2' then raise exception 'Retificação'; end if;
  if homya_privado.registrar_habito_h2(gen_random_uuid(),h,d,2,null)->>'revisao' is distinct from '3' then raise exception 'Retirada'; end if;
  if not exists(select 1 from homya_privado.consultar_registros_habito_h2(h,d,d) x where x.revisao=3 and x.valor is null)
    or (select count(*) from homya_privado.registros_habitos where habito_id=h)<>3 then raise exception 'Histórico'; end if;
  if homya_privado.registrar_habito_h2(gen_random_uuid(),h,d,3,0)->>'revisao' is distinct from '4' then raise exception 'Zero explícito'; end if;
  if homya_privado.registrar_habito_h2(gen_random_uuid(),h,d+1,0,1)->>'estado' is distinct from 'recusado' then raise exception 'Data futura'; end if;
  if homya_privado.alterar_habito_h2(gen_random_uuid(),h,0,'pausar')->>'revisao' is distinct from '1'
    or homya_privado.registrar_habito_h2(gen_random_uuid(),h,d,4,1)->>'estado' is distinct from 'recusado'
    or homya_privado.alterar_habito_h2(gen_random_uuid(),h,1,'retomar')->>'revisao' is distinct from '2' then raise exception 'Pausa'; end if;
  if homya_privado.criar_habito_h2(c,'Medição','medida',-2,'unidades',null,0,d,'UTC')->>'estado' is distinct from 'confirmado' then raise exception 'Medida'; end if;
  select habito_id into med from homya_privado.operacoes_habitos where operacao_id=c;
  if homya_privado.registrar_habito_h2(gen_random_uuid(),med,d,0,-1.25)->>'estado' is distinct from 'confirmado' then raise exception 'Medida negativa'; end if;
  begin
    perform homya_privado.criar_habito_h2(gen_random_uuid(),'Inválido','frequencia',1,null,null,null,d,'UTC');
    raise exception 'Período inválido aceito';
  exception when invalid_parameter_value then null; end;

  op:=gen_random_uuid();
  if homya_privado.alterar_rotina_h2(op,null,null,'criar','Manhã')->>'estado' is distinct from 'confirmado' then raise exception 'Criar rotina'; end if;
  select rotina_id into rot from homya_privado.operacoes_rotinas where operacao_id=op;
  if homya_privado.criar_serie_h2(s,'Caminhar',d,null,null,'UTC','dias',1,null,null)->>'estado' is distinct from 'confirmado' then raise exception 'Série'; end if;
  select serie_id into serie from homya_privado.operacoes_series where operacao_id=s;
  op:=gen_random_uuid();
  r:=homya_privado.alterar_rotina_h2(op,rot,0,'vincular',serie=>serie);
  if r->>'revisao' is distinct from '1' or homya_privado.alterar_rotina_h2(op,rot,0,'vincular',serie=>serie) is distinct from r then raise exception 'Vínculo ou replay'; end if;
  select atividade_id into atividade from homya_privado.operacoes_rotinas where operacao_id=op;
  op:=gen_random_uuid();
  if homya_privado.substituir_serie_h2(op,serie,0,d+1,'Caminhar mais',d+1,null,null,'UTC','dias',1,null,null)->>'estado' is distinct from 'confirmado' then raise exception 'Sucessora'; end if;
  select serie_id into sucessora from homya_privado.operacoes_series where operacao_id=op;
  if homya_privado.alterar_rotina_h2(gen_random_uuid(),rot,1,'vincular',serie=>sucessora)->>'estado' is distinct from 'recusado' then raise exception 'Linhagem duplicada'; end if;
  if (select count(*) from homya_privado.projetar_rotina_h2(rot,d,d+2,'UTC'))<>3 then raise exception 'Projeção da linhagem'; end if;
  if homya_privado.alterar_rotina_h2(gen_random_uuid(),rot,1,'retirar',atividade=>atividade)->>'revisao' is distinct from '2'
    or (select count(*) from homya_privado.projetar_rotina_h2(rot,d,d+2,'UTC'))<>0 then raise exception 'Retirada'; end if;
  if homya_privado.alterar_rotina_h2(gen_random_uuid(),rot,2,'restaurar',atividade=>atividade)->>'revisao' is distinct from '3'
    or (select count(*) from homya_privado.projetar_rotina_h2(rot,d,d+2,'UTC'))<>3 then raise exception 'Restaurar'; end if;
  perform set_config('h2.teste.habito',h::text,true);
  perform set_config('h2.teste.rotina',rot::text,true);
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
  if (select count(*) from homya_privado.habitos)<>0 or (select count(*) from homya_privado.registros_habitos)<>0
    or (select count(*) from homya_privado.rotinas)<>0 or (select count(*) from homya_privado.atividades_rotinas)<>0 then raise exception 'Vazamento'; end if;
  if homya_privado.alterar_habito_h2(gen_random_uuid(),current_setting('h2.teste.habito')::uuid,2,'arquivar')->>'estado' is distinct from 'recusado'
    or homya_privado.alterar_rotina_h2(gen_random_uuid(),current_setting('h2.teste.rotina')::uuid,3,'arquivar')->>'estado' is distinct from 'recusado' then raise exception 'Escrita cruzada'; end if;
  begin
    perform homya_privado.projetar_rotina_h2(current_setting('h2.teste.rotina')::uuid,current_date,current_date,'UTC');
    raise exception 'Projeção cruzada';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
