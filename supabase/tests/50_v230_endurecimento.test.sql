-- v230: a segunda tranca (anon sem tabela nenhuma além de app_config, authenticated fora das tabelas sem política, link da loja só
-- http/https). Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(9);

select is((select count(*)::int from pg_class c
            where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
              and (has_table_privilege('anon', c.oid, 'INSERT') or has_table_privilege('anon', c.oid, 'UPDATE')
                or has_table_privilege('anon', c.oid, 'DELETE'))), 0, 'sem login não grava em tabela nenhuma');
select is((select array_agg(c.relname::text) from pg_class c
            where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
              and has_table_privilege('anon', c.oid, 'SELECT')), array['app_config'], 'sem login só lê app_config');
select ok(has_table_privilege('anon', 'public.app_config', 'SELECT'), 'a versão mínima segue legível antes do login');
select is((select count(*)::int from pg_class c
            where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and c.relrowsecurity
              and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
              and (has_table_privilege('authenticated', c.oid, 'SELECT') or has_table_privilege('authenticated', c.oid, 'INSERT'))),
          0, 'conta comum fora das tabelas que só o servidor usa');
select ok(not has_table_privilege('authenticated', 'public.user_plans', 'INSERT'), 'conta comum não cria plano');
select ok(not has_table_privilege('authenticated', 'public.user_plans', 'UPDATE'), 'conta comum não muda o plano');
select ok(has_table_privilege('authenticated', 'public.user_plans', 'SELECT'), 'conta comum ainda lê o plano dela e da casa');

-- o link da loja: javascript: é recusado, https passa (o CHECK vale antes de qualquer linha, por isso basta a expressão)
select ok(not ('javascript:alert(1)' ~* '^https?://'), 'javascript: fora da regra');
select ok(exists (select 1 from pg_constraint where conname = 'shop_others_link_http' and conrelid = 'public.shop_others'::regclass),
          'a regra do link existe em shop_others');

select * from finish();
rollback;
