-- Estrutura do banco: o que a linha de base garante e que uma migração nova só muda de propósito.
-- Roda no banco local descartável (npm run banco:testar), nunca em produção.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(10);

-- 1. Toda tabela de public tem RLS ligado (AGENTS.md: regra do banco nunca fica só no app).
-- As 3 de private (enfeites_livres, house_rev, rpc_ops) não têm RLS, mas ninguém do app tem permissão nelas (teste 6).
select is(
  (select array_agg(c.relname order by c.relname) from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity),
  null, 'toda tabela de public tem RLS ligado');

-- 2 a 4. A foto de produção de 24/11 (docs/product/banco.md): mudou de propósito? atualize o número aqui e lá.
select is((select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'), 96, '96 tabelas em public (v190: memory_facts, assistant_runs; v191: h2_registro; v192: saem as 3 das moedas; v203: semanas_ia; v209: shop_lists; v217: money_coach; v223: h2_pedidos; v224: habit_duos; v225: day_closes; v228: recipes, meals; v229: pets; v232: mya_days; v241: nivo_ligacao, nivo_hoje)');
select cmp_ok((select count(*)::int from pg_policies where schemaname = 'public'), '>=', 169, 'pelo menos as 169 políticas de public');
select cmp_ok((select count(*)::int from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace)), '>=', 226, 'pelo menos as 226 funções');

-- 5. Quem não entrou (anon) só executa as funções puras de calendário e liga (lista fechada)
select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p
    where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')),
  array['admin_canal', 'admin_surface', 'league_down_n', 'league_marks', 'league_of_pts', 'league_zone_n',
        'month_start_sp', 'next_market_day', 'week_start_sp'],
  'anon só executa a lista conhecida de funções');

-- 6. O esquema private é fechado: anon nem entra nele; nenhuma tabela dele é legível pelo app
select ok(not has_schema_privilege('anon', 'private', 'usage'), 'anon não usa o esquema private');
select is(
  (select count(*)::int from pg_class c where c.relnamespace = 'private'::regnamespace and c.relkind = 'r'
    and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))),
  0, 'nenhuma tabela de private é legível pelo app');

-- 7. Tabelas só do servidor: sem leitura para quem entrou (support_codes tem a permissão, mas RLS sem política barra as linhas)
select is(
  (select array_agg(t order by t) from unnest(array['push_queue', 'push_log', 'write_quota', 'join_attempts']) t
    where has_table_privilege('authenticated', 'public.' || t, 'select')),
  null, 'filas e cotas não são legíveis pelo app');

-- 8. Função SECURITY DEFINER sempre fixa o search_path (evita sequestro por objeto de mesmo nome)
select is(
  (select array_agg(n.nspname || '.' || p.proname order by 1) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prosecdef
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
  null, 'toda SECURITY DEFINER tem search_path fixo');

-- 9. Os agendamentos de produção existem (nome e horário)
select cmp_ok((select count(*)::int from cron.job), '>=', 15, 'os 15 agendamentos do pg_cron (v192: sai homya-moedas)');

select * from finish();
rollback;
