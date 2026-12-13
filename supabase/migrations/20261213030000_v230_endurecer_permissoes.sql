-- v230: endurecer as permissões do banco (pente fino de segurança, Gus 13/12/2026, thread "Proteger o Homya contra vazamentos e invasões").
-- Nada muda para quem usa o app: o RLS já barrava tudo isto. É a segunda tranca, para o dia em que uma política sair errada.
-- 1) Quem não entrou (anon): não grava em tabela nenhuma do public e só lê app_config (a versão mínima e as chaves do app, lidas antes
--    do login). Tabelas novas deixam de nascer com permissão para anon (as políticas novas são sempre para authenticated).
-- 2) Quem entrou (authenticated): sem permissão nas tabelas que não têm política nenhuma (só o servidor mexe nelas) e sem gravar
--    em user_plans (o plano só muda pelo servidor: loja, admin, presente).
-- 3) shop_others.link (o "Link da loja" de Outras compras): só http:// ou https://. Um link "javascript:" de alguém da casa abriria
--    código no navegador de quem tocasse em "Abrir o link". Em produção, 13/12: 0 links gravados, nenhum fora da regra.
-- Desfazer: grant select, insert, update, delete on <tabela> to anon (o que era antes); alter table public.shop_others drop constraint
-- shop_others_link_http; alter default privileges for role postgres in schema public grant all on tables to anon.

-- 1) anon
do $$
declare t record;
begin
  for t in
    select c.oid::regclass as r, c.relname
      from pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
  loop
    execute format('revoke insert, update, delete, truncate, references, trigger on %s from anon', t.r);
    if t.relname <> 'app_config' then
      execute format('revoke select on %s from anon', t.r);
    end if;
  end loop;
end $$;
revoke usage, select, update on all sequences in schema public from anon;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;

-- 2) authenticated: tabelas com RLS ligado e nenhuma política (o servidor lê e grava com a chave dele)
do $$
declare t record;
begin
  for t in
    select c.oid::regclass as r
      from pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and c.relrowsecurity
       and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
  loop
    execute format('revoke select, insert, update, delete, truncate, references, trigger on %s from authenticated', t.r);
  end loop;
end $$;
revoke insert, update, delete on public.user_plans from authenticated;

-- 3) o link da loja só abre página da web
alter table public.shop_others drop constraint if exists shop_others_link_http;
alter table public.shop_others add constraint shop_others_link_http check (link is null or link ~* '^https?://');
