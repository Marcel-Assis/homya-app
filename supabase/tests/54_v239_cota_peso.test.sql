-- v239: a reserva da Mya guarda o peso (a busca na web vale 3). Com saldo 1, 2, 3 e 6, duas conversas seguidas com busca nunca deixam
-- o saldo negativo: o que não cabe com busca reserva 1 (sem busca) e o que não cabe nem 1 para. Pessoas de mentira, tudo se desfaz.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(12);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000238d1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'peso@teste.invalid');
insert into public.households (id, name) values ('00000000-0000-4000-a000-0000000238c1', 'Casa do peso');
insert into public.members (user_id, household_id, display_name) values ('00000000-0000-4000-a000-0000000238d1', '00000000-0000-4000-a000-0000000238c1', 'Peso');
-- Só Eu com 100 pedidos; o saldo de cada caso sai de pedidos já gastos no mês
insert into public.user_plans (user_id, tier, until, lifetime, source, casa, updated_at)
  values ('00000000-0000-4000-a000-0000000238d1', 'plus', now() + interval '30 days', false, 'apple', false, now());

create function pg_temp.saldo(n int) returns void language plpgsql as $$
begin
  delete from private.ai_usage where owner_id = '00000000-0000-4000-a000-0000000238d1';
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado, pedidos)
    select '00000000-0000-4000-a000-0000000238d1', 'x', 0, 'ok', 1 from generate_series(1, 100 - n);
end $$;
create function pg_temp.reservar() returns jsonb language sql as $$
  select public.assistente_ia_reservar_pedido('00000000-0000-4000-a000-0000000238d1', 1000, 1000000000, 0, 300, 'teste', 10, 100, null, null, 3)
$$;
create function pg_temp.usados() returns int language sql as $$
  select (public.assistente_ia_uso('00000000-0000-4000-a000-0000000238d1', 0, 300, 10, 100) ->> 'usados')::int
$$;
/* duas conversas seguidas (a trava do banco as põe em fila, como duas ao mesmo tempo), cada uma acertando com a busca (3) */
create function pg_temp.duas() returns int language plpgsql as $$
declare a jsonb := pg_temp.reservar(); b jsonb := pg_temp.reservar(); n int := 0;
begin
  if a ->> 'id' is not null then perform public.assistente_ia_reconciliar((a ->> 'id')::bigint, 1, 1, 1, 1, 'ok', 3); n := n + 1; end if;
  if b ->> 'id' is not null then perform public.assistente_ia_reconciliar((b ->> 'id')::bigint, 1, 1, 1, 1, 'ok', 3); n := n + 1; end if;
  return n;
end $$;

select pg_temp.saldo(1);
select is(pg_temp.duas(), 1, 'saldo 1: só uma conversa passa');
select is(pg_temp.usados(), 100, 'saldo 1: a busca não passa do saldo (fica em 100)');

select pg_temp.saldo(2);
select is(pg_temp.duas(), 2, 'saldo 2: as duas passam, sem busca');
select is(pg_temp.usados(), 100, 'saldo 2: nunca passa de 100');

select pg_temp.saldo(3);
select is((pg_temp.reservar() ->> 'pedidos')::int, 3, 'saldo 3: a primeira reserva já pede a busca');
select is((pg_temp.reservar() ->> 'id') is null, true, 'saldo 3: com a primeira em aberto, a segunda não cabe');

select pg_temp.saldo(3);
select is(pg_temp.duas(), 1, 'saldo 3: no máximo uma busca');
select is(pg_temp.usados(), 100, 'saldo 3: fecha em 100');

select pg_temp.saldo(6);
select is(pg_temp.duas(), 2, 'saldo 6: duas buscas');
select is(pg_temp.usados(), 100, 'saldo 6: fecha em 100');

-- resposta comum depois de reservar 3: conta 1
select pg_temp.saldo(6);
select public.assistente_ia_reconciliar((pg_temp.reservar() ->> 'id')::bigint, 1, 1, 1, 1, 'ok', 1);
select is(pg_temp.usados(), 95, 'reservou 3, respondeu sem buscar: conta 1');
-- o acerto não passa do reservado
select public.assistente_ia_reconciliar((public.assistente_ia_reservar_pedido('00000000-0000-4000-a000-0000000238d1', 1000, 1000000000, 0, 300, 'teste', 10, 100) ->> 'id')::bigint, 1, 1, 1, 1, 'ok', 3);
select is(pg_temp.usados(), 96, 'reserva de 1 não vira 3 no acerto');

select * from finish();
