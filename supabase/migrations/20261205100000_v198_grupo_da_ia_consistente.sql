-- v198: o pacote de pedidos da IA no Plus é o mesmo para todos da casa de quem assinou (achado do Codex no PR #373).
-- Na v197, grupo_da_ia(p_owner) juntava as casas do próprio p_owner: se B mora com A (assinante) e também com C (Grátis) em outra
-- casa, o grupo de A era A/B e o de B era A/B/C. Agora o grupo parte de quem assinou: a pessoa e todos das casas dos assinantes
-- que a cobrem. A e B passam a somar o mesmo pacote; C, sem Plus, segue com os seus 5.
create or replace function private.grupo_da_ia(p_owner uuid)
returns uuid[] language sql stable security definer set search_path to 'public' as $$
  with casas_dela as (select m.household_id from members m where m.user_id = p_owner),
  assinantes as (
    select up.user_id from user_plans up
    where up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now())
      and (up.user_id = p_owner or up.user_id in (select o.user_id from members o where o.household_id in (select household_id from casas_dela)))
  )
  select case when exists (select 1 from assinantes) then
    array(select distinct x from (
      select p_owner as x
      union select o.user_id from members o
        where o.household_id in (select m.household_id from members m where m.user_id in (select user_id from assinantes))
    ) g)
  else array[p_owner] end
$$;
revoke all on function private.grupo_da_ia(uuid) from public, anon, authenticated;
