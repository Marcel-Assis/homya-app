-- v229: os pets da casa (Gus 13/12/2026, prints aprovados em project-files/pets, DEC-M-135 a DEC-M-138).
-- O pet mora na Casa (Mais da casa › Pets). Os cuidados (vacina, vermífugo, banho…) são TAREFAS que se repetem, com quem cuida e
-- revezamento, e aparecem no Hoje de quem cuida: a tarefa leva o pet em opts.pet = {"p": <id do pet>, "k": <tipo do cuidado>}.
-- A ração é contada pelo pacote (quantos dias dura, desde quando está aberto). O gasto do pet é um gasto comum da Finanças, na
-- categoria Pet, com expenses.pet_id apontando o pet (para somar "quanto a Mel custou").
-- 1) public.pets: o pet (nome, tipo, nascimento, peso, raça, veterinário e a ração). A casa ou só quem criou (private).
-- 2) expenses.pet_id: o gasto de um pet (o pet sai, o gasto fica, sem o pet).
-- 3) tasks: opts.pet passa no task_opts_ok; a tarefa que se repete vai até 366 dias (a vacina de todo ano), antes 90.
-- 4) apagar o pet apaga os cuidados ainda abertos dele (as feitas ficam no histórico).
-- Mesmas regras das listas e do cardápio: a casa toda mexe no que é da casa, só quem criou vê e mexe no que é só seu, o dependente
-- sem a permissão de mudar tarefas ('edit_tasks') só lê, a cota de gravações vale (guard_writes) e o app relê pelo contador.
-- Desfazer: drop trigger pet_delete_tasks on public.pets; alter table public.expenses drop column pet_id; drop table public.pets;
--   e voltar task_opts_ok (v197) e tasks_recurrence_days_check (1 a 90).

create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  kind text not null default 'cao' check (kind in ('cao', 'gato', 'passaro', 'peixe', 'roedor', 'outro')),
  birth date check (birth is null or birth between date '1980-01-01' and current_date + 1),
  weight numeric(5,2) check (weight is null or (weight > 0 and weight <= 200)),
  breed text check (breed is null or char_length(breed) <= 60),
  vet text check (vet is null or char_length(vet) <= 120),
  -- a ração: o nome como a casa compra ("Ração da Mel 10 kg"), quantos dias um pacote dura, desde quando o pacote de agora está aberto
  -- e quanto custa um pacote (em reais, como os gastos)
  food_name text check (food_name is null or char_length(btrim(food_name)) between 1 and 60),
  food_days smallint check (food_days is null or food_days between 1 and 365),
  food_since date,
  food_price numeric(10,2) check (food_price is null or food_price between 0 and 100000),
  private boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists pets_house on public.pets (household_id, created_at);

alter table public.pets enable row level security;
drop policy if exists pets_select on public.pets;
drop policy if exists pets_insert on public.pets;
drop policy if exists pets_update on public.pets;
drop policy if exists pets_delete on public.pets;
drop policy if exists pets_dep_ins on public.pets;
drop policy if exists pets_dep_upd on public.pets;
drop policy if exists pets_dep_del on public.pets;
create policy pets_select on public.pets for select to authenticated
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
create policy pets_insert on public.pets for insert to authenticated
  with check (household_id = (select my_household()) and created_by = (select auth.uid()));
