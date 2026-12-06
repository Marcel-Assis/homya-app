-- v197: as boas-vindas novas. "Como conheceu" (set_como_conheceu) e o rodízio que espera quem entrar (opts.rj).
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(10);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000b1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bia@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'leo@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000b3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rui@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000b4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;
create temp table ids (nome text primary key, id uuid, codigo text);
grant all on ids to authenticated;

-- 1. Como conheceu: grava a própria resposta, troca se responder de novo, e só aceita as opções da tela
select pg_temp.entrar('00000000-0000-4000-a000-0000000000b1');
select lives_ok($$ select public.set_como_conheceu('instagram') $$, 'grava a origem');
select lives_ok($$ select public.set_como_conheceu('indicacao') $$, 'responder de novo troca');
select throws_ok($$ select public.set_como_conheceu('outdoor') $$, '23514', null, 'só as opções da tela');
select throws_ok($$ select * from private.como_conheceu $$, '42501', null, 'o app não lê as respostas');
select pg_temp.sair();
select is((select resposta from private.como_conheceu where user_id = '00000000-0000-4000-a000-0000000000b1'), 'indicacao', 'uma linha por pessoa, com a última');

-- 2. Bia cria a casa e uma tarefa que reveza com quem entrar
select pg_temp.entrar('00000000-0000-4000-a000-0000000000b1');
with h as (select * from public.create_household('Ninho', 'Bia')) insert into ids select 'casa', h.id, h.invite_code from h;
with x as (insert into tasks (household_id, title, due_date, recurrence_days, opts, assigned_to, created_by)
           values (my_household(), 'Tirar o lixo', current_date, 7, '{"w":[2,5],"rj":true}', auth.uid(), auth.uid()) returning id)
insert into ids (nome, id) select 'lixo', id from x;
select throws_ok($$ insert into tasks (household_id, title, due_date, opts) values (my_household(), 'x', current_date, '{"rj":1}') $$,
  '23514', null, 'rj só aceita true');
select pg_temp.sair();

-- 3. Léo entra pelo código: vai para a vez, depois da Bia
select pg_temp.entrar('00000000-0000-4000-a000-0000000000b2');
select public.join_household((select codigo from ids where nome = 'casa'), 'Léo');
select pg_temp.sair();
select is((select opts -> 'r' from tasks where id = (select id from ids where nome = 'lixo')),
  '["00000000-0000-4000-a000-0000000000b1", "00000000-0000-4000-a000-0000000000b2"]'::jsonb, 'quem entrou vai para o fim da vez');

-- 4. Rui entra depois: fica em terceiro; a tarefa segue com a Bia
select pg_temp.entrar('00000000-0000-4000-a000-0000000000b3');
select public.join_household((select codigo from ids where nome = 'casa'), 'Rui');
select pg_temp.sair();
select is(jsonb_array_length((select opts -> 'r' from tasks where id = (select id from ids where nome = 'lixo'))), 3, 'o terceiro também entra na vez');
select is((select assigned_to from tasks where id = (select id from ids where nome = 'lixo')), '00000000-0000-4000-a000-0000000000b1'::uuid, 'a vez atual não muda');

-- 5. v199: Léo sai da casa e Ana entra: quem saiu deixa a vez, e não ocupa lugar no limite de 6
delete from members where user_id = '00000000-0000-4000-a000-0000000000b2';
select pg_temp.entrar('00000000-0000-4000-a000-0000000000b4');
select public.join_household((select codigo from ids where nome = 'casa'), 'Ana');
select pg_temp.sair();
select is((select opts -> 'r' from tasks where id = (select id from ids where nome = 'lixo')),
  '["00000000-0000-4000-a000-0000000000b1", "00000000-0000-4000-a000-0000000000b3", "00000000-0000-4000-a000-0000000000b4"]'::jsonb,
  'quem saiu sai da vez quando alguém entra');

select * from finish();
rollback;
