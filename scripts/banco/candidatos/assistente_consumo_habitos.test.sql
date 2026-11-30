-- Executar exclusivamente no banco descartável depois de aplicar o candidato.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(12);
insert into auth.users (id, instance_id, aud, role, email) values
 ('00000000-0000-4000-a000-0000000000c1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','consumo1@teste.invalid'),
 ('00000000-0000-4000-a000-0000000000c2','00000000-0000-0000-0000-000000000000','authenticated','authenticated','consumo2@teste.invalid'),
 ('00000000-0000-4000-a000-0000000000c3','00000000-0000-0000-0000-000000000000','authenticated','authenticated','consumo3@teste.invalid');
insert into private.ai_usage(owner_id,em,modelo,tokens_in,tokens_out,custo_micro,resultado) values
 ('00000000-0000-4000-a000-0000000000c1',now(),'teste',100,50,500,'ok'),
 ('00000000-0000-4000-a000-0000000000c1',now(),'teste',0,0,60000,'reservado'),
 ('00000000-0000-4000-a000-0000000000c1',now(),'teste',0,0,60000,'falha'),
 ('00000000-0000-4000-a000-0000000000c1',now(),'teste',0,0,0,'limite'),
 ('00000000-0000-4000-a000-0000000000c1',date_trunc('month',now())-interval '1 day','teste',100,50,900000,'ok'),
 ('00000000-0000-4000-a000-0000000000c2',now(),'teste',100,50,1000000,'ok');
select ok(not has_function_privilege('anon','public.assistente_ia_consumo(uuid)','execute'),'anon não executa');
select ok(not has_function_privilege('authenticated','public.assistente_ia_consumo(uuid)','execute'),'authenticated não executa');
select ok(has_function_privilege('service_role','public.assistente_ia_consumo(uuid)','execute'),'servidor executa');
select is((public.assistente_ia_consumo('00000000-0000-4000-a000-0000000000c1')->>'custoMicro')::bigint,120500::bigint,'agregado do titular e mês inclui falha/reserva');
select is((public.assistente_ia_consumo('00000000-0000-4000-a000-0000000000c1')->>'reservadoMicro')::bigint,60000::bigint,'reserva separada');
select is((public.assistente_ia_consumo('00000000-0000-4000-a000-0000000000c1')->>'chamadas')::bigint,3::bigint,'bloqueio não conta como chamada');
select is((public.assistente_ia_consumo('00000000-0000-4000-a000-0000000000c1')->>'bloqueadas')::bigint,1::bigint,'bloqueio contabilizado');
select is((public.assistente_ia_consumo('00000000-0000-4000-a000-0000000000c3')->>'custoMicro')::bigint,0::bigint,'sem consumo retorna zero');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-a000-0000000000c1","role":"authenticated","app_metadata":{"homya_assistente":true}}',true);
set local role authenticated;
select lives_ok($$select public.assistente_registrar('00000000-0000-4000-a000-0000000000d1',current_date,array['criar_habito'],1,0)$$,'nova intenção permitida');
select lives_ok($$select public.assistente_registrar('00000000-0000-4000-a000-0000000000d1',current_date,array['criar_habito'],1,0)$$,'repetição não falha');
select is((select count(*)::int from public.assistant_runs where id='00000000-0000-4000-a000-0000000000d1'),1,'registro único');
select throws_ok($$select public.assistente_registrar(gen_random_uuid(),current_date,array['ferramenta_desconhecida'],1,0)$$,'22023',null,'intenção desconhecida recusada');
reset role;
select * from finish();
rollback;