create policy pets_update on public.pets for update to authenticated
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())))
  with check (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
create policy pets_delete on public.pets for delete to authenticated
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
-- o dependente sem a permissão de mudar tarefas só lê
create policy pets_dep_ins on public.pets as restrictive for insert to public with check (my_perm('edit_tasks'));
create policy pets_dep_upd on public.pets as restrictive for update to public using (my_perm('edit_tasks'));
create policy pets_dep_del on public.pets as restrictive for delete to public using (my_perm('edit_tasks'));
revoke all on public.pets from public, anon, authenticated; -- sem TRUNCATE para os papéis do app (F-023)
grant select, insert, update, delete on public.pets to authenticated;
grant all on public.pets to service_role;
-- a cota de gravações, o registro de mudanças, o contador da casa (o app relê só o que mudou) e o updated_at
drop trigger if exists guard_writes on public.pets;
drop trigger if exists guard_changes on public.pets;
drop trigger if exists rev_ins on public.pets;
drop trigger if exists rev_upd on public.pets;
drop trigger if exists rev_del on public.pets;
drop trigger if exists zz_stamp_updated on public.pets;
create trigger guard_writes before insert on public.pets for each row execute function private.guard_writes();
create trigger guard_changes before delete or update on public.pets for each row execute function private.guard_changes();
create trigger rev_ins after insert on public.pets referencing new table as nt for each statement execute function private.bump_rev();
create trigger rev_upd after update on public.pets referencing new table as nt for each statement execute function private.bump_rev();
create trigger rev_del after delete on public.pets referencing old table as ot for each statement execute function private.bump_rev();
create trigger zz_stamp_updated before update on public.pets for each row execute function private.stamp_updated();
-- Quem vê fica como nasceu (revisão do Codex, 13/12): virar "só meu" deixaria os cuidados (tarefas da casa) à vista dos outros
create or replace function private.pet_private_fixo() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.private is distinct from old.private then
    raise exception 'pet: quem vê não muda depois de criado' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function private.pet_private_fixo() from public, anon, authenticated;
drop trigger if exists pet_private_fixo on public.pets;
create trigger pet_private_fixo before update of private on public.pets for each row execute function private.pet_private_fixo();
do $$ begin
  alter publication supabase_realtime add table only public.pets;
exception when duplicate_object or undefined_object then null;
end $$;

-- 2) o gasto de um pet
alter table public.expenses add column if not exists pet_id uuid references public.pets(id) on delete set null;
create index if not exists expenses_pet on public.expenses (pet_id, day) where pet_id is not null;

