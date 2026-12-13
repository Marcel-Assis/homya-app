-- v228: o cardápio da semana com receitas (Gus 13/12/2026, prints aprovados em project-files/cardapio-semana, DEC-M-130 e DEC-M-131).
-- Mora em Compras: cada um salva as receitas da casa (ou só suas), escolhe o que vai comer em cada dia, põe na lista do mercado o que
-- falta e, ao comer, anota as calorias na dieta (essa parte fica no registro da própria dieta, goal_entries, que já existe).
-- 1) public.recipes: a receita (nome, o que vai, porções, tempo, kcal da porção e como fazer). A casa ou só quem criou (private).
-- 2) public.meals: o prato de um dia (café, almoço, jantar ou lanche), da receita ou só pelo nome, quem cozinha e se já comeram.
-- As duas seguem as regras das listas de Compras (shop_lists, v209): a casa toda mexe no que é da casa, só quem criou vê e mexe no que é
-- só seu, o dependente sem a permissão de Compras ('shop') só lê, a cota de gravações vale (guard_writes) e o app relê pelo contador.
-- Desfazer: drop table public.meals; drop table public.recipes;

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  -- o que vai, uma linha por ingrediente ("600 g de peito de frango"): até 40 linhas
  items text[] not null default '{}' check (cardinality(items) <= 40 and char_length(array_to_string(items, '')) <= 3000),
  servings smallint check (servings is null or servings between 1 and 50),
  minutes smallint check (minutes is null or minutes between 1 and 1440),
  -- as kcal de uma porção (escritas pela pessoa ou contadas pelos alimentos que a dieta conhece)
  kcal smallint check (kcal is null or kcal between 0 and 5000),
  steps text check (steps is null or char_length(steps) <= 4000),
  private boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists recipes_house on public.recipes (household_id, created_at);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  day date not null,
  meal text not null default 'jantar' check (meal in ('cafe', 'almoco', 'jantar', 'lanche')),
  recipe_id uuid references public.recipes(id) on delete set null,
  -- o nome do prato: o da receita na hora de escolher, ou só um nome ("Pizza pedida")
  title text not null check (char_length(btrim(title)) between 1 and 80),
  cook uuid references auth.users(id) on delete set null,
  eaten boolean not null default false,
  private boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists meals_house_day on public.meals (household_id, day);
create index if not exists meals_recipe on public.meals (recipe_id) where recipe_id is not null;

-- RLS: a casa aberta; o que é só seu, só você
alter table public.recipes enable row level security;
alter table public.meals enable row level security;
do $$
declare t text;
begin
  foreach t in array array['recipes', 'meals'] loop
    execute format('drop policy if exists %1$s_select on public.%1$s', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s', t);
    execute format('drop policy if exists %1$s_update on public.%1$s', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s', t);
    execute format('drop policy if exists %1$s_dep_ins on public.%1$s', t);
    execute format('drop policy if exists %1$s_dep_upd on public.%1$s', t);
    execute format('drop policy if exists %1$s_dep_del on public.%1$s', t);
    execute format($p$create policy %1$s_select on public.%1$s for select to authenticated
      using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())))$p$, t);
    execute format($p$create policy %1$s_insert on public.%1$s for insert to authenticated
      with check (household_id = (select my_household()) and created_by = (select auth.uid()))$p$, t);
    execute format($p$create policy %1$s_update on public.%1$s for update to authenticated
      using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())))
      with check (household_id = (select my_household()) and (not private or created_by = (select auth.uid())))$p$, t);
    execute format($p$create policy %1$s_delete on public.%1$s for delete to authenticated
      using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())))$p$, t);
    -- o dependente sem a permissão de Compras só lê
    execute format($p$create policy %1$s_dep_ins on public.%1$s as restrictive for insert to public with check (my_perm('shop'))$p$, t);
    execute format($p$create policy %1$s_dep_upd on public.%1$s as restrictive for update to public using (my_perm('shop'))$p$, t);
    execute format($p$create policy %1$s_dep_del on public.%1$s as restrictive for delete to public using (my_perm('shop'))$p$, t);
    execute format('revoke all on public.%1$s from public, anon, authenticated', t); -- sem TRUNCATE para os papéis do app (F-023)
    execute format('grant select, insert, update, delete on public.%1$s to authenticated', t);
    execute format('grant all on public.%1$s to service_role', t);
    -- a cota de gravações, o registro de mudanças, o contador da casa (o app relê só o que mudou) e o updated_at
    execute format('drop trigger if exists guard_writes on public.%1$s', t);
    execute format('drop trigger if exists guard_changes on public.%1$s', t);
    execute format('drop trigger if exists rev_ins on public.%1$s', t);
    execute format('drop trigger if exists rev_upd on public.%1$s', t);
    execute format('drop trigger if exists rev_del on public.%1$s', t);
    execute format('drop trigger if exists zz_stamp_updated on public.%1$s', t);
    execute format('create trigger guard_writes before insert on public.%1$s for each row execute function private.guard_writes()', t);
    execute format('create trigger guard_changes before delete or update on public.%1$s for each row execute function private.guard_changes()', t);
    execute format('create trigger rev_ins after insert on public.%1$s referencing new table as nt for each statement execute function private.bump_rev()', t);
    execute format('create trigger rev_upd after update on public.%1$s referencing new table as nt for each statement execute function private.bump_rev()', t);
    execute format('create trigger rev_del after delete on public.%1$s referencing old table as ot for each statement execute function private.bump_rev()', t);
    execute format('create trigger zz_stamp_updated before update on public.%1$s for each row execute function private.stamp_updated()', t);
    begin
      execute format('alter publication supabase_realtime add table only public.%1$s', t);
    exception when duplicate_object or undefined_object then null;
    end;
  end loop;
end $$;

-- o prato de um dia não aponta para a receita de outra casa (nem para a "só minha" de outra pessoa)
create or replace function private.meal_recipe_ok() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.recipe_id is not null and not exists (
    select 1 from recipes r where r.id = new.recipe_id and r.household_id = new.household_id and (not r.private or r.created_by = new.created_by)
  ) then
    raise exception 'receita de outra casa' using errcode = '23503';
  end if;
  return new;
end $$;
revoke all on function private.meal_recipe_ok() from public, anon, authenticated;
drop trigger if exists meal_recipe_ok on public.meals;
create trigger meal_recipe_ok before insert or update of recipe_id, household_id on public.meals for each row execute function private.meal_recipe_ok();
