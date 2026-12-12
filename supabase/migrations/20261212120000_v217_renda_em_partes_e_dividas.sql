-- v217: Finanças completa, lotes 1 e 1b (Gus aprovou a proposta em 12/12/2026 09:53Z, thread "Implementar a Finanças completa").
-- 1) incomes.sources: as fontes de renda da pessoa (salário em partes, aluguel do quarto, freelas...), cada uma com o jeito de
--    receber (uma vez, em partes ou quando cair), os dias e os valores. incomes.amount continua sendo o total do mês (o app soma as
--    fontes de valor certo), para tudo o que já lê a renda seguir igual.
-- 2) income_extras.source: a entrada que "caiu" de uma fonte que varia (o freela do mês), para a média dos últimos 3 meses.
-- 3) expenses.parcela: a compra parcelada (lote 1b, aprovado pelo Gus 12/12 10:15Z): cada parcela é um gasto no mês dela, com
--    {g: o grupo da compra, i: a parcela, n: quantas}, para a tela "Parcelas no cartão" e para mudar ou apagar a compra inteira.
-- 4) money_coach: o plano pessoal das dívidas (quanto dá para pagar por mês, a ordem) e, no lote 2, as respostas do check-up.
--    Só a própria pessoa lê e grava (como pockets). Tudo pode ser mudado depois pela pessoa (regra do Gus).
-- Os juros e a parcela mínima de cada dívida moram em goals.cfg (já existe, objeto até o limite de goals_cfg_check): sem coluna nova.
-- Desfazer: drop table public.money_coach; alter table public.expenses drop column parcela; alter table public.income_extras drop column source; alter table public.incomes drop column sources.

begin;

alter table public.incomes add column if not exists sources jsonb;
alter table public.incomes drop constraint if exists incomes_sources_chk;
alter table public.incomes add constraint incomes_sources_chk
  check (sources is null or (jsonb_typeof(sources) = 'array' and jsonb_array_length(sources) <= 12 and pg_column_size(sources) <= 6000));

alter table public.income_extras add column if not exists source text;
alter table public.income_extras drop constraint if exists income_extras_source_chk;
alter table public.income_extras add constraint income_extras_source_chk
  check (source is null or (char_length(source) between 1 and 40));

alter table public.expenses add column if not exists parcela jsonb;
alter table public.expenses drop constraint if exists expenses_parcela_chk;
alter table public.expenses add constraint expenses_parcela_chk
  check (parcela is null or (jsonb_typeof(parcela) = 'object' and pg_column_size(parcela) <= 300
    and (parcela->>'i') ~ '^[0-9]{1,3}$' and (parcela->>'n') ~ '^[0-9]{1,3}$' and (parcela->>'n')::int between 2 and 120
    and (parcela->>'i')::int between 1 and (parcela->>'n')::int and char_length(coalesce(parcela->>'g', '')) between 1 and 40));

create table if not exists public.money_coach (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (household_id, user_id),
  constraint money_coach_data_chk check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 8000)
);
alter table public.money_coach enable row level security;
drop policy if exists money_coach_own on public.money_coach;
create policy money_coach_own on public.money_coach as permissive for all to authenticated
  using (household_id = (select my_household()) and user_id = (select auth.uid()))
  with check (household_id = (select my_household()) and user_id = (select auth.uid()));
revoke all on table public.money_coach from public, anon;
grant select, insert, update, delete on table public.money_coach to authenticated;
grant all on table public.money_coach to service_role;

insert into supabase_migrations.schema_migrations (version, name)
values ('20261212120000', 'v217_renda_em_partes_e_dividas')
on conflict (version) do nothing;

commit;