-- o gasto e o cuidado não apontam para o pet de outra casa (nem para o "só meu" de outra pessoa)
create or replace function private.pet_ok(p_pet uuid, p_house uuid, p_by uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select p_pet is null or exists (select 1 from pets p where p.id = p_pet and p.household_id = p_house and (not p.private or p.created_by = p_by))
$$;
revoke all on function private.pet_ok(uuid, uuid, uuid) from public, anon, authenticated;

create or replace function private.expense_pet_ok() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.pet_id is not null and not private.pet_ok(new.pet_id, new.household_id, new.user_id) then
    raise exception 'pet de outra casa' using errcode = '23503';
  end if;
  return new;
end $$;
revoke all on function private.expense_pet_ok() from public, anon, authenticated;
drop trigger if exists expense_pet_ok on public.expenses;
create trigger expense_pet_ok before insert or update of pet_id, household_id on public.expenses for each row execute function private.expense_pet_ok();

-- 3) o cuidado do pet é uma tarefa: opts.pet = {"p": uuid do pet, "k": o tipo do cuidado}
CREATE OR REPLACE FUNCTION public.task_opts_ok(o jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select o is null or (
    jsonb_typeof(o) = 'object' and length(o::text) <= 400
    and not exists (select 1 from jsonb_object_keys(o) k where k not in ('w', 'n', 'm', 'fix', 'ad', 'r', 'f', 'e', 'a', 'a2', 'c', 'b', 'in', 'rem', 'rj', 'pet'))
    and not (o ? 'w' and o ? 'm')
    and (not o ? 'w' or (jsonb_typeof(o->'w') = 'array' and jsonb_array_length(o->'w') between 1 and 7
      and not exists (select 1 from jsonb_array_elements(o->'w') e where jsonb_typeof(e) <> 'number' or e::text !~ '^[0-6]$')
      and (select count(distinct e::text) from jsonb_array_elements(o->'w') e) = jsonb_array_length(o->'w')))
    and (not o ? 'n' or (o ? 'w' and jsonb_typeof(o->'n') = 'number' and (o->>'n') ~ '^[1-4]$'))
    and (not o ? 'm' or (jsonb_typeof(o->'m') = 'number' and (o->>'m') ~ '^-?[0-9]{1,2}$' and (o->>'m')::int between -1 and 31 and (o->>'m')::int <> 0))
    and (not o ? 'fix' or (jsonb_typeof(o->'fix') = 'boolean' and not o ? 'w' and not o ? 'm'))
    and (not o ? 'ad' or (o->'ad' = 'true'::jsonb and not o ? 'w' and not o ? 'm' and not o ? 'fix'))
    and (not o ? 'f' or jsonb_typeof(o->'f') = 'boolean')
    and (not o ? 'r' or (jsonb_typeof(o->'r') = 'array' and jsonb_array_length(o->'r') between 2 and 6
      and not exists (select 1 from jsonb_array_elements(o->'r') e where jsonb_typeof(e) <> 'string' or (e #>> '{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
      and (select count(distinct e::text) from jsonb_array_elements(o->'r') e) = jsonb_array_length(o->'r')))
    and (not o ? 'e' or (jsonb_typeof(o->'e') = 'string' and (o->>'e') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'))
    and (not o ? 'a' or (jsonb_typeof(o->'a') = 'number' and (o->>'a') ~ '^[0-9]{1,5}$' and (o->>'a')::int <= 10080))
    and (not o ? 'a2' or (jsonb_typeof(o->'a2') = 'number' and (o->>'a2') ~ '^[0-9]{1,5}$' and (o->>'a2')::int <= 10080))
    and (not o ? 'c' or (jsonb_typeof(o->'c') = 'string' and (o->>'c') ~ '^[a-z0-9]{1,12}$'))
    and (not o ? 'b' or o->'b' = 'true'::jsonb)
    and (not o ? 'rj' or o->'rj' = 'true'::jsonb)
    and (not o ? 'in' or (jsonb_typeof(o->'in') = 'string' and (o->>'in') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
    and not (o ? 'b' and o ? 'in')
    -- v179: o remédio
    and (not o ? 'rem' or (jsonb_typeof(o->'rem') = 'object'
      and not exists (select 1 from jsonb_object_keys(o->'rem') k where k not in ('g', 's', 'd', 'i'))
      and jsonb_typeof(o->'rem'->'g') = 'string' and (o->'rem'->>'g') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and (not o->'rem' ? 's' or (jsonb_typeof(o->'rem'->'s') = 'string' and char_length(o->'rem'->>'s') <= 40))
      and (not o->'rem' ? 'd' or (jsonb_typeof(o->'rem'->'d') = 'string' and char_length(o->'rem'->>'d') <= 40))
      and (not o->'rem' ? 'i' or (o->'rem'->>'i') in ('jejum', 'antes', 'junto', 'depois'))))
    -- v229: o cuidado do pet
    and (not o ? 'pet' or (jsonb_typeof(o->'pet') = 'object'
      and not exists (select 1 from jsonb_object_keys(o->'pet') k where k not in ('p', 'k'))
      and jsonb_typeof(o->'pet'->'p') = 'string' and (o->'pet'->>'p') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and (not o->'pet' ? 'k' or (o->'pet'->>'k') in ('vacina', 'vermifugo', 'banho', 'pulga', 'consulta', 'unha', 'outro'))))
  )
$function$;

-- a tarefa do cuidado aponta para um pet da mesma casa (e o "só meu" só de quem criou)
create or replace function private.task_pet_ok() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.opts ? 'pet' and not private.pet_ok((new.opts->'pet'->>'p')::uuid, new.household_id, new.created_by) then
    raise exception 'pet de outra casa' using errcode = '23503';
  end if;
  return new;
end $$;
revoke all on function private.task_pet_ok() from public, anon, authenticated;
drop trigger if exists task_pet_ok on public.tasks;
create trigger task_pet_ok before insert or update of opts, household_id on public.tasks for each row
  when (new.opts ? 'pet') execute function private.task_pet_ok();

-- a vacina de todo ano: a tarefa que se repete vai até 366 dias
alter table public.tasks drop constraint if exists tasks_recurrence_days_check;
alter table public.tasks add constraint tasks_recurrence_days_check check (recurrence_days is null or (recurrence_days >= 1 and recurrence_days <= 366));

-- 4) apagar o pet tira os cuidados abertos dele
create or replace function private.pet_delete_tasks() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  -- quem apaga o pet tira os cuidados dele, mesmo os que outro morador criou (a mesma licença das repetições: casa.recorrente)
  perform set_config('casa.recorrente', '1', true);
  delete from tasks where household_id = old.household_id and status = 'open' and opts ? 'pet' and opts->'pet'->>'p' = old.id::text;
  perform set_config('casa.recorrente', '', true);
  return old;
end $$;
revoke all on function private.pet_delete_tasks() from public, anon, authenticated;
drop trigger if exists pet_delete_tasks on public.pets;
create trigger pet_delete_tasks after delete on public.pets for each row execute function private.pet_delete_tasks();
