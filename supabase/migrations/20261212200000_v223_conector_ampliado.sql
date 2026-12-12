-- v223: o conector do Homya ampliado (MCP, lote 3; Gus 12/12/2026 "Seguir os 4 lotes", DEC-M-119).
-- Tudo continua com o login da própria pessoa (RLS); nada aqui abre acesso novo a dados de outra pessoa ou de outra casa.
-- 1) h2_registro ganha o Desfazer pelo conector: `desfazer` (o bloco e os argumentos que voltam a mudança, montados pelo servidor antes
--    de mudar) e `desfeito_em`. A dona só pode mexer nessas duas colunas, e só no próprio registro. `alvo` aceita mais tabelas.
-- 2) public.h2_pedidos: a chave de cada pedido (idempotência). O mesmo pedido mandado de novo (a IA ou o WhatsApp repetindo depois de
--    um erro de rede) devolve a mesma resposta em vez de fazer de novo. Só a própria pessoa vê; guarda 24 h e até 500 por pessoa
--    (descarta o mais antigo, regra de 16/11: não subir limite).
-- 3) public.h2_ritmo(): no máximo 120 chamadas por minuto por pessoa no conector (freio contra uma IA presa num laço).
-- 4) public.h2_trocar_lista(): trocar a lista de compras (ou outra lista) numa transação só: ou muda tudo, ou nada.
--    security invoker: valem o RLS e os gatilhos de sempre da pessoa.
-- Desfazer: drop function public.h2_trocar_lista(uuid, text, uuid[], jsonb, jsonb, boolean); drop function public.h2_ritmo(integer);
--   drop table private.h2_ritmo; drop table public.h2_pedidos; drop function private.h2_pedidos_aparar();
--   drop policy h2_registro_desfazer on public.h2_registro; revoke update on public.h2_registro from authenticated;
--   alter table public.h2_registro drop column desfazer, drop column desfeito_em; e a check antiga do alvo (tasks, events, shopping_items, notes).

-- 1) Registro com Desfazer
alter table public.h2_registro
  add column if not exists desfazer jsonb check (desfazer is null or (jsonb_typeof(desfazer) = 'object' and pg_column_size(desfazer) <= 8000)),
  add column if not exists desfeito_em timestamptz;
alter table public.h2_registro drop constraint if exists h2_registro_alvo_check;
alter table public.h2_registro add constraint h2_registro_alvo_check check (alvo in (
  'tasks', 'events', 'shopping_items', 'notes', 'bills', 'expenses', 'goals', 'movies', 'house_posts', 'memory_facts', 'shop_others',
  'income_extras', 'settlements', 'fuel_logs', 'purchases', 'shopping_templates', 'pockets'));
grant update (desfazer, desfeito_em) on public.h2_registro to authenticated;
drop policy if exists h2_registro_desfazer on public.h2_registro;
create policy h2_registro_desfazer on public.h2_registro for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

-- 2) Idempotência
create table if not exists public.h2_pedidos (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave text not null check (chave ~ '^[A-Za-z0-9._:-]{8,80}$'),
  bloco text not null check (bloco ~ '^[a-z_]{2,40}$'),
  resposta jsonb check (resposta is null or pg_column_size(resposta) <= 16000),
  created_at timestamptz not null default now(),
  primary key (owner_id, chave)
);
alter table public.h2_pedidos enable row level security;
revoke all on public.h2_pedidos from public, anon, authenticated;
grant select, insert, delete on public.h2_pedidos to authenticated;
grant update (resposta) on public.h2_pedidos to authenticated;
drop policy if exists h2_pedidos_ler on public.h2_pedidos;
create policy h2_pedidos_ler on public.h2_pedidos for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists h2_pedidos_gravar on public.h2_pedidos;
create policy h2_pedidos_gravar on public.h2_pedidos for insert to authenticated
  with check ((select auth.uid()) = owner_id and (select private.h2_liberado()));
drop policy if exists h2_pedidos_responder on public.h2_pedidos;
create policy h2_pedidos_responder on public.h2_pedidos for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists h2_pedidos_apagar on public.h2_pedidos;
create policy h2_pedidos_apagar on public.h2_pedidos for delete to authenticated using ((select auth.uid()) = owner_id);

