-- v172: bolsos em Dinheiro (Casa, Pessoal e os que a pessoa cria, como Empresa ou Ajuda da família).
-- O bolso criado mora no próprio item, só no "só eu" (private = true): a casa nunca vê, e a RLS de hoje
-- (o private já esconde dos outros moradores) continua valendo. Casa = private false; Pessoal = private sem pocket.
alter table public.expenses      add column if not exists pocket text;
alter table public.bills         add column if not exists pocket text;
alter table public.income_extras add column if not exists pocket text;

alter table public.expenses      drop constraint if exists expenses_pocket_chk;
alter table public.bills         drop constraint if exists bills_pocket_chk;
alter table public.income_extras drop constraint if exists income_extras_pocket_chk;
alter table public.expenses      add constraint expenses_pocket_chk      check (pocket is null or (private and char_length(btrim(pocket)) between 1 and 30));
alter table public.bills         add constraint bills_pocket_chk         check (pocket is null or (private and char_length(btrim(pocket)) between 1 and 30));
alter table public.income_extras add constraint income_extras_pocket_chk check (pocket is null or (private and char_length(btrim(pocket)) between 1 and 30));

-- compras (Registrar compra e Finalizar do Mercado): a compra de outro bolso que não a Casa sai do mercado da casa
-- e só quem comprou vê (a compra e os itens). A compra da casa continua de todos.
alter table public.purchases add column if not exists private boolean not null default false;
alter table public.purchases add column if not exists pocket text;
alter table public.purchases drop constraint if exists purchases_pocket_chk;
alter table public.purchases add constraint purchases_pocket_chk check (pocket is null or (private and char_length(btrim(pocket)) between 1 and 30));

drop policy if exists purchases_select on public.purchases;
create policy purchases_select on public.purchases for select
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
drop policy if exists purchases_update on public.purchases;
create policy purchases_update on public.purchases for update
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())))
  with check (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
drop policy if exists purchases_delete on public.purchases;
create policy purchases_delete on public.purchases for delete
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
drop policy if exists purchase_items_select on public.purchase_items;
create policy purchase_items_select on public.purchase_items for select
  using (household_id = (select my_household())
         and exists (select 1 from public.purchases p where p.id = purchase_items.purchase_id
                     and (not p.private or p.created_by = (select auth.uid()))));
