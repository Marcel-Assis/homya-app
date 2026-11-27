-- CANDIDATO DE TESTE pgTAP. Executar exclusivamente em banco local descartável.
-- Instalação pgTAP e usuários fictícios seguem os fixtures existentes do projeto.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(12);
select has_table('public','personal_plans','planos');
select has_table('public','personal_plan_revisions','revisões');
select has_table('public','personal_plan_series','séries');
select has_table('public','personal_plan_entries','registros');
select ok((select bool_and(c.relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('personal_plans','personal_plan_revisions','personal_plan_series','personal_plan_entries')), 'RLS nas quatro tabelas');
select ok(not exists (select 1 from (values ('personal_plans'),('personal_plan_revisions'),('personal_plan_series'),('personal_plan_entries')) t(n) where has_table_privilege('anon','public.'||t.n,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')), 'anon sem acesso');
select ok(not exists (select 1 from (values ('personal_plans'),('personal_plan_revisions'),('personal_plan_series'),('personal_plan_entries')) t(n) where has_table_privilege('authenticated','public.'||t.n,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')), 'cliente não grava diretamente');
select ok(not exists (select 1 from (values ('personal_plans'),('personal_plan_revisions'),('personal_plan_series'),('personal_plan_entries')) t(n) where not has_table_privilege('authenticated','public.'||t.n,'SELECT')), 'leitura via RLS');
select is((select count(*)::integer from pg_policies where schemaname='public' and tablename in ('personal_plans','personal_plan_revisions','personal_plan_series','personal_plan_entries')),4,'somente quatro políticas de leitura');
select ok(not exists (select 1 from pg_policies where schemaname='public' and tablename in ('personal_plans','personal_plan_revisions','personal_plan_series','personal_plan_entries') and (cmd <> 'SELECT' or roles <> array['authenticated']::name[])), 'políticas restritas a leitura autenticada');
select ok(not exists (select 1 from pg_publication_tables where schemaname='public' and tablename in ('personal_plans','personal_plan_revisions','personal_plan_series','personal_plan_entries')), 'não publicado em realtime');
select ok(exists (select 1 from pg_constraint where conname='personal_plans_revision_fk' and condeferrable and condeferred), 'referência à revisão corrente é diferida');
select * from finish();
rollback;
-- Não substitui testes comportamentais A/B/C, cross-owner FK, cascata da conta,
-- zero, limites e invariantes de série/revisão. Estes são bloqueadores antes de produção.