create or replace function private.h2_pedidos_aparar()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.h2_pedidos p
   where p.owner_id = new.owner_id
     and (p.created_at < now() - interval '24 hours'
          or p.chave in (select x.chave from public.h2_pedidos x where x.owner_id = new.owner_id
                          order by x.created_at desc, x.chave desc offset 500));
  return null;
end $$;
revoke all on function private.h2_pedidos_aparar() from public, anon, authenticated;
drop trigger if exists h2_pedidos_aparar on public.h2_pedidos;
create trigger h2_pedidos_aparar after insert on public.h2_pedidos
  for each row execute function private.h2_pedidos_aparar();

-- 3) Ritmo do conector
create table if not exists private.h2_ritmo (
  user_id uuid not null references auth.users(id) on delete cascade,
  minuto timestamptz not null,
  n integer not null default 0,
  primary key (user_id, minuto)
);
alter table private.h2_ritmo enable row level security;
revoke all on private.h2_ritmo from public, anon, authenticated;

create or replace function public.h2_ritmo(p_max integer default 120)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  agora timestamptz := date_trunc('minute', now());
  total integer;
begin
  if eu is null then return false; end if;
  delete from private.h2_ritmo where user_id = eu and minuto < agora - interval '10 minutes';
  insert into private.h2_ritmo as r (user_id, minuto, n) values (eu, agora, 1)
    on conflict (user_id, minuto) do update set n = r.n + 1
    returning n into total;
  return total <= least(greatest(coalesce(p_max, 120), 1), 600);
end $$;
revoke all on function public.h2_ritmo(integer) from public, anon;
grant execute on function public.h2_ritmo(integer) to authenticated;

-- 4) Trocar a lista numa transação só
create or replace function public.h2_trocar_lista(
  p_casa uuid, p_lista text, p_sai uuid[], p_entra jsonb, p_muda jsonb default '[]'::jsonb, p_privada boolean default true)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  eu uuid := auth.uid();
  tirados integer := 0;
  postos integer := 0;
begin
  if eu is null then raise exception 'sem login' using errcode = '42501'; end if;
  if coalesce(cardinality(p_sai), 0) > 1000 or jsonb_typeof(coalesce(p_entra, '[]')) <> 'array' or jsonb_array_length(coalesce(p_entra, '[]')) > 60
     or jsonb_typeof(coalesce(p_muda, '[]')) <> 'array' or jsonb_array_length(coalesce(p_muda, '[]')) > 60 then
    raise exception 'lista grande demais' using errcode = '22023';
  end if;
  if p_lista is null or lower(btrim(p_lista)) = 'mercado' then
    insert into shopping_items (household_id, title, quantity, added_by, checked, checked_at, price)
      select p_casa, left(btrim(e.nome), 60), nullif(left(btrim(coalesce(e.quantidade, '')), 20), ''), eu, false, null, null
        from jsonb_to_recordset(coalesce(p_entra, '[]')) as e(nome text, quantidade text)
       where coalesce(btrim(e.nome), '') <> '';
    get diagnostics postos = row_count;
    update shopping_items s set quantity = nullif(left(btrim(coalesce(m.quantidade, '')), 20), ''), updated_at = now()
      from jsonb_to_recordset(coalesce(p_muda, '[]')) as m(id uuid, quantidade text)
     where s.id = m.id and s.household_id = p_casa;
    delete from shopping_items where household_id = p_casa and id = any(coalesce(p_sai, '{}'));
    get diagnostics tirados = row_count;
  else
    insert into shop_others (household_id, list, title, private, price, link, done, done_at, created_by, repeat_days, repeat_until, room)
      select p_casa, left(btrim(p_lista), 40), left(btrim(e.nome), 80), coalesce(p_privada, true), null, null, false, null, eu, null, null, null
        from jsonb_to_recordset(coalesce(p_entra, '[]')) as e(nome text)
       where coalesce(btrim(e.nome), '') <> '';
    get diagnostics postos = row_count;
    delete from shop_others where household_id = p_casa and id = any(coalesce(p_sai, '{}'));
    get diagnostics tirados = row_count;
  end if;
  return jsonb_build_object('postos', postos, 'tirados', tirados);
end $$;
revoke all on function public.h2_trocar_lista(uuid, text, uuid[], jsonb, jsonb, boolean) from public, anon;
grant execute on function public.h2_trocar_lista(uuid, text, uuid[], jsonb, jsonb, boolean) to authenticated;
