-- v223 (conector ampliado): Desfazer no registro, chave de pedido (idempotência), ritmo por minuto e trocar a lista numa transação só.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(20);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a223-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana223@teste.invalid'),
  ('00000000-0000-4000-a223-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bia223@teste.invalid');

create function pg_temp.entrar(u uuid, flag boolean) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated',
           'app_metadata', json_build_object('homya_2', flag))::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid, boolean), pg_temp.sair() to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

-- 1) Registro com Desfazer: a dona marca desfeito_em e guarda o desfazer; não muda o resumo; outra pessoa não mexe
select pg_temp.entrar('00000000-0000-4000-a223-000000000001', true);
insert into public.h2_registro(cliente, bloco, resumo, alvo) values ('c1', 'criar_conta', 'Criou a conta Luz', 'bills');
select is((select alvo from public.h2_registro limit 1), 'bills', 'alvo aceita contas (bills)');
select lives_ok($$ update public.h2_registro set desfazer = '{"bloco":"apagar_conta","args":{}}', desfeito_em = now() $$, 'a dona grava o desfazer e o desfeito');
select throws_ok($$ update public.h2_registro set resumo = 'mudado' $$, '42501', null, 'o resumo segue sem edição');
select throws_ok($$ insert into public.h2_registro(cliente, bloco, resumo, alvo) values ('c1', 'x_y', 'z', 'auth_users') $$, '23514', null, 'alvo fora da lista recusa');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a223-000000000002', true);
update public.h2_registro set desfeito_em = null;
select pg_temp.sair();
select ok((select desfeito_em is not null from public.h2_registro limit 1), 'outra pessoa não mexe no registro da Ana');

-- 2) Chave do pedido
select pg_temp.entrar('00000000-0000-4000-a223-000000000001', true);
select lives_ok($$ insert into public.h2_pedidos(chave, bloco) values ('pedido-0001', 'criar_tarefa') $$, 'grava a chave');
select throws_ok($$ insert into public.h2_pedidos(chave, bloco) values ('pedido-0001', 'criar_tarefa') $$, '23505', null, 'a mesma chave não entra duas vezes');
select lives_ok($$ update public.h2_pedidos set resposta = '{"t":"ok"}' where chave = 'pedido-0001' $$, 'guarda a resposta');
select throws_ok($$ update public.h2_pedidos set bloco = 'outro' $$, '42501', null, 'só a resposta muda');
select throws_ok($$ insert into public.h2_pedidos(chave, bloco) values ('curta', 'anotar') $$, '23514', null, 'chave fora do formato recusa');
select throws_ok($$ insert into public.h2_pedidos(owner_id, chave, bloco) values ('00000000-0000-4000-a223-000000000002', 'pedido-0002', 'anotar') $$, '42501', null, 'não grava em nome de outra pessoa');
insert into public.h2_pedidos(chave, bloco, created_at) values ('pedido-velho', 'anotar', now() - interval '25 hours');
insert into public.h2_pedidos(chave, bloco) values ('pedido-0003', 'anotar');
select is((select count(*)::int from public.h2_pedidos where chave = 'pedido-velho'), 0, 'descarta o pedido de mais de 24 h');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a223-000000000002', false);
select is((select count(*)::int from public.h2_pedidos), 0, 'outra pessoa não vê as chaves da Ana');
select throws_ok($$ insert into public.h2_pedidos(chave, bloco) values ('pedido-0004', 'anotar') $$, '42501', null, 'sem a flag não grava');
select pg_temp.sair();

-- 3) Ritmo: com teto 3, a 4ª chamada no minuto é recusada; sem login, nunca
select pg_temp.entrar('00000000-0000-4000-a223-000000000001', true);
select ok(public.h2_ritmo(3) and public.h2_ritmo(3) and public.h2_ritmo(3), 'três chamadas passam');
select ok(not public.h2_ritmo(3), 'a quarta no mesmo minuto é recusada');
select pg_temp.sair();

-- 4) Trocar a lista numa transação só, com o RLS da pessoa
select pg_temp.entrar('00000000-0000-4000-a223-000000000001', true);
insert into ids select 'casa', (public.create_household('Casa 223', 'Ana')).id;
insert into shopping_items (household_id, title, added_by) select (select id from ids where nome = 'casa'), t, auth.uid() from unnest(array['Arroz', 'Feijão', 'Café']) t;
select is(
  public.h2_trocar_lista((select id from ids where nome = 'casa'), 'mercado',
    (select array_agg(id) from shopping_items where title in ('Feijão', 'Café')), '[{"nome":"Ovos","quantidade":"12"}]'::jsonb),
  '{"postos": 1, "tirados": 2}'::jsonb, 'troca: entra 1, saem 2');
select is((select string_agg(title, ',' order by title) from shopping_items where household_id = (select id from ids where nome = 'casa')), 'Arroz,Ovos', 'a lista ficou como a nova');
select throws_ok(
  $$ select public.h2_trocar_lista((select id from ids where nome = 'casa'), 'mercado', (select array_agg(id) from shopping_items), (select jsonb_agg(jsonb_build_object('nome', 'x' || g)) from generate_series(1, 61) g)) $$,
  '22023', null, 'lista grande demais recusa (e nada sai)');
insert into ids select 'item:' || title, id from shopping_items where household_id = (select id from ids where nome = 'casa');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a223-000000000002', true);
select public.h2_trocar_lista((select id from ids where nome = 'casa'), 'mercado', (select array_agg(id) from ids where nome like 'item:%'), '[]'::jsonb);
select pg_temp.sair();
select is((select count(*)::int from shopping_items where household_id = (select id from ids where nome = 'casa')), 2, 'quem não mora na casa não tira nada (RLS)');

select * from finish();
rollback;
