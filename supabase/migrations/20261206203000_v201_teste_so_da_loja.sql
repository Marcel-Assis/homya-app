-- v201: só a compra da loja no período grátis conta como teste (achado do Codex no PR #388). Se o admin der o Plus a quem já tinha
-- user_plans.teste = true, a linha muda de origem mas a marca ficava, e a casa seguia com a cota do teste. Agora o Plus do admin
-- (ou vitalício) nunca é teste, mesmo com a marca antiga.
create or replace function private.teste_de(p_user uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select private.plus_de(p_user) and not exists (
    select 1 from user_plans up
    where up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now())
      and not (up.teste and up.source in ('apple', 'play') and not up.lifetime)
      and (up.user_id = p_user
           or up.user_id in (select o.user_id from members o
                              where o.household_id in (select m.household_id from members m where m.user_id = p_user)))
  )
$$;
revoke all on function private.teste_de(uuid) from public, anon, authenticated;
