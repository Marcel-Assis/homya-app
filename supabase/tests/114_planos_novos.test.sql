-- v202: os planos novos (Gus 06/12/2026, DEC-M-052): Plus Casa x Só Eu, Grátis com 3 pedidos de boas-vindas uma vez só, busca vale 3,
-- presente de 14 dias uma vez por pessoa e por casa, pacote +50 sem contar o mesmo evento duas vezes. Pessoas de mentira, tudo se desfaz.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(18);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000d1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'soeu@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000d2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mora@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000d3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'gratis3@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000d4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'outra@teste.invalid');
insert into public.households (id, name) values ('00000000-0000-4000-a000-0000000000c1', 'Casa de teste');
insert into public.members (user_id, household_id, display_name) values
  ('00000000-0000-4000-a000-0000000000d1', '00000000-0000-4000-a000-0000000000c1', 'Um'),
  ('00000000-0000-4000-a000-0000000000d2', '00000000-0000-4000-a000-0000000000c1', 'Dois');
-- d1 assina o Só Eu (casa = false)
insert into public.user_plans (user_id, tier, until, lifetime, source, casa, updated_at)
  values ('00000000-0000-4000-a000-0000000000d1', 'plus', now() + interval '30 days', false, 'apple', false, now());

create function pg_temp.pedir(u uuid) returns jsonb language sql as $$
  select public.assistente_ia_reservar_pedido(u, 1000, 1000000000, 3, 300, 'teste', 10, 100)
$$;
create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;

-- 1. Só Eu: a pessoa tem o Plus com 100 pedidos; quem mora com ela segue no Grátis
select ok(private.plus_de('00000000-0000-4000-a000-0000000000d1'), 'Só Eu: quem assinou tem o Plus');
select ok(not private.plus_de('00000000-0000-4000-a000-0000000000d2'), 'Só Eu: quem mora junto não ganha o Plus');
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000d1') ->> 'limite')::int, 100, 'Só Eu: 100 pedidos');
select is(private.grupo_da_ia('00000000-0000-4000-a000-0000000000d1'), array['00000000-0000-4000-a000-0000000000d1'::uuid], 'Só Eu: a cota é só da pessoa');

-- 2. Casa: libera quem mora junto e soma no mesmo pacote de 300
update public.user_plans set casa = true where user_id = '00000000-0000-4000-a000-0000000000d1';
select ok(private.plus_de('00000000-0000-4000-a000-0000000000d2'), 'Casa: quem mora junto tem o Plus');
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000d2') ->> 'limite')::int, 300, 'Casa: 300 pedidos');
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000d1') ->> 'usados')::int, 3, 'Casa: os pedidos da casa somam juntos');

-- 3. Busca na web vale 3 pedidos
-- (desde a v239 a reserva pede o peso da busca, e o acerto não passa dele)
select public.assistente_ia_reconciliar((public.assistente_ia_reservar_pedido('00000000-0000-4000-a000-0000000000d1', 1000, 1000000000, 3, 300, 'teste', 10, 100, p_pedidos => 3) ->> 'id')::bigint, 10, 10, 100, 10, 'ok', 3);
select is((public.assistente_ia_uso('00000000-0000-4000-a000-0000000000d1', 3, 300, 10, 100) ->> 'usados')::int, 6, 'a busca conta 3 pedidos');

-- 4. Grátis: 3 pedidos de boas-vindas, uma vez só (pedido antigo também conta)
insert into private.ai_usage(owner_id, modelo, custo_micro, resultado, em) values ('00000000-0000-4000-a000-0000000000d3', 'x', 0, 'ok', now() - interval '60 days');
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000d3') ->> 'usados')::int, 2, 'grátis: conta os pedidos de sempre');
select ok(pg_temp.pedir('00000000-0000-4000-a000-0000000000d3') ->> 'id' is not null, 'grátis: o terceiro passa');
select is(pg_temp.pedir('00000000-0000-4000-a000-0000000000d3') ->> 'motivo', 'pessoa', 'grátis: o quarto não passa, nem no mês seguinte');

-- 5. Presente de 14 dias: uma vez por pessoa e por casa; quem tem Plus não precisa
-- desligado por padrão (v244, DEC-M-262): sem a chave flags.presente, ninguém abre
update public.app_config set value = value - 'presente' where key = 'flags';
select pg_temp.entrar('00000000-0000-4000-a000-0000000000d4');
select is(public.abrir_presente() ->> 'motivo', 'desligado', 'presente: desligado, não abre');
select pg_temp.sair();
insert into public.app_config (key, value) values ('flags', '{"presente": true}')
  on conflict (key) do update set value = public.app_config.value || '{"presente": true}';
select pg_temp.entrar('00000000-0000-4000-a000-0000000000d4');
select ok((public.abrir_presente() ->> 'ok')::boolean, 'presente: abre para quem nunca teve');
select is(public.abrir_presente() ->> 'motivo', 'ja_tem_plus', 'presente: não abre de novo durante o presente');
select pg_temp.sair();
select ok(private.teste_de('00000000-0000-4000-a000-0000000000d4'), 'presente: conta como teste (10 pedidos)');
update public.user_plans set until = now() - interval '1 day' where user_id = '00000000-0000-4000-a000-0000000000d4';
select pg_temp.entrar('00000000-0000-4000-a000-0000000000d4');
select is(public.abrir_presente() ->> 'motivo', 'ja_usou', 'presente: depois que acaba, não abre de novo');
select pg_temp.sair();

-- 6. Pacote +50: soma no mês, uma vez por evento da loja
select ok(public.ia_somar_pacote('00000000-0000-4000-a000-0000000000d1', 'ev-1'), 'pacote: soma 50');
select ok(not public.ia_somar_pacote('00000000-0000-4000-a000-0000000000d1', 'ev-1'), 'pacote: o mesmo evento não soma de novo');

select * from finish();
