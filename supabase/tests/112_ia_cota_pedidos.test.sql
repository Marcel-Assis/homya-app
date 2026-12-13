-- v195: cota de pedidos da IA (Grátis 10, Plus 400, extras do mês, teto geral em custo). Só o servidor chama.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(13);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000e1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'gratis@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000e2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'plus@teste.invalid');
insert into public.user_plans (user_id, tier, until, lifetime, source, updated_at)
  values ('00000000-0000-4000-a000-0000000000e2', 'plus', null, true, 'admin', now());

create function pg_temp.pedir(u uuid, teto bigint default 1000000000) returns jsonb language sql as $$
  select public.assistente_ia_reservar_pedido(u, 1000, teto, 3, 5, 'teste')
$$;

-- 1. Grátis: três pedidos passam, o quarto avisa o limite da pessoa
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000e1') ->> 'usados')::int, 1, 'primeiro pedido conta 1');
select pg_temp.pedir('00000000-0000-4000-a000-0000000000e1'), pg_temp.pedir('00000000-0000-4000-a000-0000000000e1');
select is(pg_temp.pedir('00000000-0000-4000-a000-0000000000e1') ->> 'motivo', 'pessoa', 'grátis: o quarto bate o limite');
select is((select count(*)::int from private.ai_usage where owner_id = '00000000-0000-4000-a000-0000000000e1' and resultado = 'limite'), 1, 'o limite fica no livro, sem custo');

-- 2. Falha do servidor não conta como pedido
update private.ai_usage set resultado = 'falha' where id = (select min(id) from private.ai_usage where owner_id = '00000000-0000-4000-a000-0000000000e1');
select ok(pg_temp.pedir('00000000-0000-4000-a000-0000000000e1') ->> 'id' is not null, 'com uma falha devolvida, mais um pedido passa');

-- 3. O pacote extra do mês soma ao limite
insert into private.ai_pedidos_extra (owner_id, mes, quantidade, origem)
  values ('00000000-0000-4000-a000-0000000000e1', date_trunc('month', now())::date, 2, 'cortesia');
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000e1') ->> 'limite')::int, 5, 'extras somam ao limite (3 + 2)');
select throws_ok($$ insert into private.ai_pedidos_extra (owner_id, mes, quantidade, origem)
  values ('00000000-0000-4000-a000-0000000000e1', '2026-12-15', 1, 'compra') $$, '23514', null, 'o mês do pacote é sempre o dia 1');

-- 4. Plus tem o limite maior
select ok((pg_temp.pedir('00000000-0000-4000-a000-0000000000e2') ->> 'plus')::boolean, 'plus reconhecido');
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000e2') ->> 'limite')::int, 5, 'plus usa o limite do Plus');

-- 5. O teto geral pausa o cofre do presente e do Grátis, antes do limite da pessoa; quem tem o Plus tem o cofre dele (v231)
select is(pg_temp.pedir('00000000-0000-4000-a000-0000000000e1', 1) ->> 'motivo', 'geral', 'teto geral pausa a IA');
select isnt(coalesce(pg_temp.pedir('00000000-0000-4000-a000-0000000000e2', 1) ->> 'motivo', ''), 'geral', 'teto geral não pausa quem tem o Plus');

-- 6. A leitura do uso (v196) bate com a reserva e não gasta pedido
select is(public.assistente_ia_uso('00000000-0000-4000-a000-0000000000e1', 3, 5) ->> 'limite', '5', 'uso: limite com o pacote extra');
select is(public.assistente_ia_uso('00000000-0000-4000-a000-0000000000e1', 3, 5) ->> 'usados',
          public.assistente_ia_uso('00000000-0000-4000-a000-0000000000e1', 3, 5) ->> 'usados', 'ler o uso não conta pedido');

-- 7. Ninguém de fora chama a função
set local role authenticated;
select throws_ok($$ select public.assistente_ia_reservar_pedido('00000000-0000-4000-a000-0000000000e1', 1, 1, 1, 1, 'x') $$, '42501', null, 'só o servidor reserva');
reset role;

select * from finish();
rollback;
