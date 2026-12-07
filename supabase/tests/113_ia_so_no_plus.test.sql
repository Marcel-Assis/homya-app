-- v200: a IA só no Plus (Gus 06/12/2026). Grátis com 0 pedidos; quem está só no teste grátis da loja tem a cota do teste,
-- contada nos últimos 7 dias; um Plus pago (ou do admin) na casa vale mais que o teste. Pessoas de mentira, tudo se desfaz.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'gratis2@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teste@teste.invalid');
insert into public.user_plans (user_id, tier, until, lifetime, source, teste, updated_at)
  values ('00000000-0000-4000-a000-0000000000f2', 'plus', now() + interval '7 days', false, 'apple', true, now());

create function pg_temp.pedir(u uuid) returns jsonb language sql as $$
  select public.assistente_ia_reservar_pedido(u, 1000, 1000000000, 0, 500, 'teste', 2)
$$;

-- 1. Grátis: nenhum pedido passa
select is(pg_temp.pedir('00000000-0000-4000-a000-0000000000f1') ->> 'motivo', 'pessoa', 'grátis: o primeiro já bate o limite (0)');
select is((public.assistente_ia_uso('00000000-0000-4000-a000-0000000000f1', 0, 500, 2) ->> 'limite')::int, 0, 'grátis: limite 0 no uso');

-- 2. No teste: a cota do teste, marcada como teste
select ok((pg_temp.pedir('00000000-0000-4000-a000-0000000000f2') ->> 'teste')::boolean, 'teste reconhecido');
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000f2') ->> 'limite')::int, 2, 'teste usa a cota do teste');
select is(pg_temp.pedir('00000000-0000-4000-a000-0000000000f2') ->> 'motivo', 'pessoa', 'teste: o terceiro bate o limite');

-- 3. Pedido de mais de 14 dias não conta no teste (v202: o presente dura 14 dias)
update private.ai_usage set em = now() - interval '15 days' where owner_id = '00000000-0000-4000-a000-0000000000f2';
select ok(pg_temp.pedir('00000000-0000-4000-a000-0000000000f2') ->> 'id' is not null, 'teste conta só os últimos 14 dias');

-- 4. O Plus dado pelo admin nunca é teste, mesmo com a marca antiga (v201)
update public.user_plans set source = 'admin', lifetime = true where user_id = '00000000-0000-4000-a000-0000000000f2';
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000f2') ->> 'limite')::int, 500, 'admin com marca antiga: limite do Plus');
update public.user_plans set source = 'apple', lifetime = false where user_id = '00000000-0000-4000-a000-0000000000f2';

-- 5. Pagou: deixa de ser teste e vale o Plus
update public.user_plans set teste = false where user_id = '00000000-0000-4000-a000-0000000000f2';
select is((pg_temp.pedir('00000000-0000-4000-a000-0000000000f2') ->> 'limite')::int, 500, 'pago: limite do Plus');

select * from finish();
rollback;
