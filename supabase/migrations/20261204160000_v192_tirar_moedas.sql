-- v192: saem as moedas do banco (Gus, 04/12/2026, "ok" ao pedido de tirar o banco das moedas; DEC-M-022).
-- O app já não mostra moedas, recompensas nem benefícios (PR #342). Nada mais no banco depende destes objetos
-- (conferido em produção: sem gatilhos, views nem outras funções que os chamem). coin_ledger e coin_redemptions
-- estavam vazias; coin_catalog tinha só os 3 itens de exemplo.

-- 1. A contagem da madrugada
select cron.unschedule('homya-moedas') where exists (select 1 from cron.job where jobname = 'homya-moedas');

-- 2. As funções (as do app e as internas)
drop function if exists public.coin_state();
drop function if exists public.coin_set_goal(text);
drop function if exists public.coin_admin_list();
drop function if exists public.coin_redeem(text, uuid);
drop function if exists public.coin_admin_save(text, text, text, integer, integer, boolean);
drop function if exists public.coin_admin_codes(text, text[]);
drop function if exists private.coin_award(date);
drop function if exists private.coin_saldo(uuid, date);
drop function if exists private.coin_give(uuid, text, text, integer, date);
drop function if exists private.coin_streak(uuid, date);
drop function if exists private.junta_moedas(uuid);

-- 3. As tabelas e a coluna da meta
drop table if exists public.coin_redemptions;
drop table if exists public.coin_ledger;
drop table if exists private.coin_codes;
drop table if exists public.coin_catalog;
alter table public.user_state drop column if exists coin_goal;
