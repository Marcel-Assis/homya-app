begin;
insert into auth.users(id,aud,role,email,is_anonymous,raw_app_meta_data,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','dominio-a@example.invalid',false,'{"homya_h2":true}','{}'),
 ('22222222-2222-4222-8222-222222222222','authenticated','authenticated','dominio-b@example.invalid',false,'{"homya_h2":true}','{}');
insert into auth.sessions(id,user_id,created_at,updated_at) values
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',now(),now()),
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222',now(),now());
insert into public.tarefas(id,titular_id,titulo,dia_planejado) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Avulsa',(statement_timestamp() at time zone 'UTC')::date),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111','Outra',(statement_timestamp() at time zone 'UTC')::date);
insert into homya_privado.passos_tarefas(titular_id,tarefa_id,titulo,posicao) values
 ('11111111-1111-4111-8111-111111111111','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Passo alheio',1);
do $$ begin
 if has_function_privilege('anon','public.h2_confirmar_dominio(uuid,text,uuid,text,bigint,text,jsonb)','EXECUTE')
 or has_function_privilege('authenticated','homya_privado.confirmar_dominio_h2(uuid,text,uuid,text,bigint,text,jsonb)','EXECUTE')
 or has_table_privilege('authenticated','homya_privado.recorte_dominios','SELECT') then raise exception 'Grants'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false,"session_id":"33333333-3333-4333-8333-333333333333"}',true);
do $$
declare d date:=(statement_timestamp() at time zone 'UTC')::date; rec uuid; r jsonb; alvo text; filho text; outro text; h text; rot text; s text;
 op uuid:=gen_random_uuid(); ed uuid:=gen_random_uuid(); p jsonb;
