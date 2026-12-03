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


-- Versões: a predecessora permanece imutável e o recibo é atômico.
begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','versao-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','versao-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
do $$ begin
  if has_function_privilege('authenticated','homya_privado.substituir_serie_h2(uuid,uuid,bigint,date,text,date,date,time without time zone,text,text,int,int,int)','EXECUTE')
     or has_any_column_privilege('authenticated','homya_privado.substituicoes_series','INSERT')
     or has_any_column_privilege('homya_h2_executor','homya_privado.substituicoes_series','UPDATE')
     or has_table_privilege('homya_h2_executor','homya_privado.substituicoes_series','DELETE') then raise exception 'Grants indevidos'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date;
  criar uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'; editar uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
  concluir uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
  antigo uuid; novo uuid; r jsonb;
begin
  perform homya_privado.criar_serie_h2(criar,'Original',d,null,null,'UTC','dias',1,null,null);
  select serie_id into antigo from homya_privado.operacoes_series where operacao_id=criar;
  if homya_privado.executar_ocorrencia_h2(concluir,antigo,d,0,'concluir')->>'estado' is distinct from 'confirmado' then raise exception 'Histórico inicial'; end if;
  r:=homya_privado.substituir_serie_h2(editar,antigo,0,d+2,'Nova',d+3,null,null,'UTC','dias',2,null,null);
  if r->>'estado' is distinct from 'confirmado' then raise exception 'Substituição %',r; end if;
  select sucessora_id into novo from homya_privado.substituicoes_series where predecessora_id=antigo;
  if novo is null or novo=antigo then raise exception 'Identidade'; end if;
  if homya_privado.substituir_serie_h2(editar,antigo,0,d+2,'Nova',d+3,null,null,'UTC','dias',2,null,null) is distinct from r then raise exception 'Replay'; end if;
  if homya_privado.substituir_serie_h2(editar,antigo,0,d+2,'Divergente',d+3,null,null,'UTC','dias',2,null,null)->>'estado' is distinct from 'recusado' then raise exception 'UUID divergente'; end if;
  if homya_privado.substituir_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',antigo,0,d+3,'Outra',d+3,null,null,'UTC','dias',1,null,null)->>'estado' is distinct from 'conflito' then raise exception 'Duplo corte'; end if;
  if not exists(select 1 from homya_privado.series_tarefas where id=antigo and titulo='Original' and ate is null and revisao=0)
    or (select count(*) from homya_privado.series_tarefas)<>2 then raise exception 'Regra histórica alterada'; end if;
  if (select count(*) from homya_privado.projetar_serie_h2(antigo,d,d+6))<>2
    or (select count(*) from homya_privado.projetar_serie_h2(novo,d,d+6))<>2 then raise exception 'Vigência da projeção'; end if;
  if not exists(select 1 from homya_privado.projetar_serie_h2(antigo,d,d+6) where origem=d and estado='concluida') then raise exception 'Histórico ocultado'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5',antigo,d+2,0,'concluir')->>'estado' is distinct from 'recusado' then raise exception 'Origem encerrada aceita'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6',antigo,d+1,0,'reagendar',d+2)->>'estado' is distinct from 'recusado' then raise exception 'Destino encerrado aceito'; end if;
  if homya_privado.desfazer_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa7',antigo,d,1,concluir)->>'estado' is distinct from 'confirmado' then raise exception 'Desfazer histórico anterior'; end if;
  if homya_privado.substituir_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa8',novo,0,d+4,'Fuso',d+4,null,null,'America/Sao_Paulo','dias',1,null,null)->>'estado' is distinct from 'recusado' then raise exception 'Troca de fuso'; end if;
  perform homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9',novo,d+5,0,'concluir');
  if homya_privado.substituir_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10',novo,0,d+4,'Bloqueada',d+4,null,null,'UTC','dias',1,null,null)->>'estado' is distinct from 'recusado' then raise exception 'Exceção futura perdida'; end if;
  if (select count(*) from homya_privado.series_tarefas)<>2 or (select count(*) from homya_privado.substituicoes_series)<>1 then raise exception 'Série órfã ou duplicada'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
  if (select count(*) from homya_privado.substituicoes_series)<>0 then raise exception 'Vazamento de versões'; end if;
end $$;
reset role;
rollback;
