-- v174: bolsos com configuração própria (Gus, 02/11). Cada pessoa guarda os bolsos que criou (Empresa, Viagem…), mesmo vazios,
-- com a renda do mês do bolso e o plano dele (o mesmo formato de households.money_plan). Só a própria pessoa vê e muda.
-- Os itens continuam dizendo o bolso pelo nome (pocket, v172); renomear muda a linha daqui e os itens.
create table if not exists public.pockets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  income numeric(12,2),
  currency text,
  plan jsonb,
  created_at timestamptz not null default now(),
  constraint pockets_name_chk check (char_length(btrim(name)) between 1 and 30 and lower(btrim(name)) not in ('casa', 'pessoal', 'tudo')),
  constraint pockets_income_chk check (income is null or (income >= 0 and income < 100000000)),
  constraint pockets_currency_chk check (currency is null or currency in ('USD', 'EUR')),
  constraint pockets_plan_chk check (plan is null or (jsonb_typeof(plan) = 'object' and pg_column_size(plan) < 8000)),
  constraint pockets_uniq unique (household_id, user_id, name)
);
create index if not exists pockets_user_idx on public.pockets (user_id, household_id);

alter table public.pockets enable row level security;
drop policy if exists pockets_own on public.pockets;
create policy pockets_own on public.pockets for all
  using (household_id = (select my_household()) and user_id = (select auth.uid()))
  with check (household_id = (select my_household()) and user_id = (select auth.uid()));

-- até 30 bolsos por pessoa em cada casa (abuso)
create or replace function private.pockets_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.pockets where household_id = new.household_id and user_id = new.user_id) >= 30 then
    raise exception 'limite de 30 bolsos' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists pockets_limit on public.pockets;
create trigger pockets_limit before insert on public.pockets for each row execute function private.pockets_limit();

-- os bolsos que já existem nos itens entram na tabela (sem renda nem plano)
insert into public.pockets (household_id, user_id, name)
select distinct household_id, user_id, btrim(pocket) from (
  select household_id, user_id, pocket from public.expenses where pocket is not null
  union all select household_id, created_by, pocket from public.bills where pocket is not null and created_by is not null
  union all select household_id, user_id, pocket from public.income_extras where pocket is not null
  union all select household_id, created_by, pocket from public.purchases where pocket is not null and created_by is not null
) x where lower(btrim(pocket)) not in ('casa', 'pessoal', 'tudo')
on conflict do nothing;

grant select, insert, update, delete on public.pockets to authenticated;
