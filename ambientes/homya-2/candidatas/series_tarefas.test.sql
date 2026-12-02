-- Somente stack descartável. Nenhum cliente recebe escrita ou ID real.
begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','serie-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','serie-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
insert into homya_privado.series_tarefas(id,titular_id,titulo,primeira,ate,fuso,regra,intervalo) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Estudar','2026-12-01','2026-12-07','UTC','dias',2);
insert into homya_privado.series_tarefas(id,titular_id,titulo,primeira,ate,fuso,regra,dia_mensal) values
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111','Mensal','2028-01-31',null,'UTC','mensal',31);
insert into homya_privado.series_tarefas(id,titular_id,titulo,primeira,ate,fuso,regra,mascara_semana) values
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','22222222-2222-4222-8222-222222222222','Semanal','2026-12-02',null,'UTC','semanal',40);
insert into homya_privado.excecoes_tarefas(titular_id,serie_id,origem,dia_exibido,estado,revisao) values
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-01','2026-12-03','concluida',2),
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-05','2026-12-08','prevista',1),
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-07','2026-12-07','pulada',1);
do $$
begin
  if has_table_privilege('authenticated','homya_privado.series_tarefas','SELECT')
     or has_table_privilege('service_role','homya_privado.excecoes_tarefas','SELECT')
     or has_table_privilege('homya_h2_executor','homya_privado.series_tarefas','INSERT')
     or has_table_privilege('homya_h2_executor','homya_privado.excecoes_tarefas','UPDATE')
     or has_function_privilege('authenticated','homya_privado.projetar_serie_h2(uuid,date,date)','EXECUTE')
     or has_function_privilege('anon','homya_privado.projetar_serie_h2(uuid,date,date)','EXECUTE') then
    raise exception 'Grants indevidos';
  end if;
  begin
    insert into homya_privado.excecoes_tarefas values
      ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-02','2026-12-04','prevista',1);
    raise exception 'Origem inválida aceita';
  exception when check_violation then null; end;
  begin
    insert into homya_privado.excecoes_tarefas values
      ('22222222-2222-4222-8222-222222222222','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-03','2026-12-03','concluida',1);
    raise exception 'FK cruzada aceita';
  exception when foreign_key_violation then null; end;
  begin
    update homya_privado.series_tarefas set intervalo=3 where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    raise exception 'Regra reescrita';
  exception when check_violation then null; end;
  begin
    update homya_privado.excecoes_tarefas set estado='pulada' where origem='2026-12-01';
    raise exception 'Revisão não incrementada';
  exception when check_violation then null; end;
  begin
    insert into homya_privado.series_tarefas(titular_id,titulo,primeira,fuso,regra,intervalo) values
      ('11111111-1111-4111-8111-111111111111','Inválida','2026-12-01','Fake/Zone','dias',2);
    raise exception 'Fuso inválido aceito';
  exception when check_violation then null; end;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare r jsonb;
