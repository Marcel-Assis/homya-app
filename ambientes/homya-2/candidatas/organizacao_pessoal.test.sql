begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','organizacao-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','organizacao-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
insert into public.tarefas(id,titular_id,titulo,dia_planejado) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Original',current_date);
do $$ begin
  if has_function_privilege('authenticated','homya_privado.alterar_detalhes_tarefa_h2(uuid,uuid,bigint,text,text,integer,text,date,integer,uuid,boolean)','EXECUTE')
    or has_function_privilege('authenticated','homya_privado.salvar_compromisso_h2(uuid,uuid,bigint,text,date,time without time zone,time without time zone,text)','EXECUTE')
    or has_any_column_privilege('authenticated','public.tarefas','UPDATE')
    or has_table_privilege('homya_h2_executor','homya_privado.passos_tarefas','DELETE')
    then raise exception 'Grants indevidos'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=current_date; alvo uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  op uuid:=gen_random_uuid(); r jsonb; passo uuid; compromisso uuid; c uuid:=gen_random_uuid();
begin
  r:=homya_privado.alterar_detalhes_tarefa_h2(op,alvo,0,'detalhes','Estudar',45,'alta',d-1,15);
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '1' then raise exception 'Detalhes %',r; end if;
  if homya_privado.alterar_detalhes_tarefa_h2(op,alvo,0,'detalhes','Estudar',45,'alta',d-1,15) is distinct from r then raise exception 'Replay'; end if;
  if homya_privado.alterar_detalhes_tarefa_h2(op,alvo,0,'detalhes','Outra',45,'alta',d-1,15)->>'estado' is distinct from 'recusado' then raise exception 'UUID divergente'; end if;
  if homya_privado.alterar_detalhes_tarefa_h2(gen_random_uuid(),alvo,0,'adicionar_passo','Ler')->>'estado' is distinct from 'conflito' then raise exception 'Revisão obsoleta'; end if;
  if homya_privado.alterar_detalhes_tarefa_h2(gen_random_uuid(),alvo,1,'adicionar_passo','Ler')->>'estado' is distinct from 'confirmado' then raise exception 'Adicionar passo'; end if;
  select id into passo from homya_privado.passos_tarefas where tarefa_id=alvo;
  if homya_privado.alterar_detalhes_tarefa_h2(gen_random_uuid(),alvo,2,'marcar_passo',passo=>passo,marcado=>true)->>'estado' is distinct from 'confirmado' then raise exception 'Marcar passo'; end if;
  if homya_privado.alterar_detalhes_tarefa_h2(gen_random_uuid(),alvo,3,'arquivar_passo',passo=>passo)->>'estado' is distinct from 'confirmado' then raise exception 'Arquivar passo'; end if;
  if not exists(select 1 from homya_privado.passos_tarefas p where p.id=passo and p.arquivado and p.concluido) then raise exception 'Histórico apagado'; end if;
  if not exists(select 1 from public.tarefas t where t.id=alvo and t.titulo='Estudar' and t.duracao_min=45 and t.prioridade='alta' and t.prazo=d-1 and t.aviso_min=15 and t.revisao=4) then raise exception 'Dados divergentes'; end if;
  begin
    perform homya_privado.alterar_detalhes_tarefa_h2(gen_random_uuid(),alvo,4,'detalhes','Inválida',0);
    raise exception 'Duração inválida aceita';
  exception when invalid_parameter_value then null; end;
  r:=homya_privado.salvar_compromisso_h2(c,null,null,'Consulta',d,time '09:00',time '10:00','UTC');
  if r->>'estado' is distinct from 'confirmado' or r->>'revisao' is distinct from '0' then raise exception 'Compromisso %',r; end if;
  if homya_privado.salvar_compromisso_h2(c,null,null,'Consulta',d,time '09:00',time '10:00','UTC') is distinct from r then raise exception 'Replay compromisso'; end if;
  if homya_privado.salvar_compromisso_h2(gen_random_uuid(),null,null,'Conflito',d,time '09:30',time '10:30','UTC')->>'estado' is distinct from 'conflito' then raise exception 'Sobreposição aceita'; end if;
  if homya_privado.salvar_compromisso_h2(gen_random_uuid(),null,null,'Adjacente',d,time '10:00',time '11:00','UTC')->>'estado' is distinct from 'confirmado' then raise exception 'Adjacência recusada'; end if;
  select compromisso_id into compromisso from homya_privado.operacoes_compromissos where operacao_id=c;
  if homya_privado.salvar_compromisso_h2(gen_random_uuid(),compromisso,0,'Consulta revista',d,time '08:00',time '09:00','UTC')->>'revisao' is distinct from '1' then raise exception 'Edição'; end if;
  if homya_privado.salvar_compromisso_h2(gen_random_uuid(),compromisso,0,'Obsoleta',d,time '07:00',time '08:00','UTC')->>'estado' is distinct from 'conflito' then raise exception 'Edição obsoleta'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
  if (select count(*) from homya_privado.passos_tarefas)<>0 or (select count(*) from public.compromissos)<>0 then raise exception 'Vazamento'; end if;
  if homya_privado.alterar_detalhes_tarefa_h2(gen_random_uuid(),'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',4,'detalhes','Outra')->>'estado' is distinct from 'recusado' then raise exception 'Escrita cruzada'; end if;
end $$;
reset role;
rollback;
