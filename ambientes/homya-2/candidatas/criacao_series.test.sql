begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','criar-serie-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','criar-serie-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
do $$ begin
  if has_function_privilege('authenticated','homya_privado.criar_serie_h2(uuid,text,date,date,time without time zone,text,text,int,int,int)','EXECUTE')
    or has_function_privilege('anon','homya_privado.criar_serie_h2(uuid,text,date,date,time without time zone,text,text,int,int,int)','EXECUTE')
    or has_any_column_privilege('authenticated','homya_privado.series_tarefas','INSERT')
    or has_any_column_privilege('homya_h2_executor','homya_privado.series_tarefas','UPDATE')
    or has_table_privilege('homya_h2_executor','homya_privado.operacoes_series','UPDATE')
    or has_table_privilege('homya_h2_executor','homya_privado.operacoes_series','DELETE') then
    raise exception 'Grants indevidos'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare op uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'; r jsonb; alvo uuid; d date:=(statement_timestamp() at time zone 'UTC')::date+1;
begin
  r:=homya_privado.criar_serie_h2(op,'Estudar',d,d+6,'09:00','UTC','dias',2,null,null);
  if r is distinct from jsonb_build_object('versao',1,'operacaoId',op,'estado','confirmado','revisao',0) then raise exception 'Criação'; end if;
  if homya_privado.criar_serie_h2(op,'Estudar',d,d+6,'09:00','UTC','dias',2,null,null) is distinct from r then raise exception 'Replay'; end if;
  if homya_privado.criar_serie_h2(op,'Outro título',d,d+6,'09:00','UTC','dias',2,null,null)->>'estado' is distinct from 'recusado' then raise exception 'UUID divergente'; end if;
  if (select count(*) from homya_privado.series_tarefas)<>1 or (select count(*) from homya_privado.operacoes_series)<>1 then raise exception 'Duplicação'; end if;
  select serie_id into alvo from homya_privado.operacoes_series where operacao_id=op;
  if (select count(*) from homya_privado.projetar_serie_h2(alvo,d,d+6))<>4 then raise exception 'Projeção'; end if;
  if homya_privado.criar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2','Passado',d-2,null,null,'UTC','dias',1,null,null)->>'estado' is distinct from 'recusado' then raise exception 'Retroativo'; end if;
  begin
    perform homya_privado.criar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3','Inválida',d,null,null,'UTC','semanal',null,0,null);
    raise exception 'Máscara inválida aceita';
  exception when invalid_parameter_value then null; end;
  begin
    perform homya_privado.criar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4','Inválida',d,null,null,'Fake/Zone','dias',1,null,null);
    raise exception 'Fuso inválido aceito';
  exception when invalid_parameter_value then null; end;
  begin
    insert into homya_privado.series_tarefas(titular_id,titulo,primeira,fuso,regra,intervalo)
      values('22222222-2222-4222-8222-222222222222','Outro',d,'UTC','dias',1);
    raise exception 'Inserção cruzada';
  exception when insufficient_privilege then null; end;
  if (select count(*) from homya_privado.operacoes_series)<>2 then raise exception 'Recibo inválido'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
  if (select count(*) from homya_privado.series_tarefas)<>0 or (select count(*) from homya_privado.operacoes_series)<>0 then raise exception 'Vazamento'; end if;
end $$;
reset role;
delete from auth.sessions where user_id='11111111-1111-4111-8111-111111111111';
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$ declare d date:=(statement_timestamp() at time zone 'UTC')::date+1; begin
  begin
    perform homya_privado.criar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1','Estudar',d,d+6,'09:00','UTC','dias',2,null,null);
    raise exception 'Replay após revogação';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