begin
  if (select count(*) from homya_privado.series_tarefas)<>2 then raise exception 'RLS séries'; end if;
  select jsonb_agg(to_jsonb(x) order by x.dia,x.origem) into r from homya_privado.projetar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-03','2026-12-07') x;
  if r is distinct from '[
    {"origem":"2026-12-01","dia":"2026-12-03","estado":"concluida","revisao":2,"na_janela":true},
    {"origem":"2026-12-03","dia":"2026-12-03","estado":"prevista","revisao":0,"na_janela":true},
    {"origem":"2026-12-07","dia":"2026-12-07","estado":"pulada","revisao":1,"na_janela":true},
    {"origem":"2026-12-05","dia":"2026-12-08","estado":"reagendada","revisao":1,"na_janela":false}
  ]'::jsonb then raise exception 'Projeção incorreta: %',r; end if;
  if (select count(*) from homya_privado.projetar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-08','2026-12-10'))<>1 then raise exception 'Transferência ou limite perdido'; end if;
  if (select origem from homya_privado.projetar_serie_h2('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','2028-02-01','2028-02-29')) is distinct from date '2028-02-29' then raise exception 'Mês bissexto incorreto'; end if;
  begin
    perform homya_privado.projetar_serie_h2('cccccccc-cccc-4ccc-8ccc-cccccccccccc','2026-12-01','2026-12-07');
    raise exception 'Outro titular acessível';
  exception when insufficient_privilege then null; end;
  begin
    perform homya_privado.projetar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-01','2027-01-01');
    raise exception 'Janela inválida aceita';
  exception when invalid_parameter_value then null; end;
end $$;
reset role;
update auth.users set raw_app_meta_data='{}' where id='11111111-1111-4111-8111-111111111111';
set local role homya_h2_executor;
do $$ begin
  begin
    perform homya_privado.projetar_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-01','2026-12-07');
    raise exception 'Flag revogada aceita';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

-- Prova da política de corte: datas relativas ao relógio da stack,
-- independente da data de execução, e exceções nas duas direções.
begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','corte-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','corte-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date;
begin
  insert into homya_privado.series_tarefas(id,titular_id,titulo,primeira,ate,fuso,regra,intervalo) values
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Histórico',d-3,d+10,'UTC','dias',1),
    ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111','Origem anterior',d-3,null,'UTC','dias',1),
    ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','11111111-1111-4111-8111-111111111111','Origem futura',d-3,null,'UTC','dias',1);
  insert into homya_privado.excecoes_tarefas(titular_id,serie_id,origem,dia_exibido,estado,revisao) values
    ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',d-1,d-1,'concluida',1),
    ('11111111-1111-4111-8111-111111111111','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',d-1,d+2,'prevista',1),
    ('11111111-1111-4111-8111-111111111111','cccccccc-cccc-4ccc-8ccc-cccccccccccc',d+2,d-1,'concluida',2);
  if has_function_privilege('authenticated','homya_privado.revisar_corte_serie_h2(uuid,bigint,date)','EXECUTE')
     or has_function_privilege('anon','homya_privado.revisar_corte_serie_h2(uuid,bigint,date)','EXECUTE')
     or has_function_privilege('service_role','homya_privado.revisar_corte_serie_h2(uuid,bigint,date)','EXECUTE') then raise exception 'Corte exposto'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date;
  alvo uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
begin
  if homya_privado.revisar_corte_serie_h2(alvo,0,d+1) is distinct from 'revisavel' then raise exception 'Histórico anterior bloqueou'; end if;
  if homya_privado.revisar_corte_serie_h2(alvo,1,d+1) is distinct from 'conflito' then raise exception 'Revisão obsoleta'; end if;
  if homya_privado.revisar_corte_serie_h2(alvo,0,d) is distinct from 'recusado' then raise exception 'Corte no dia corrente'; end if;
  if homya_privado.revisar_corte_serie_h2(alvo,0,d+11) is distinct from 'recusado' then raise exception 'Série encerrada'; end if;
  if homya_privado.revisar_corte_serie_h2('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',0,d+2) is distinct from 'excecoes_futuras' then raise exception 'Transferência para depois do corte perdida'; end if;
  if homya_privado.revisar_corte_serie_h2('cccccccc-cccc-4ccc-8ccc-cccccccccccc',0,d+2) is distinct from 'excecoes_futuras' then raise exception 'Histórico de origem futura perdido'; end if;
  if (select count(*) from homya_privado.series_tarefas)<>3 or (select count(*) from homya_privado.excecoes_tarefas)<>3 then raise exception 'Revisão alterou registros'; end if;
  if not exists(select 1 from homya_privado.series_tarefas where id=alvo and ate=d+10 and revisao=0) then raise exception 'Vigência alterada'; end if;
  begin
    perform homya_privado.revisar_corte_serie_h2(alvo,0,null);
    raise exception 'Corte ausente aceito';
  exception when invalid_parameter_value then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ declare d date:=(statement_timestamp() at time zone 'UTC')::date; begin
  if homya_privado.revisar_corte_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',0,d+1) is distinct from 'recusado' then raise exception 'Corte cruzado'; end if;
end $$;
reset role;
update auth.users set raw_app_meta_data='{}' where id='11111111-1111-4111-8111-111111111111';
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$ declare d date:=(statement_timestamp() at time zone 'UTC')::date; begin
  begin
    perform homya_privado.revisar_corte_serie_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',0,d+1);
    raise exception 'Flag revogada aceita';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
