-- v190 (Homya 2.0, assistente): flag deny-by-default, memória só da pessoa, registro idempotente, teto de custo só no servidor.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(22);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'liberada@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'outra@teste.invalid');

create function pg_temp.entrar(u uuid, flag boolean) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated',
           'app_metadata', json_build_object('homya_assistente', flag),
           'user_metadata', json_build_object('homya_assistente', true))::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid, boolean), pg_temp.sair() to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

-- 1. Sem a flag (mesmo com user_metadata, que a pessoa edita), tudo recusa
select pg_temp.entrar('00000000-0000-4000-a000-0000000000b2', false);
select ok(not private.assistente_liberado(), 'sem flag em app_metadata: não liberado (user_metadata não conta)');
select throws_ok($$ select public.assistente_memoria_salvar(null, 'preferencia', 'tecido', 'algodão', null, 1) $$, '42501', null, 'sem flag: não salva memória');
select throws_ok($$ select public.assistente_registrar(gen_random_uuid(), current_date, array['criar_tarefa'], 1, 0) $$, '42501', null, 'sem flag: não registra execução');
select throws_ok($$ insert into public.memory_facts(owner_id, categoria, chave, valor) values (auth.uid(), 'outro', 'x', 'y') $$, '42501', null, 'tabela: ninguém grava direto');
select pg_temp.sair();

-- 2. Com a flag: salva, edita com versão (CAS), apaga
select pg_temp.entrar('00000000-0000-4000-a000-0000000000a1', true);
select ok(private.assistente_liberado(), 'com flag: liberado');
insert into ids select 'fato', (public.assistente_memoria_salvar(null, 'preferencia', 'tecido', 'algodão', null, 1)).id;
select is((select valor from public.memory_facts where id = (select id from ids where nome = 'fato')), 'algodão', 'salva a memória');
select throws_ok($$ select public.assistente_memoria_salvar(null, 'preferencia', 'tecido', 'linho', null, 1) $$, '23505', null, 'mesma chave não duplica');
select is((public.assistente_memoria_salvar((select id from ids where nome = 'fato'), 'preferencia', 'tecido', 'percal', null, 1)).versao, 2, 'edita com a versão certa');
select throws_ok(format($$ select public.assistente_memoria_salvar(%L, 'preferencia', 'tecido', 'seda', null, 1) $$, (select id from ids where nome = 'fato')), '40001', null, 'versão velha é recusada (outro aparelho)');
select throws_ok($$ select public.assistente_memoria_salvar(null, 'saude', 'x', 'y', null, 1) $$, '23514', null, 'categoria fora da lista é recusada');
select throws_ok($$ select public.assistente_memoria_salvar(null, 'outro', 'x', repeat('a', 281), null, 1) $$, '23514', null, 'valor longo demais é recusado');

-- 3. Registro idempotente e feedback
insert into ids values ('run', gen_random_uuid());
select lives_ok(format($$ select public.assistente_registrar(%L, current_date, array['replanejar_dia'], 3, 0) $$, (select id from ids where nome = 'run')), 'registra a execução');
select lives_ok(format($$ select public.assistente_registrar(%L, current_date, array['replanejar_dia'], 3, 0) $$, (select id from ids where nome = 'run')), 'repetir o mesmo envio não falha');
select is((select count(*)::int from public.assistant_runs), 1, 'e não duplica');
select throws_ok($$ select public.assistente_registrar(gen_random_uuid(), current_date, array['pagar_conta'], 1, 0) $$, '22023', null, 'intenção desconhecida é recusada');
select ok(public.assistente_feedback((select id from ids where nome = 'run'), 'resolveu'), 'feedback gravado');
select pg_temp.sair();

-- 4. A outra pessoa não vê nem mexe no que é da primeira, mesmo com a flag
select pg_temp.entrar('00000000-0000-4000-a000-0000000000b2', true);
select is((select count(*)::int from public.memory_facts), 0, 'outra pessoa não lê a memória');
select is((select count(*)::int from public.assistant_runs), 0, 'outra pessoa não lê as execuções');
select ok(not public.assistente_memoria_apagar((select id from ids where nome = 'fato')), 'outra pessoa não apaga');
select ok(not public.assistente_feedback((select id from ids where nome = 'run'), 'nao'), 'outra pessoa não dá feedback no que não é dela');
select pg_temp.sair();

-- 5. Sem a flag, a dona ainda lê e apaga a própria memória (direito do titular)
select pg_temp.entrar('00000000-0000-4000-a000-0000000000a1', false);
select ok(public.assistente_memoria_apagar((select id from ids where nome = 'fato')), 'sem flag, a dona apaga a própria memória');
select pg_temp.sair();

-- 6. Custo: só o servidor
select ok(not has_function_privilege('authenticated', 'public.assistente_ia_reservar(uuid, bigint, bigint, bigint, text)', 'EXECUTE'), 'o app não reserva custo de IA');

select * from finish();
rollback;
