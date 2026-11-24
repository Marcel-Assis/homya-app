-- Compartilhar os preços das notas é uma pergunta (v182, F-022, DEC-M-002). Pessoas de mentira, banco local, transação desfeita.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(6);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@teste.invalid');
create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$ select set_config('role', 'postgres', true); $$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;
create function pg_temp.guardado() returns boolean language sql as $$
  select share_prices from public.user_state where user_id = '00000000-0000-4000-a000-00000000000a' $$;

select is((select column_default from information_schema.columns where table_schema = 'public' and table_name = 'user_state' and column_name = 'share_prices'),
  null, 'share_prices não nasce ligado');

select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
select public.create_household('Casa A', 'Ana');
select is(public.get_prefs()->>'share_prices', null, 'quem acabou de entrar ainda não respondeu (o app pergunta na próxima nota)');
select pg_temp.sair();
select is(pg_temp.guardado(), null, '...e o banco não compartilha por ela');
select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
select public.set_share_prices(false);
select is(public.get_prefs()->>'share_prices', 'false', 'respondeu não: fica desligado');
select public.set_share_prices(true);
select is(public.get_prefs()->>'share_prices', 'true', 'respondeu sim: compartilha');
select public.set_share_prices(false);
select pg_temp.sair();
select is(pg_temp.guardado(), false, 'dá para desligar depois, em Ajustes');

select * from finish();
rollback;
