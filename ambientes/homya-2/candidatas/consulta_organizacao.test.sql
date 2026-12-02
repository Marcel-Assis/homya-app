begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','agenda-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','agenda-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
insert into public.tarefas(id,titular_id,titulo,dia_planejado,hora,duracao_min,prioridade) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Avulsa',(statement_timestamp() at time zone 'UTC')::date,time '08:00',15,'alta');
insert into homya_privado.passos_tarefas(titular_id,tarefa_id,titulo,posicao,concluido) values
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Passo',1,true);
insert into homya_privado.recortes(id,titular_id,sessao_id,criado_em,expira_em) values
 ('55555555-5555-4555-8555-555555555555','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',now()-interval '20 minutes',now()-interval '10 minutes'),
 ('66666666-6666-4666-8666-666666666666','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',now(),now()+interval '10 minutes');
insert into homya_privado.recorte_tarefas(titular_id,recorte_id,ref,tarefa_id,revisao)
 values('11111111-1111-4111-8111-111111111111','55555555-5555-4555-8555-555555555555','t1','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',0);
do $$ begin
  if has_function_privilege('authenticated','homya_privado.consultar_organizacao_h2(date,date,text)','EXECUTE')
    or has_function_privilege('homya_h2_executor','homya_privado.limpar_recortes_h2(int)','EXECUTE') then raise exception 'Grants'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date; op uuid:=gen_random_uuid(); s uuid; r jsonb; v jsonb; rec_count int;
begin
  r:=homya_privado.criar_serie_detalhada_h2(op,'Recorrente',d,null,time '09:00','UTC','dias',1,null,null,30,'normal',10);
  if r->>'estado' is distinct from 'confirmado' then raise exception 'Criação'; end if;
  if homya_privado.criar_serie_detalhada_h2(op,'Recorrente',d,null,time '09:00','UTC','dias',1,null,null,31,'normal',10)->>'estado' is distinct from 'recusado' then raise exception 'Fingerprint atributos'; end if;
  select serie_id into s from homya_privado.operacoes_series where operacao_id=op;
  if homya_privado.substituir_serie_detalhada_h2(gen_random_uuid(),s,0,d+1,'Nova',d+1,null,time '09:00','UTC','dias',1,null,null,60,'alta',20)->>'estado' is distinct from 'confirmado' then raise exception 'Nova versão'; end if;
  if homya_privado.salvar_compromisso_h2(gen_random_uuid(),null,null,'Agenda',d,time '10:00',time '11:00','UTC')->>'estado' is distinct from 'confirmado' then raise exception 'Compromisso'; end if;
  select count(*) into rec_count from homya_privado.recortes;
  r:=homya_privado.consultar_organizacao_h2(d,d+1,'UTC');
  if r->>'estado' is distinct from 'completo' or jsonb_array_length(r->'itens')<>4 then raise exception 'Consulta %',r; end if;
  v:=r->'itens'->0;
  if v->>'tipo' is distinct from 'tarefa' or v->>'passosFeitos' is distinct from '1' or v->>'duracaoMin' is distinct from '15' then raise exception 'Tarefa %',v; end if;
  if r->'itens'->1->>'duracaoMin' is distinct from '30' or r->'itens'->3->>'duracaoMin' is distinct from '60'
    or r::text like '%'||s::text||'%' or r::text like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa%'
    or (select count(*) from homya_privado.recortes)<>rec_count then raise exception 'Histórico/identidade/efeito colateral %',r; end if;
  -- Mesmo recorte e projeção: v1 corresponde à tarefa t1, nunca ao título.
  r:=homya_privado.consultar_planejamento_h2(d,d+1,'UTC');
  if r->>'recorte' is null or r->'resposta'->'itens'->0->>'ref' is distinct from 'v1'
    or not exists(select 1 from homya_privado.recorte_tarefas m where m.recorte_id=(r->>'recorte')::uuid and m.ref='t1' and m.tarefa_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and m.revisao=0)
    or (select count(*) from homya_privado.recorte_tarefas m where m.recorte_id=(r->>'recorte')::uuid)<>1 then raise exception 'Mapa de planejamento %',r; end if;
  if homya_privado.executar_primeira_fatia(jsonb_build_object('versao',1,'tipo','reagendar','operacaoId',gen_random_uuid(),'ref','t2','revisao',0,'dia',to_char(d,'YYYY-MM-DD'),'hora','08:30'),(r->>'recorte')::uuid)->>'estado' is distinct from 'recusado' then raise exception 'Ocorrência não pode ser tarefa'; end if;
  if homya_privado.executar_primeira_fatia(jsonb_build_object('versao',1,'tipo','reagendar','operacaoId',gen_random_uuid(),'ref','t1','revisao',0,'dia',to_char(d,'YYYY-MM-DD'),'hora','08:30'),(r->>'recorte')::uuid)->>'estado' is distinct from 'confirmado' then raise exception 'Movimento não confirmado'; end if;
  if not exists(select 1 from public.tarefas x where x.id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and x.hora=time '08:30' and x.revisao=1) then raise exception 'Movimento de tarefa'; end if;
  for i in 1..7 loop
    perform homya_privado.criar_serie_h2(gen_random_uuid(),'Limite',d,null,null,'UTC','dias',1,null,null);
  end loop;
  r:=homya_privado.consultar_organizacao_h2(d,d+30,'UTC');
  if r->>'estado' is distinct from 'limite' or r->'itens' is distinct from '[]'::jsonb then raise exception 'Limite parcial'; end if;
  select count(*) into rec_count from homya_privado.recortes;
  r:=homya_privado.consultar_planejamento_h2(d,d+30,'UTC');
  if r->>'recorte' is not null or r->'resposta'->>'estado' is distinct from 'limite' or (select count(*) from homya_privado.recortes)<>rec_count then raise exception 'Mapa parcial'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ declare r jsonb; begin
  r:=homya_privado.consultar_organizacao_h2(current_date,current_date,'UTC');
  if r->'itens' is distinct from '[]'::jsonb then raise exception 'Vazamento'; end if;
end $$;
reset role;
do $$ begin
  if homya_privado.limpar_recortes_h2(1)<>1 then raise exception 'Limpeza'; end if;
  if exists(select 1 from homya_privado.recortes where id='55555555-5555-4555-8555-555555555555')
    or exists(select 1 from homya_privado.recorte_tarefas where recorte_id='55555555-5555-4555-8555-555555555555')
    or not exists(select 1 from homya_privado.recortes where id='66666666-6666-4666-8666-666666666666')
    or not exists(select 1 from public.tarefas where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') then raise exception 'Escopo da limpeza'; end if;
end $$;
rollback;