begin
 r:=public.h2_consultar_dominio('tarefas',d,d,'UTC');rec:=(r->>'recorte')::uuid;
 select v->>'ref' into alvo from jsonb_array_elements(r->'resposta'->'itens') v where v->'dados'->>'titulo'='Avulsa';
 select v->>'ref' into outro from jsonb_array_elements(r->'resposta'->'itens') v where v->>'tipo'='tarefa' and v->'dados'->>'titulo'='Outra';
 select v->>'ref' into filho from jsonb_array_elements(r->'resposta'->'itens') v where v->>'tipo'='passo';
 if alvo is null or filho is null or r::text like '%aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa%' then raise exception 'Recorte %',r; end if;
 if public.h2_confirmar_dominio(gen_random_uuid(),'tarefas',rec,alvo,0,'marcar_passo',jsonb_build_object('filho',filho,'marcado',true))->>'estado' is distinct from 'recusado' then raise exception 'Passo de outra tarefa'; end if;
 if outro is null then raise exception 'Outra tarefa ausente'; end if;
 if public.h2_confirmar_dominio(gen_random_uuid(),'tarefas',rec,outro,0,'marcar_passo',jsonb_build_object('filho',filho,'marcado',true))->>'estado' is distinct from 'confirmado' then raise exception 'Passo da própria tarefa'; end if;
 -- Parâmetro estruturalmente válido, mas semântica inválida: recibo terminal.
 r:=public.h2_confirmar_dominio(gen_random_uuid(),'tarefas',rec,alvo,0,'detalhes','{"titulo":"Inválida","duracaoMin":0,"prioridade":null,"prazo":null,"avisoMin":null}');
 if r->>'estado' is distinct from 'recusado' or public.h2_consultar_recibo_dominio('tarefas',(r->>'operacaoId')::uuid) is distinct from r then raise exception 'Recusa terminal %',r; end if;
 p:='{"titulo":"Revisada","duracaoMin":25,"prioridade":"alta","prazo":null,"avisoMin":10}'::jsonb;
 r:=public.h2_confirmar_dominio(op,'tarefas',rec,alvo,0,'detalhes',p);
 if r->>'revisao' is distinct from '1' or public.h2_confirmar_dominio(op,'tarefas',rec,alvo,0,'detalhes',p) is distinct from r then raise exception 'Detalhes/replay %',r; end if;
 if public.h2_confirmar_dominio(ed,'tarefas',rec,alvo,0,'adicionar_passo','{"titulo":"Ler"}')->>'estado' is distinct from 'conflito' then raise exception 'Revisão'; end if;
 begin
  perform public.h2_confirmar_dominio(gen_random_uuid(),'tarefas',rec,alvo,0,'adicionar_passo','{"titulo":"Ler","aprovado":true}');
  raise exception 'Campo extra aceito';
 exception when invalid_parameter_value then null; end;
 p:=jsonb_build_object('titulo','Consulta','dia',to_char(d,'YYYY-MM-DD'),'hora','09:00','fim','10:00','fuso','UTC');
 if public.h2_confirmar_dominio(gen_random_uuid(),'compromissos',null,null,null,'criar',p)->>'estado' is distinct from 'confirmado' then raise exception 'Compromisso'; end if;
 r:=public.h2_consultar_dominio('compromissos',d,d,'UTC');rec:=(r->>'recorte')::uuid;
 if public.h2_confirmar_dominio(gen_random_uuid(),'compromissos',rec,'e1',0,'editar',p||'{"hora":"10:00","fim":"11:00"}')->>'revisao' is distinct from '1' then raise exception 'Editar compromisso'; end if;
 p:=jsonb_build_object('titulo','Caminhar','tipo','frequencia','meta',3,'unidade',null,'periodo','week','inicial',null,'primeira',to_char(d,'YYYY-MM-DD'),'fuso','UTC');
 if public.h2_confirmar_dominio(gen_random_uuid(),'habitos',null,null,null,'criar',p)->>'estado' is distinct from 'confirmado' then raise exception 'Hábito'; end if;
 r:=public.h2_consultar_dominio('habitos',d,d,'UTC');rec:=(r->>'recorte')::uuid;h:=r->'resposta'->'itens'->0->>'ref';
 if public.h2_confirmar_dominio(gen_random_uuid(),'habitos',rec,h,0,'registrar',jsonb_build_object('dia',to_char(d,'YYYY-MM-DD'),'valor',1))->>'revisao' is distinct from '1' then raise exception 'Registro não confirmado'; end if;
 if (public.h2_consultar_registros_recorte(rec,h)->'itens'->0->>'valor')::numeric is distinct from 1::numeric then raise exception 'Registro'; end if;
 if public.h2_confirmar_dominio(gen_random_uuid(),'rotinas',null,null,null,'criar','{"titulo":"Manhã"}')->>'estado' is distinct from 'confirmado' then raise exception 'Rotina'; end if;
 if public.h2_confirmar_serie(gen_random_uuid(),null,null,null,null,'Caminhar',d,null,null,'UTC','dias',1,null,null,20,null,null)->>'estado' is distinct from 'confirmado' then raise exception 'Série'; end if;
 r:=public.h2_consultar_dominio('rotinas',d,d,'UTC');rec:=(r->>'recorte')::uuid;
 select v->>'ref' into rot from jsonb_array_elements(r->'resposta'->'itens') v where v->>'tipo'='rotina';
 select v->>'ref' into s from jsonb_array_elements(r->'resposta'->'itens') v where v->>'tipo'='serie';
 if public.h2_confirmar_dominio(gen_random_uuid(),'rotinas',rec,rot,0,'vincular',jsonb_build_object('filho',s))->>'revisao' is distinct from '1' then raise exception 'Vincular'; end if;
 r:=public.h2_consultar_dominio('rotinas',d,d,'UTC');
 if not exists(select 1 from jsonb_array_elements(r->'resposta'->'itens') v where v->>'tipo'='atividade' and v->>'pai' is not null) then raise exception 'Vínculo'; end if;
 perform set_config('h2.teste.op',op::text,true);
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false,"session_id":"44444444-4444-4444-8444-444444444444"}',true);
do $$ begin
 if public.h2_consultar_recibo_dominio('tarefas',current_setting('h2.teste.op')::uuid)->>'estado' is distinct from 'pendente'
 or public.h2_consultar_dominio('habitos',current_date,current_date,'UTC')->'resposta'->'itens' is distinct from '[]'::jsonb then raise exception 'Isolamento'; end if;
end $$;
reset role;
rollback;
