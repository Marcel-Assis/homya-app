begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','recorte-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','recorte-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
do $$ begin
 if has_function_privilege('authenticated','homya_privado.consultar_ocorrencias_h2(date,date,text)','EXECUTE')
 or has_table_privilege('authenticated','homya_privado.recorte_ocorrencias','SELECT')
 or has_table_privilege('homya_h2_executor','homya_privado.recorte_ocorrencias','UPDATE') then raise exception 'Grants'; end if;
end $$;
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date;
  op uuid:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'; serie uuid; rec uuid; r jsonb; item jsonb; rec_count int;
begin
  perform homya_privado.criar_serie_h2(op,'Fixture',d,null,null,'UTC','dias',1,null,null);
  select serie_id into serie from homya_privado.operacoes_series where operacao_id=op;
  perform homya_privado.executar_ocorrencia_h2('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',serie,d,0,'reagendar',d+2);
  r:=homya_privado.consultar_ocorrencias_h2(d+1,d+3,'UTC');
  if r->'resposta'->>'estado' is distinct from 'completo'
    or jsonb_array_length(r->'resposta'->'itens')<>4 then raise exception 'Projeção %',r; end if;
  rec:=(r->>'recorte')::uuid;
  if rec is null or not exists(select 1 from homya_privado.recortes where id=rec
    and sessao_id='33333333-3333-4333-8333-333333333333' and expira_em>clock_timestamp()) then raise exception 'Sessão ou TTL'; end if;
  select x into item from jsonb_array_elements(r->'resposta'->'itens') x where x->>'estado'='reagendada';
  if item->>'origem' is distinct from to_char(d,'YYYY-MM-DD') or item->>'desfazivel' is distinct from 'false'
    or r::text like '%'||serie::text||'%' then raise exception 'Identidade ou desfazer fora da janela'; end if;
  if (select count(*) from homya_privado.recorte_ocorrencias where recorte_id=rec)<>4 then raise exception 'Mapeamento'; end if;
  r:=homya_privado.consultar_ocorrencias_h2(d,d+3,'UTC');
  select x into item from jsonb_array_elements(r->'resposta'->'itens') x where x->>'estado'='reagendada';
  if item->>'desfazivel' is distinct from 'true' then raise exception 'Desfazer válido'; end if;
  begin
    perform homya_privado.consultar_ocorrencias_h2(d,d+31,'UTC');
    raise exception 'Janela inválida aceita';
  exception when invalid_parameter_value then null; end;
  begin
    perform homya_privado.consultar_ocorrencias_h2(d,d+3,'America/Sao_Paulo');
    raise exception 'Fuso incompatível aceito';
  exception when invalid_parameter_value then null; end;
  -- 7 séries adicionais, mais de 200 ocorrências em 31 dias.
  for i in 1..7 loop
    perform homya_privado.criar_serie_h2(gen_random_uuid(),'Limite',d,null,null,'UTC','dias',1,null,null);
  end loop;
  select count(*) into rec_count from homya_privado.recortes;
  r:=homya_privado.consultar_ocorrencias_h2(d,d+30,'UTC');
  if r->'resposta'->>'estado' is distinct from 'limite' or r->'recorte' is distinct from 'null'::jsonb
    or r->'resposta'->'itens' is distinct from '[]'::jsonb or r->'apresentacao' is distinct from '[]'::jsonb
    or (select count(*) from homya_privado.recortes)<>rec_count then raise exception 'Recorte incompleto exposto ou persistido'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ declare d date:=current_date; r jsonb; begin
  if (select count(*) from homya_privado.recorte_ocorrencias)<>0 then raise exception 'Vazamento'; end if;
  r:=homya_privado.consultar_ocorrencias_h2(d,d,'UTC');
  if r->'resposta'->>'estado' is distinct from 'completo' or r->'resposta'->'itens' is distinct from '[]'::jsonb then raise exception 'Projeção cruzada'; end if;
end $$;
reset role;
delete from auth.sessions where id='33333333-3333-4333-8333-333333333333';
set local role homya_h2_executor;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$ begin
  begin
    perform homya_privado.consultar_ocorrencias_h2(current_date,current_date,'UTC');
    raise exception 'Sessão revogada aceita';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
