-- v211: ninguém do app grava na lista de admins; a pessoa só lê a própria linha. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(6);

select ok(not has_table_privilege('authenticated', 'public.app_admins', 'INSERT'), 'conta comum não inclui admin');
select ok(not has_table_privilege('authenticated', 'public.app_admins', 'UPDATE'), 'conta comum não muda admin');
select ok(not has_table_privilege('authenticated', 'public.app_admins', 'DELETE'), 'conta comum não tira admin');
select ok(has_table_privilege('authenticated', 'public.app_admins', 'SELECT'), 'a pessoa ainda lê a própria linha (is_app_admin)');
select ok(not has_table_privilege('anon', 'public.app_admins', 'SELECT'), 'sem login não lê nada');
select ok(not has_table_privilege('anon', 'public.app_admins', 'INSERT'), 'sem login não inclui admin');

select * from finish();
rollback;
