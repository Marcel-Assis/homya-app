begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','aprova-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','aprova-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now()),
 ('55555555-5555-4555-8555-555555555555','11111111-1111-4111-8111-111111111111',now(),now());
do $$ begin
  if has_function_privilege('authenticated','homya_privado.executar_aprovacao_ocorrencia_h2(uuid)','EXECUTE')
  or has_function_privilege('authenticated','homya_privado.aprovar_ocorrencia_h2(uuid,uuid,text,bigint,text,date)','EXECUTE')
  or has_table_privilege('homya_h2_executor','homya_privado.aprovacoes_ocorrencias','UPDATE') then raise exception 'Grants'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date;
  op uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'; outra uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
  atraso uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'; desfazer uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4';
  r jsonb; rec uuid; item text;
begin
  perform homya_privado.criar_serie_h2(gen_random_uuid(),'Fixture',d,null,null,'UTC','dias',1,null,null);
  rec:=(homya_privado.consultar_ocorrencias_h2(d,d+2,'UTC')->>'recorte')::uuid;
  if homya_privado.executar_aprovacao_ocorrencia_h2(op)->>'estado'<>'recusado' then raise exception 'Sem aprovação'; end if;
  if homya_privado.aprovar_ocorrencia_h2(op,rec,'o1',0,'reagendar',d+3)<>'recusado' then raise exception 'Destino fora do recorte'; end if;
  if homya_privado.aprovar_ocorrencia_h2(op,rec,'o1',0,'concluir')<>'aprovada'
    or homya_privado.aprovar_ocorrencia_h2(op,rec,'o1',0,'pular')<>'recusado'
    or homya_privado.aprovar_ocorrencia_h2(outra,rec,'o1',0,'pular')<>'aprovada' then raise exception 'Vínculo do comando'; end if;
  if (select count(*) from homya_privado.operacoes_ocorrencias)<>0 then raise exception 'Aprovação escreveu ocorrência'; end if;
  r:=homya_privado.executar_aprovacao_ocorrencia_h2(op);
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '1'
    or homya_privado.executar_aprovacao_ocorrencia_h2(op) is distinct from r then raise exception 'Execução ou replay %',r; end if;
  if homya_privado.executar_aprovacao_ocorrencia_h2(outra)->>'estado' is distinct from 'conflito' then raise exception 'Revisão obsoleta'; end if;
  rec:=(homya_privado.consultar_ocorrencias_h2(d,d+2,'UTC')->>'recorte')::uuid;
  if homya_privado.aprovar_ocorrencia_h2(desfazer,rec,'o1',1,'desfazer')<>'aprovada'
    or homya_privado.executar_aprovacao_ocorrencia_h2(desfazer)->>'estado'<>'confirmado' then raise exception 'Compensação'; end if;
  if homya_privado.aprovar_ocorrencia_h2(atraso,rec,'o2',0,'concluir')<>'aprovada' then raise exception 'Aprovação futura'; end if;
  perform set_config('h2.teste.recorte',rec::text,true);
end $$;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"55555555-5555-4555-8555-555555555555"}',true);
do $$ begin
  if homya_privado.executar_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3')->>'estado'<>'recusado'
    or homya_privado.executar_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')->>'estado'<>'confirmado' then raise exception 'Troca de sessão'; end if;
  if homya_privado.consultar_recibo_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')->>'estado' is distinct from 'confirmado'
    or homya_privado.consultar_recibo_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3')->>'estado' is distinct from 'pendente' then raise exception 'Recibo em outra sessão'; end if;
  if homya_privado.encerrar_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')->>'estado' is distinct from 'confirmado' then raise exception 'Encerramento sobrescreveu sucesso'; end if;
  if homya_privado.encerrar_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3')->>'estado' is distinct from 'recusado' then raise exception 'Encerramento de sessão anterior'; end if;
  if homya_privado.consultar_recibo_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3')->>'estado' is distinct from 'recusado' then raise exception 'Recusa terminal ausente'; end if;
end $$;
reset role;
update homya_privado.recortes set criado_em=clock_timestamp()-interval '20 minutes',expira_em=clock_timestamp()-interval '10 minutes'
  where id=current_setting('h2.teste.recorte')::uuid;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$ begin
  if homya_privado.aprovar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',current_setting('h2.teste.recorte')::uuid,'o2',0,'concluir') is distinct from 'recusado' then raise exception 'UUID encerrado reaprovado'; end if;
  if homya_privado.executar_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3')->>'estado'<>'recusado'
    or (select count(*) from homya_privado.operacoes_ocorrencias)<>3 then raise exception 'Expiração'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
  if homya_privado.executar_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')->>'estado'<>'recusado'
    or (select count(*) from homya_privado.aprovacoes_ocorrencias)<>0
    or homya_privado.consultar_recibo_aprovacao_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')->>'estado' is distinct from 'pendente' then raise exception 'Isolamento'; end if;
end $$;
reset role;
rollback;
