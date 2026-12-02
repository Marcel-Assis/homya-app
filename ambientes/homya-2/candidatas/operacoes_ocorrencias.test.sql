begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','ocorrencia-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','ocorrencia-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
insert into homya_privado.series_tarefas(id,titular_id,titulo,primeira,ate,fuso,regra,intervalo) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Fixture','2026-12-01','2026-12-07','UTC','dias',2);
do $$ begin
  if has_function_privilege('authenticated','homya_privado.executar_ocorrencia_h2(uuid,uuid,date,bigint,text,date)','EXECUTE')
     or has_function_privilege('anon','homya_privado.executar_ocorrencia_h2(uuid,uuid,date,bigint,text,date)','EXECUTE')
     or has_table_privilege('authenticated','homya_privado.operacoes_ocorrencias','SELECT')
     or has_table_privilege('homya_h2_executor','homya_privado.operacoes_ocorrencias','UPDATE')
     or has_table_privilege('homya_h2_executor','homya_privado.operacoes_ocorrencias','DELETE') then raise exception 'Grants indevidos'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare alvo uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; op uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'; r jsonb;
begin
  r:=homya_privado.executar_ocorrencia_h2(op,alvo,'2026-12-01',0,'reagendar','2026-12-03');
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '1' then raise exception 'Transferência'; end if;
  if homya_privado.executar_ocorrencia_h2(op,alvo,'2026-12-01',0,'reagendar','2026-12-03') is distinct from r then raise exception 'Replay'; end if;
  if homya_privado.executar_ocorrencia_h2(op,alvo,'2026-12-01',0,'reagendar','2026-12-04')->>'estado' is distinct from 'recusado' then raise exception 'UUID reutilizado'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',alvo,'2026-12-01',0,'concluir')->>'estado' is distinct from 'conflito' then raise exception 'Revisão antiga'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',alvo,'2026-12-01',1,'concluir')->>'revisao' is distinct from '2' then raise exception 'Concluir transferida'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',alvo,'2026-12-01',2,'reabrir')->>'revisao' is distinct from '3' then raise exception 'Reabrir transferida'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5',alvo,'2026-12-03',0,'pular')->>'estado' is distinct from 'confirmado' then raise exception 'Pular ocorrência distinta'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6',alvo,'2026-12-03',1,'reabrir')->>'revisao' is distinct from '2' then raise exception 'Reabrir no dia original'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa7',alvo,'2026-12-02',0,'concluir')->>'estado' is distinct from 'recusado' then raise exception 'Origem inválida'; end if;
  if (select count(*) from homya_privado.operacoes_ocorrencias)<>7 then raise exception 'Recibos duplicados ou ausentes'; end if;
  if (select count(*) from homya_privado.operacoes_ocorrencias where resultado='confirmado')<>5 then raise exception 'Histórico incompleto'; end if;
  if not exists(select 1 from homya_privado.operacoes_ocorrencias where operacao_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
    and estado_anterior='prevista' and estado_novo='concluida' and dia_anterior='2026-12-03' and dia_novo='2026-12-03') then raise exception 'Estado anterior perdido'; end if;
  if (select count(*) from homya_privado.projetar_serie_h2(alvo,'2026-12-03','2026-12-03'))<>2 then raise exception 'Colisão de datas fundida'; end if;
  if (select estado from homya_privado.projetar_serie_h2(alvo,'2026-12-03','2026-12-03') where origem='2026-12-03') is distinct from 'prevista' then raise exception 'Reabertura incorreta'; end if;
end $$;

do $$
declare alvo uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  mover uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10';
  desfazer uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11'; r jsonb;
begin
  if has_function_privilege('authenticated','homya_privado.desfazer_ocorrencia_h2(uuid,uuid,date,bigint,uuid)','EXECUTE')
    or has_function_privilege('anon','homya_privado.desfazer_ocorrencia_h2(uuid,uuid,date,bigint,uuid)','EXECUTE') then raise exception 'Desfazer exposto'; end if;
  if homya_privado.executar_ocorrencia_h2(mover,alvo,'2026-12-05',0,'reagendar','2026-12-07')->>'revisao' is distinct from '1' then raise exception 'Preparar transferência'; end if;
  r:=homya_privado.desfazer_ocorrencia_h2(desfazer,alvo,'2026-12-05',1,mover);
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '2' then raise exception 'Desfazer transferência'; end if;
  if homya_privado.desfazer_ocorrencia_h2(desfazer,alvo,'2026-12-05',1,mover) is distinct from r then raise exception 'Replay desfazer'; end if;
  if not exists(select 1 from homya_privado.excecoes_tarefas where serie_id=alvo and origem='2026-12-05' and dia_exibido=origem and estado='prevista' and revisao=2) then raise exception 'Estado restaurado incorreto'; end if;
  if not exists(select 1 from homya_privado.operacoes_ocorrencias where operacao_id=desfazer and desfaz_operacao_id=mover and dia_anterior='2026-12-07' and dia_novo='2026-12-05') then raise exception 'Compensação sem histórico'; end if;
  if homya_privado.desfazer_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa12',alvo,'2026-12-05',2,mover)->>'estado' is distinct from 'conflito' then raise exception 'Desfazer operação superada'; end if;
  if homya_privado.desfazer_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa13',alvo,'2026-12-05',2,desfazer)->>'estado' is distinct from 'recusado' then raise exception 'Desfazer de desfazer'; end if;
  if homya_privado.desfazer_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa14',alvo,'2026-12-03',2,mover)->>'estado' is distinct from 'recusado' then raise exception 'Alvo trocado'; end if;
  if homya_privado.executar_ocorrencia_h2(desfazer,alvo,'2026-12-05',2,'concluir')->>'estado' is distinct from 'recusado' then raise exception 'UUID cruzado'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa15',alvo,'2026-12-07',0,'concluir')->>'revisao' is distinct from '1' then raise exception 'Preparar conclusão'; end if;
  if homya_privado.desfazer_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa16',alvo,'2026-12-07',1,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa15')->>'revisao' is distinct from '2' then raise exception 'Desfazer conclusão'; end if;
  if not exists(select 1 from homya_privado.excecoes_tarefas where serie_id=alvo and origem='2026-12-07' and estado='prevista' and revisao=2) then raise exception 'Conclusão não restaurada'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
  if (select count(*) from homya_privado.operacoes_ocorrencias)<>0 then raise exception 'Vazamento de recibos'; end if;
  if homya_privado.desfazer_ocorrencia_h2('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-05',2,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10')->>'estado' is distinct from 'recusado' then raise exception 'Desfazer cruzado'; end if;
  if homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-01',3,'concluir')->>'estado' is distinct from 'recusado' then raise exception 'Escrita cruzada'; end if;
end $$;
reset role;
update auth.users set raw_app_meta_data='{}' where id='11111111-1111-4111-8111-111111111111';
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$ begin
  begin
    perform homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-01',0,'reagendar','2026-12-03');
    raise exception 'Replay após revogação aceito';
  exception when insufficient_privilege then null; end;
  begin
    perform homya_privado.desfazer_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-12-05',1,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10');
    raise exception 'Desfazer após revogação aceito';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
