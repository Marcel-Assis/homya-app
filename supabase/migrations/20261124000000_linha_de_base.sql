-- Linha de base do banco do Homya (projeto homya-app), gerada da foto do esquema de produção.
-- Só esquema: nenhuma linha de dados, nenhum segredo (os do push, do backup e do cron ficam no Vault).
-- Gerada por scripts/banco/montar-base.py a partir de supabase/schema/extrair.sql. Não edite à mão:
-- mudança no banco = migração nova em supabase/migrations (supabase/README.md).
-- Em produção esta versão já está aplicada (o esquema é a origem dela); veja "Produção" no README antes de qualquer push.

set check_function_bodies = false;
set client_min_messages = warning;

create schema if not exists private;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists supabase_vault with schema vault;

-- ======================================================================
-- 1. Sequências (3)
-- ======================================================================
create sequence private.coin_codes_id_seq as bigint start 1 increment 1 minvalue 1 maxvalue 9223372036854775807 cache 1;
create sequence public.coin_ledger_id_seq as bigint start 1 increment 1 minvalue 1 maxvalue 9223372036854775807 cache 1;
create sequence public.push_queue_id_seq as bigint start 1 increment 1 minvalue 1 maxvalue 9223372036854775807 cache 1;

-- ======================================================================
-- 2. Tabelas (os valores padrão vêm depois das funções) (79)
-- ======================================================================
create table private.coin_codes (
  id bigint not null,
  item_id text not null,
  code text not null,
  redeemed_by uuid,
  redeemed_at timestamp with time zone
);
create table private.enfeites_livres (
  user_id uuid not null,
  created_at timestamp with time zone not null
);
create table private.house_rev (
  household_id uuid not null,
  tbl text not null,
  rev bigint not null
);
create table private.rpc_ops (
  op uuid not null,
  user_id uuid not null,
  done_at timestamp with time zone not null
);
create table public.admin_log (
  id bigint generated always as identity not null,
  admin_id uuid,
  action text not null,
  detail jsonb,
  created_at timestamp with time zone not null
);
create table public.agenda_feeds (
  user_id uuid not null,
  household_id uuid not null,
  token text not null,
  created_at timestamp with time zone not null
);
create table public.announcement_views (
  announcement_id uuid not null,
  user_id uuid not null
);
create table public.announcements (
  id uuid not null,
  title text not null,
  body text not null,
  audience text not null,
  created_by uuid not null,
  created_at timestamp with time zone not null,
  sent integer,
  send_at timestamp with time zone,
  platform text,
  below_version text,
  views integer not null,
  edited_at timestamp with time zone
);
create table public.app_admins (
  user_id uuid not null,
  created_at timestamp with time zone not null
);
create table public.app_config (
  key text not null,
  value jsonb not null,
  updated_at timestamp with time zone not null
);
create table public.bill_payments (
  id uuid not null,
  household_id uuid not null,
  bill_id uuid not null,
  month date not null,
  amount numeric(10,2) not null,
  paid_by uuid,
  paid_on date,
  created_by uuid,
  created_at timestamp with time zone not null,
  paid boolean not null,
  updated_at timestamp with time zone,
  left_unpaid boolean not null
);
create table public.bill_shares (
  id uuid not null,
  household_id uuid not null,
  bill_id uuid not null,
  month date not null,
  user_id uuid not null,
  amount numeric(10,2) not null,
  paid_on date not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone
);
create table public.bills (
  id uuid not null,
  household_id uuid not null,
  title text not null,
  amount numeric(10,2),
  due_day integer not null,
  category text,
  recurring boolean not null,
  month date,
  active boolean not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  variable boolean not null,
  private boolean not null,
  pay_code text,
  installments integer,
  start_month date,
  assigned_to uuid,
  remind_also text[],
  currency text,
  split jsonb,
  updated_at timestamp with time zone,
  amount_hist jsonb,
  yearly boolean not null,
  plan_group text,
  review jsonb,
  pocket text
);
create table public.car_items (
  id uuid not null,
  household_id uuid not null,
  car_id uuid not null,
  title text not null,
  every_months integer,
  every_km integer,
  warn_days integer not null,
  hist jsonb not null,
  active boolean not null,
  created_by uuid not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null
);
create table public.cars (
  id uuid not null,
  household_id uuid not null,
  name text not null,
  private boolean not null,
  budget numeric(10,2),
  budget_unit text not null,
  budget_period text not null,
  active boolean not null,
  created_by uuid not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  kind text not null
);
create table public.client_errors (
  id bigint generated always as identity not null,
  user_id uuid,
  message text,
  source text,
  app_version text,
  user_agent text,
  created_at timestamp with time zone not null
);
create table public.coin_catalog (
  id text not null,
  name text not null,
  coins integer not null,
  kind text not null,
  stock_month integer,
  sort smallint not null,
  active boolean not null
);
create table public.coin_ledger (
  id bigint not null,
  user_id uuid not null,
  amount integer not null,
  rule text not null,
  ref text not null,
  on_day date not null,
  release_on date not null,
  expires_on date,
  created_at timestamp with time zone not null
);
create table public.coin_redemptions (
  id uuid not null,
  user_id uuid not null,
  item_id text not null,
  coins integer not null,
  code text,
  op uuid,
  created_at timestamp with time zone not null
);
create table public.completions (
  id uuid not null,
  household_id uuid not null,
  task_id uuid,
  title text not null,
  user_id uuid,
  points integer not null,
  on_time boolean not null,
  due_date date,
  completed_at timestamp with time zone not null,
  minutes integer,
  private boolean not null,
  logged_by uuid,
  held integer
);
create table public.duo_missions (
  id uuid not null,
  household_id uuid not null,
  ws date not null,
  created_by uuid not null,
  partner uuid not null,
  kind text not null,
  target integer not null,
  status text not null,
  created_at timestamp with time zone not null,
  accepted_at timestamp with time zone,
  done_at timestamp with time zone,
  updated_at timestamp with time zone
);
create table public.events (
  id uuid not null,
  household_id uuid not null,
  title text not null,
  kind text,
  on_day date not null,
  at_time time without time zone,
  end_day date,
  end_time time without time zone,
  people uuid[] not null,
  place text,
  alert integer,
  yearly boolean not null,
  private boolean not null,
  alerted_for date,
  created_by uuid not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null
);
create table public.expenses (
  id uuid not null,
  household_id uuid not null,
  user_id uuid not null,
  title text not null,
  amount numeric(12,2) not null,
  category text,
  day date not null,
  private boolean not null,
  bill_id uuid,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone,
  split boolean not null,
  settle_to uuid,
  settle_in boolean not null,
  review jsonb,
  split_parts jsonb,
  pocket text
);
create table public.feedback (
  id uuid not null,
  user_id uuid,
  household_id uuid,
  kind text not null,
  message text not null,
  app_version text,
  user_agent text,
  created_at timestamp with time zone not null,
  reply text,
  replied_at timestamp with time zone,
  resolved_at timestamp with time zone,
  reply_seen_at timestamp with time zone
);
create table public.fuel_logs (
  id uuid not null,
  household_id uuid not null,
  car_id uuid not null,
  on_day date not null,
  fuel text not null,
  amount numeric(10,2) not null,
  price numeric(8,3) not null,
  full_tank boolean not null,
  km integer,
  paid_by uuid,
  created_by uuid not null,
  created_at timestamp with time zone not null
);
create table public.goal_entries (
  id uuid not null,
  goal_id uuid not null,
  household_id uuid not null,
  user_id uuid not null,
  amount numeric(12,2) not null,
  note text,
  on_day date not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone,
  info jsonb
);
create table public.goals (
  id uuid not null,
  household_id uuid not null,
  created_by uuid not null,
  title text not null,
  emoji text,
  kind text not null,
  target numeric(12,2),
  start_value numeric(12,2),
  unit text,
  period text,
  due date,
  private boolean not null,
  contrib text not null,
  contributors uuid[] not null,
  bill_id uuid,
  task_title text,
  steps jsonb,
  status text not null,
  done_at timestamp with time zone,
  created_at timestamp with time zone not null,
  sleep jsonb,
  cfg jsonb,
  updated_at timestamp with time zone
);
create table public.house_contribs (
  household_id uuid not null,
  user_id uuid not null,
  amount numeric(10,2) not null,
  updated_at timestamp with time zone not null
);
create table public.house_posts (
  id uuid not null,
  household_id uuid not null,
  user_id uuid not null,
  body text not null,
  created_at timestamp with time zone not null
);
create table public.house_rewards (
  id uuid not null,
  household_id uuid not null,
  title text not null,
  cost integer not null,
  created_by uuid,
  created_at timestamp with time zone not null
);
create table public.house_seasons (
  household_id uuid not null,
  month date not null,
  league smallint not null,
  pos integer,
  houses integer,
  pts integer not null,
  mvp uuid,
  mvp_pts integer,
  created_at timestamp with time zone not null
);
create table public.house_trophies (
  household_id uuid not null,
  ws date not null,
  league smallint not null,
  grp integer not null,
  pos integer not null,
  houses integer not null,
  pts integer not null,
  hit boolean not null,
  moved smallint not null,
  mvp uuid,
  mvp_pts integer
);
create table public.house_unlocks (
  household_id uuid not null,
  item text not null,
  unlocked_at timestamp with time zone not null
);
create table public.house_video_days (
  household_id uuid not null,
  user_id uuid not null,
  on_day date not null
);
create table public.house_video_rounds (
  household_id uuid not null,
  feitos smallint not null
);
create table public.house_votes (
  id uuid not null,
  household_id uuid not null,
  kind text not null,
  task_id uuid,
  change jsonb,
  created_by uuid not null,
  yes_ids uuid[] not null,
  no_ids uuid[] not null,
  status text not null,
  created_at timestamp with time zone not null,
  ends_at timestamp with time zone not null,
  closed_at timestamp with time zone,
  voted_at jsonb not null
);
create table public.house_weeks (
  household_id uuid not null,
  ws date not null,
  goal integer not null,
  updated_at timestamp with time zone not null
);
create table public.households (
  id uuid not null,
  name text not null,
  invite_code text not null,
  created_at timestamp with time zone not null,
  market_day date,
  week_goal integer not null,
  week_prize text,
  prize_mode text not null,
  plan text not null,
  plan_until timestamp with time zone,
  market_time time without time zone,
  market_reminded_on date,
  goal_mode text not null,
  shop_digest_at timestamp with time zone,
  market_budget numeric(10,2),
  rules text,
  rules_by uuid,
  rules_at timestamp with time zone,
  market_repeat text,
  market_repeat_val smallint,
  market_rep_time time without time zone,
  lives_alone boolean not null,
  avatar text not null,
  rank_public boolean not null,
  frame text,
  banner text,
  house_title text,
  harmony smallint not null,
  league smallint not null,
  league_since date,
  league_best smallint not null,
  market_budget_period text not null,
  done_digest_at timestamp with time zone,
  market_budget_extra numeric(10,2),
  market_budget_extra_from date,
  updated_at timestamp with time zone,
  fx jsonb,
  tz text,
  money_plan jsonb,
  rooms jsonb,
  aisle_orders jsonb,
  market_store text,
  shopper_id uuid,
  shopper_at timestamp with time zone,
  league_reached jsonb not null
);
create table public.income_extras (
  id uuid not null,
  household_id uuid not null,
  user_id uuid not null,
  title text not null,
  amount numeric(12,2) not null,
  currency text,
  month date not null,
  recurring boolean not null,
  private boolean not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone,
  pocket text
);
create table public.incomes (
  household_id uuid not null,
  user_id uuid not null,
  amount numeric(10,2) not null,
  shared boolean not null,
  updated_at timestamp with time zone not null,
  currency text,
  months jsonb not null
);
create table public.join_attempts (
  id bigint generated always as identity not null,
  user_id uuid not null,
  at timestamp with time zone not null
);
create table public.league_groups (
  ws date not null,
  household_id uuid not null,
  league smallint not null,
  grp integer not null
);
create table public.members (
  user_id uuid not null,
  household_id uuid not null,
  display_name text not null,
  avatar text not null,
  created_at timestamp with time zone not null,
  title text,
  border smallint,
  role text not null,
  perms jsonb not null,
  steps_stage smallint not null,
  updated_at timestamp with time zone,
  notify boolean not null,
  push_off text[] not null,
  pix text,
  photo text
);
create table public.movie_people (
  movie_id uuid not null,
  user_id uuid not null,
  household_id uuid not null,
  going boolean,
  rating smallint,
  updated_at timestamp with time zone not null
);
create table public.movies (
  id uuid not null,
  household_id uuid not null,
  tmdb_id integer,
  title text not null,
  year smallint,
  poster text,
  genres text[] not null,
  overview text,
  runtime smallint,
  session_at timestamp with time zone,
  watched_on date,
  watched_by uuid[] not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  kind text
);
create table public.nfce_falhas (
  id bigint generated always as identity not null,
  created_at timestamp with time zone not null,
  host text not null,
  motivo text not null,
  app_version text,
  html text not null
);
create table public.notes (
  id uuid not null,
  household_id uuid not null,
  body text not null,
  folder text,
  private boolean not null,
  pinned boolean not null,
  archived boolean not null,
  items jsonb,
  remind_at timestamp with time zone,
  reminded_at timestamp with time zone,
  created_by uuid not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  due_on date,
  due_warned smallint
);
create table public.person_groups (
  ws date not null,
  user_id uuid not null,
  league smallint not null,
  grp integer not null
);
create table public.person_leagues (
  user_id uuid not null,
  league smallint not null,
  league_best smallint not null,
  league_since date
);
create table public.person_trophies (
  user_id uuid not null,
  ws date not null,
  league smallint not null,
  grp integer not null,
  pos integer not null,
  players integer not null,
  pts integer not null,
  moved smallint not null
);
create table public.pockets (
  id uuid not null,
  household_id uuid not null,
  user_id uuid not null,
  name text not null,
  income numeric(12,2),
  currency text,
  plan jsonb,
  created_at timestamp with time zone not null
);
create table public.precos_nota (
  nota_hash text not null,
  item integer not null,
  casa_hash text not null,
  cnpj text not null,
  uf text not null,
  cidade text,
  mercado text,
  ean text,
  code text,
  nome text not null,
  unidade text not null,
  preco numeric(10,3) not null,
  semana date not null
);
create table public.purchase_items (
  id uuid not null,
  purchase_id uuid not null,
  household_id uuid not null,
  title text not null,
  quantity text,
  price numeric(10,2),
  added_by uuid,
  brand text,
  code text,
  ean text
);
create table public.purchases (
  id uuid not null,
  household_id uuid not null,
  purchased_on date not null,
  store text,
  total numeric(12,2) not null,
  item_count integer not null,
  priced_count integer not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  budget numeric(10,2),
  discount numeric(10,2) not null,
  cnpj text,
  private boolean not null,
  pocket text
);
create table public.push_log (
  user_id uuid not null,
  kind text not null,
  day date not null,
  sent_at timestamp with time zone not null
);
create table public.push_queue (
  id bigint not null,
  household_id uuid not null,
  user_ids uuid[] not null,
  msg jsonb not null,
  cat text,
  kind text,
  created_at timestamp with time zone not null
);
create table public.push_subscriptions (
  endpoint text not null,
  user_id uuid not null,
  p256dh text,
  auth text,
  ua text,
  created_at timestamp with time zone not null,
  kind text not null
);
create table public.reward_claims (
  id uuid not null,
  household_id uuid not null,
  reward_id uuid,
  title text not null,
  cost integer not null,
  user_id uuid not null,
  status text not null,
  decided_by uuid,
  created_at timestamp with time zone not null,
  decided_at timestamp with time zone
);
create table public.settlements (
  id uuid not null,
  household_id uuid not null,
  user_id uuid not null,
  other_id uuid not null,
  inbound boolean not null,
  amount numeric(12,2) not null,
  day date not null,
  created_at timestamp with time zone not null
);
create table public.shop_aisles (
  household_id uuid not null,
  key text not null,
  aisle text not null,
  updated_at timestamp with time zone not null
);
create table public.shop_eans (
  household_id uuid not null,
  ean text not null,
  title text not null,
  updated_at timestamp with time zone not null
);
create table public.shop_others (
  id uuid not null,
  household_id uuid not null,
  list text not null,
  title text not null,
  price numeric(12,2),
  link text,
  done boolean not null,
  done_at timestamp with time zone,
  created_by uuid not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone,
  repeat_days smallint,
  repeat_until date,
  private boolean not null,
  room text
);
create table public.shopping_items (
  id uuid not null,
  household_id uuid not null,
  title text not null,
  quantity text,
  added_by uuid,
  created_at timestamp with time zone not null,
  checked boolean not null,
  checked_at timestamp with time zone,
  price numeric(10,2),
  brand text,
  auto boolean not null,
  updated_at timestamp with time zone
);
create table public.shopping_templates (
  id uuid not null,
  household_id uuid not null,
  title text not null,
  quantity text,
  uses integer not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  repeat_days smallint,
  repeat_next date,
  repeat_ask boolean not null,
  stock smallint,
  stock_at timestamp with time zone,
  updated_at timestamp with time zone
);
create table public.store_events (
  id text not null,
  user_id uuid,
  type text not null,
  period text,
  conv boolean not null,
  store text,
  product text,
  price numeric,
  currency text,
  price_usd numeric,
  env text,
  at timestamp with time zone not null
);
create table public.store_prices (
  household_id uuid not null,
  pkey text not null,
  skey text not null,
  title text not null,
  store text not null,
  price numeric(10,2) not null,
  quantity text,
  seen_on date not null,
  created_by uuid,
  updated_at timestamp with time zone not null
);
create table public.support_codes (
  code text not null,
  user_id uuid not null,
  household_id uuid not null,
  created_at timestamp with time zone not null,
  expires_at timestamp with time zone not null
);
create table public.task_votes (
  household_id uuid not null,
  tkey text not null,
  user_id uuid not null,
  points integer not null,
  updated_at timestamp with time zone not null
);
create table public.tasks (
  id uuid not null,
  household_id uuid not null,
  title text not null,
  due_date date not null,
  recurrence_days integer,
  points integer not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  status text not null,
  completed_by uuid,
  completed_at timestamp with time zone,
  assigned_to uuid,
  due_time time without time zone,
  reminded_at timestamp with time zone,
  timer_started_at timestamp with time zone,
  timer_secs integer not null,
  timer_by uuid,
  repeat_until date,
  private boolean not null,
  subtasks jsonb,
  updated_at timestamp with time zone,
  opts jsonb,
  reminded2_at timestamp with time zone
);
create table public.templates (
  id uuid not null,
  household_id uuid not null,
  title text not null,
  recurrence_days integer,
  points integer not null,
  uses integer not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  repeat_until_days integer,
  updated_at timestamp with time zone
);
create table public.timed_alerts (
  user_id uuid not null,
  household_id uuid not null,
  next_at timestamp with time zone not null,
  alerts jsonb not null,
  updated_at timestamp with time zone not null
);
create table public.usage_daily (
  day date not null,
  name text not null,
  k text not null,
  users integer not null,
  events integer not null
);
create table public.usage_events (
  id bigint generated always as identity not null,
  user_id uuid not null,
  household_id uuid,
  name text not null,
  props jsonb,
  created_at timestamp with time zone not null
);
create table public.user_gifts (
  user_id uuid not null,
  border smallint not null,
  opened_on date not null,
  opened_at timestamp with time zone not null
);
create table public.user_origins (
  user_id uuid not null,
  s text,
  m text,
  c text,
  r text,
  l text,
  created_at timestamp with time zone not null
);
create table public.user_plans (
  user_id uuid not null,
  tier text not null,
  until timestamp with time zone,
  lifetime boolean not null,
  source text not null,
  note text,
  granted_by uuid,
  updated_at timestamp with time zone not null
);
create table public.user_state (
  user_id uuid not null,
  household_id uuid,
  last_seen timestamp with time zone,
  nudges boolean not null,
  notify_done boolean not null,
  rank_public boolean not null,
  push_off text[] not null,
  rank_name text,
  rank_from uuid,
  guide_done text[] not null,
  push_cap smallint,
  quiet_from smallint,
  quiet_to smallint,
  gift_from date,
  gift_carry integer not null,
  orders jsonb,
  hide text[] not null,
  share_prices boolean not null,
  away jsonb not null,
  morning boolean not null,
  gift_videos smallint not null,
  gift_videos_on date,
  coin_goal text
);
create table public.week_checks (
  household_id uuid not null,
  user_id uuid not null,
  week date not null,
  rating smallint not null,
  tags text[] not null,
  updated_at timestamp with time zone not null
);
create table public.write_quota (
  user_id uuid not null,
  day date not null,
  n_day integer not null,
  minute timestamp with time zone not null,
  n_min integer not null,
  chg_minute timestamp with time zone,
  n_chg integer not null
);

-- ======================================================================
-- 3. Dono das sequências (3)
-- ======================================================================
alter sequence private.coin_codes_id_seq owned by private.coin_codes.id;
alter sequence public.coin_ledger_id_seq owned by public.coin_ledger.id;
alter sequence public.push_queue_id_seq owned by public.push_queue.id;

-- ======================================================================
-- 4. Funções (226)
-- ======================================================================
CREATE OR REPLACE FUNCTION private.anuncios_ligados()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select (value ->> 'anuncios')::boolean from app_config where key = 'flags'), false)
$function$
;

CREATE OR REPLACE FUNCTION private.best_streak(p_user uuid, p_house uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with ds as (
    select distinct (c.completed_at at time zone 'America/Sao_Paulo')::date as d from completions c
    where c.household_id = p_house and c.user_id = p_user and not (c.task_id is null and c.title = 'Missão em dupla')
  ), grp as (
    select d - (row_number() over (order by d))::int as g from ds
  )
  select greatest(coalesce((select max(n) from (select count(*) as n from grp group by g) x), 0),
                  coalesce((public.streak_state(p_user, p_house) ->> 'n')::int, 0))::int
$function$
;

CREATE OR REPLACE FUNCTION private.bill_pay_house()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from bills b where b.id = new.bill_id and b.household_id = new.household_id) then
    raise exception 'pagamento fora da casa da conta';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.border_gift_ok()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if private.libera_enfeites(new.user_id) then return new; end if;
  if new.border between 101 and 147 and not exists (select 1 from user_gifts g where g.user_id = new.user_id and g.border = new.border) then
    raise exception 'borda ainda não liberada';
  end if;
  if new.border between 13 and 16 and new.border is distinct from (case when tg_op = 'UPDATE' then old.border end)
     and private.best_streak(new.user_id, new.household_id) < (array[7, 30, 100, 365])[new.border - 12] then
    raise exception 'borda ainda não liberada';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.bump_change_quota()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare q write_quota;
begin
  insert into write_quota as w (user_id, n_day, n_min, chg_minute, n_chg) values (auth.uid(), 0, 0, date_trunc('minute', now()), 1)
  on conflict (user_id) do update set
    n_chg = case when w.chg_minute = date_trunc('minute', now()) then w.n_chg + 1 else 1 end,
    chg_minute = date_trunc('minute', now())
  returning * into q;
  if q.n_chg > 600 then
    raise exception 'Muitas mudanças seguidas. Tente de novo daqui a pouco.' using errcode = 'PT429';
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION private.bump_rev()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if TG_TABLE_NAME = 'households' then
    if TG_OP = 'DELETE' then delete from private.house_rev r using ot where r.household_id = ot.id; return null; end if;
    insert into private.house_rev (household_id, tbl) select distinct nt.id, 'households' from nt
      on conflict (household_id, tbl) do update set rev = private.house_rev.rev + 1;
  elsif TG_OP = 'DELETE' then
    insert into private.house_rev (household_id, tbl)
      select distinct ot.household_id, TG_TABLE_NAME from ot join households h on h.id = ot.household_id
      on conflict (household_id, tbl) do update set rev = private.house_rev.rev + 1;
  else
    insert into private.house_rev (household_id, tbl)
      select distinct nt.household_id, TG_TABLE_NAME from nt join households h on h.id = nt.household_id
      on conflict (household_id, tbl) do update set rev = private.house_rev.rev + 1;
  end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION private.bump_write_quota()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare q write_quota;
begin
  insert into write_quota as w (user_id, n_day, n_min) values (auth.uid(), 1, 1)
  on conflict (user_id) do update set
    n_day = case when w.day = current_date then w.n_day + 1 else 1 end,
    day = current_date,
    n_min = case when w.minute = date_trunc('minute', now()) then w.n_min + 1 else 1 end,
    minute = date_trunc('minute', now())
  returning * into q;
  if q.n_min > 300 or q.n_day > 5000 then
    -- PT429 vira HTTP 429 na API: o app guarda a gravação na fila e tenta de novo
    raise exception 'Muitas gravações seguidas. Tente de novo daqui a pouco.' using errcode = 'PT429';
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION private.casa_pedida()
 RETURNS uuid
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select case when h ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then h::uuid end
  from (select nullif(current_setting('request.headers', true), '')::json ->> 'x-casa' as h) x
$function$
;

CREATE OR REPLACE FUNCTION private.coin_award(p_day date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_day date := coalesce(p_day, (now() at time zone 'America/Sao_Paulo')::date - 1);
  v_ws date := date_trunc('week', v_day)::date;
  v_mes date := date_trunc('month', v_day)::date;
  v_dom boolean := extract(isodow from v_day) = 7;
  v_fim_mes boolean := (v_day + 1) = (date_trunc('month', v_day) + interval '1 month')::date;
  u record; v_n int := 0; v_s int; v_ok boolean;
begin
  for u in select distinct m.user_id from members m where private.junta_moedas(m.user_id) loop
    if exists (select 1 from completions c where c.user_id = u.user_id
                 and c.completed_at >= (v_day::timestamp at time zone 'America/Sao_Paulo')
                 and c.completed_at < ((v_day + 1)::timestamp at time zone 'America/Sao_Paulo'))
       or exists (select 1 from goal_entries g where g.user_id = u.user_id and g.on_day = v_day) then
      perform private.coin_give(u.user_id, 'dia', v_day::text, 5, v_day);
      v_n := v_n + 1;
      v_s := private.coin_streak(u.user_id, v_day);
      if v_s in (30, 100, 365) then
        perform private.coin_give(u.user_id, 'sequencia', 'seq' || v_s, case v_s when 30 then 100 when 100 then 300 else 1000 end, v_day);
      end if;
    end if;
    if v_dom then
      if (select count(*) from coin_ledger where user_id = u.user_id and rule = 'dia' and on_day between v_ws and v_day) >= 5 then
        perform private.coin_give(u.user_id, 'semana', v_ws::text, 15, v_day);
      end if;
      select exists (
        select 1 from members m
        where m.user_id = u.user_id
          and (select coalesce(sum(p.pts), 0) from private.house_valid_points(m.household_id, v_ws, v_ws + 7) p)
              >= greatest(coalesce((select w.goal from house_weeks w where w.household_id = m.household_id and w.ws = v_ws), 100), 100)
      ) into v_ok;
      if v_ok then perform private.coin_give(u.user_id, 'desafio', v_ws::text, 20, v_day); end if;
    end if;
    if v_fim_mes then
      select exists (
        select 1 from members m where m.user_id = u.user_id
          and (select coalesce(sum(p.pts), 0) from private.house_valid_points(m.household_id, v_mes, v_day + 1) p) >= 1000
      ) into v_ok;
      if v_ok then perform private.coin_give(u.user_id, 'mes', to_char(v_mes, 'YYYY-MM'), 50, v_day); end if;
    end if;
  end loop;
  return v_n;
end $function$
;

CREATE OR REPLACE FUNCTION private.coin_give(p_user uuid, p_rule text, p_ref text, p_amount integer, p_day date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_mes int; v_amt int := p_amount;
begin
  if p_rule <> 'indicacao' then
    select coalesce(sum(amount), 0) into v_mes from coin_ledger
     where user_id = p_user and amount > 0 and rule <> 'indicacao' and date_trunc('month', on_day) = date_trunc('month', p_day);
    v_amt := least(p_amount, 400 - v_mes);
  end if;
  if v_amt <= 0 then return; end if;
  insert into coin_ledger (user_id, amount, rule, ref, on_day, release_on, expires_on)
  values (p_user, v_amt, p_rule, p_ref, p_day, p_day + 7, (p_day + interval '12 months')::date)
  on conflict (user_id, rule, ref) do nothing;
end $function$
;

CREATE OR REPLACE FUNCTION private.coin_saldo(p_user uuid, p_hoje date)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with l as (
    select coalesce(sum(amount) filter (where amount > 0 and release_on <= p_hoje), 0) as ganho,
           coalesce(sum(amount) filter (where amount > 0 and release_on <= p_hoje and expires_on <= p_hoje), 0) as vencido,
           coalesce(-sum(amount) filter (where amount < 0), 0) as gasto
    from coin_ledger where user_id = p_user
  )
  select (ganho - gasto - greatest(0, vencido - gasto))::int from l
$function$
;

CREATE OR REPLACE FUNCTION private.coin_streak(p_user uuid, p_day date)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with d as (select on_day from coin_ledger where user_id = p_user and rule = 'dia' and on_day <= p_day),
       g as (select on_day, p_day - on_day - (row_number() over (order by on_day desc) - 1)::int as grp from d)
  select count(*)::int from g where grp = 0
$function$
;

CREATE OR REPLACE FUNCTION private.duo_progress(m duo_missions)
 RETURNS integer[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select array[
    coalesce(sum(case when c.user_id = m.created_by then (case when m.kind = 'each' then 1 else c.points end) end), 0)::int,
    coalesce(sum(case when c.user_id = m.partner then (case when m.kind = 'each' then 1 else c.points end) end), 0)::int]
  from completions c
  where c.household_id = m.household_id and c.user_id in (m.created_by, m.partner) and not c.private
    and not (c.task_id is null and c.title = 'Missão em dupla')
    and m.accepted_at is not null and c.completed_at >= m.accepted_at
    and (c.completed_at at time zone 'America/Sao_Paulo')::date < m.ws + 7
$function$
;

CREATE OR REPLACE FUNCTION private.events_touch()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if TG_OP = 'UPDATE' and (new.on_day, new.at_time, new.alert, new.yearly) is distinct from (old.on_day, old.at_time, old.alert, old.yearly)
     and new.alerted_for is not distinct from old.alerted_for then new.alerted_for := null; end if;
  new.updated_at := now();
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.gift_points(p_user uuid, p_from date, p_to date)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with t0 as (select (p_from::timestamp at time zone 'America/Sao_Paulo') as t),
  uso as (
    -- tarefas: conclusões (a "Ida ao mercado" é de Compras)
    select (c.completed_at at time zone 'America/Sao_Paulo')::date as day, case when c.task_id is null and c.title = 'Ida ao mercado' then 'shop' else 'tasks' end as part
      from completions c, t0 where c.user_id = p_user and c.completed_at >= t0.t
    -- objetivos: avanço lançado
    union all select e.on_day, 'goals' from goal_entries e where e.user_id = p_user and e.on_day between p_from and p_to
    -- compras: item que a pessoa pôs na lista (não o que voltou sozinho) e compra finalizada
    union all select (s.created_at at time zone 'America/Sao_Paulo')::date, 'shop' from shopping_items s, t0 where s.added_by = p_user and not s.auto and s.created_at >= t0.t
    union all select (p.created_at at time zone 'America/Sao_Paulo')::date, 'shop' from purchases p, t0 where p.created_by = p_user and p.created_at >= t0.t
    -- contas: pagamento marcado por quem pagou
    union all select b.paid_on, 'bills' from bill_payments b where b.paid_by = p_user and b.paid and b.paid_on between p_from and p_to
    -- mural: recado
    union all select (m.created_at at time zone 'America/Sao_Paulo')::date, 'mural' from house_posts m, t0 where m.user_id = p_user and m.created_at >= t0.t
    -- votação: voto no peso de uma tarefa, votação proposta e voto dado
    union all select (v.updated_at at time zone 'America/Sao_Paulo')::date, 'votes' from task_votes v, t0 where v.user_id = p_user and v.updated_at >= t0.t
    union all select (h.created_at at time zone 'America/Sao_Paulo')::date, 'votes' from house_votes h, t0 where h.created_by = p_user and h.created_at >= t0.t
    union all select ((h.voted_at ->> p_user::text)::timestamptz at time zone 'America/Sao_Paulo')::date, 'votes' from house_votes h
      where h.voted_at ? p_user::text and (h.voted_at ->> p_user::text)::timestamptz >= (select t from t0)
  )
  select coalesce(sum(15 * n), 0)::int from (select day, count(distinct part) n from uso where day between p_from and p_to group by day) y
$function$
;

CREATE OR REPLACE FUNCTION private.goal_bill_check()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.bill_id is not null and not exists (select 1 from bills b where b.id = new.bill_id and b.household_id = new.household_id
       and (not b.private or b.created_by = new.created_by)) then
    raise exception 'Conta inválida para este objetivo';
  end if;
  -- limite contra abuso: o app deixa ter 10 ativos
  if tg_op = 'INSERT' and (select count(*) from goals where created_by = new.created_by and status <> 'done') >= 30 then
    raise exception 'Objetivos demais';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.goal_entry_house()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  select household_id into new.household_id from goals where id = new.goal_id;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.guard_changes()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user = 'authenticated' and auth.uid() is not null and pg_trigger_depth() = 1 then
    perform private.bump_change_quota();
  end if;
  return coalesce(new, old);
end $function$
;

CREATE OR REPLACE FUNCTION private.guard_writes()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is not null and pg_trigger_depth() = 1 then
    perform private.bump_write_quota();
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.house_valid_points(p_house uuid, p_from date, p_to date)
 RETURNS TABLE(user_id uuid, day date, pts integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with c as (
    select c.user_id, c.points, c.title, (c.completed_at at time zone 'America/Sao_Paulo')::date as day,
           row_number() over (partition by c.user_id, (c.completed_at at time zone 'America/Sao_Paulo')::date, lower(c.title) order by c.completed_at) as rn,
           c.task_id, t.created_at as t_created, c.completed_at
    from completions c left join tasks t on t.id = c.task_id
    where c.household_id = p_house
      and c.completed_at >= (p_from::timestamp at time zone 'America/Sao_Paulo') and c.completed_at < (p_to::timestamp at time zone 'America/Sao_Paulo')
      and not c.private
  ), marc as (
    -- "folgada": ida ao mercado, bônus da missão em dupla, ou pelo menos 10 minutos entre criar a tarefa e concluir
    select *, (task_id is null and title in ('Ida ao mercado', 'Missão em dupla'))
              or (t_created is not null and completed_at - t_created >= interval '10 minutes') as folgada
    from c where rn <= 2
  ), num as (
    select *, case when folgada then 0 else row_number() over (partition by user_id, day, folgada order by completed_at) end as qn
    from marc
  ), ok as (select * from num where folgada or qn <= 3)
  select user_id, day, least(60, sum(points))::int from ok group by user_id, day
$function$
;

CREATE OR REPLACE FUNCTION private.junta_moedas(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from user_plans p where p.user_id = p_user and p.tier in ('plus', 'max')
                   and (p.lifetime or (p.source in ('play', 'apple', 'web') and (p.until is null or p.until > now()))))
     and not exists (select 1 from members m where m.user_id = p_user and m.role = 'dependent')
$function$
;

CREATE OR REPLACE FUNCTION private.libera_enfeites(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p_user is not null and exists (select 1 from private.enfeites_livres where user_id = p_user)
$function$
;

CREATE OR REPLACE FUNCTION private.month_board(p_from date, p_to date, p_extra uuid DEFAULT NULL::uuid)
 RETURNS TABLE(household_id uuid, pts integer, active integer, members integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with vp as (
    select v.household_id, v.user_id, sum(v.pts) as pts
    from valid_points(p_from, p_to) v join members m on m.user_id = v.user_id and m.household_id = v.household_id
    group by 1, 2
  ), hs as (select distinct vp.household_id from vp union select p_extra where p_extra is not null)
  select hs.household_id, coalesce(round(sum(vp.pts)::numeric / nullif(count(vp.user_id), 0)), 0)::int, count(vp.user_id)::int,
         (select count(*) from members m where m.household_id = hs.household_id)::int
  from hs left join vp on vp.household_id = hs.household_id
  group by hs.household_id
$function$
;

CREATE OR REPLACE FUNCTION private.notes_due_reset()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if new.due_on is distinct from old.due_on and new.due_warned is not distinct from old.due_warned then new.due_warned := null; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.op_seen(p_op uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_op is null then return false; end if;
  insert into private.rpc_ops (op, user_id) values (p_op, auth.uid()) on conflict (op) do nothing;
  if not found then return true; end if;
  if random() < 0.01 then delete from private.rpc_ops where done_at < now() - interval '30 days'; end if;
  return false;
end $function$
;

CREATE OR REPLACE FUNCTION private.parados(p_house uuid)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(array_agg(m.user_id), '{}') from members m left join user_state u on u.user_id = m.user_id
  where m.household_id = p_house and m.created_at < now() - interval '2 days'
    and coalesce(u.last_seen, m.created_at) < now() - interval '2 days'
$function$
;

CREATE OR REPLACE FUNCTION private.plus_de(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from user_plans where user_id = p_user and tier in ('plus', 'max') and (lifetime or until is null or until > now()))
$function$
;

CREATE OR REPLACE FUNCTION private.pockets_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if (select count(*) from public.pockets where household_id = new.household_id and user_id = new.user_id) >= 30 then
    raise exception 'limite de 30 bolsos' using errcode = 'P0001';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.pontos_da_surpresa(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select private.plus_de(p_user) or not private.anuncios_ligados()
$function$
;

CREATE OR REPLACE FUNCTION private.purchase_item_house()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from purchases p where p.id = new.purchase_id and p.household_id = new.household_id) then
    raise exception 'item de compra fora da casa da compra';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.purchase_recount(p_id uuid)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p purchases;
begin
  update purchases set
    total = greatest(0, coalesce((select sum(price) from purchase_items where purchase_id = p_id), 0) - coalesce(discount, 0)),
    item_count = (select count(*) from purchase_items where purchase_id = p_id),
    priced_count = (select count(price) from purchase_items where purchase_id = p_id)
  where id = p_id returning * into p;
  return p;
end $function$
;

CREATE OR REPLACE FUNCTION private.raise_league(p_h uuid, p_lg smallint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare cur smallint; d date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select league into cur from households where id = p_h for update;
  if cur is null or p_lg <= cur then return; end if;
  update households set league = p_lg, league_since = d, league_best = greatest(league_best, p_lg),
         league_reached = league_reached || (select jsonb_object_agg(i::text, d) from generate_series(cur + 1, p_lg) i)
   where id = p_h;
end $function$
;

CREATE OR REPLACE FUNCTION private.reward_balance(p_house uuid, p_user uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select (coalesce((select sum(points) from completions where household_id = p_house and user_id = p_user and not private), 0)
        - coalesce((select sum(cost) from reward_claims where household_id = p_house and user_id = p_user and status <> 'no'), 0))::int
$function$
;

CREATE OR REPLACE FUNCTION private.settle_same_house()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.settle_to is not null and not exists (select 1 from members where user_id = new.settle_to and household_id = new.household_id) then
    raise exception 'acerto com quem não mora na casa';
  end if;
  if new.settle_to is null and new.settle_in then new.settle_in := false; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.settle_to_settlements()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.settle_to is null then return new; end if;
  insert into settlements (id, household_id, user_id, other_id, inbound, amount, day, created_at)
  values (new.id, new.household_id, new.user_id, new.settle_to, coalesce(new.settle_in, false), new.amount, new.day, coalesce(new.created_at, now()))
  on conflict (id) do nothing;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION private.settlement_same_house()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from members where user_id = new.other_id and household_id = new.household_id) then
    raise exception 'acerto com quem não mora na casa';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION private.stamp_updated()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin new.updated_at := now(); return new; end $function$
;

CREATE OR REPLACE FUNCTION private.subtask_list(s jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(e - 'done' - 's' - 'at' - 'on' order by n), '[]'::jsonb) from jsonb_array_elements(case when jsonb_typeof(s) = 'array' then s else '[]'::jsonb end) with ordinality as x(e, n)
$function$
;

CREATE OR REPLACE FUNCTION private.task_next_due(p_due date, p_base date, p_days integer, p_opts jsonb)
 RETURNS date
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare d date; ws date; w int[]; n int; m int; i int; last date;
begin
  if p_opts ? 'w' then
    select array_agg(x::int) into w from jsonb_array_elements_text(p_opts->'w') x;
    n := coalesce((p_opts->>'n')::int, 1);
    ws := p_due - extract(dow from p_due)::int; -- domingo da semana do prazo: com n > 1, valem as semanas n, 2n… depois dela
    d := p_base + 1;
    for i in 1..(7 * n + 7) loop
      if extract(dow from d)::int = any(w) and ((d - ws) / 7) % n = 0 then return d; end if;
      d := d + 1;
    end loop;
    return p_base + 7 * n;
  elsif p_opts ? 'm' then
    m := (p_opts->>'m')::int;
    d := date_trunc('month', p_base)::date;
    for i in 1..3 loop
      last := (d + interval '1 month' - interval '1 day')::date;
      -- dia 31 num mês de 30 dias (ou fevereiro) cai no último dia
      if m = -1 or d + (m - 1) > last then if last > p_base then return last; end if;
      elsif d + (m - 1) > p_base then return d + (m - 1); end if;
      d := (d + interval '1 month')::date;
    end loop;
    return p_base + 30;
  elsif coalesce((p_opts->>'fix')::boolean, false) then
    -- conta da data marcada: mantém o ritmo (ex.: a cada 15 dias a partir do dia 1), pulando o que já passou
    return p_due + ((p_base - p_due) / p_days + 1) * p_days;
  end if;
  return p_base + p_days;
end $function$
;

CREATE OR REPLACE FUNCTION private.videos_de_hoje(s user_state)
 RETURNS integer
 LANGUAGE sql
 STABLE
AS $function$
  select case when s.gift_videos_on = (now() at time zone 'America/Sao_Paulo')::date then s.gift_videos else 0 end
$function$
;

CREATE OR REPLACE FUNCTION private.vote_apply(v house_votes)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform set_config('casa.voto', '1', true);
  if v.kind = 'task' then
    delete from tasks where id = v.task_id;
  else
    update households set
      goal_mode = coalesce(v.change->>'goal_mode', goal_mode),
      week_goal = coalesce((v.change->>'week_goal')::int, week_goal),
      week_prize = case when v.change ? 'week_prize' then nullif(btrim(v.change->>'week_prize'), '') else week_prize end,
      prize_mode = coalesce(v.change->>'prize_mode', prize_mode)
    where id = v.household_id;
  end if;
  perform set_config('casa.voto', '', true);
end $function$
;

CREATE OR REPLACE FUNCTION private.vote_settle(p_id uuid)
 RETURNS house_votes
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v house_votes; voters uuid[]; need int; yes int; open_left int;
begin
  select * into v from house_votes where id = p_id for update;
  if v.status <> 'open' then return v; end if;
  voters := private.vote_voters(v.household_id);
  if v.created_at <= now() - interval '1 day' then
    voters := array(select u from unnest(voters) u where u = any(v.yes_ids) or u = any(v.no_ids) or not u = any(private.parados(v.household_id)));
  end if;
  need := cardinality(voters) / 2 + 1;
  yes := (select count(*) from unnest(v.yes_ids) u where u = any(voters));
  open_left := (select count(*) from unnest(voters) u where not u = any(v.yes_ids) and not u = any(v.no_ids));
  if yes >= need then
    perform private.vote_apply(v);
    update house_votes set status = 'ok', closed_at = now() where id = v.id returning * into v;
  elsif yes + open_left < need or v.ends_at <= now() then
    update house_votes set status = 'no', closed_at = now() where id = v.id returning * into v;
  end if;
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION private.vote_voters(p_house uuid)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(array_agg(user_id), '{}') from members where household_id = p_house and role = 'admin'
$function$
;

CREATE OR REPLACE FUNCTION private.votes_close_on_leave()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update house_votes set status = 'cancel', closed_at = now()
  where household_id = old.household_id and created_by = old.user_id and status = 'open';
  return old;
end $function$
;

CREATE OR REPLACE FUNCTION public.add_repeat_items()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  insert into shopping_items (household_id, title, quantity, added_by, auto)
  select t.household_id, t.title,
    coalesce((select pi.quantity from purchase_items pi join purchases p on p.id = pi.purchase_id
              where pi.household_id = t.household_id and lower(pi.title) = lower(t.title)
              order by p.purchased_on desc, p.created_at desc limit 1), t.quantity),
    null, true
  from shopping_templates t
  where t.repeat_days > 0 and t.repeat_next <= today
    and not exists (select 1 from shopping_items s where s.household_id = t.household_id and lower(s.title) = lower(t.title) and not s.checked);
  update shopping_templates set repeat_next = null where repeat_days > 0 and repeat_next <= today;
end $function$
;

CREATE OR REPLACE FUNCTION public.add_repeat_others()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  update shop_others set done = false, done_at = null
  where done and repeat_days > 0 and done_at is not null
    and (done_at at time zone 'America/Sao_Paulo')::date + repeat_days <= today
    and (repeat_until is null or (done_at at time zone 'America/Sao_Paulo')::date + repeat_days <= repeat_until);
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_canal(p_s text, p_r text, p_l text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case
    when coalesce(p_s, '') <> '' then case
      when p_s ~ '^(ig|insta)' then 'instagram'
      when p_s ~ '^(fb|facebook|meta)' then 'facebook'
      when p_s ~ '^(tiktok|tt$)' then 'tiktok'
      when p_s ~ '^(wa$|whats|zap)' then 'whatsapp'
      when p_s ~ '^(google|adwords|gads)' then 'google'
      when p_s ~ '^(yt$|youtube)' then 'youtube'
      when p_s ~ '^(e-?mail|newsletter|mail)' then 'e-mail'
      else p_s end
    when coalesce(p_r, '') <> '' then case
      when p_r ~ '(^|\.)google\.' then 'google'
      when p_r ~ '(^|\.)(bing|duckduckgo|yahoo|ecosia)\.' then 'outras buscas'
      when p_r ~ '(^|\.)instagram\.com$' then 'instagram'
      when p_r ~ '(^|\.)(facebook\.com|fb\.me|fb\.com)$' then 'facebook'
      when p_r ~ '(^|\.)tiktok\.com$' then 'tiktok'
      when p_r ~ '(^|\.)(whatsapp\.com|wa\.me)$' then 'whatsapp'
      when p_r ~ '(^|\.)(youtube\.com|youtu\.be)$' then 'youtube'
      when p_r ~ '(^|\.)(t\.co|x\.com|twitter\.com)$' then 'x (twitter)'
      when p_r ~ '(^|\.)(linkedin\.com|lnkd\.in)$' then 'linkedin'
      when p_r ~ '(mail|outlook)' then 'e-mail'
      else p_r end
    when p_l = 'convite' then 'convite'
    when p_l like 'app-%' then 'loja de apps'
    when p_l is null then 'sem registro'
    else 'direto' end
$function$
;

CREATE OR REPLACE FUNCTION public.admin_edit_announcement(p_id uuid, p_title text, p_body text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if nullif(btrim(p_title), '') is null or nullif(btrim(p_body), '') is null then raise exception 'escreva o título e a mensagem'; end if;
  update announcements set title = left(btrim(p_title), 60), body = left(btrim(p_body), 240), edited_at = now() where id = p_id;
  insert into admin_log (admin_id, action, detail) values (auth.uid(), 'announcement_edit', jsonb_build_object('announcement', p_id));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_engagement(p_days integer DEFAULT 30)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  d int := greatest(7, least(coalesce(p_days, 30), 180));
  t0 date := (now() at time zone 'America/Sao_Paulo')::date;
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  act as ( -- um registro por pessoa e dia em que ela abriu o app ou fez algo
    select user_id, (created_at at time zone 'America/Sao_Paulo')::date as dd from usage_events where created_at >= now() - make_interval(days => d)
    union select user_id, (completed_at at time zone 'America/Sao_Paulo')::date from completions where completed_at >= now() - make_interval(days => d)
    union select user_id, on_day from goal_entries where on_day >= t0 - d
  ),
  per as (select user_id, count(*) as days from act group by 1),
  people as ( -- quem tem conta e casa: dias ativos no período e último acesso
    select m.user_id, coalesce(p.days, 0) as days, (select max(a.dd) from act a where a.user_id = m.user_id) as last_d
    from (select distinct user_id from members) m left join per p on p.user_id = m.user_id
  ),
  band as (
    select user_id, case when days * 30 >= d * 20 then 1 when days * 30 >= d * 8 then 2 when days * 30 >= d * 4 then 3 when days > 0 then 4 else 5 end as b from people
  ),
  ev as ( -- o que cada pessoa usou no período: abas e recursos (só o tipo, nunca o conteúdo)
    select distinct user_id, case when name = 'tab' then 'tab:' || coalesce(props->>'tab', '') else name end as k
    from usage_events where created_at >= now() - make_interval(days => d) and name not in ('open', 'sheet', 'write_fail', 'error', 'rpc')
  ),
  eng as (select user_id, (b <= 2) as hi from band where b <= 4),
  feat as (
    select ev.k, count(*) filter (where eng.hi) as hi, count(*) filter (where not eng.hi) as lo from ev join eng using (user_id) group by 1
  ),
  gk as (select kind, count(*) as n, count(distinct household_id) as h from goals where status = 'active' group by 1),
  ideas as (
    select props->>'idea' as k, count(*) as n, count(distinct user_id) as u from usage_events
    where name = 'goal' and props->>'idea' is not null and created_at >= now() - make_interval(days => d) group by 1
  ),
  gent as (
    select g.kind, count(*) as n, count(distinct e.user_id) as u from goal_entries e join goals g on g.id = e.goal_id where e.on_day >= t0 - d group by 1
  )
  select json_build_object(
    'days', d,
    'bands', (select json_agg(json_build_object('b', x.b, 'n', admin_h3(x.n)) order by x.b)
              from (select b, count(*) as n from band group by 1) x),
    'last', (select json_build_object('today', admin_h3(count(*) filter (where last_d = t0)), 'week', admin_h3(count(*) filter (where last_d between t0 - 7 and t0 - 1)),
              'month', admin_h3(count(*) filter (where last_d between t0 - 30 and t0 - 8)), 'older', admin_h3(count(*) filter (where last_d < t0 - 30 or last_d is null))) from people),
    'groups', (select json_build_object('hi', admin_h3(count(*) filter (where hi)), 'lo', admin_h3(count(*) filter (where not hi))) from eng),
    'features', (select json_agg(json_build_object('k', k, 'hi', admin_h3(hi), 'lo', admin_h3(lo)) order by hi + lo desc) from feat),
    'goal_kinds', (select json_agg(json_build_object('k', kind, 'n', n, 'h', admin_h3(h)) order by n desc) from gk),
    'ideas', (select json_agg(json_build_object('k', k, 'n', n, 'u', admin_h3(u)) order by n desc) from ideas),
    'entries', (select json_agg(json_build_object('k', kind, 'n', n, 'u', admin_h3(u)) order by n desc) from gent)
  ) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_errors(p_days integer DEFAULT 7, p_src text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 90));
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  e as (select message, source, app_version, user_id, created_at,
          case when app_version like 'app-%' then 'app' else 'site' end s,
          case when user_agent ~ 'iPhone|iPad|iPod' then 'ios' when user_agent ~* 'android' then 'android' else 'desktop' end p
        from client_errors where created_at >= now() - make_interval(days => d)),
  f as (select * from e where p_src is null or s = p_src),
  g as (select message, count(*) n, count(distinct user_id) us, max(created_at) last_at,
          (array_agg(app_version order by created_at desc))[1] v, (array_agg(p order by created_at desc))[1] p,
          (array_agg(s order by created_at desc))[1] s, (array_agg(source order by created_at desc))[1] src
        from f group by 1)
  select json_build_object('days', d, 'total', (select count(*) from f),
    'groups', coalesce((select json_agg(json_build_object('m', message, 'n', n, 'users', admin_k3(us), 'last', last_at, 'v', v, 'p', p, 's', s, 'src', src,
                'new', not exists (select 1 from client_errors x where x.message = g.message and x.created_at < now() - interval '24 hours'))
              order by n desc) from (select * from g order by n desc limit 50) g), '[]'::json),
    'by_version', coalesce((select json_agg(json_build_object('k', v, 's', s, 'n', n) order by n desc) from (select app_version v, s, count(*) n from f group by 1, 2) z), '[]'::json),
    'by_platform', coalesce((select json_agg(json_build_object('k', p, 'n', n) order by n desc) from (select p, count(*) n from f group by 1) z), '[]'::json)) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_feedback(p_open boolean DEFAULT true, p_kind text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  return (select coalesce(json_agg(json_build_object('id', f.id, 'kind', f.kind, 'message', f.message, 'v', f.app_version, 'at', f.created_at,
      'reply', f.reply, 'replied_at', f.replied_at, 'resolved_at', f.resolved_at, 'seen_at', f.reply_seen_at, 'can_reply', f.user_id is not null,
      'name', (select m.display_name from members m where m.user_id = f.user_id order by (m.household_id = f.household_id) desc nulls last limit 1))
    order by f.created_at desc), '[]'::json)
    from (select * from feedback where kind <> 'equipe' and (not p_open or resolved_at is null) and (p_kind is null or kind = p_kind) order by created_at desc limit 100) f);
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_feedback_email(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare e text;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  select au.email into e from feedback f join auth.users au on au.id = f.user_id where f.id = p_id;
  return e;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_feedback_reply(p_id uuid, p_reply text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r text := nullif(btrim(p_reply), '');
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if r is null then raise exception 'escreva a resposta'; end if;
  if not exists (select 1 from feedback where id = p_id and user_id is not null) then raise exception 'quem enviou não tem mais conta'; end if;
  update feedback set reply = left(r, 1000), replied_at = now(), reply_seen_at = null, resolved_at = coalesce(resolved_at, now()) where id = p_id;
  insert into admin_log (admin_id, action, detail) values (auth.uid(), 'feedback_reply', jsonb_build_object('feedback', p_id));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_feedback_resolve(p_id uuid, p_done boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  update feedback set resolved_at = case when p_done then coalesce(resolved_at, now()) end where id = p_id;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_growth(p_days integer DEFAULT 30)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  d int := greatest(7, least(coalesce(p_days, 30), 90));
  t0 date := (now() at time zone 'America/Sao_Paulo')::date;
  res json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  -- dias em que cada pessoa abriu o app (o período e os 30 dias antes, para o MAU do primeiro dia)
  ud as (select distinct user_id u, (created_at at time zone 'America/Sao_Paulo')::date dd from usage_events
    where user_id is not null and created_at >= now() - make_interval(days => d + 31)),
  dias as (select generate_series(t0 - d + 1, t0, interval '1 day')::date dia),
  fr as (select dia,
      (select count(distinct u) from ud where dd = dia) dau,
      (select count(distinct u) from ud where dd between dia - 6 and dia) wau,
      (select count(distinct u) from ud where dd between dia - 29 and dia) mau from dias),
  -- quem se cadastrou no período, com o canal
  founders as (select distinct on (household_id) household_id, user_id from members order by household_id, created_at),
  us as (select u.id u, u.email, u.created_at uc, (u.created_at at time zone 'America/Sao_Paulo')::date d0,
      t0 - (u.created_at at time zone 'America/Sao_Paulo')::date idade, o.s, o.m, o.c, o.r,
      admin_canal(o.s, o.r, case when o.l is null and exists (select 1 from members m where m.user_id = u.id
          and not exists (select 1 from founders f where f.household_id = m.household_id and f.user_id = u.id)) then 'convite' else o.l end) canal
    from auth.users u left join user_origins o on o.user_id = u.id
    where u.created_at >= now() - make_interval(days => d)),
  -- algo feito (abrir o app não conta), por pessoa, na 1ª semana de quem entrou
  fe as (
    select created_by u, created_at t from tasks where created_by in (select u from us)
    union all select user_id, completed_at from completions where user_id in (select u from us)
    union all select added_by, created_at from shopping_items where added_by in (select u from us)
    union all select created_by, created_at from purchases where created_by in (select u from us)
    union all select created_by, created_at from bills where created_by in (select u from us)
    union all select user_id, created_at from expenses where user_id in (select u from us)
    union all select created_by, created_at from goals where created_by in (select u from us)
    union all select user_id, created_at from goal_entries where user_id in (select u from us)
    union all select created_by, created_at from events where created_by in (select u from us)
    union all select created_by, created_at from notes where created_by in (select u from us)),
  pago as (select distinct user_id u from store_events where env = 'PRODUCTION' and (type = 'INITIAL_PURCHASE' and period is distinct from 'TRIAL' or conv or type = 'NON_RENEWING_PURCHASE')
    union select user_id from user_plans where source in ('apple', 'play', 'web')),
  teste as (select distinct user_id u from store_events where env = 'PRODUCTION' and period = 'TRIAL'),
  ux as (select us.*,
      exists (select 1 from fe where fe.u = us.u and fe.t < us.uc + interval '7 days') fez,
      (select count(distinct (fe.t at time zone 'America/Sao_Paulo')::date) from fe where fe.u = us.u and fe.t < us.uc + interval '7 days') dias1,
      exists (select 1 from ud where ud.u = us.u and ud.dd between us.d0 + 7 and us.d0 + 13) w2,
      (select count(*) from ud where ud.u = us.u and ud.dd >= us.d0) ativos,
      us.u in (select u from teste) testou, us.u in (select u from pago) pagou,
      (select m.household_id is not null from members m where m.user_id = us.u limit 1) casa
    from us),
  -- o Plus no período
  pl as (select * from usage_events where name in ('planos', 'plan_want') and created_at >= now() - make_interval(days => d)),
  se as (select * from store_events where at >= now() - make_interval(days => d)),
  ab as (select user_id, coalesce(props->>'k', 'menu') k, min(created_at) t from pl where name = 'planos' group by 1, 2)
  select json_build_object(
    'days', d,
    -- frequência: pessoas por dia, nos últimos 7 e nos últimos 30 dias, a cada dia do período
    'freq', (select coalesce(json_agg(json_build_object('day', dia, 'dau', dau, 'wau', wau, 'mau', mau) order by dia), '[]'::json) from fr),
    'stick', (select round(avg(dau::numeric / nullif(mau, 0)) * 100, 1) from fr),
    'week_days', (select round(avg(n), 1) from (select count(*) n from ud where dd > t0 - 7 group by u) x), -- dias por semana de quem usou na semana
    -- quando abrem: dia da semana (0 = domingo) e hora, pessoas diferentes por dia
    'heat', (select coalesce(json_agg(json_build_object('w', w, 'h', h, 'n', n)), '[]'::json) from (
        select extract(dow from l)::int w, extract(hour from l)::int h, count(distinct (user_id, l::date)) n
        from (select user_id, created_at at time zone 'America/Sao_Paulo' l from usage_events where name = 'open' and created_at >= now() - make_interval(days => d)) o
        group by 1, 2) x),
    -- de onde vêm: por canal e por campanha. Ativou = fez algo em 2 dias diferentes da 1ª semana; 2ª semana = abriu do 7º ao 13º dia
    'signups', admin_k3((select count(*) from ux)),
    'channels', (select coalesce(json_agg(json_build_object('k', canal, 'n', admin_k3(n), 'fez', admin_k3(fez), 'ab', admin_k3(ab), 'ativ', admin_k3(ativ),
        'wb', admin_k3(wb), 'w2', admin_k3(w2), 'teste', admin_k3(testou), 'plus', admin_k3(pagou)) order by n desc), '[]'::json)
      from (select canal, count(*) n, count(*) filter (where fez) fez, count(*) filter (where idade >= 7) ab, count(*) filter (where idade >= 7 and dias1 >= 2) ativ,
          count(*) filter (where idade >= 14) wb, count(*) filter (where idade >= 14 and w2) w2,
          count(*) filter (where testou) testou, count(*) filter (where pagou) pagou from ux group by canal) c),
    'campaigns', (select coalesce(json_agg(json_build_object('s', canal, 'm', m, 'c', c, 'n', admin_k3(n), 'ativ', admin_k3(ativ), 'plus', admin_k3(pagou)) order by n desc), '[]'::json)
      from (select canal, m, c, count(*) n, count(*) filter (where dias1 >= 2) ativ, count(*) filter (where pagou) pagou
        from ux where c is not null or m is not null group by 1, 2, 3 order by n desc limit 20) c),
    'refs', (select coalesce(json_agg(json_build_object('k', r, 'n', admin_k3(n)) order by n desc), '[]'::json)
      from (select r, count(*) n from ux where r is not null group by r order by n desc limit 10) x),
    -- quem entrou no período (as 60 mais novas), como na aba Pessoas
    'recent', (select coalesce(json_agg(json_build_object('u', x.u, 'n', mb.display_name, 'a', mb.avatar, 'e', x.email, 'j', x.uc, 'k', x.canal, 'c', x.c,
        'casa', x.casa, 'fez', x.fez, 'dias', x.ativos, 'plus', x.pagou, 'teste', x.testou) order by x.uc desc), '[]'::json)
      from (select * from ux order by uc desc limit 60) x
      left join lateral (select display_name, avatar from members where user_id = x.u order by created_at limit 1) mb on true),
    -- Plus: abriram a página (e por onde), tocaram em assinar, começaram o teste, pagaram, cancelaram e a receita das lojas
    'plus', json_build_object(
      'opened', admin_k3((select count(distinct user_id) from pl where name = 'planos')),
      'want', admin_k3((select count(distinct user_id) from pl where name = 'plan_want')),
      'trial', admin_k3((select count(distinct user_id) from se where env = 'PRODUCTION' and period = 'TRIAL' and type = 'INITIAL_PURCHASE')),
      'paid', admin_k3((select count(distinct user_id) from se where env = 'PRODUCTION' and (type = 'INITIAL_PURCHASE' and period is distinct from 'TRIAL' or conv))),
      'cancel', admin_k3((select count(distinct user_id) from se where env = 'PRODUCTION' and type = 'CANCELLATION')),
      'billing', admin_k3((select count(distinct user_id) from se where env = 'PRODUCTION' and type = 'BILLING_ISSUE')),
      'active', admin_k3((select count(*) from user_plans where source in ('apple', 'play', 'web') and (lifetime or until > now()))),
      'revenue', (select coalesce(json_agg(json_build_object('cur', currency, 'v', v) order by v desc), '[]'::json)
        from (select coalesce(currency, '?') currency, round(sum(price), 2) v from se where env = 'PRODUCTION' and price > 0
          and type in ('INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE', 'PRODUCT_CHANGE') group by 1) x),
      'sandbox', (select count(*) from se where env is distinct from 'PRODUCTION'),
      'days_to_pay', (select round((percentile_cont(0.5) within group (order by extract(epoch from p.t - u.created_at) / 86400))::numeric, 1)
        from (select user_id, min(at) t from store_events where env = 'PRODUCTION' and (type = 'INITIAL_PURCHASE' or conv) group by 1) p
        join auth.users u on u.id = p.user_id where p.t >= now() - make_interval(days => d)),
      -- por onde abriram a página e quantos desses começaram o teste ou pagaram depois
      'doors', (select coalesce(json_agg(json_build_object('k', k, 'n', admin_k3(n), 'conv', admin_k3(cv)) order by n desc), '[]'::json)
        from (select ab.k, count(distinct ab.user_id) n, count(distinct ab.user_id) filter (where exists (select 1 from store_events e
            where e.user_id = ab.user_id and e.env = 'PRODUCTION' and e.type = 'INITIAL_PURCHASE' and e.at >= ab.t)) cv from ab group by ab.k) x))
  ) into res;
  return res;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_h3(n bigint)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ select case when n between 1 and 2 then -1 else n end $function$
;

CREATE OR REPLACE FUNCTION public.admin_households(p_days integer DEFAULT 7, p_q text DEFAULT NULL::text, p_state text DEFAULT 'ativas'::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 90));
  q text := nullif(trim(coalesce(p_q, '')), '');
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  ult as (select household_id, max(created_at) last_at, bool_or(admin_surface(props) = 'app') app, bool_or(admin_surface(props) = 'site') site
          from usage_events where household_id is not null and created_at >= now() - interval '90 days' group by 1),
  feitas as (select t.household_id, count(*) n from completions c join tasks t on t.id = c.task_id
             where c.completed_at >= now() - make_interval(days => d) group by 1),
  casas as (
    select h.id, h.name, h.created_at, (select count(*) from members m where m.household_id = h.id) size, coalesce(f.n, 0) done,
      u.last_at, case when u.app and u.site then 'app e site' when u.app then 'app' when u.site then 'site' end onde,
      u.last_at >= now() - make_interval(days => d) ativa
    from households h left join ult u on u.household_id = h.id left join feitas f on f.household_id = h.id
    where q is null or h.name ilike '%' || q || '%'
  )
  select json_build_object('days', d,
    'total', (select count(*) from households), 'active', (select count(*) from casas where ativa),
    'list', coalesce((select json_agg(json_build_object('id', id, 'n', name, 'size', size, 'done', done, 'onde', onde, 'created', created_at, 'last', last_at)
              order by last_at desc nulls last)
            from (select * from casas
                  where case coalesce(p_state, 'ativas') when 'ativas' then coalesce(ativa, false) when 'paradas' then not coalesce(ativa, false) else true end
                  order by last_at desc nulls last limit 200) x), '[]'::json)) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_inbox()
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then return 0; end if;
  return (select count(*) from feedback where resolved_at is null);
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_k3(n bigint)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case when n between 1 and 2 then -1 else n end -- -1 = "menos de 3": com poucas pessoas um número pequeno revela quem é
$function$
;

CREATE OR REPLACE FUNCTION public.admin_message(p_user uuid, p_text text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r text := nullif(btrim(p_text), ''); fid uuid;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if r is null then raise exception 'escreva a mensagem'; end if;
  if not exists (select 1 from members where user_id = p_user) then raise exception 'essa pessoa não tem mais conta'; end if;
  if (select count(*) from admin_log where action = 'message' and created_at > now() - interval '1 day') >= 30 then raise exception 'limite de 30 mensagens por dia'; end if;
  insert into feedback (user_id, household_id, kind, message, resolved_at)
    values (p_user, (select household_id from members where user_id = p_user order by created_at limit 1), 'equipe', 'Mensagem da equipe', now())
    returning id into fid;
  -- a resposta entra num segundo passo para disparar a notificação, igual à resposta de uma sugestão
  update feedback set reply = left(r, 1000), replied_at = now(), reply_seen_at = null where id = fid;
  insert into admin_log (admin_id, action, detail) values (auth.uid(), 'message', jsonb_build_object('feedback', fid));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_overview(p_days integer DEFAULT 7)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 90));
  t0 timestamptz := now() - make_interval(days => d);
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  ev as (select user_id, household_id, created_at, admin_surface(props) s, props from usage_events where created_at >= now() - make_interval(days => 2 * d)),
  cur as (select * from ev where created_at >= t0),
  prev as (select * from ev where created_at < t0),
  quem as (select distinct on (user_id) user_id, s, coalesce(props->>'platform', '?') p from cur where props ? 'platform' or s = 'app' order by user_id, created_at desc),
  dia as (select (created_at at time zone 'America/Sao_Paulo')::date dd, count(distinct user_id) filter (where s = 'site') site, count(distinct user_id) filter (where s = 'app') app
          from cur group by 1),
  errs as (select message, app_version, user_id, created_at from client_errors where created_at >= now() - interval '24 hours'),
  novos as (select distinct e.message from errs e where not exists (select 1 from client_errors x where x.message = e.message and x.created_at < now() - interval '24 hours'))
  select json_build_object(
    'days', d,
    'active', (select count(distinct user_id) from cur),
    'active_prev', (select count(distinct user_id) from prev),
    'today', (select count(distinct user_id) from ev where created_at >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'),
    'signups', (select count(*) from auth.users where created_at >= t0),
    'signups_prev', (select count(*) from auth.users where created_at >= now() - make_interval(days => 2 * d) and created_at < t0),
    'where', json_build_object(
      'site', admin_k3((select count(*) from quem where s = 'site')),
      'app_ios', admin_k3((select count(*) from quem where s = 'app' and p = 'app-ios')),
      'app_android', admin_k3((select count(*) from quem where s = 'app' and p <> 'app-ios'))),
    'daily', (select coalesce(json_agg(json_build_object('day', dd, 'site', site, 'app', app) order by dd), '[]'::json) from dia),
    'houses_active', (select count(distinct household_id) from cur where household_id is not null),
    'houses_active_prev', (select count(distinct household_id) from prev where household_id is not null),
    'plans', (select json_build_object('plus', count(*) filter (where tier = 'plus'), 'max', count(*) filter (where tier = 'max'),
                'new', count(*) filter (where updated_at >= t0))
              from user_plans where lifetime or until is null or until > now()),
    'errors_24h', (select count(*) from errs),
    'errors_users_24h', admin_k3((select count(distinct user_id) from errs)),
    'errors_new', (select count(*) from novos),
    'feedback_open', (select count(*) from feedback where resolved_at is null),
    'users_pending', admin_k3((select count(distinct user_id) from cur where props->>'q' is not null and (props->>'q')::int > 0))
  ) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_people(p_days integer DEFAULT 30, p_q text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  d int := greatest(7, least(coalesce(p_days, 30), 180));
  t0 date := (now() at time zone 'America/Sao_Paulo')::date;
  q text := nullif(trim(coalesce(p_q, '')), '');
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  act as ( -- um registro por pessoa e dia em que ela abriu o app ou fez algo (o mesmo critério do Engajamento, v65)
    select user_id, (created_at at time zone 'America/Sao_Paulo')::date as dd from usage_events where created_at >= now() - make_interval(days => d)
    union select user_id, (completed_at at time zone 'America/Sao_Paulo')::date from completions where completed_at >= now() - make_interval(days => d)
    union select user_id, on_day from goal_entries where on_day >= t0 - d
  ),
  per as (select user_id, count(*) as days from act group by 1),
  lastopen as ( -- a última abertura: quando, versão e aparelho
    select distinct on (user_id) user_id, created_at as at, props->>'v' as v, props->>'platform' as platform, (props->>'installed')::boolean as installed
    from usage_events where name = 'open' order by user_id, created_at desc
  ),
  ev as ( -- recursos usados no período, do mais usado para o menos usado (só o nome do recurso)
    select user_id, k, count(*) as n from (
      select user_id, case when name = 'tab' then 'tab:' || coalesce(props->>'tab', '') else name end as k
      from usage_events where created_at >= now() - make_interval(days => d) and name not in ('open', 'sheet', 'write_fail', 'error', 'rpc')
    ) x group by 1, 2
  ),
  feats as (select user_id, json_agg(json_build_object('k', k, 'n', n) order by n desc) as f from (select *, row_number() over (partition by user_id order by n desc) as i from ev) y where i <= 6 group by 1),
  home as ( -- a casa principal: a mais antiga em que a pessoa está
    select distinct on (m.user_id) m.user_id, m.display_name, m.avatar, h.name as house, (select count(*) from members x where x.household_id = m.household_id) as size
    from members m join households h on h.id = m.household_id order by m.user_id, m.created_at
  ),
  people as (
    select u.id as user_id, u.email, u.created_at as joined, hm.display_name, hm.avatar, hm.house, hm.size, coalesce(p.days, 0) as days,
      greatest(lo.at, (select max(a.dd) from act a where a.user_id = u.id)::timestamptz) as last_at, lo.v, lo.platform, lo.installed, f.f
    from auth.users u join home hm on hm.user_id = u.id
      left join per p on p.user_id = u.id left join lastopen lo on lo.user_id = u.id left join feats f on f.user_id = u.id
    where q is null or u.email ilike '%' || q || '%' or hm.display_name ilike '%' || q || '%' or hm.house ilike '%' || q || '%'
  )
  select json_build_object('days', d, 'total', (select count(*) from people), 'people', coalesce((
    select json_agg(json_build_object('u', user_id, 'n', display_name, 'a', avatar, 'e', email, 'h', house, 'hs', size, 'j', joined, 'last', last_at, 'days', days,
      'v', v, 'p', platform, 'i', installed, 'f', f) order by days desc, last_at desc nulls last)
    from (select * from people order by days desc, last_at desc nulls last limit 200) x), '[]'::json)) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_retention(p_weeks integer DEFAULT 12)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  wk int := greatest(4, least(coalesce(p_weeks, 12), 26));
  t0 date := (now() at time zone 'America/Sao_Paulo')::date;
  w0 date := date_trunc('week', (now() at time zone 'America/Sao_Paulo')::date)::date; -- segunda-feira desta semana
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  -- algo feito na casa (abrir o app não conta): por casa, pessoa, quando e de que tipo
  fe as (
    select household_id, created_by u, created_at t, 'tarefa' k from tasks where created_by is not null
    union all select household_id, user_id, completed_at, 'tarefa' from completions
    union all select household_id, added_by, created_at, 'compra' from shopping_items where added_by is not null
    union all select household_id, created_by, created_at, 'compra' from purchases where created_by is not null
    union all select household_id, created_by, created_at, 'conta' from bills where created_by is not null
    union all select household_id, created_by, created_at, 'conta' from bill_payments where created_by is not null
    union all select household_id, user_id, created_at, 'conta' from expenses where user_id is not null
    union all select household_id, created_by, created_at, 'objetivo' from goals where created_by is not null
    union all select household_id, user_id, created_at, 'objetivo' from goal_entries where user_id is not null
    union all select household_id, created_by, created_at, 'agenda' from events where created_by is not null
    union all select household_id, created_by, created_at, 'anotacao' from notes where created_by is not null
  ),
  -- dias em que a casa usou (abrir o app conta aqui)
  ad as (
    select household_id, (created_at at time zone 'America/Sao_Paulo')::date d from usage_events where household_id is not null
    union select household_id, (t at time zone 'America/Sao_Paulo')::date from fe
  ),
  h as (select id, created_at hc, (created_at at time zone 'America/Sao_Paulo')::date hd, coalesce(lives_alone, false) la
    from households where created_at >= now() - interval '180 days'),
  hh as (select h.*,
      (select count(*) from members m where m.household_id = h.id) n,
      (select m.created_at from members m where m.household_id = h.id order by m.created_at offset 1 limit 1) j2,
      -- quando a 2ª pessoa diferente fez algo pela primeira vez, se foi na 1ª semana
      (select x.t from (select fe.u, min(fe.t) t from fe where fe.household_id = h.id and fe.t < h.hc + interval '7 days' group by fe.u) x
        order by x.t offset 1 limit 1) a2,
      -- morando sozinho(a): ativada quando fez algo em 2 dias diferentes da 1ª semana
      (select count(distinct (fe.t at time zone 'America/Sao_Paulo')::date) from fe where fe.household_id = h.id and fe.t < h.hc + interval '7 days') dias1,
      exists (select 1 from ad where ad.household_id = h.id and ad.d between h.hd + 7 and h.hd + 13) r7,
      exists (select 1 from ad where ad.household_id = h.id and ad.d between h.hd + 30 and h.hd + 36) r30,
      exists (select 1 from ad where ad.household_id = h.id and ad.d between h.hd + 60 and h.hd + 66) r60
    from h),
  hx as (select hh.*, (la or n <= 1) solo, case when la or n <= 1 then dias1 >= 2 else a2 is not null end ativ,
      case when la or n <= 1 then null else a2 end a2j, -- tempo até ativar: só quem mora junto
      t0 - hd as idade, date_trunc('week', hd)::date w from hh),
  weeks as (select generate_series(w0 - 7 * (wk - 1), w0, interval '7 days')::date w),
  -- 1ª semana das casas que já têm D30 (criadas há 37 dias ou mais): o que fez a que ficou e a que saiu
  base30 as (select * from hx where idade >= 36),
  feat as (select b.id, b.r30, k from base30 b cross join (values ('tarefa'), ('compra'), ('conta'), ('objetivo'), ('agenda'), ('anotacao')) v(k)
      where exists (select 1 from fe where fe.household_id = b.id and fe.k = v.k and fe.t < b.hc + interval '7 days')
    union all select b.id, b.r30, 'pessoa2' from base30 b where b.j2 is not null and b.j2 < b.hc + interval '7 days'
    union all select b.id, b.r30, 'avisos' from base30 b where exists (select 1 from usage_events e where e.household_id = b.id and e.name = 'push_on' and e.created_at < b.hc + interval '7 days')),
  inv as (select * from usage_events where name = 'invite' and created_at >= now() - interval '30 days'),
  founders as (select distinct on (household_id) household_id, user_id from members order by household_id, created_at),
  pl as (select * from usage_events where name in ('planos', 'plan_want', 'plan_trial', 'plan_paid') and created_at >= now() - interval '30 days')
  select json_build_object(
    'weeks', wk,
    -- por semana de entrada: casas novas, ativadas e de volta em D7, D30 e D60 (null = a semana ainda não chegou lá)
    'cohorts', (select coalesce(json_agg(json_build_object('w', weeks.w,
        'n', admin_k3(c.n), 'junto', admin_k3(c.junto), 'ativ', admin_k3(c.ativ),
        'r7', case when weeks.w + 13 <= t0 then admin_k3(c.r7) end,
        'r30', case when weeks.w + 36 <= t0 then admin_k3(c.r30) end,
        'r60', case when weeks.w + 66 <= t0 then admin_k3(c.r60) end) order by weeks.w desc), '[]'::json)
      from weeks left join lateral (select count(*) n, count(*) filter (where not solo) junto, count(*) filter (where ativ) ativ,
          count(*) filter (where r7) r7, count(*) filter (where r30) r30, count(*) filter (where r60) r60 from hx where hx.w = weeks.w) c on true),
    -- ativação e retenção, separando quem mora junto de quem mora sozinho(a); base = casas com idade para medir
    'groups', (select json_agg(json_build_object('g', g, 'n', admin_k3(n), 'ativ_base', admin_k3(ab), 'ativ', admin_k3(av), 'h_ativ', h_ativ,
        'r7_base', admin_k3(b7), 'r7', admin_k3(v7), 'r30_base', admin_k3(b30), 'r30', admin_k3(v30), 'r60_base', admin_k3(b60), 'r60', admin_k3(v60),
        'r7_ativ_base', admin_k3(ba7), 'r7_ativ', admin_k3(va7)) order by g)
      from (select g, count(*) n, count(*) filter (where idade >= 7) ab, count(*) filter (where idade >= 7 and ativ) av,
          round((percentile_cont(0.5) within group (order by extract(epoch from a2j - hc) / 3600))::numeric, 1) h_ativ,
          count(*) filter (where idade >= 13) b7, count(*) filter (where idade >= 13 and r7) v7,
          count(*) filter (where idade >= 36) b30, count(*) filter (where idade >= 36 and r30) v30,
          count(*) filter (where idade >= 66) b60, count(*) filter (where idade >= 66 and r60) v60,
          -- casa ativada: quantas voltam em D7 (para comparar com o total)
          count(*) filter (where idade >= 13 and ativ) ba7, count(*) filter (where idade >= 13 and ativ and r7) va7
        from (select *, case when solo then 'sozinho' else 'junto' end g from hx) z group by g) gs),
    -- convites nos últimos 30 dias: enviados (link do convite ou "passar a tarefa"), aceitos e o tempo até a 2ª pessoa
    'invites', json_build_object(
      'sent', admin_k3((select count(*) from inv)),
      'sent_houses', admin_k3((select count(distinct household_id) from inv)),
      'joined', admin_k3((select count(*) from members m where m.created_at >= now() - interval '30 days'
          and not exists (select 1 from founders f where f.household_id = m.household_id and f.user_id = m.user_id))),
      'new_houses', admin_k3((select count(*) from hx where hc >= now() - interval '30 days')),
      'new_2p', admin_k3((select count(*) from hx where hc >= now() - interval '30 days' and j2 is not null)),
      'h_second', (select round((percentile_cont(0.5) within group (order by extract(epoch from j2 - hc) / 3600))::numeric, 1) from hx where j2 is not null)),
    -- o que a casa que ficou (de volta em D30) fez na 1ª semana, contra a que saiu
    'drivers', json_build_object(
      'stay', admin_k3((select count(*) from base30 where r30)), 'left', admin_k3((select count(*) from base30 where not r30)),
      'list', (select coalesce(json_agg(json_build_object('k', k, 'stay', admin_k3(s), 'left', admin_k3(l)) order by s desc), '[]'::json)
        from (select k, count(*) filter (where r30) s, count(*) filter (where not r30) l from feat group by k) f)),
    -- Plus nos últimos 30 dias: quem abriu a página (e por qual limite), quem quis, começou o teste e pagou
    'plus', json_build_object(
      'opened', admin_k3((select count(distinct user_id) from pl where name = 'planos')),
      'reasons', (select coalesce(json_agg(json_build_object('k', k, 'n', admin_k3(n)) order by n desc), '[]'::json)
        from (select coalesce(props->>'k', 'menu') k, count(distinct user_id) n from pl where name = 'planos' group by 1) x),
      'want', admin_k3((select count(distinct user_id) from pl where name = 'plan_want')),
      'trial', admin_k3((select count(distinct user_id) from pl where name = 'plan_trial')),
      'paid', admin_k3((select count(*) from user_plans where source in ('play', 'apple', 'web') and (lifetime or until > now())))))
  into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_set_config(p_key text, p_value jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if p_key = 'min_version' then
    if not (p_value = 'null'::jsonb or (jsonb_typeof(p_value) = 'string' and p_value #>> '{}' ~ '^\d+\.\d+\.\d+$')) then raise exception 'versão inválida (use 0.48.0)'; end if;
  elsif p_key = 'flags' then
    if jsonb_typeof(p_value) <> 'object' or exists (select 1 from jsonb_each(p_value) where jsonb_typeof(value) <> 'boolean') then raise exception 'recursos inválidos'; end if;
  else raise exception 'ajuste desconhecido'; end if;
  insert into app_config (key, value, updated_at) values (p_key, p_value, now()) on conflict (key) do update set value = excluded.value, updated_at = now();
  insert into admin_log (admin_id, action, detail) values (auth.uid(), 'config', jsonb_build_object('key', p_key, 'value', p_value));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_set_user_plan(p_user uuid, p_tier text, p_days integer DEFAULT NULL::integer, p_lifetime boolean DEFAULT false, p_note text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if p_tier not in ('free', 'plus', 'max') then raise exception 'plano inválido'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'pessoa não encontrada'; end if;
  if p_tier = 'free' then
    delete from user_plans where user_id = p_user;
  else
    insert into user_plans (user_id, tier, until, lifetime, source, note, granted_by, updated_at)
    values (p_user, p_tier, case when not coalesce(p_lifetime, false) and coalesce(p_days, 0) > 0 then now() + make_interval(days => p_days) end,
            coalesce(p_lifetime, false), 'admin', left(p_note, 200), auth.uid(), now())
    on conflict (user_id) do update set tier = excluded.tier, until = excluded.until, lifetime = excluded.lifetime, source = 'admin',
      note = excluded.note, granted_by = excluded.granted_by, updated_at = now();
  end if;
  insert into admin_log (admin_id, action, detail)
  values (auth.uid(), 'user_plan', jsonb_build_object('user', p_user, 'tier', p_tier, 'days', p_days, 'lifetime', coalesce(p_lifetime, false), 'note', left(p_note, 200)));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_stats(p_days integer DEFAULT 30)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  d int := greatest(7, least(coalesce(p_days, 30), 180));
  t0 date := (now() at time zone 'America/Sao_Paulo')::date;
  w0 date := date_trunc('week', (now() at time zone 'America/Sao_Paulo')::date)::date; -- segunda-feira desta semana
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  act as (  -- um registro por pessoa e dia em que ela fez algo no app
    select user_id, (created_at at time zone 'America/Sao_Paulo')::date as d from usage_events
    union select user_id, (completed_at at time zone 'America/Sao_Paulo')::date from completions
    union select created_by, (created_at at time zone 'America/Sao_Paulo')::date from tasks where created_by is not null
    union select added_by, (created_at at time zone 'America/Sao_Paulo')::date from shopping_items where added_by is not null
    union select created_by, (created_at at time zone 'America/Sao_Paulo')::date from purchases where created_by is not null
    union select created_by, (created_at at time zone 'America/Sao_Paulo')::date from bill_payments where created_by is not null
    union select user_id, (last_seen at time zone 'America/Sao_Paulo')::date from user_state where last_seen is not null
  ),
  u as (select id, created_at as st, (created_at at time zone 'America/Sao_Paulo')::date as sd from auth.users),
  hm as (select household_id, count(*) n from members group by 1),
  founders as (select distinct on (household_id) household_id, user_id from members order by household_id, created_at),
  days as (select generate_series(t0 - (d - 1), t0, interval '1 day')::date as day),
  weeks as (select generate_series(w0 - 7 * 7, w0, interval '7 days')::date as w),
  firsts as (select u.id, u.st, u.sd,
      (select min(m.created_at) from members m where m.user_id = u.id) as house_at,
      exists (select 1 from founders f where f.user_id = u.id) as founded,
      exists (select 1 from members m where m.user_id = u.id and not exists (select 1 from founders f where f.household_id = m.household_id and f.user_id = u.id)) as joined,
      least((select min(created_at) from tasks where created_by = u.id), (select min(completed_at) from completions where user_id = u.id)) as task_at,
      (select min(created_at) from purchases where created_by = u.id) as purchase_at,
      (select min(created_at) from bills where created_by = u.id) as bill_at
    from u),
  hband as (select h.id, case when coalesce(hm.n, 0) <= 1 then '1 pessoa' when hm.n = 2 then '2 pessoas' else '3 ou mais' end as band,
      (select max(a.d) from act a join members m on m.user_id = a.user_id where m.household_id = h.id) as last
    from households h left join hm on hm.household_id = h.id),
  opens as (select user_id, props, created_at from usage_events where name = 'open' and created_at > now() - make_interval(days => d)),
  errs as (select message, app_version, user_id, created_at,
      case when user_agent ~ 'iPhone|iPad|iPod' then 'ios' when user_agent ~* 'android' then 'android' else 'desktop' end as platform
    from client_errors where created_at > now() - make_interval(days => d))
  select json_build_object(
    'days', d,
    'totals', json_build_object(
      'users', (select count(*) from u),
      'users_with_house', (select count(distinct user_id) from members),
      'houses', (select count(*) from households),
      'houses_2plus', (select count(*) from hm where n >= 2),
      'push_users', (select count(distinct user_id) from push_subscriptions),
      'nudges_off', admin_k3((select count(*) from user_state where nudges = false)),
      'dau', (select count(distinct user_id) from act where act.d = t0),
      'wau', (select count(distinct user_id) from act where act.d > t0 - 7),
      'mau', (select count(distinct user_id) from act where act.d > t0 - 30),
      'with_income', admin_k3((select count(*) from incomes)),
      'private_bills', (select count(*) from bills where private),
      'feedback_open', (select count(*) from feedback where resolved_at is null)),
    'daily', (select json_agg(json_build_object('day', day,
        'signups', (select count(*) from u where u.sd = day),
        'active', (select count(distinct user_id) from act where act.d = day),
        'opens', (select count(*) from usage_events e where e.name = 'open' and (e.created_at at time zone 'America/Sao_Paulo')::date = day)) order by day) from days),
    'retention', (select json_build_object(
        'd1_base', count(*) filter (where sd <= t0 - 1),
        'd1', count(*) filter (where sd <= t0 - 1 and exists (select 1 from act where act.user_id = u.id and act.d between u.sd + 1 and u.sd + 3)),
        'w2_base', count(*) filter (where sd <= t0 - 13),
        'w2', count(*) filter (where sd <= t0 - 13 and exists (select 1 from act where act.user_id = u.id and act.d between u.sd + 7 and u.sd + 13)),
        'm2_base', count(*) filter (where sd <= t0 - 59),
        'm2', count(*) filter (where sd <= t0 - 59 and exists (select 1 from act where act.user_id = u.id and act.d between u.sd + 30 and u.sd + 59))) from u),
    -- entrada por semana de cadastro: quantas pessoas estiveram ativas em cada semana seguinte
    'cohorts', (select json_agg(json_build_object('w', w, 'n', admin_k3(n), 'a', case when n >= 3 then a end) order by w desc) from (
        select wk.w, (select count(*) from u where u.sd >= wk.w and u.sd < wk.w + 7) as n,
          (select json_agg((select count(*) from u where u.sd >= wk.w and u.sd < wk.w + 7
              and exists (select 1 from act where act.user_id = u.id and act.d >= wk.w + 7 * k and act.d < wk.w + 7 * (k + 1))) order by k)
            from generate_series(1, ((w0 - wk.w) / 7)::int) k) as a
        from weeks wk) c),
    'funnel', (select json_build_object(
        'signups', count(*),
        'house', admin_k3(count(house_at)),
        'founded', admin_k3(count(*) filter (where founded)),
        'joined', admin_k3(count(*) filter (where joined)),
        'first_task', admin_k3(count(task_at)),
        'first_purchase', admin_k3(count(purchase_at)),
        'first_bill', admin_k3(count(bill_at)),
        'partner', admin_k3((select count(distinct m.user_id) from members m join hm on hm.household_id = m.household_id and hm.n >= 2)),
        'back_after_7d', admin_k3(count(*) filter (where exists (select 1 from act where act.user_id = firsts.id and act.d >= firsts.sd + 7))),
        -- mediana de horas entre o cadastro e cada primeiro passo
        'h_house', round((percentile_cont(0.5) within group (order by extract(epoch from house_at - st) / 3600))::numeric, 1),
        'h_task', round((percentile_cont(0.5) within group (order by extract(epoch from task_at - st) / 3600))::numeric, 1),
        'h_purchase', round((percentile_cont(0.5) within group (order by extract(epoch from purchase_at - st) / 3600))::numeric, 1),
        'h_bill', round((percentile_cont(0.5) within group (order by extract(epoch from bill_at - st) / 3600))::numeric, 1)) from firsts),
    -- pessoas que abriram cada aba, por semana
    'weekly', (select json_agg(json_build_object('w', w,
        'active', admin_k3((select count(distinct user_id) from act where act.d >= weeks.w and act.d < weeks.w + 7)),
        'tabs', (select coalesce(json_object_agg(k, admin_k3(n)), '{}'::json) from (select props->>'tab' k, count(distinct user_id) n from usage_events
            where name = 'tab' and (created_at at time zone 'America/Sao_Paulo')::date >= weeks.w and (created_at at time zone 'America/Sao_Paulo')::date < weeks.w + 7 group by 1) z where k is not null))
      order by w) from weeks),
    -- quantas casas já usaram cada recurso
    'adoption', json_build_object(
        'houses', (select count(*) from households),
        'list', json_build_array(
          json_build_object('k', 'Quem paga cada conta', 'n', admin_k3((select count(distinct household_id) from bills where assigned_to is not null))),
          json_build_object('k', 'Preços no carrinho', 'n', admin_k3((select count(distinct household_id) from purchase_items where price is not null))),
          json_build_object('k', 'Seção do mercado ajustada', 'n', admin_k3((select count(distinct household_id) from shop_aisles))),
          json_build_object('k', 'Mercado fixo', 'n', admin_k3((select count(*) from households where market_repeat is not null))),
          json_build_object('k', 'Verba do mercado', 'n', admin_k3((select count(*) from households where market_budget is not null))),
          json_build_object('k', 'Cronômetro de tarefa', 'n', admin_k3((select count(distinct household_id) from completions where minutes is not null))),
          json_build_object('k', 'Mural', 'n', admin_k3((select count(distinct household_id) from house_posts))),
          json_build_object('k', 'Regras da casa', 'n', admin_k3((select count(*) from households where rules is not null and rules <> ''))),
          json_build_object('k', 'Renda informada', 'n', admin_k3((select count(distinct household_id) from incomes))),
          json_build_object('k', 'Votos no peso das tarefas', 'n', admin_k3((select count(distinct household_id) from task_votes))),
          json_build_object('k', 'Alguma compra finalizada', 'n', admin_k3((select count(distinct household_id) from purchases))),
          json_build_object('k', 'Alguma conta', 'n', admin_k3((select count(distinct household_id) from bills))))),
    -- casas por tamanho, sem identificar nenhuma
    'bands', (select coalesce(json_agg(json_build_object('band', band, 'n', admin_k3(n), 'a7', admin_k3(a7), 'a30', admin_k3(a30)) order by band), '[]'::json) from (
        select band, count(*) n, count(*) filter (where last > t0 - 7) a7, count(*) filter (where last > t0 - 30) a30 from hband group by 1) b),
    'features', json_build_object(
        'tasks_created', (select count(*) from tasks where created_at > now() - make_interval(days => d)),
        'completions', (select count(*) from completions where completed_at > now() - make_interval(days => d)),
        'shop_items', (select count(*) from shopping_items where created_at > now() - make_interval(days => d)) + (select count(*) from purchase_items pi join purchases p on p.id = pi.purchase_id where p.created_at > now() - make_interval(days => d)),
        'purchases', (select count(*) from purchases where created_at > now() - make_interval(days => d)),
        'bills_created', (select count(*) from bills where created_at > now() - make_interval(days => d)),
        'bill_payments', (select count(*) from bill_payments where created_at > now() - make_interval(days => d)),
        'votes', (select count(*) from task_votes where updated_at > now() - make_interval(days => d)),
        'feedback', (select count(*) from feedback where created_at > now() - make_interval(days => d))),
    'tabs', (select coalesce(json_object_agg(k, n), '{}'::json) from (select props->>'tab' k, count(*) n from usage_events where name = 'tab' and created_at > now() - make_interval(days => d) group by 1) z where k is not null),
    'sheets', (select coalesce(json_agg(json_build_object('k', k, 'n', n) order by n desc), '[]'::json) from (select props->>'type' k, count(*) n from usage_events where name = 'sheet' and created_at > now() - make_interval(days => d) group by 1 order by 2 desc limit 12) z where k is not null),
    'platforms', (select coalesce(json_object_agg(k, admin_k3(n)), '{}'::json) from (select coalesce(props->>'platform', '?') || case when (props->>'installed')::boolean then ' (instalado)' else '' end k, count(distinct user_id) n from opens group by 1) z),
    'versions', (select coalesce(json_object_agg(k, admin_k3(n)), '{}'::json) from (select props->>'v' k, count(distinct user_id) n from usage_events where name = 'open' and created_at > now() - interval '7 days' group by 1) z where k is not null),
    -- saúde do app
    'health', json_build_object(
        'errors_by_version', (select coalesce(json_agg(json_build_object('k', k, 'n', n, 'users', admin_k3(us)) order by k desc), '[]'::json) from (select coalesce(app_version, '?') k, count(*) n, count(distinct user_id) us from errs group by 1) z),
        'errors_by_platform', (select coalesce(json_agg(json_build_object('k', platform, 'n', n, 'users', admin_k3(us)) order by n desc), '[]'::json) from (select platform, count(*) n, count(distinct user_id) us from errs group by 1) z),
        'opens', (select count(*) from opens),
        'opens_pending', (select count(*) from opens where coalesce((props->>'q')::int, 0) > 0),
        'users_pending', admin_k3((select count(distinct user_id) from opens where coalesce((props->>'q')::int, 0) > 0)),
        'max_pending', (select coalesce(max((props->>'q')::int), 0) from opens),
        'write_fails', (select count(*) from usage_events where name = 'write_fail' and created_at > now() - make_interval(days => d)),
        'users_write_fail', admin_k3((select count(distinct user_id) from usage_events where name = 'write_fail' and created_at > now() - make_interval(days => d)))),
    'errors', (select coalesce(json_agg(json_build_object('message', m, 'n', n, 'last', l) order by n desc), '[]'::json) from (select left(message, 160) m, count(*) n, max(created_at) l from client_errors where created_at > now() - interval '7 days' group by 1 order by 2 desc limit 15) e)
  ) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_support(p_code text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s support_codes; h uuid;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  select * into s from support_codes where code = upper(btrim(p_code)) and expires_at > now();
  if s.code is null then raise exception 'código inválido ou vencido'; end if;
  h := s.household_id;
  return json_build_object(
    'code', s.code, 'expires_at', s.expires_at,
    'house', (select json_build_object('created', created_at::date, 'plan', plan, 'plan_until', plan_until, 'solo', coalesce(lives_alone, false), 'league', league) from households where id = h),
    'counts', json_build_object(
      'members', (select count(*) from members where household_id = h),
      'tasks_open', (select count(*) from tasks where household_id = h and status = 'open'),
      'done30', (select count(*) from completions where household_id = h and completed_at > now() - interval '30 days'),
      'shop_items', (select count(*) from shopping_items where household_id = h),
      'purchases', (select count(*) from purchases where household_id = h),
      'bills', (select count(*) from bills where household_id = h and active),
      'posts', (select count(*) from house_posts where household_id = h)),
    'people', (select json_agg(json_build_object('n', rn, 'requester', p.user_id = s.user_id, 'role', coalesce(p.role, 'admin'),
        'v', o.props->>'v', 'platform', o.props->>'platform', 'installed', (o.props->>'installed')::boolean, 'q', (o.props->>'q')::int, 'last_open', o.created_at,
        'push', exists (select 1 from push_subscriptions ps where ps.user_id = p.user_id)) order by rn)
      from (select m.*, row_number() over (order by m.created_at) rn from members m where m.household_id = h) p
      left join lateral (select props, created_at from usage_events e where e.user_id = p.user_id and e.name = 'open' order by created_at desc limit 1) o on true),
    'errors', (select coalesce(json_agg(json_build_object('message', m, 'v', v, 'n', n, 'last', l) order by l desc), '[]'::json) from (
        select left(message, 200) m, app_version v, count(*) n, max(created_at) l from client_errors
        where user_id in (select user_id from members where household_id = h) and created_at > now() - interval '14 days' group by 1, 2 order by 4 desc limit 20) e));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_support_plan(p_code text, p_plan text, p_days integer DEFAULT NULL::integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s support_codes;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if p_plan not in ('free', 'plus') then raise exception 'plano inválido'; end if;
  select * into s from support_codes where code = upper(btrim(p_code)) and expires_at > now();
  if s.code is null then raise exception 'código inválido ou vencido'; end if;
  perform set_config('homya.plan_admin', 'on', true);
  update households set plan = p_plan, plan_until = case when p_plan = 'plus' and coalesce(p_days, 0) > 0 then now() + make_interval(days => p_days) end where id = s.household_id;
  perform set_config('homya.plan_admin', '', true);
  insert into admin_log (admin_id, action, detail) values (auth.uid(), 'plan', jsonb_build_object('household', s.household_id, 'plan', p_plan, 'days', p_days));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_surface(p jsonb)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case when p->>'app' = 'app' or p->>'platform' like 'app-%' or p->>'v' like 'app-%' then 'app' else 'site' end
$function$
;

CREATE OR REPLACE FUNCTION public.admin_surfaces(p_days integer DEFAULT 7)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 90));
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  ab as (select distinct on (user_id) user_id, admin_surface(props) s, props->>'v' v, props->>'platform' p, coalesce((props->>'installed')::boolean, false) i
         from usage_events where name = 'open' and created_at >= now() - interval '7 days' order by user_id, created_at desc),
  tb as (select admin_surface(props) s, props->>'tab' k, count(*) n from usage_events
         where name = 'tab' and created_at >= now() - make_interval(days => d) and props->>'tab' is not null group by 1, 2)
  select json_build_object('days', d,
    'versions', coalesce((select json_agg(json_build_object('s', s, 'v', v, 'n', admin_k3(n)) order by s, v desc) from (select s, v, count(*) n from ab group by 1, 2) z), '[]'::json),
    'app_platforms', (select json_build_object('ios', admin_k3(count(*) filter (where p = 'app-ios')), 'android', admin_k3(count(*) filter (where p = 'app-android'))) from ab where s = 'app'),
    'site_installed', (select json_build_object('installed', admin_k3(count(*) filter (where i)), 'browser', admin_k3(count(*) filter (where not i))) from ab where s = 'site'),
    'tabs', coalesce((select json_agg(json_build_object('k', k, 'site', site, 'app', app) order by site + app desc)
              from (select k, coalesce(sum(n) filter (where s = 'site'), 0) site, coalesce(sum(n) filter (where s = 'app'), 0) app from tb group by 1) z), '[]'::json)) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_test_gift(p_action text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'America/Sao_Paulo')::date; s user_state; v_total int; g user_gifts;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  perform public.gift_state();
  select * into s from user_state where user_id = v_uid for update;
  if p_action = 'ready' then
    update user_gifts set opened_on = v_today - 1 where user_id = v_uid and opened_on = v_today;
    v_total := s.gift_carry + private.gift_points(v_uid, s.gift_from, v_today);
    if v_total < 150 then update user_state set gift_carry = gift_carry + 150 - v_total where user_id = v_uid; end if;
  elsif p_action = 'undo' then
    select * into g from user_gifts where user_id = v_uid order by opened_at desc limit 1;
    if g.border is not null then
      update members set border = null where user_id = v_uid and border = g.border;
      delete from user_gifts where user_id = v_uid and border = g.border;
    end if;
    update user_state set gift_carry = 0 where user_id = v_uid;
  else
    raise exception 'ação inválida';
  end if;
  return public.gift_state();
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_test_stage(p_stage integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_prev int;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if p_stage is null or p_stage not between 0 and 4 then raise exception 'etapa entre 0 e 4'; end if;
  select steps_stage into v_prev from members where user_id = auth.uid() and household_id = my_household() for update;
  if v_prev is null then raise exception 'você não está numa casa'; end if;
  update members set steps_stage = p_stage,
    border = case when (border = 11 and p_stage < 2) or (border = 12 and p_stage < 4) then null else border end
  where user_id = auth.uid() and household_id = my_household();
  return v_prev;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_user_plans()
 RETURNS TABLE(user_id uuid, tier text, until timestamp with time zone, lifetime boolean, source text, note text, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  return query select p.user_id, p.tier, p.until, p.lifetime, p.source, p.note, p.updated_at from user_plans p order by p.updated_at desc;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_votes(p_days integer DEFAULT 30)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d int := greatest(7, least(coalesce(p_days, 30), 180));
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  return (select json_build_object(
    'houses', admin_k3(count(distinct household_id)),
    'goal', count(*) filter (where kind = 'goal'),
    'task', count(*) filter (where kind = 'task'),
    'ok', count(*) filter (where status = 'ok'),
    'no', count(*) filter (where status = 'no' or (status = 'open' and ends_at <= now())),
    'cancel', count(*) filter (where status = 'cancel'),
    'open', count(*) filter (where status = 'open' and ends_at > now()))
  from house_votes where created_at > now() - make_interval(days => d));
end $function$
;

CREATE OR REPLACE FUNCTION public.advance_market_days()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update households set market_day = next_market_day(market_repeat, market_repeat_val, (now() at time zone 'America/Sao_Paulo')::date), market_time = market_rep_time
  where market_repeat is not null and (market_day is null or market_day < (now() at time zone 'America/Sao_Paulo')::date)
$function$
;

CREATE OR REPLACE FUNCTION public.agenda_link(p_new boolean DEFAULT false)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare hid uuid := my_household(); uid uuid := auth.uid(); tok text; made timestamptz;
begin
  if uid is null or hid is null then raise exception 'entre numa casa para ter o link da agenda'; end if;
  select token, created_at into tok, made from agenda_feeds where user_id = uid and household_id = hid;
  if tok is not null and not coalesce(p_new, false) then return tok; end if;
  if tok is not null and made > now() - interval '10 seconds' then raise exception 'espere alguns segundos para trocar o link de novo'; end if;
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into agenda_feeds (user_id, household_id, token) values (uid, hid, tok)
    on conflict (user_id, household_id) do update set token = excluded.token, created_at = now();
  return tok;
end $function$
;

CREATE OR REPLACE FUNCTION public.approve_completion(p_id uuid, p_ok boolean DEFAULT true)
 RETURNS completions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c completions;
begin
  if not exists (select 1 from members where user_id = auth.uid() and household_id = my_household() and role = 'admin') then raise exception 'só um responsável aprova'; end if;
  select * into c from completions where id = p_id and household_id = my_household() and held is not null for update;
  if not found then raise exception 'nada esperando aprovação'; end if;
  update completions set points = case when p_ok then held else 0 end, held = null where id = c.id returning * into c;
  return c;
end $function$
;

CREATE OR REPLACE FUNCTION public.assign_groups(p_ws date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ids uuid[]; h uuid;
begin
  -- casas públicas com atividade recente e ainda sem grupo na semana
  ids := array(select x.id from households x where x.rank_public
     and not exists (select 1 from league_groups g where g.ws = p_ws and g.household_id = x.id)
     and exists (select 1 from completions c where c.household_id = x.id and not c.private and c.completed_at >= (p_ws - 14)::timestamp at time zone 'America/Sao_Paulo'));
  if not exists (select 1 from league_groups where ws = p_ws) then perform build_league_groups(p_ws, ids); return; end if;
  foreach h in array ids loop perform place_league_group(p_ws, h); end loop;
end $function$
;

CREATE OR REPLACE FUNCTION public.build_league_groups(p_ws date, p_ids uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i smallint; v_top smallint; n int; lgs smallint[];
begin
  create temp table if not exists _casas (id uuid, league smallint) on commit drop;
  create temp table if not exists _faixa (top smallint, league smallint) on commit drop;
  delete from _casas; delete from _faixa;
  insert into _casas select h.id, h.league from households h
   where h.id = any(p_ids) and not exists (select 1 from league_groups g where g.ws = p_ws and g.household_id = h.id);
  select array_agg(distinct league order by league desc) into lgs from _casas;
  if lgs is null then return; end if;
  -- faixas, da liga mais alta para a mais baixa: liga com menos de 8 casas junta com as de baixo até chegar a 8
  v_top := null; n := 0;
  foreach i in array lgs loop
    if v_top is null then v_top := i; n := 0; end if;
    insert into _faixa values (v_top, i);
    n := n + (select count(*) from _casas c where c.league = i);
    if n >= 8 then v_top := null; end if;
  end loop;
  -- a sobra do fim (menos de 8) entra na faixa logo acima, se houver
  if v_top is not null then
    update _faixa f set top = (select min(x.top) from _faixa x where x.top > v_top) where f.top = v_top
       and exists (select 1 from _faixa x where x.top > v_top);
  end if;
  -- em cada faixa, sorteia a ordem e divide em grupos de até 20, de tamanhos parecidos
  insert into league_groups (ws, household_id, league, grp)
  select p_ws, s.id, s.top,
         coalesce((select max(g.grp) + 1 from league_groups g where g.ws = p_ws and g.league = s.top), 0)
           + ((s.rn - 1) % ceil(s.n / 20.0)::int)::int
  from (select c.id, f.top, row_number() over (partition by f.top order by random()) as rn, count(*) over (partition by f.top) as n
        from _casas c join _faixa f on f.league = c.league) s
  on conflict do nothing;
end $function$
;

CREATE OR REPLACE FUNCTION public.cancel_support_code()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  delete from support_codes where user_id = auth.uid()
$function$
;

CREATE OR REPLACE FUNCTION public.cancel_vote(p_vote_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update house_votes set status = 'cancel', closed_at = now()
  where id = p_vote_id and household_id = my_household() and created_by = auth.uid() and status = 'open';
  if not found then raise exception 'votação não encontrada'; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.cast_vote(p_vote_id uuid, p_yes boolean)
 RETURNS house_votes
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v house_votes;
begin
  select * into v from house_votes where id = p_vote_id and household_id = my_household() for update;
  if v.id is null then raise exception 'votação não encontrada'; end if;
  if not is_house_admin() then raise exception 'só os responsáveis votam'; end if;
  if v.status <> 'open' or v.ends_at <= now() then return private.vote_settle(v.id); end if;
  update house_votes set
    yes_ids = case when p_yes then array_append(array_remove(yes_ids, auth.uid()), auth.uid()) else array_remove(yes_ids, auth.uid()) end,
    no_ids = case when p_yes then array_remove(no_ids, auth.uid()) else array_append(array_remove(no_ids, auth.uid()), auth.uid()) end,
    voted_at = voted_at || jsonb_build_object(auth.uid()::text, now())
  where id = v.id;
  return private.vote_settle(v.id);
end $function$
;

CREATE OR REPLACE FUNCTION public.claim_reward(p_reward_id uuid)
 RETURNS reward_claims
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); rw house_rewards; c reward_claims; adm boolean;
begin
  select * into rw from house_rewards where id = p_reward_id and household_id = h;
  if not found then raise exception 'prêmio não encontrado'; end if;
  perform pg_advisory_xact_lock(hashtext('reward:' || auth.uid()::text)); -- dois toques seguidos não gastam duas vezes
  if (select count(*) from reward_claims where household_id = h and user_id = auth.uid() and status = 'wait') >= 5 then raise exception 'espere a resposta dos pedidos que já fez'; end if;
  if private.reward_balance(h, auth.uid()) < rw.cost then raise exception 'pontos insuficientes'; end if;
  adm := exists (select 1 from members where user_id = auth.uid() and household_id = h and role = 'admin');
  insert into reward_claims (household_id, reward_id, title, cost, user_id, status, decided_by, decided_at)
  values (h, rw.id, rw.title, rw.cost, auth.uid(), case when adm then 'ok' else 'wait' end, case when adm then auth.uid() end, case when adm then now() end)
  returning * into c;
  return c;
end $function$
;

CREATE OR REPLACE FUNCTION public.close_house_month(p_month date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_m date := coalesce(p_month, (month_start_sp() - interval '1 month')::date); v_end date; n int;
begin
  v_end := (v_m + interval '1 month')::date;
  drop table if exists _mf;
  create temp table _mf on commit drop as
    select b.household_id, b.pts, b.active, league_of_pts(b.pts) as lg, x.rank_public as pub
    from private.month_board(v_m, v_end) b join households x on x.id = b.household_id where b.pts > 0;
  insert into house_seasons (household_id, month, league, pos, houses, pts, mvp, mvp_pts)
  select f.household_id, v_m, f.lg,
         case when f.pub then rank() over (partition by f.pub order by f.pts desc, f.active desc) end,
         case when f.pub then count(*) over (partition by f.pub) end,
         f.pts, t.user_id, t.s
  from _mf f
  left join lateral (select v.user_id, sum(v.pts)::int as s from private.house_valid_points(f.household_id, v_m, v_end) v
                     group by v.user_id order by sum(v.pts) desc limit 1) t on true
  on conflict (household_id, month) do nothing;
  get diagnostics n = row_count;

  -- o pódio do ranking no mês (com 3 casas ou mais): as molduras e faixas de pódio de sempre
  insert into house_unlocks (household_id, item)
  select s.household_id, i.item from house_seasons s
  cross join lateral (values ('frame:bronze', 3), ('banner:sunset', 3), ('banner:jade', 3), ('title:top3', 3), ('frame:silver', 2), ('frame:gold', 1), ('banner:gold', 1), ('title:champ', 1)) as i(item, maxpos)
  where s.month = v_m and s.houses >= 3 and s.pos <= i.maxpos
  on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, 'banner:ocean' from house_seasons s where s.month = v_m and s.league >= 3 on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, i.item from house_seasons s cross join (values ('frame:aurora'), ('banner:aurora')) as i(item)
  where s.month = v_m and (select count(*) from house_seasons x where x.household_id = s.household_id and x.pos <= 3 and x.houses >= 3) >= 3
  on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, 'frame:legend' from house_seasons s where s.month = v_m and s.league = 9 on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, 'title:dynasty' from house_seasons s where s.month = v_m and s.league = 9
     and (select count(*) from house_seasons x where x.household_id = s.household_id and x.league = 9 and x.month >= (v_m - interval '2 months')::date) >= 3
  on conflict do nothing;

  if v_m = (month_start_sp() - interval '1 month')::date then
    update households set league = 0, league_since = month_start_sp(), league_reached = '{}'::jsonb
     where league <> 0 or league_reached <> '{}'::jsonb;
  end if;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.close_house_week(p_ws date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_ws date := coalesce(p_ws, week_start_sp() - 7); r record; n int := 0;
begin
  perform assign_groups(v_ws);
  for r in select distinct league, grp from league_groups where ws = v_ws loop
    -- house_trophies.league guarda a liga da casa (não a do grupo), para o "chegou à liga X"
    insert into house_trophies (household_id, ws, league, grp, pos, houses, pts, hit, mvp, mvp_pts)
    select b.household_id, v_ws, (select league from households where id = b.household_id), r.grp,
           rank() over (order by b.pts desc, b.active desc), count(*) over (), b.pts,
           coalesce((select sum(v.pts) from private.house_valid_points(b.household_id, v_ws, v_ws + 7) v), 0)
             >= coalesce((select goal from house_weeks w where w.household_id = b.household_id and w.ws = v_ws), (select week_goal from households where id = b.household_id), 150),
           (select v.user_id from valid_points(v_ws, v_ws + 7) v where v.household_id = b.household_id group by v.user_id order by sum(v.pts) desc limit 1),
           (select sum(v.pts) from valid_points(v_ws, v_ws + 7) v where v.household_id = b.household_id group by v.user_id order by sum(v.pts) desc limit 1)
    from league_board(v_ws, r.league, r.grp) b
    where b.pts > 0
    on conflict (household_id, ws) do nothing;
    n := n + 1;
  end loop;

  -- sobe ou cai uma liga a partir da liga da própria casa; as zonas contam o grupo inteiro
  update house_trophies t set moved = 1 from households h
   where t.ws = v_ws and h.id = t.household_id and t.pos <= league_zone_n(house_group_size_of(v_ws, t.household_id)) and h.league < 9;
  update house_trophies t set moved = -1 from households h
   where t.ws = v_ws and h.id = t.household_id and t.pos > house_group_size_of(v_ws, t.household_id) - league_down_n(house_group_size_of(v_ws, t.household_id)) and h.league > 0;
  update households h set league = h.league + t.moved, league_since = v_ws + 7, league_best = greatest(h.league_best, h.league + t.moved)
    from house_trophies t where t.ws = v_ws and t.household_id = h.id and t.moved <> 0;
  -- casa que estava num grupo e não pontuou nada na semana também volta uma liga
  update households h set league = h.league - 1, league_since = v_ws + 7
    from league_groups lg where lg.ws = v_ws and lg.household_id = h.id and h.league > 0
     and not exists (select 1 from house_trophies t where t.ws = v_ws and t.household_id = h.id);

  insert into house_unlocks (household_id, item)
  select t.household_id, i.item from house_trophies t
  cross join lateral (values ('frame:bronze', 3), ('banner:sunset', 3), ('banner:jade', 3), ('title:top3', 3), ('frame:silver', 2), ('frame:gold', 1), ('banner:gold', 1), ('title:champ', 1)) as i(item, maxpos)
  where t.ws = v_ws and t.houses >= 3 and t.pos <= i.maxpos
  on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select t.household_id, 'banner:ocean' from house_trophies t where t.ws = v_ws and t.moved = 1 on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select t.household_id, i.item from house_trophies t cross join (values ('frame:aurora'), ('banner:aurora')) as i(item)
  where t.ws = v_ws and (select count(*) from house_trophies x where x.household_id = t.household_id and x.pos <= 3 and x.houses >= 3) >= 3
  on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select t.household_id, i.item from house_trophies t cross join (values ('frame:legend'), ('title:dynasty')) as i(item)
  where t.ws = v_ws and t.pos = 1 and t.houses >= 3
    and exists (select 1 from house_trophies a where a.household_id = t.household_id and a.ws = v_ws - 7 and a.pos = 1 and a.houses >= 3)
    and exists (select 1 from house_trophies a where a.household_id = t.household_id and a.ws = v_ws - 14 and a.pos = 1 and a.houses >= 3)
  on conflict do nothing;

  -- grupos da semana nova: ligas vizinhas juntas quando faltam casas
  perform build_league_groups(v_ws + 7, array(
    select h.id from households h where h.rank_public
       and exists (select 1 from completions c where c.household_id = h.id and not c.private and c.completed_at >= (v_ws - 7)::timestamp at time zone 'America/Sao_Paulo')));
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.close_person_week(p_ws date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_ws date := coalesce(p_ws, week_start_sp() - 7); n int := 0;
begin
  insert into person_trophies (user_id, ws, league, grp, pos, players, pts)
  select b.user_id, v_ws, b.league, b.grp, rank() over (partition by b.league, b.grp order by b.pts desc), count(*) over (partition by b.league, b.grp), b.pts
  from (select pg.user_id, pg.league, pg.grp, coalesce(p.pts, 0) pts from person_groups pg left join person_points(v_ws) p on p.user_id = pg.user_id
        where pg.ws = v_ws and person_public(pg.user_id)) b
  where b.pts > 0
  on conflict (user_id, ws) do nothing;
  get diagnostics n = row_count;
  update person_trophies t set moved = 1 where t.ws = v_ws and t.pos <= league_zone_n(person_group_size(v_ws, t.league, t.grp)) and t.league < 9;
  update person_trophies t set moved = -1 where t.ws = v_ws and t.moved = 0 and t.pos > person_group_size(v_ws, t.league, t.grp) - league_down_n(person_group_size(v_ws, t.league, t.grp)) and t.league > 0;
  insert into person_leagues (user_id) select user_id from person_trophies where ws = v_ws on conflict do nothing;
  update person_leagues l set league = l.league + t.moved, league_since = v_ws + 7, league_best = greatest(l.league_best, l.league + t.moved)
    from person_trophies t where t.ws = v_ws and t.user_id = l.user_id and t.moved <> 0;
  -- estava num grupo e não pontuou: volta uma liga
  update person_leagues l set league = l.league - 1, league_since = v_ws + 7
    from person_groups pg where pg.ws = v_ws and pg.user_id = l.user_id and l.league > 0
     and not exists (select 1 from person_trophies t where t.ws = v_ws and t.user_id = l.user_id);
  -- grupos da semana nova para quem concluiu algo da casa nos últimos 7 dias
  insert into person_leagues (user_id) select distinct c.user_id from completions c where not c.private and c.completed_at >= (v_ws)::timestamp at time zone 'America/Sao_Paulo' on conflict do nothing;
  insert into person_groups (ws, user_id, league, grp)
  select v_ws + 7, l.user_id, l.league, ((row_number() over (partition by l.league order by random())) - 1) / 20
  from person_leagues l where person_public(l.user_id)
    and exists (select 1 from completions c where c.user_id = l.user_id and not c.private and c.completed_at >= (v_ws)::timestamp at time zone 'America/Sao_Paulo')
  on conflict do nothing;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.coin_admin_codes(p_item text, p_codes text[])
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_kind text; v_total int; v_novos int;
begin
  if not is_app_admin() then raise exception 'Só para o admin.'; end if;
  select kind into v_kind from coin_catalog where id = p_item;
  if not found then raise exception 'Esse item não existe.'; end if;
  if v_kind not in ('cupom', 'vale') then raise exception 'Só cupom e vale têm códigos.'; end if;
  select count(*) into v_total from (select distinct btrim(c) from unnest(p_codes) c where btrim(c) <> '') x;
  if v_total > 500 then raise exception 'Cole até 500 códigos por vez.'; end if;
  if exists (select 1 from unnest(p_codes) c where char_length(btrim(c)) > 120) then raise exception 'Um código tem mais de 120 letras.'; end if;
  with n as (
    insert into private.coin_codes (item_id, code)
    select distinct p_item, btrim(c) from unnest(p_codes) c where btrim(c) <> ''
    on conflict (item_id, code) do nothing
    returning 1
  ) select count(*) into v_novos from n;
  insert into admin_log (admin_id, action, detail)
  values (auth.uid(), 'coin_admin_codes', json_build_object('id', p_item, 'novos', v_novos)::jsonb);
  return json_build_object('novos', v_novos, 'repetidos', v_total - v_novos);
end $function$
;

CREATE OR REPLACE FUNCTION public.coin_admin_list()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_mes timestamptz := (date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::timestamp at time zone 'America/Sao_Paulo');
begin
  if not is_app_admin() then raise exception 'Só para o admin.'; end if;
  return coalesce((select json_agg(x order by x.active desc, x.sort, x.coins) from (
    select c.id, c.name, c.kind, c.coins, c.stock_month, c.active, c.sort,
           (select count(*) from private.coin_codes k where k.item_id = c.id and k.redeemed_by is null)::int as livres,
           (select count(*) from private.coin_codes k where k.item_id = c.id and k.redeemed_by is not null)::int as usados,
           (select count(*) from coin_redemptions r where r.item_id = c.id and r.created_at >= v_mes)::int as "noMes"
    from coin_catalog c) x), '[]'::json);
end $function$
;

CREATE OR REPLACE FUNCTION public.coin_admin_save(p_id text, p_name text, p_kind text, p_coins integer, p_stock integer, p_active boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_app_admin() then raise exception 'Só para o admin.'; end if;
  if p_id !~ '^[a-z0-9-]{1,30}$' then raise exception 'Nome curto inválido.'; end if;
  if coalesce(btrim(p_name), '') = '' or char_length(btrim(p_name)) > 60 then raise exception 'Escreva um nome de até 60 letras.'; end if;
  if p_kind not in ('cupom', 'enfeite', 'doacao', 'vale') then raise exception 'Tipo inválido.'; end if;
  if p_coins is null or p_coins < 1 or p_coins > 100000 then raise exception 'Escreva um preço entre 1 e 100.000 moedas.'; end if;
  if p_stock is not null and p_stock < 0 then raise exception 'O limite do mês não pode ser negativo.'; end if;
  insert into coin_catalog (id, name, coins, kind, stock_month, sort, active)
  values (p_id, btrim(p_name), p_coins, p_kind, p_stock, coalesce((select max(sort) + 10 from coin_catalog), 10), coalesce(p_active, false))
  on conflict (id) do update set name = excluded.name, coins = excluded.coins, kind = excluded.kind,
    stock_month = excluded.stock_month, active = excluded.active;
  insert into admin_log (admin_id, action, detail)
  values (auth.uid(), 'coin_admin_save', json_build_object('id', p_id, 'coins', p_coins, 'kind', p_kind, 'stock', p_stock, 'active', p_active)::jsonb);
end $function$
;

CREATE OR REPLACE FUNCTION public.coin_redeem(p_item text, p_op uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_u uuid := auth.uid();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes timestamptz := (date_trunc('month', v_hoje)::timestamp at time zone 'America/Sao_Paulo');
  c coin_catalog; v_code private.coin_codes; v_id uuid := gen_random_uuid(); r coin_redemptions;
begin
  if v_u is null then raise exception 'Entre na sua conta.'; end if;
  if p_op is null then raise exception 'Pedido sem chave.'; end if;
  select * into r from coin_redemptions where op = p_op and user_id = v_u;
  if found then return json_build_object('id', r.id, 'code', r.code, 'saldo', private.coin_saldo(v_u, v_hoje)); end if;
  if not private.junta_moedas(v_u) then raise exception 'As moedas são do Homya Plus.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('coins:' || v_u::text, 0));
  select * into c from coin_catalog where id = p_item and active;
  if not found then raise exception 'Esse item não está mais no catálogo.'; end if;
  if private.coin_saldo(v_u, v_hoje) < c.coins then raise exception 'Faltam moedas para este item.'; end if;
  if c.kind = 'vale' and exists (select 1 from coin_redemptions x join coin_catalog k on k.id = x.item_id
                                  where x.user_id = v_u and k.kind = 'vale' and x.created_at > now() - interval '90 days') then
    raise exception 'Um vale a cada 3 meses. O próximo libera 90 dias depois do último.';
  end if;
  if c.stock_month is not null and (select count(*) from coin_redemptions x where x.item_id = c.id and x.created_at >= v_mes) >= c.stock_month then
    raise exception 'Esgotou neste mês. Volta no dia 1, e as suas moedas ficam.';
  end if;
  if c.kind in ('cupom', 'vale') then
    select * into v_code from private.coin_codes where item_id = c.id and redeemed_by is null order by id limit 1 for update skip locked;
    if not found then raise exception 'Esgotou neste mês. Volta no dia 1, e as suas moedas ficam.'; end if;
    update private.coin_codes set redeemed_by = v_u, redeemed_at = now() where id = v_code.id;
  end if;
  insert into coin_redemptions (id, user_id, item_id, coins, code, op) values (v_id, v_u, c.id, c.coins, v_code.code, p_op);
  insert into coin_ledger (user_id, amount, rule, ref, on_day, release_on, expires_on)
  values (v_u, -c.coins, 'troca', v_id::text, v_hoje, v_hoje, null);
  return json_build_object('id', v_id, 'code', v_code.code, 'saldo', private.coin_saldo(v_u, v_hoje));
end $function$
;

CREATE OR REPLACE FUNCTION public.coin_set_goal(p_item text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  if p_item is not null and not exists (select 1 from coin_catalog where id = p_item and active) then raise exception 'Esse item não está no catálogo.'; end if;
  insert into user_state (user_id, coin_goal) values (auth.uid(), p_item)
  on conflict (user_id) do update set coin_goal = excluded.coin_goal;
end $function$
;

CREATE OR REPLACE FUNCTION public.coin_state()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_u uuid := auth.uid();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_ws date := date_trunc('week', v_hoje)::date;
  v_mes date := date_trunc('month', v_hoje)::date;
  v_casa uuid;
begin
  if v_u is null then return null; end if;
  select household_id into v_casa from user_state where user_id = v_u;
  return json_build_object(
    'junta', private.junta_moedas(v_u),
    'saldo', private.coin_saldo(v_u, v_hoje),
    'aLiberar', (select coalesce(sum(amount), 0) from coin_ledger where user_id = v_u and amount > 0 and release_on > v_hoje),
    'liberaEm', (select min(release_on) from coin_ledger where user_id = v_u and amount > 0 and release_on > v_hoje),
    'noMes', (select coalesce(sum(amount), 0) from coin_ledger where user_id = v_u and amount > 0 and rule <> 'indicacao' and on_day >= v_mes),
    'porMes', (select coalesce(sum(amount), 0) / 3 from coin_ledger where user_id = v_u and amount > 0 and on_day >= v_hoje - 90),
    'vencem', (select json_build_array(sum(amount), min(expires_on)) from coin_ledger
                where user_id = v_u and amount > 0 and expires_on > v_hoje and expires_on <= v_hoje + 30 having sum(amount) > 0),
    'objetivo', (select coin_goal from user_state where user_id = v_u),
    'diasSemana', (select count(*) from coin_ledger where user_id = v_u and rule = 'dia' and on_day >= v_ws),
    'sequencia', private.coin_streak(v_u, v_hoje - 1),
    'casaSemana', case when v_casa is null then null else json_build_array(
        (select coalesce(sum(p.pts), 0) from private.house_valid_points(v_casa, v_ws, v_ws + 7) p),
        greatest(coalesce((select w.goal from house_weeks w where w.household_id = v_casa and w.ws = v_ws), 100), 100)) end,
    'casaMes', case when v_casa is null then null else
        (select coalesce(sum(p.pts), 0) from private.house_valid_points(v_casa, v_mes, v_hoje + 1) p) end,
    'extrato', coalesce((select json_agg(x) from (
        select l.rule, l.amount, l.on_day, l.release_on, r.item_id
        from coin_ledger l left join coin_redemptions r on l.rule = 'troca' and r.id::text = l.ref
        where l.user_id = v_u order by l.on_day desc, l.id desc limit 30) x), '[]'::json),
    'catalogo', coalesce((select json_agg(x order by x.sort, x.coins) from (
        select c.id, c.name, c.coins, c.kind, c.sort,
               case when c.stock_month is null then null else greatest(0, c.stock_month - (select count(*) from coin_redemptions r where r.item_id = c.id and r.created_at >= (v_mes::timestamp at time zone 'America/Sao_Paulo'))) end as restam,
               c.stock_month as estoque
        from coin_catalog c where c.active) x), '[]'::json),
    'trocas', coalesce((select json_agg(x) from (
        select r.item_id, r.code, r.created_at from coin_redemptions r where r.user_id = v_u order by r.created_at desc limit 20) x), '[]'::json)
  );
end $function$
;

CREATE OR REPLACE FUNCTION public.complete_task(p_task_id uuid, p_today date DEFAULT CURRENT_DATE, p_by uuid[] DEFAULT NULL::uuid[], p_day date DEFAULT NULL::date, p_done_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS completions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t tasks; c completions; c1 completions; ontime boolean; pts int; v_each int; base date; nxt date;
  v_today date := (now() at time zone 'America/Sao_Paulo')::date; v_day date; v_at timestamptz; v_by uuid[]; u uuid;
  -- C1 (v97): a hora do toque vale até 48 h para trás (fila sem internet); fora disso, ou no futuro, vale a hora de chegada
  v_tap timestamptz := case when p_done_at between now() - interval '48 hours' and now() then p_done_at else now() end;
  r uuid[]; i int; who uuid; v_hold boolean; v_cai_hoje boolean;
begin
  select * into t from tasks where id = p_task_id and household_id = my_household() and (not private or created_by = auth.uid()) for update;
  if not found then raise exception 'tarefa não encontrada'; end if;
  if t.status = 'done' then raise exception 'tarefa já concluída'; end if;

  -- quando: o dia escolhido em "Quem fez e quando" (até 7 dias atrás) ou, sem ele, o dia do toque (hoje, ou ontem na fila)
  v_day := coalesce(p_day, (v_tap at time zone 'America/Sao_Paulo')::date);
  if v_day > v_today or v_day < v_today - 7 then raise exception 'escolha um dia dos últimos 7 dias'; end if;
  v_at := case when v_day = (v_tap at time zone 'America/Sao_Paulo')::date then v_tap else (v_day + time '12:00') at time zone 'America/Sao_Paulo' end;
  -- quem: você (padrão), outra pessoa da casa ou várias juntas
  v_by := coalesce(p_by, array[auth.uid()]);
  select array_agg(distinct x) into v_by from unnest(v_by) x where x is not null;
  if v_by is null or cardinality(v_by) = 0 or cardinality(v_by) > 6 then raise exception 'escolha quem fez'; end if;
  if (select count(*) from members where household_id = t.household_id and user_id = any(v_by)) <> cardinality(v_by) then raise exception 'quem fez precisa ser da casa'; end if;
  if t.private and v_by <> array[t.created_by] then raise exception 'tarefa pessoal: só quem criou faz'; end if;
  if not is_house_admin() and v_by <> array[auth.uid()] then raise exception 'só um responsável marca pela outra pessoa'; end if;

  ontime := v_day <= t.due_date;
  pts := 10 + case when ontime then 5 else 0 end;
  v_each := ceil(pts::numeric / cardinality(v_by))::int; -- juntos: 15 pts para dois = 8 para cada

  -- tasks.completed_at fica com a hora em que foi marcada (o desfazer acha a próxima repetição por ela)
  update tasks set status = 'done', completed_by = v_by[1], completed_at = now() where id = t.id;
  foreach u in array v_by loop
    -- N7: dependente com "ganhar pontos sem o ok" desligado: os pontos esperam (held) e só valem quando um responsável aprova
    v_hold := not t.private and exists (select 1 from members m where m.household_id = t.household_id and m.user_id = u and m.role = 'dependent'
      and coalesce((m.perms ->> 'task_ok')::boolean, true) = false);
    insert into completions (household_id, task_id, title, user_id, points, on_time, due_date, private, completed_at, logged_by, held)
    values (t.household_id, t.id, t.title, u, case when v_hold then 0 else v_each end, ontime, t.due_date, t.private, v_at, case when u = auth.uid() then null else auth.uid() end,
      case when v_hold then v_each end)
    returning * into c;
    if c1.id is null then c1 := c; end if;
  end loop;

  if t.recurrence_days is not null then
    -- v128: "depois de feita" (opts.ad) conta do dia em que foi feita, mesmo adiantada; o resto, do maior entre o prazo e o dia
    base := case when coalesce((t.opts->>'ad')::boolean, false) then v_day else greatest(t.due_date, v_day) end;
    nxt := private.task_next_due(t.due_date, base, t.recurrence_days, t.opts);
    -- v173: a que venceu antes de hoje e também cai hoje deixa a de hoje aberta (marcar a atrasada não conclui a de hoje)
    if t.due_date < v_today and nxt > v_today and not coalesce((t.opts->>'ad')::boolean, false) and not coalesce(t.opts, '{}'::jsonb) ? 'f' then
      v_cai_hoje := case
        when coalesce(t.opts, '{}'::jsonb) ? 'w' or coalesce(t.opts, '{}'::jsonb) ? 'm' or coalesce((t.opts->>'fix')::boolean, false)
          then private.task_next_due(t.due_date, v_today - 1, t.recurrence_days, t.opts) = v_today
        else (v_today - t.due_date) % t.recurrence_days = 0
      end;
      if v_cai_hoje then nxt := v_today; end if;
    end if;
    if t.repeat_until is null or nxt <= t.repeat_until then
      who := t.assigned_to;
      if t.opts ? 'r' and not t.private then
        select array_agg(x.u order by x.n) into r from (select e::uuid as u, n from jsonb_array_elements_text(t.opts->'r') with ordinality y(e, n)) x
          where exists (select 1 from members m where m.household_id = t.household_id and m.user_id = x.u)
            and not x.u = any(private.parados(t.household_id)); -- v153: a vez de quem está parado é pulada
        if cardinality(r) > 0 then i := array_position(r, t.assigned_to); who := r[case when i is null then 1 else i % cardinality(r) + 1 end]; end if;
      end if;
      perform set_config('casa.recorrente', '1', true);
      insert into tasks (household_id, title, due_date, due_time, recurrence_days, points, created_by, assigned_to, repeat_until, private, subtasks, opts)
      values (t.household_id, t.title, nxt, t.due_time, t.recurrence_days, 10, t.created_by, who, t.repeat_until, t.private,
        -- v135: os passos voltam zerados, como o subsReset do app: sem marca (done), sem s, at e on
        (select jsonb_agg(case when jsonb_typeof(e) = 'object' then e - array['s', 'at', 'on'] else e end || '{"done": false}'::jsonb order by n)
           from jsonb_array_elements(t.subtasks) with ordinality as x(e, n)), t.opts);
      perform set_config('casa.recorrente', '', true);
    end if;
  end if;
  return c1;
end $function$
;

CREATE OR REPLACE FUNCTION public.create_household(p_name text, p_display_name text, p_avatar text DEFAULT '🙂'::text)
 RETURNS households
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h households;
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into households (name) values (p_name) returning * into h;
  insert into members (user_id, household_id, display_name, avatar) values (auth.uid(), h.id, p_display_name, p_avatar);
  insert into user_state (user_id, household_id) values (auth.uid(), h.id)
    on conflict (user_id) do update set household_id = excluded.household_id;
  return h;
end $function$
;

CREATE OR REPLACE FUNCTION public.create_support_code()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); c text; e timestamptz := now() + interval '24 hours';
begin
  if auth.uid() is null or h is null then raise exception 'entre numa casa primeiro'; end if;
  delete from support_codes where user_id = auth.uid();
  loop
    c := (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 6));
    exit when not exists (select 1 from support_codes where code = c);
  end loop;
  insert into support_codes (code, user_id, household_id, expires_at) values (c, auth.uid(), h, e);
  return json_build_object('code', c, 'expires_at', e);
end $function$
;

CREATE OR REPLACE FUNCTION public.decide_claim(p_claim_id uuid, p_ok boolean)
 RETURNS reward_claims
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); c reward_claims;
begin
  select * into c from reward_claims where id = p_claim_id and household_id = h for update;
  if not found then raise exception 'pedido não encontrado'; end if;
  if c.status = 'ok' and c.user_id = auth.uid() and not p_ok and coalesce(c.decided_at, c.created_at) > now() - interval '10 minutes' then
    update reward_claims set status = 'no', decided_by = auth.uid(), decided_at = now() where id = c.id returning * into c;
    return c; -- desfazer o próprio resgate, logo depois
  end if;
  if c.status <> 'wait' then raise exception 'pedido não encontrado'; end if;
  if c.user_id = auth.uid() and not p_ok then null; -- cancelar o próprio pedido
  elsif not exists (select 1 from members where user_id = auth.uid() and household_id = h and role = 'admin') then raise exception 'só um responsável aprova'; end if;
  update reward_claims set status = case when p_ok then 'ok' else 'no' end, decided_by = auth.uid(), decided_at = now() where id = c.id returning * into c;
  return c;
end $function$
;

CREATE OR REPLACE FUNCTION public.delete_purchase_item(p_item_id uuid)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare it purchase_items;
begin
  select * into it from purchase_items where id = p_item_id and household_id = my_household();
  if not found then raise exception 'item não encontrado'; end if;
  if (select count(*) from purchase_items where purchase_id = it.purchase_id) <= 1 then
    raise exception 'a compra precisa de pelo menos um item: para apagar tudo, use Excluir compra';
  end if;
  perform private.bump_write_quota();
  delete from purchase_items where id = it.id;
  return private.purchase_recount(it.purchase_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.duo_answer(p_id uuid, p_yes boolean)
 RETURNS duo_missions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m duo_missions;
begin
  select * into m from duo_missions where id = p_id and household_id = my_household() for update;
  if m.id is null or m.partner <> auth.uid() then raise exception 'missão não encontrada'; end if;
  if m.status <> 'open' then return m; end if;
  if m.ws < date_trunc('week', (now() at time zone 'America/Sao_Paulo'))::date then raise exception 'esta missão era da semana passada'; end if;
  update duo_missions set status = case when p_yes then 'active' else 'no' end, accepted_at = case when p_yes then now() end, updated_at = now()
  where id = m.id returning * into m;
  return m;
end $function$
;

CREATE OR REPLACE FUNCTION public.duo_cancel(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update duo_missions set status = 'cancel', updated_at = now()
  where id = p_id and household_id = my_household() and created_by = auth.uid() and status = 'open';
  if not found then raise exception 'missão não encontrada'; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.duo_claim(p_id uuid)
 RETURNS duo_missions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m duo_missions; p int[]; ok boolean;
begin
  select * into m from duo_missions where id = p_id and household_id = my_household() for update;
  if m.id is null or auth.uid() not in (m.created_by, m.partner) then raise exception 'missão não encontrada'; end if;
  if m.status = 'done' then return m; end if;
  if m.status <> 'active' then raise exception 'a missão não está valendo'; end if;
  p := private.duo_progress(m);
  ok := case when m.kind = 'each' then p[1] >= m.target and p[2] >= m.target else p[1] + p[2] >= m.target end;
  if not ok then raise exception 'a missão ainda não foi cumprida'; end if;
  insert into completions (household_id, task_id, title, user_id, points, on_time, private, completed_at)
  select m.household_id, null, 'Missão em dupla', u, 10, true, false, now() from unnest(array[m.created_by, m.partner]) u
  where exists (select 1 from members where household_id = m.household_id and user_id = u); -- quem saiu da casa não leva
  update duo_missions set status = 'done', done_at = now(), updated_at = now() where id = m.id returning * into m;
  return m;
end $function$
;

CREATE OR REPLACE FUNCTION public.duo_propose(p_partner uuid, p_kind text, p_target integer, p_id uuid DEFAULT NULL::uuid)
 RETURNS duo_missions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); me uuid := auth.uid(); v_ws date := date_trunc('week', (now() at time zone 'America/Sao_Paulo'))::date; m duo_missions;
begin
  if h is null or me is null then raise exception 'entre numa casa primeiro'; end if;
  if p_partner is null or p_partner = me or not exists (select 1 from members where household_id = h and user_id = p_partner) then
    raise exception 'escolha alguém da casa';
  end if;
  if p_kind = 'each' and (p_target is null or p_target not between 1 and 30) then raise exception 'escolha de 1 a 30 tarefas'; end if;
  if p_kind = 'sum' and (p_target is null or p_target not between 10 and 1000) then raise exception 'escolha de 10 a 1000 pontos'; end if;
  if p_kind is null or p_kind not in ('each', 'sum') then raise exception 'missão inválida'; end if;
  perform 1 from households where id = h for update; -- uma proposta por vez na casa (sem duas missões para a mesma pessoa)
  -- limite de abuso: 5 propostas por pessoa por semana
  if (select count(*) from duo_missions where household_id = h and created_by = me and ws = v_ws) >= 5 then
    raise exception 'Muitas propostas nesta semana. Tente de novo na segunda.' using errcode = 'PT429';
  end if;
  if exists (select 1 from duo_missions where household_id = h and ws = v_ws and status in ('open', 'active', 'done')
             and (created_by in (me, p_partner) or partner in (me, p_partner))) then
    raise exception 'cada pessoa entra em uma missão por semana';
  end if;
  insert into duo_missions (id, household_id, ws, created_by, partner, kind, target)
  values (coalesce(p_id, gen_random_uuid()), h, v_ws, me, p_partner, p_kind, p_target) returning * into m;
  return m;
end $function$
;

CREATE OR REPLACE FUNCTION public.ean_nome(p_ean text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p.nome from precos_nota p
  where auth.uid() is not null and p_ean ~ '^\d{8,14}$' and p.ean = p_ean
  group by p.nome having count(distinct p.nota_hash) >= 2
  order by count(*) desc, p.nome limit 1
$function$
;

CREATE OR REPLACE FUNCTION public.edit_purchase_item(p_item_id uuid, p_title text, p_quantity text, p_brand text, p_price numeric)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare it purchase_items; t text := trim(coalesce(p_title, ''));
begin
  select * into it from purchase_items where id = p_item_id and household_id = my_household();
  if not found then raise exception 'item não encontrado'; end if;
  if t = '' or char_length(t) > 80 then raise exception 'nome inválido'; end if;
  if p_quantity is not null and char_length(p_quantity) > 20 then raise exception 'quantidade inválida'; end if;
  if p_brand is not null and char_length(p_brand) > 40 then raise exception 'marca inválida'; end if;
  if p_price is not null and (p_price < 0 or p_price >= 100000) then raise exception 'preço inválido'; end if;
  update purchase_items set title = t, quantity = nullif(trim(p_quantity), ''), brand = nullif(trim(p_brand), ''), price = p_price where id = it.id;
  return purchase_recalc(it.purchase_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.ensure_league_group(p_hid uuid)
 RETURNS integer
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select place_league_group(week_start_sp(), p_hid)
$function$
;

CREATE OR REPLACE FUNCTION public.ensure_person_group(p_uid uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_ws date := week_start_sp(); g int; lg smallint;
begin
  select grp into g from person_groups where ws = v_ws and user_id = p_uid;
  if found then return g; end if;
  insert into person_leagues (user_id) values (p_uid) on conflict do nothing;
  select league into lg from person_leagues where user_id = p_uid;
  select pg.grp into g from person_groups pg where pg.ws = v_ws and pg.league = lg group by pg.grp having count(*) < 20 order by pg.grp limit 1;
  if g is null then select coalesce(max(pg.grp) + 1, 0) into g from person_groups pg where pg.ws = v_ws and pg.league = lg; end if;
  insert into person_groups (ws, user_id, league, grp) values (v_ws, p_uid, lg, g) on conflict do nothing;
  return g;
end $function$
;

CREATE OR REPLACE FUNCTION public.feedback_seen(p_ids uuid[])
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update feedback set reply_seen_at = now() where id = any(p_ids) and user_id = auth.uid() and reply is not null and reply_seen_at is null
$function$
;

CREATE OR REPLACE FUNCTION public.fill_auth_name()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
begin
  if coalesce(new.display_name, '') <> '' then
    update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', new.display_name, 'name', new.display_name)
    where id = new.user_id and coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', '') = '';
  end if;
  return new;
exception when others then return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.finish_purchase(p_date date DEFAULT CURRENT_DATE, p_store text DEFAULT NULL::text, p_id uuid DEFAULT NULL::uuid, p_items jsonb DEFAULT NULL::jsonb, p_cnpj text DEFAULT NULL::text)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); p purchases; n int; b numeric; c text := case when p_cnpj ~ '^\d{14}$' then p_cnpj end;
begin
  if h is null then raise exception 'você não está em uma casa'; end if;
  if p_id is not null then
    select * into p from purchases where id = p_id;
    if found then
      if p.household_id <> h then raise exception 'compra não encontrada'; end if;
      return p; -- já chegou antes (a resposta é que se perdeu, ou a mesma nota lida de novo): não duplica
    end if;
  end if;
  select case when coalesce(market_budget_period, 'trip') = 'trip' then market_budget end into b from households where id = h;

  if p_items is not null then
    if jsonb_typeof(p_items) <> 'array' then raise exception 'itens inválidos'; end if;
    n := jsonb_array_length(p_items);
    if n = 0 then raise exception 'o carrinho está vazio'; end if;
    if n > 300 then raise exception 'no máximo 300 itens por compra'; end if;
    if exists (select 1 from jsonb_array_elements(p_items) x where coalesce(trim(x->>'title'), '') = '') then raise exception 'item sem nome'; end if;
    insert into purchases (id, household_id, purchased_on, store, total, item_count, priced_count, created_by, budget, cnpj)
    select coalesce(p_id, gen_random_uuid()), h, coalesce(p_date, current_date), nullif(trim(p_store), ''),
           coalesce(sum(i.price), 0), count(*), count(i.price), auth.uid(), b, c
    from jsonb_to_recordset(p_items) as i(price numeric(10,2))
    returning * into p;
    insert into purchase_items (id, purchase_id, household_id, title, quantity, price, added_by, brand, code, ean)
    select coalesce(i.pid, gen_random_uuid()), p.id, h, left(trim(i.title), 80), nullif(left(trim(i.quantity), 20), ''), i.price,
           coalesce(s.added_by, (select m.user_id from members m where m.household_id = h and m.user_id = i.added_by)),
           coalesce(nullif(left(trim(i.brand), 40), ''), s.brand),
           nullif(left(trim(i.code), 20), ''), case when i.ean ~ '^\d{8,14}$' then i.ean end
    from jsonb_to_recordset(p_items) as i(sid uuid, pid uuid, title text, quantity text, price numeric(10,2), brand text, added_by uuid, code text, ean text)
    left join shopping_items s on s.id = i.sid and s.household_id = h
    on conflict (id) do nothing;
    delete from shopping_items where household_id = h
      and id in (select i.sid from jsonb_to_recordset(p_items) as i(sid uuid) where i.sid is not null);
    return p;
  end if;

  select count(*) into n from shopping_items where household_id = h and checked;
  if n = 0 then raise exception 'o carrinho está vazio'; end if;
  insert into purchases (id, household_id, purchased_on, store, total, item_count, priced_count, created_by, budget, cnpj)
  select coalesce(p_id, gen_random_uuid()), h, coalesce(p_date, current_date), nullif(trim(p_store), ''),
         coalesce(sum(price), 0), count(*), count(price), auth.uid(), b, c
  from shopping_items where household_id = h and checked
  returning * into p;
  insert into purchase_items (purchase_id, household_id, title, quantity, price, added_by, brand)
  select p.id, h, title, quantity, price, added_by, brand from shopping_items where household_id = h and checked;
  delete from shopping_items where household_id = h and checked;
  return p;
end $function$
;

CREATE OR REPLACE FUNCTION public.get_nudges()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select nudges from user_state where user_id = auth.uid()), true)
$function$
;

CREATE OR REPLACE FUNCTION public.get_orders()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select orders from user_state where user_id = auth.uid()), '{}'::jsonb)
$function$
;

CREATE OR REPLACE FUNCTION public.get_prefs()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object('nudges', coalesce(s.nudges, true), 'notify_done', coalesce(s.notify_done, true), 'rank_public', coalesce(s.rank_public, true),
    'push_off', coalesce(s.push_off, '{}'), 'guide_done', coalesce(s.guide_done, '{}'),
    'push_cap', coalesce(s.push_cap, 4), 'quiet_from', coalesce(s.quiet_from, 22), 'quiet_to', coalesce(s.quiet_to, 7),
    'hide', coalesce(s.hide, '{}'), 'share_prices', coalesce(s.share_prices, true),
    'morning', coalesce(s.morning, false), 'away', coalesce(s.away, '[]'::jsonb),
    -- nome que o ranking mostra hoje (o escolhido, ou o apelido da casa do perfil)
    'rank_name', coalesce(s.rank_name, (select m.display_name from members m where m.user_id = auth.uid()
                                        order by (m.household_id = s.rank_from) desc nulls last, m.created_at limit 1)))
  from (select 1) x left join user_state s on s.user_id = auth.uid()
$function$
;

CREATE OR REPLACE FUNCTION public.gift_state()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_today date := (now() at time zone 'America/Sao_Paulo')::date; s user_state;
begin
  if auth.uid() is null then return null; end if;
  insert into user_state (user_id, gift_from) values (auth.uid(), v_today - 6)
  on conflict (user_id) do update set gift_from = coalesce(user_state.gift_from, v_today - 6);
  select * into s from user_state where user_id = auth.uid();
  return json_build_object('from', s.gift_from, 'carry', s.gift_carry,
    'owned', coalesce((select json_agg(g.border order by g.opened_at) from user_gifts g where g.user_id = auth.uid()), '[]'),
    'today', exists (select 1 from user_gifts g where g.user_id = auth.uid() and g.opened_on = v_today),
    'videos', private.videos_de_hoje(s),
    'pontos', private.pontos_da_surpresa(auth.uid()));
end $function$
;

CREATE OR REPLACE FUNCTION public.gift_video(p_op uuid DEFAULT NULL::uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'America/Sao_Paulo')::date; s user_state; v_n int;
begin
  if v_uid is null then raise exception 'entre na sua conta'; end if;
  if exists (select 1 from members where user_id = v_uid and role = 'dependent') and not exists (select 1 from members where user_id = v_uid and role <> 'dependent') then
    raise exception 'O vídeo premiado não vale para dependentes';
  end if;
  perform public.gift_state();
  select * into s from user_state where user_id = v_uid for update;
  if private.op_seen(p_op) then return json_build_object('videos', private.videos_de_hoje(s)); end if;
  if exists (select 1 from user_gifts g where g.user_id = v_uid and g.opened_on = v_today) then raise exception 'Você já abriu a surpresa de hoje. Amanhã a barra começa de novo.'; end if;
  v_n := private.videos_de_hoje(s);
  if v_n >= 3 then raise exception 'A barra já está cheia: abra a surpresa.'; end if;
  update user_state set gift_videos = v_n + 1, gift_videos_on = v_today where user_id = v_uid;
  return json_build_object('videos', v_n + 1);
end $function$
;

CREATE OR REPLACE FUNCTION public.global_ranking(p_range text DEFAULT 'week'::text)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
with bounds as (
  select case p_range when 'week' then week_start_sp() when 'month' then date_trunc('month', now() at time zone 'America/Sao_Paulo')::date else date '2000-01-01' end as since
),
tot as (select user_id, sum(points)::int as total from completions group by user_id),
per as (select v.user_id, sum(v.pts)::int as pts from bounds b, valid_points(b.since, (now() at time zone 'America/Sao_Paulo')::date + 1) v group by v.user_id),
prof as (select * from rank_profile()),
deps as (select user_id from members where role = 'dependent' and coalesce((perms ->> 'global_rank')::boolean, false) = false),
pub as (
  select p.user_id, coalesce(per.pts, 0) as pts, coalesce(t.total, 0) as total, p.display_name, p.avatar, p.title, p.border,
         coalesce(s.rank_public, true) and not exists (select 1 from deps d where d.user_id = p.user_id) as public
  from prof p left join per on per.user_id = p.user_id left join tot t on t.user_id = p.user_id left join user_state s on s.user_id = p.user_id
),
ranked as (select *, rank() over (order by pts desc, total desc) as pos from pub where public and pts > 0)
select json_build_object(
  'rows', (select coalesce(json_agg(json_build_object('pos', r.pos, 'name', r.display_name, 'avatar', r.avatar, 'title', r.title, 'border', r.border,
            'total', r.total, 'pts', r.pts, 'me', r.user_id = auth.uid()) order by r.pos, r.display_name), '[]'::json)
           from (select * from ranked order by pos limit 50) r),
  'me', (select json_build_object('pos', r.pos, 'pts', p.pts, 'total', p.total, 'public', p.public)
         from pub p left join ranked r on r.user_id = p.user_id where p.user_id = auth.uid()),
  'players', (select count(*) from ranked)
) where auth.uid() is not null
$function$
;

CREATE OR REPLACE FUNCTION public.goal_can_add(p_goal uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from goals g where g.id = p_goal and g.household_id = my_household() and g.status <> 'done'
    and (g.created_by = auth.uid() or (not g.private and (g.contrib = 'all' or (g.contrib = 'some' and auth.uid() = any (g.contributors))))))
$function$
;

CREATE OR REPLACE FUNCTION public.goal_day_add(p_goal uuid, p_day date, p_delta numeric, p_id uuid DEFAULT NULL::uuid, p_op uuid DEFAULT NULL::uuid)
 RETURNS goal_entries
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare g goals; e goal_entries; v numeric;
begin
  if auth.uid() is null then raise exception 'entre na sua conta'; end if;
  if p_delta is null or abs(p_delta) > 100000 then raise exception 'valor inválido'; end if;
  if p_day is null or p_day not between current_date - 7 and current_date + 1 then raise exception 'dia inválido'; end if;
  select * into g from goals where id = p_goal and household_id = my_household();
  if g.id is null or (g.private and g.created_by <> auth.uid()) or not goal_can_add(g.id) then raise exception 'objetivo não encontrado'; end if;
  perform pg_advisory_xact_lock(hashtext(p_goal::text || auth.uid()::text || p_day::text)); -- dois aparelhos ao mesmo tempo: um de cada vez
  select * into e from goal_entries where goal_id = p_goal and user_id = auth.uid() and on_day = p_day order by created_at limit 1 for update;
  if private.op_seen(p_op) then return e; end if; -- reenvio do mesmo toque: já somou
  if e.id is null then
    if p_delta <= 0 then return null; end if;
    insert into goal_entries (id, goal_id, household_id, user_id, amount, on_day)
    values (coalesce(p_id, gen_random_uuid()), p_goal, g.household_id, auth.uid(), p_delta, p_day)
    on conflict (id) do nothing returning * into e;
    return e;
  end if;
  v := e.amount + p_delta;
  if v <= 0 then delete from goal_entries where id = e.id; return null; end if;
  update goal_entries set amount = v where id = e.id returning * into e;
  return e;
end $function$
;

CREATE OR REPLACE FUNCTION public.goal_owner(p_goal uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from goals g where g.id = p_goal and g.created_by = auth.uid())
$function$
;

CREATE OR REPLACE FUNCTION public.goal_visible(p_goal uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from goals g where g.id = p_goal and g.household_id = my_household()
    and (not g.private or g.created_by = auth.uid()))
$function$
;

CREATE OR REPLACE FUNCTION public.guard_bill_payment_stamp()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.guard_dep_house()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null or is_house_admin() or my_perm('house') then return new; end if;
  if (new.name, new.week_goal, new.week_prize, new.prize_mode, new.goal_mode, new.rules, new.market_budget, new.market_budget_period, new.market_budget_extra, new.market_budget_extra_from, new.lives_alone, new.market_repeat, new.market_repeat_val, new.avatar, new.rank_public, new.frame, new.banner, new.house_title, new.money_plan)
     is distinct from (old.name, old.week_goal, old.week_prize, old.prize_mode, old.goal_mode, old.rules, old.market_budget, old.market_budget_period, old.market_budget_extra, old.market_budget_extra_from, old.lives_alone, old.market_repeat, old.market_repeat_val, old.avatar, old.rank_public, old.frame, old.banner, old.house_title, old.money_plan) then
    raise exception 'só um responsável pode mudar as configurações da casa';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.guard_dep_tasks()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null or current_setting('casa.recorrente', true) = '1' or is_house_admin() then return coalesce(new, old); end if;
  if tg_op = 'INSERT' then
    if my_perm('edit_tasks') then return new; end if;
    if not my_perm('own_tasks') then raise exception 'sem permissão para criar tarefas'; end if;
    new.assigned_to := case when new.private then null else auth.uid() end; return new;
  end if;
  if my_perm('edit_tasks') or (my_perm('own_tasks') and coalesce(old.created_by = auth.uid(), false)) then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then
    -- desfazer uma conclusão apaga a próxima repetição recém-criada: isso é liberado
    if old.status = 'open' and old.recurrence_days is not null and old.created_at > now() - interval '24 hours' then return old; end if;
    raise exception 'só um responsável pode apagar esta tarefa';
  end if;
  -- concluir, desfazer e cronômetro são liberados; o resto da tarefa não
  if (new.title, new.due_date, new.due_time, new.recurrence_days, new.points, new.assigned_to, new.repeat_until, new.private)
     is distinct from (old.title, old.due_date, old.due_time, old.recurrence_days, old.points, old.assigned_to, old.repeat_until, old.private) then
    raise exception 'só um responsável pode editar esta tarefa';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.guard_goal_vote()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null or coalesce(current_setting('casa.voto', true), '') = '1' then return new; end if;
  if (new.week_goal, new.goal_mode, new.week_prize, new.prize_mode) is not distinct from (old.week_goal, old.goal_mode, old.week_prize, old.prize_mode) then return new; end if;
  if cardinality(private.vote_voters(new.id)) >= 2 then raise exception 'a meta e o prêmio mudam por votação da casa'; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.guard_house_cosmetics()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m text[];
begin
  if auth.uid() is null then return new; end if;
  if private.libera_enfeites(auth.uid()) then return new; end if;
  if new.frame is distinct from old.frame and new.frame is not null then
    m := regexp_match(new.frame, '^(lg|hm)([0-9]+)$');
    if new.frame like 'tt%' then
      if not substr(new.frame, 3) = any (house_titles_unlocked(new.id)) or substr(new.frame, 3) !~ '^(pantry|pantry10|bills|bills15|solo|crew|vet|year)$' then raise exception 'borda ainda não conquistada'; end if;
    elsif m is null then
      if not exists (select 1 from house_unlocks where household_id = new.id and item = 'frame:' || new.frame) then raise exception 'borda ainda não conquistada'; end if;
    elsif m[1] = 'lg' then
      if m[2]::int > 9 or (m[2]::int > 0 and greatest(coalesce(new.league, 0), coalesce(new.league_best, 0)) < m[2]::int) then raise exception 'borda ainda não conquistada'; end if;
    else
      if m[2]::int not between 1 and 10 or coalesce(new.harmony, 0) + 1 < m[2]::int then raise exception 'borda ainda não conquistada'; end if;
    end if;
  end if;
  if new.banner is distinct from old.banner and new.banner is not null and not exists (select 1 from house_unlocks where household_id = new.id and item = 'banner:' || new.banner) then raise exception 'faixa ainda não conquistada'; end if;
  if new.house_title is distinct from old.house_title and new.house_title is not null
     and not exists (select 1 from house_unlocks where household_id = new.id and item = 'title:' || new.house_title)
     and not new.house_title = any (house_titles_unlocked(new.id)) then raise exception 'título ainda não conquistado'; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.guard_max_houses()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if (select count(*) from members where user_id = new.user_id) >= 3 then
    raise exception 'Você já está em 3 casas. Saia de uma para entrar nesta.';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.guard_task_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare creator members;
begin
  if auth.uid() is null or coalesce(current_setting('casa.recorrente', true), '') = '1' or coalesce(current_setting('casa.voto', true), '') = '1' then return coalesce(new, old); end if;
  if old.private or old.created_by is not distinct from auth.uid() then return coalesce(new, old); end if;
  select * into creator from members where household_id = old.household_id and user_id = old.created_by;
  if creator.user_id is null and is_house_admin() then return coalesce(new, old); end if; -- quem criou saiu da casa
  if creator.role = 'dependent' and is_house_admin() then return coalesce(new, old); end if; -- tarefa de dependente
  if tg_op = 'DELETE' then
    -- desfazer uma conclusão apaga a próxima repetição recém-criada: isso é liberado
    if old.status = 'open' and old.recurrence_days is not null and old.created_at > now() - interval '24 hours' then return old; end if;
    raise exception 'só quem criou pode excluir esta tarefa';
  end if;
  -- v121: opts.in (dentro de qual tarefa ela cai) qualquer um da casa muda; o resto de opts, só quem criou
  if (new.title, new.due_date, new.due_time, new.recurrence_days, new.repeat_until, new.private, nullif(coalesce(new.opts, '{}') - 'in', '{}'::jsonb))
     is distinct from (old.title, old.due_date, old.due_time, old.recurrence_days, old.repeat_until, old.private, nullif(coalesce(old.opts, '{}') - 'in', '{}'::jsonb)) then
    raise exception 'só quem criou pode mudar esta tarefa';
  end if;
  if private.subtask_list(new.subtasks) is distinct from private.subtask_list(old.subtasks) then
    raise exception 'só quem criou pode mudar as subtarefas';
  end if;
  if new.points is distinct from old.points and coalesce(current_setting('casa.pontos', true), '') <> '1' then
    raise exception 'o peso muda pela votação';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.guard_task_stamp()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  new.points := 10;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.house_bills_due(p_household uuid, p_from date, p_to date)
 RETURNS TABLE(bill_id uuid, month date, due date, on_time boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with m as (
    select g::date as month from generate_series(date_trunc('month', p_from), date_trunc('month', p_to), interval '1 month') g
  ), b as (
    select b.*, coalesce(b.start_month, date_trunc('month', b.created_at at time zone 'America/Sao_Paulo')::date) as since
    from bills b where b.household_id = p_household and not b.private
  ), d as (
    select b.id, m.month, b.active, b.recurring, b.installments, b.yearly, b.since, b.month as only_month,
           make_date(extract(year from m.month)::int, extract(month from m.month)::int,
                     least(b.due_day, extract(day from (m.month + interval '1 month - 1 day'))::int)) as due
    from b cross join m
  )
  select d.id, d.month, d.due,
         exists (select 1 from bill_payments p where p.bill_id = d.id and p.month = d.month and p.paid
                   and (p.created_at at time zone 'America/Sao_Paulo')::date <= d.due)
  from d
  where d.due between p_from and p_to
    and case
      when not d.recurring then d.only_month = d.month
      when d.installments is not null then
        ((extract(year from age(d.month, d.since)) * 12 + extract(month from age(d.month, d.since)))::int + 1) between 1 and d.installments
      when d.yearly then d.month >= d.since and extract(month from d.month) = extract(month from d.since)
      else d.month >= d.since
    end
    and (d.active or exists (select 1 from bill_payments p where p.bill_id = d.id and p.month = d.month))
$function$
;

CREATE OR REPLACE FUNCTION public.house_detail(p_id uuid)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when x.id is null or not (x.rank_public or x.id = my_household()) or auth.uid() is null then null else json_build_object(
    'name', x.name, 'avatar', x.avatar, 'frame', x.frame, 'banner', x.banner, 'title', x.house_title, 'harmony', x.harmony, 'league', x.league, 'since', x.created_at,
    'gold', (select count(*) from house_trophies t where t.household_id = x.id and t.pos = 1 and t.houses >= 3) + (select count(*) from house_seasons s where s.household_id = x.id and s.pos = 1 and s.houses >= 3),
    'silver', (select count(*) from house_trophies t where t.household_id = x.id and t.pos = 2 and t.houses >= 3) + (select count(*) from house_seasons s where s.household_id = x.id and s.pos = 2 and s.houses >= 3),
    'bronze', (select count(*) from house_trophies t where t.household_id = x.id and t.pos = 3 and t.houses >= 3) + (select count(*) from house_seasons s where s.household_id = x.id and s.pos = 3 and s.houses >= 3),
    'hits', (select count(*) from house_trophies t where t.household_id = x.id and t.hit),
    'last', (select json_build_object('ws', s.month, 'pos', s.pos, 'league', s.league, 'houses', s.houses) from house_seasons s where s.household_id = x.id order by s.month desc limit 1),
    'best_month', (select max(s.league) from house_seasons s where s.household_id = x.id),
    'members', (select json_agg(json_build_object('name', m.display_name, 'avatar', m.avatar, 'title', m.title, 'border', m.border,
                 'total', (select coalesce(sum(points), 0) from completions c where c.household_id = x.id and c.user_id = m.user_id)) order by m.created_at)
                from members m where m.household_id = x.id and (m.role <> 'dependent' or coalesce((m.perms->>'global_rank')::boolean, false)))
  ) end
  from (select 1) d left join households x on x.id = p_id
$function$
;

CREATE OR REPLACE FUNCTION public.house_group_size(p_ws date, p_league smallint, p_grp integer)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from league_groups where ws = p_ws and league = p_league and grp = p_grp
$function$
;

CREATE OR REPLACE FUNCTION public.house_group_size_of(p_ws date, p_hid uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from league_groups g join league_groups me on me.ws = g.ws and me.league = g.league and me.grp = g.grp
  where me.ws = p_ws and me.household_id = p_hid
$function$
;

CREATE OR REPLACE FUNCTION public.house_harmony(p_household uuid)
 RETURNS smallint
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  stg constant int[] := array[0, 3, 7, 12, 18, 25, 33, 42, 52, 64];
  cur date := week_start_sp(); first_ws date; r record; h int := 0; best int := 0; d int; fl int;
begin
  select date_trunc('week', created_at at time zone 'America/Sao_Paulo')::date into first_ws from households where id = p_household;
  if first_ws is null then return 0; end if;
  for r in
    with c as (
      select date_trunc('week', v.day)::date as ws, sum(v.pts)::int as pts
      from private.house_valid_points(p_household, greatest(first_ws, cur - 7 * 104), cur) v group by 1
    ), bl as (
      select date_trunc('week', due)::date as ws, bool_and(on_time) as ok
      from house_bills_due(p_household, greatest(first_ws, cur - 7 * 104), cur - 1) group by 1
    )
    select g::date as ws, coalesce(c.pts, 0) as pts, coalesce(bl.ok, false) as bills_ok,
           greatest(1, coalesce(nullif(hw.goal, 0), nullif(hh.week_goal, 0), 150)) as goal
    from generate_series(greatest(first_ws, cur - 7 * 104), cur - 7, interval '7 days') g
    cross join (select week_goal from households where id = p_household) hh
    left join c on c.ws = g::date
    left join bl on bl.ws = g::date
    left join house_weeks hw on hw.household_id = p_household and hw.ws = g::date
    order by 1
  loop
    d := case when r.pts >= r.goal then 3 when r.pts >= r.goal * 0.6 then 1 else -1 end + case when r.bills_ok then 1 else 0 end;
    if r.ws = first_ws and d < 0 then d := 0; end if;
    fl := stg[(select count(*) from unnest(stg) s where s <= best)];
    h := greatest(fl, h + d); best := greatest(best, h);
  end loop;
  return ((select count(*) from unnest(stg) s where s <= h) - 1)::smallint;
end $function$
;

CREATE OR REPLACE FUNCTION public.house_parados()
 RETURNS uuid[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); vid uuid;
begin
  if h is null then return '{}'; end if;
  for vid in select id from house_votes where household_id = h and status = 'open' and created_at <= now() - interval '1 day' loop
    perform private.vote_settle(vid);
  end loop;
  return private.parados(h);
end $function$
;

CREATE OR REPLACE FUNCTION public.house_ranking()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); v_m date := month_start_sp(); v_end date; pub boolean; v_lg smallint; mypts int; mypos int; n int; r record; res json;
begin
  if h is null then return null; end if;
  v_end := (v_m + interval '1 month')::date;
  select rank_public into pub from households where id = h;
  drop table if exists _mb;
  create temp table _mb on commit drop as
    select b.household_id, b.pts, b.active, b.members, league_of_pts(b.pts) as lg
    from private.month_board(v_m, v_end, h) b join households x on x.id = b.household_id
    where x.id = h or (pub and x.rank_public);
  for r in select household_id, lg from _mb loop perform private.raise_league(r.household_id, r.lg); end loop;
  select b.pts into mypts from _mb b where b.household_id = h;
  select league into v_lg from households where id = h;
  drop table if exists _mr;
  -- um ranking só: quem tem ponto no mês, e a sua casa mesmo sem ponto
  create temp table _mr on commit drop as
    select rank() over (order by b.pts desc, b.active desc) as pos, b.* from _mb b where b.pts > 0 or b.household_id = h;
  select pos into mypos from _mr where household_id = h;
  n := (select count(*) from _mr);
  select json_build_object(
    'ws', v_m, 'ends_at', (v_end::timestamp at time zone 'America/Sao_Paulo'), 'league', v_lg, 'pts', mypts, 'marks', league_marks(),
    'best', (select greatest(v_lg, league_best) from households where id = h), 'since', (select league_since from households where id = h),
    'public', pub, 'up', 0, 'down', 0, 'mix', null,
    'reached', (select league_reached from households where id = h),
    'rows', coalesce((select json_agg(z order by z.pos, z.name) from (
        select m.pos, x.id, x.name, x.avatar, x.frame, x.house_title as title, x.harmony, greatest(m.lg, x.league)::smallint as lg, m.pts, m.active, m.members, x.id = h as me,
               (select json_agg(a.avatar) from (select avatar from members where household_id = x.id and (role <> 'dependent' or coalesce((perms->>'global_rank')::boolean, false)) order by created_at limit 4) a) as avatars
        from _mr m join households x on x.id = m.household_id
        where m.pos <= 100 or x.id = h
        order by m.pos limit 101) z), '[]'::json),
    'houses', n
  ) into res;
  return res;
end $function$
;

CREATE OR REPLACE FUNCTION public.house_revs()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_object_agg(tbl, rev), '{}'::jsonb) from private.house_rev where household_id = my_household()
$function$
;

CREATE OR REPLACE FUNCTION public.house_rooms_ok(r jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select r is null or (
    jsonb_typeof(r) = 'array' and jsonb_array_length(r) <= 20 and length(r::text) <= 2000
    and not exists (select 1 from jsonb_array_elements(r) x where jsonb_typeof(x) <> 'object'
      or jsonb_typeof(x->'id') is distinct from 'string' or (x->>'id') !~ '^[a-z0-9]{1,12}$'
      or jsonb_typeof(x->'n') is distinct from 'string' or length(btrim(x->>'n')) not between 1 and 30
      or (x ? 'e' and (jsonb_typeof(x->'e') <> 'string' or length(x->>'e') > 8)))
  )
$function$
;

CREATE OR REPLACE FUNCTION public.house_stats()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with h as (
    select id, coalesce(week_goal, 150) as goal, created_at from households where id = my_household()
  ), c as (
    select c.user_id, c.points, c.private, (c.completed_at at time zone 'America/Sao_Paulo')::date as d,
           (c.task_id is null and c.title = 'Missão em dupla') as bonus
    from completions c join h on c.household_id = h.id
  ), wk as (
    select date_trunc('week', v.day)::date as ws, sum(v.pts)::int as pts
    from h cross join lateral private.house_valid_points(h.id, date '2000-01-01', (now() at time zone 'America/Sao_Paulo')::date + 1) v
    group by 1
  ), wg as (
    select wk.ws, wk.pts, coalesce(hw.goal, h.goal) as goal
    from wk cross join h left join house_weeks hw on hw.household_id = h.id and hw.ws = wk.ws
  ), ds as (
    select distinct user_id, d from c where not bonus
  ), grp as (
    select user_id, d - (row_number() over (partition by user_id order by d))::int as g from ds
  ), streaks as (
    select user_id, max(n) as best_streak from (select user_id, g, count(*) as n from grp group by 1, 2) x group by 1
  ), mem0 as (
    select m.user_id,
           coalesce(sum(c.points), 0)::int as total_points,
           count(c.user_id)::int as tasks_done,
           coalesce((select best_streak from streaks s where s.user_id = m.user_id), 0)::int as best_streak
    from members m join h on h.id = m.household_id
    left join c on c.user_id = m.user_id
    group by m.user_id
  ), mem as (
    select mem0.user_id, mem0.total_points, mem0.tasks_done, greatest(mem0.best_streak, (st->>'n')::int) as best_streak, st as streak
    from mem0 cross join h cross join lateral (select public.streak_state(mem0.user_id, h.id) as st) x
  )
  select json_build_object(
    'members', (select coalesce(json_agg(mem), '[]'::json) from mem),
    'weeks_hit', (select count(*) from wg where wg.pts >= wg.goal and wg.ws < date_trunc('week', (now() at time zone 'America/Sao_Paulo'))::date),
    'weeks', (select coalesce(json_agg(json_build_object('ws', ws, 'pts', pts, 'goal', goal) order by ws desc), '[]'::json)
              from (select ws, pts, goal from wg order by ws desc limit 104) x),
    'purchases_priced', (select count(*) from purchases p join h on p.household_id = h.id where p.priced_count > 0),
    -- v135: selos de horário e de contas, de todo o histórico (a regra de badgeStateOf, no fuso de Brasília)
    'badges', (select coalesce(json_agg(json_build_object('user_id', m.user_id, 'early', b.early, 'night', b.night, 'wknd', b.wknd, 'bills_paid', p.bills_paid)), '[]'::json)
               from members m join h on h.id = m.household_id
               cross join lateral (
                 select count(*) filter (where extract(hour from x.at) < 8)::int as early,
                        count(*) filter (where extract(hour from x.at) >= 22)::int as night,
                        count(*) filter (where extract(dow from x.at) in (0, 6))::int as wknd
                 from (select c.completed_at at time zone 'America/Sao_Paulo' as at from completions c
                       where c.household_id = h.id and c.user_id = m.user_id) x) b
               cross join lateral (
                 select count(*)::int as bills_paid from bill_payments bp
                 where bp.household_id = h.id and bp.paid_by = m.user_id and bp.paid) p),
    'created_at', (select created_at from h)
  )
$function$
;

CREATE OR REPLACE FUNCTION public.house_titles_unlocked(p_household uuid)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with h as (select coalesce(harmony, 0) as harmony, created_at from households where id = p_household),
       n as (select
               (select count(*) from purchases where household_id = p_household) as buys,
               (select count(*) from house_bills_due(p_household, '2000-01-01', current_date) where on_time) as bills,
               (select count(*) from members where household_id = p_household) as people)
  select array(select 'h' || i from generate_series(0, 9) i, h where i <= h.harmony)
    || array_remove(array[
         case when n.buys >= 4 then 'pantry' end,
         case when n.buys >= 10 then 'pantry10' end,
         case when n.bills >= 5 then 'bills' end,
         case when n.bills >= 15 then 'bills15' end,
         case when n.people = 1 then 'solo' end,
         case when n.people >= 3 then 'crew' end,
         case when h.created_at <= now() - interval '90 days' then 'vet' end,
         case when h.created_at <= now() - interval '365 days' then 'year' end
       ], null)
  from n, h
$function$
;

CREATE OR REPLACE FUNCTION public.house_video(p_op uuid DEFAULT NULL::uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_casa uuid := public.my_household(); v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_n int; v_saiu text;
begin
  if v_uid is null or v_casa is null then raise exception 'entre na sua conta'; end if;
  if exists (select 1 from members where user_id = v_uid and household_id = v_casa and role = 'dependent') then raise exception 'O vídeo premiado não vale para dependentes'; end if;
  if private.op_seen(p_op) then return public.house_video_state(); end if;
  if not exists (select 1 from generate_series(1, 8) i where not exists (select 1 from house_unlocks u where u.household_id = v_casa and u.item = 'frame:vd' || i)) then
    raise exception 'A casa já tem todas as bordas da surpresa.';
  end if;
  insert into house_video_days (household_id, user_id, on_day) values (v_casa, v_uid, v_today) on conflict do nothing;
  if not found then raise exception 'Você já somou a sua parte de hoje.'; end if;
  insert into house_video_rounds (household_id, feitos) values (v_casa, 1)
    on conflict (household_id) do update set feitos = house_video_rounds.feitos + 1 returning feitos into v_n;
  if v_n >= 3 then
    select 'vd' || i into v_saiu from generate_series(1, 8) i
      where not exists (select 1 from house_unlocks u where u.household_id = v_casa and u.item = 'frame:vd' || i) order by i limit 1;
    insert into house_unlocks (household_id, item) values (v_casa, 'frame:' || v_saiu) on conflict do nothing;
    update house_video_rounds set feitos = 0 where household_id = v_casa;
    v_n := 0;
  end if;
  delete from house_video_days where on_day < v_today - 7;
  return json_build_object('feitos', v_n, 'euHoje', true, 'saiu', v_saiu);
end $function$
;

CREATE OR REPLACE FUNCTION public.house_video_state()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object(
    'feitos', coalesce((select feitos from house_video_rounds where household_id = public.my_household()), 0),
    'euHoje', exists (select 1 from house_video_days d where d.household_id = public.my_household() and d.user_id = auth.uid()
                      and d.on_day = (now() at time zone 'America/Sao_Paulo')::date))
$function$
;

CREATE OR REPLACE FUNCTION public.is_app_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from app_admins where user_id = auth.uid())
$function$
;

CREATE OR REPLACE FUNCTION public.is_house_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select auth.uid() is null or exists (select 1 from members where user_id = auth.uid() and household_id = my_household() and role = 'admin')
$function$
;

CREATE OR REPLACE FUNCTION public.join_household(p_code text, p_display_name text, p_avatar text DEFAULT '🙂'::text)
 RETURNS households
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h households; n int; v_code text := regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  delete from join_attempts where at < now() - interval '1 day';
  if (select count(*) from join_attempts where user_id = auth.uid() and at > now() - interval '15 minutes') >= 5
     or (select count(*) from join_attempts where user_id = auth.uid()) >= 20 then
    raise exception 'muitas tentativas com código errado. Confira o código com quem te convidou e tente de novo mais tarde';
  end if;
  select * into h from households where invite_code = v_code;
  if not found then
    insert into join_attempts (user_id) values (auth.uid());
    return null;
  end if;
  if exists (select 1 from members where user_id = auth.uid() and household_id = h.id) then raise exception 'você já está nessa casa'; end if;
  select count(*) into n from members where household_id = h.id;
  if n >= 6 then raise exception 'essa casa já tem 6 pessoas'; end if;
  insert into members (user_id, household_id, display_name, avatar) values (auth.uid(), h.id, p_display_name, p_avatar);
  insert into user_state (user_id, household_id) values (auth.uid(), h.id)
    on conflict (user_id) do update set household_id = excluded.household_id;
  return h;
end $function$
;

CREATE OR REPLACE FUNCTION public.league_board(p_ws date, p_league smallint, p_grp integer)
 RETURNS TABLE(household_id uuid, pts integer, active integer, members integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with hs as (select lg.household_id from league_groups lg join households h on h.id = lg.household_id where lg.ws = p_ws and lg.league = p_league and lg.grp = p_grp and h.rank_public),
  vp as (select v.household_id, v.user_id, sum(v.pts) as pts from valid_points(p_ws, p_ws + 7) v join members m on m.user_id = v.user_id and m.household_id = v.household_id where v.household_id in (select household_id from hs) group by 1, 2)
  select hs.household_id, coalesce(round(sum(vp.pts)::numeric / nullif(count(vp.user_id), 0)), 0)::int, count(vp.user_id)::int, (select count(*) from members m where m.household_id = hs.household_id)::int
  from hs left join vp on vp.household_id = hs.household_id group by hs.household_id
$function$
;

CREATE OR REPLACE FUNCTION public.league_down_n(p_n integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case when coalesce(p_n, 0) < 6 then 0 else least(5, greatest(1, ceil(p_n / 4.0)::int)) end
$function$
;

CREATE OR REPLACE FUNCTION public.league_marks()
 RETURNS integer[]
 LANGUAGE sql
 IMMUTABLE
AS $function$ select array[0, 40, 100, 180, 280, 400, 540, 700, 850, 1000] $function$
;

CREATE OR REPLACE FUNCTION public.league_of_pts(p integer)
 RETURNS smallint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select (coalesce((select max(i) from generate_subscripts(league_marks(), 1) i where (league_marks())[i] <= coalesce(p, 0)), 1) - 1)::smallint
$function$
;

CREATE OR REPLACE FUNCTION public.league_zone_n(p_n integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case when coalesce(p_n, 0) < 3 then 0 else least(5, greatest(1, ceil(p_n / 4.0)::int)) end
$function$
;

CREATE OR REPLACE FUNCTION public.leave_household(p_household_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  delete from members where user_id = auth.uid() and household_id = p_household_id;
  if not found then raise exception 'você não faz parte dessa casa'; end if;
  update user_state set household_id = null where user_id = auth.uid() and household_id = p_household_id;
  select count(*) into n from members where household_id = p_household_id;
  if n = 0 then delete from households where id = p_household_id;
  elsif not exists (select 1 from members where household_id = p_household_id and role = 'admin') then
    -- saiu o último responsável: o morador mais antigo assume (com todas as permissões)
    update members set role = 'admin', perms = '{}'::jsonb
    where household_id = p_household_id
      and user_id = (select user_id from members where household_id = p_household_id order by created_at, user_id limit 1);
  end if;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.link_goal_step(p_goal uuid, p_step text, p_link jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare g goals; v_owner boolean; v_resp boolean; v_new jsonb;
begin
  if auth.uid() is null then raise exception 'entre na sua conta'; end if;
  select * into g from goals where id = p_goal and household_id = my_household() for update;
  if g.id is null or (g.private and g.created_by <> auth.uid()) then raise exception 'objetivo não encontrado'; end if;
  if g.status <> 'active' then raise exception 'o objetivo não está ativo'; end if;
  v_owner := g.created_by = auth.uid();
  v_resp := exists (select 1 from members m where m.user_id = auth.uid() and m.household_id = g.household_id and m.role = 'admin');
  if not v_owner and (g.private or not v_resp) then raise exception 'só quem criou o objetivo ou um responsável da casa liga a etapa'; end if;
  if p_link is not null then
    if jsonb_typeof(p_link) <> 'object' or pg_column_size(p_link) > 400 then raise exception 'ligação inválida'; end if;
    if not v_owner and (p_link->>'k' is distinct from 'task' or char_length(coalesce(p_link->>'title', '')) not between 1 and 80) then
      raise exception 'quem não criou o objetivo só liga a etapa a uma tarefa';
    end if;
    if p_link->>'k' not in ('task', 'shop', 'bill') then raise exception 'ligação inválida'; end if;
  elsif not v_owner then
    raise exception 'só quem criou o objetivo tira a ligação';
  end if;
  if g.steps is null or not exists (select 1 from jsonb_array_elements(g.steps) x where x->>'id' = p_step) then raise exception 'etapa não encontrada'; end if;
  select jsonb_agg(case when x->>'id' = p_step then (case when p_link is null then x - 'link' else x || jsonb_build_object('link', p_link) end) else x end order by i)
    into v_new from jsonb_array_elements(g.steps) with ordinality a(x, i);
  update goals set steps = v_new where id = g.id;
  return v_new;
end $function$
;

CREATE OR REPLACE FUNCTION public.mark_guide_done(p_id text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  if p_id is null or p_id !~ '^[a-z]{1,20}$' then raise exception 'item do guia inválido'; end if;
  insert into user_state (user_id, guide_done) values (auth.uid(), array[p_id])
  on conflict (user_id) do update
    set guide_done = (user_state.guide_done || p_id)[greatest(1, cardinality(user_state.guide_done) + 2 - 100):]
  where not (p_id = any(user_state.guide_done));
end $function$
;

CREATE OR REPLACE FUNCTION public.merge_item_titles(p_from text[], p_to text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); n integer; keep uuid; froms text[];
begin
  if h is null then raise exception 'sem casa'; end if;
  if not my_perm('shop') then raise exception 'sem permissão para mexer nas compras'; end if;
  p_to := btrim(coalesce(p_to, ''));
  froms := array(select distinct lower(btrim(x)) from unnest(coalesce(p_from, '{}')) x where lower(btrim(x)) <> lower(p_to));
  if p_to = '' or char_length(p_to) > 80 or cardinality(froms) = 0 or cardinality(froms) > 20 then raise exception 'nomes inválidos'; end if;
  update purchase_items set title = p_to where household_id = h and lower(title) = any(froms);
  get diagnostics n = row_count;
  update shopping_items set title = p_to where household_id = h and lower(title) = any(froms);
  select id into keep from shopping_templates where household_id = h and lower(title) = lower(p_to) order by uses desc limit 1;
  if keep is null then
    select id into keep from shopping_templates where household_id = h and lower(title) = any(froms) order by uses desc limit 1;
  end if;
  if keep is not null then
    update shopping_templates set uses = uses + coalesce((select sum(uses) from shopping_templates
      where household_id = h and id <> keep and (lower(title) = any(froms) or lower(title) = lower(p_to))), 0) where id = keep;
    delete from shopping_templates where household_id = h and id <> keep and (lower(title) = any(froms) or lower(title) = lower(p_to));
    update shopping_templates set title = p_to where id = keep;
  end if;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.money_review(p_t text, p_id uuid, p_op text, p_to uuid DEFAULT NULL::uuid, p_note text DEFAULT NULL::text, p_month date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); uid uuid := auth.uid(); r jsonb; priv boolean; hh uuid; n int;
begin
  if h is null or uid is null or not my_perm('bills') then raise exception 'sem acesso a Dinheiro'; end if;
  if p_t = 'g' then select review, private, household_id into r, priv, hh from expenses where id = p_id;
  elsif p_t = 'b' then select review, private, household_id into r, priv, hh from bills where id = p_id;
  else raise exception 'tipo inválido'; end if;
  if hh is null or hh <> h then raise exception 'não encontrado'; end if;
  if priv then raise exception 'o que é "Só eu" ninguém mais vê'; end if;
  if p_op = 'ask' then
    if p_to is null or p_to = uid or not exists (select 1 from members where user_id = p_to and household_id = h) then raise exception 'escolha quem mora na casa'; end if;
    select count(*) into n from (select 1 from expenses where household_id = h and review->>'by' = uid::text and (review->>'at')::timestamptz > now() - interval '1 day'
      union all select 1 from bills where household_id = h and review->>'by' = uid::text and (review->>'at')::timestamptz > now() - interval '1 day') x;
    if n >= 60 then raise exception 'Muitos pedidos hoje. Tente de novo amanhã.' using errcode = 'PT429'; end if;
    r := jsonb_build_object('by', uid, 'to', p_to, 'at', now(), 'st', 'ask') || case when p_month is null then '{}'::jsonb else jsonb_build_object('m', p_month) end;
  elsif p_op in ('ok', 'note') then
    if r is null or r->>'to' <> uid::text or r->>'st' <> 'ask' then raise exception 'pedido não encontrado'; end if;
    if p_op = 'note' and (p_note is null or char_length(btrim(p_note)) = 0) then raise exception 'escreva o comentário'; end if;
    r := r || jsonb_build_object('st', p_op, 'ans_at', now()) || case when p_op = 'note' then jsonb_build_object('note', left(btrim(p_note), 200)) else '{}'::jsonb end;
  elsif p_op in ('seen', 'cancel') then
    if r is null or r->>'by' <> uid::text then raise exception 'pedido não encontrado'; end if;
    r := null;
  else raise exception 'operação inválida'; end if;
  if p_t = 'g' then update expenses set review = r where id = p_id; else update bills set review = r where id = p_id; end if;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.month_start_sp()
 RETURNS date
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
$function$
;

CREATE OR REPLACE FUNCTION public.my_house_titles()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when my_household() is null then array[]::text[] else house_titles_unlocked(my_household()) end
$function$
;

CREATE OR REPLACE FUNCTION public.my_household()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(
    (select m.household_id from members m where m.user_id = auth.uid() and m.household_id = private.casa_pedida()),
    (select s.household_id from user_state s
       join members m on m.user_id = s.user_id and m.household_id = s.household_id
      where s.user_id = auth.uid()),
    (select household_id from members where user_id = auth.uid() order by created_at limit 1)
  )
$function$
;

CREATE OR REPLACE FUNCTION public.my_households()
 RETURNS TABLE(id uuid, name text, invite_code text, display_name text, avatar text, member_count integer, active boolean, house_avatar text, house_frame text, notify boolean, push_off text[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select h.id, h.name, h.invite_code, m.display_name, m.avatar,
         (select count(*)::int from members x where x.household_id = h.id),
         (h.id = my_household()),
         h.avatar, h.frame, m.notify, m.push_off
  from members m join households h on h.id = m.household_id
  where m.user_id = auth.uid()
  order by m.created_at
$function$
;

CREATE OR REPLACE FUNCTION public.my_perm(p_key text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when auth.uid() is null then true
    when m.role is distinct from 'dependent' then true
    else coalesce((m.perms ->> p_key)::boolean, p_key in ('shop', 'own_tasks', 'mural'))
  end
  from (select 1) x left join members m on m.user_id = auth.uid() and m.household_id = my_household()
$function$
;

CREATE OR REPLACE FUNCTION public.my_support_code()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object('code', code, 'expires_at', expires_at) from support_codes where user_id = auth.uid() and expires_at > now() limit 1
$function$
;

CREATE OR REPLACE FUNCTION public.new_invite_code()
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public', 'extensions'
AS $function$
declare a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea; c text;
begin
  loop
    b := gen_random_bytes(8); c := '';
    for i in 0..7 loop c := c || substr(a, get_byte(b, i) % 32 + 1, 1); end loop;
    exit when not exists (select 1 from households where invite_code = c);
  end loop;
  return c;
end $function$
;

CREATE OR REPLACE FUNCTION public.next_market_day(p_rep text, p_val integer, p_from date)
 RETURNS date
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare d date;
begin
  if p_rep = 'weekly' then return p_from + ((p_val - extract(dow from p_from)::int + 7) % 7); end if;
  if p_rep = 'monthly' then
    d := date_trunc('month', p_from)::date + (least(p_val, extract(day from (date_trunc('month', p_from) + interval '1 month - 1 day'))::int) - 1);
    if d < p_from then
      d := (date_trunc('month', p_from) + interval '1 month')::date;
      d := d + (least(p_val, extract(day from (d + interval '1 month - 1 day'))::int) - 1);
    end if;
    return d;
  end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.notify_assign()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'extensions'
AS $function$
declare v_secret text; v_url text;
begin
  if new.private or new.assigned_to is null or new.status <> 'open' or new.assigned_to = auth.uid() then return new; end if;
  if coalesce(current_setting('casa.recorrente', true), '') = '1' then return new; end if;
  if TG_OP = 'UPDATE' and old.assigned_to is not distinct from new.assigned_to then return new; end if;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'casa_hook_secret';
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'casa_push_url';
  if v_secret is null or v_url is null then return new; end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-casa-secret', v_secret),
    body := jsonb_build_object('type', 'assign', 'record', to_jsonb(new), 'actor', auth.uid()));
  return new;
exception when others then
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.notify_bill_paid()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'extensions'
AS $function$
declare v_secret text; v_url text;
begin
  if new.paid is false then return new; end if;
  if TG_OP = 'UPDATE' and old.paid is not false then return new; end if;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'casa_hook_secret';
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'casa_push_url';
  if v_secret is null or v_url is null then return new; end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-casa-secret', v_secret),
    body := jsonb_build_object('type', 'billpaid', 'record', to_jsonb(new), 'actor', auth.uid()));
  return new;
exception when others then
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.notify_push()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'extensions'
AS $function$
declare v_secret text; v_url text;
begin
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'casa_hook_secret';
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'casa_push_url';
  if v_secret is null or v_url is null then return new; end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-casa-secret', v_secret),
    body := jsonb_build_object('type', TG_ARGV[0], 'record', to_jsonb(new)));
  return new;
exception when others then
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.notify_vote()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'extensions'
AS $function$
declare v_secret text; v_url text;
begin
  if new.status <> 'open' then return new; end if;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'casa_hook_secret';
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'casa_push_url';
  if v_secret is null or v_url is null then return new; end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-casa-secret', v_secret),
    body := jsonb_build_object('type', 'vote', 'record', to_jsonb(new)));
  return new;
exception when others then
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.open_gift()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_today date := (now() at time zone 'America/Sao_Paulo')::date; s user_state;
  v_total int; v_pts int; v_vid int; v_valem boolean; v_r float := random(); v_rar int; v_pick smallint; v_ranges int[][] := array[[101, 111], [112, 130], [131, 142], [143, 147]];
  v_names text[] := array['Comum', 'Raro', 'Épico', 'Lendário']; v_try int[];
begin
  if v_uid is null then raise exception 'entre na sua conta'; end if;
  perform public.gift_state();
  select * into s from user_state where user_id = v_uid for update;
  if exists (select 1 from user_gifts g where g.user_id = v_uid and g.opened_on = v_today) then raise exception 'Você já abriu um presente hoje. Volte amanhã!'; end if;
  v_valem := private.pontos_da_surpresa(v_uid);
  v_pts := case when v_valem then s.gift_carry + private.gift_points(v_uid, s.gift_from, v_today) else 0 end;
  v_vid := private.videos_de_hoje(s) * 50;
  v_total := v_pts + v_vid;
  if v_total < 150 then raise exception 'O presente ainda não está pronto'; end if;
  v_rar := case when v_r < .60 then 1 when v_r < .90 then 2 when v_r < .99 then 3 else 4 end;
  -- raridade completa: tenta as de baixo e depois as de cima, para nunca repetir
  v_try := array[v_rar] || (select coalesce(array_agg(i order by abs(i - v_rar), i), '{}') from generate_series(1, 4) i where i <> v_rar);
  foreach v_rar in array v_try loop
    select b into v_pick from generate_series(v_ranges[v_rar][1], v_ranges[v_rar][2]) b
      where not exists (select 1 from user_gifts g where g.user_id = v_uid and g.border = b) order by random() limit 1;
    exit when v_pick is not null;
  end loop;
  if v_pick is null then raise exception 'Você já tem todas as bordas!'; end if;
  insert into user_gifts (user_id, border, opened_on) values (v_uid, v_pick, v_today);
  -- a barra recomeça hoje: o que passou de 150 em pontos fica guardado (os vídeos não guardam), e os pontos de hoje contam de novo
  update user_state set gift_from = v_today,
    gift_carry = case when v_valem then greatest(0, v_total - 150 - v_vid - private.gift_points(v_uid, v_today, v_today)) else 0 end,
    gift_videos = 0, gift_videos_on = v_today
  where user_id = v_uid;
  return json_build_object('border', v_pick, 'rarity', v_names[v_rar]);
end $function$
;

CREATE OR REPLACE FUNCTION public.person_group_size(p_ws date, p_league smallint, p_grp integer)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from person_groups where ws = p_ws and league = p_league and grp = p_grp
$function$
;

CREATE OR REPLACE FUNCTION public.person_points(p_ws date)
 RETURNS TABLE(user_id uuid, pts integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select d.user_id, sum(d.p)::int from (select v.user_id, v.day, least(60, sum(v.pts)) p from valid_points(p_ws, p_ws + 7) v group by 1, 2) d group by 1
$function$
;

CREATE OR REPLACE FUNCTION public.person_public(p_uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select rank_public from user_state where user_id = p_uid), true)
     and not exists (select 1 from members where user_id = p_uid and role = 'dependent' and coalesce((perms ->> 'global_rank')::boolean, false) = false)
$function$
;

CREATE OR REPLACE FUNCTION public.person_ranking()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me uuid := auth.uid(); v_ws date := week_start_sp(); g int; lg smallint; best smallint; pub boolean; n int; res json;
begin
  if me is null then return null; end if;
  pub := person_public(me);
  insert into person_leagues (user_id) values (me) on conflict do nothing;
  select league, league_best into lg, best from person_leagues where user_id = me;
  if pub then g := ensure_person_group(me); end if;
  n := (select count(*) from person_groups where ws = v_ws and league = lg and grp = g);
  with grp as (select pg.user_id from person_groups pg where pg.ws = v_ws and pg.league = lg and pg.grp = g and person_public(pg.user_id)),
  pts as (select * from person_points(v_ws)),
  prof as (select * from rank_profile() rp where rp.user_id in (select user_id from grp)),
  tot as (select c.user_id, sum(c.points)::int total from completions c where c.user_id in (select user_id from grp) group by 1),
  rows as (select rank() over (order by coalesce(p.pts, 0) desc, coalesce(t.total, 0) desc) pos, grp.user_id, pr.display_name, pr.avatar, pr.title, pr.border, coalesce(p.pts, 0) pts, coalesce(t.total, 0) total
           from grp left join pts p on p.user_id = grp.user_id left join prof pr on pr.user_id = grp.user_id left join tot t on t.user_id = grp.user_id)
  select json_build_object(
    'ws', v_ws, 'ends_at', ((v_ws + 7)::timestamp at time zone 'America/Sao_Paulo'), 'league', lg, 'best', greatest(lg, best), 'public', pub,
    'up', case when lg >= 9 then 0 else league_zone_n(n) end, 'down', case when lg = 0 then 0 else league_down_n(n) end,
    'reached', (select json_object_agg(l, d) from (select t.league + 1 as l, min(t.ws + 7) as d from person_trophies t where t.user_id = me and t.moved = 1 group by 1) z),
    'players', n,
    'rows', coalesce((select json_agg(json_build_object('pos', r.pos, 'name', r.display_name, 'avatar', r.avatar, 'title', r.title, 'border', r.border, 'pts', r.pts, 'total', r.total, 'me', r.user_id = me) order by r.pos, r.display_name) from rows r), '[]'::json)
  ) into res;
  return res;
end $function$
;

CREATE OR REPLACE FUNCTION public.place_league_group(p_ws date, p_hid uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare g int; lg smallint; gl smallint;
begin
  select grp into g from league_groups where ws = p_ws and household_id = p_hid;
  if found then return g; end if;
  select league into lg from households where id = p_hid;
  select z.league, z.grp into gl, g from (
    select lgp.league, lgp.grp, count(*) as n, min(abs(h.league - lg)) as d
    from league_groups lgp join households h on h.id = lgp.household_id
    where lgp.ws = p_ws group by lgp.league, lgp.grp) z
  where z.n < 20 order by z.d, z.n limit 1;
  if g is null then
    gl := lg; select coalesce(max(lgp.grp) + 1, 0) into g from league_groups lgp where lgp.ws = p_ws and lgp.league = lg;
  end if;
  insert into league_groups (ws, household_id, league, grp) values (p_ws, p_hid, gl, g) on conflict do nothing;
  return g;
end $function$
;

CREATE OR REPLACE FUNCTION public.postpone_task(p_task_id uuid, p_skip boolean DEFAULT false, p_op uuid DEFAULT NULL::uuid)
 RETURNS date
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t tasks; v_today date := (now() at time zone 'America/Sao_Paulo')::date; d date;
begin
  select * into t from tasks where id = p_task_id and household_id = my_household() and (not private or created_by = auth.uid()) for update;
  if not found then raise exception 'tarefa não encontrada'; end if;
  if private.op_seen(p_op) then return t.due_date; end if; -- reenvio do mesmo "Amanhã": já adiou
  if t.status <> 'open' then raise exception 'tarefa não encontrada'; end if;
  if p_skip then
    if t.recurrence_days is null then raise exception 'só tarefa que repete pode pular a vez'; end if;
    d := private.task_next_due(t.due_date, greatest(t.due_date, v_today), t.recurrence_days, t.opts);
  else
    d := greatest(t.due_date, v_today) + 1;
  end if;
  perform set_config('casa.recorrente', '1', true);
  update tasks set due_date = d, reminded_at = null where id = t.id;
  perform set_config('casa.recorrente', '', true);
  return d;
end $function$
;

CREATE OR REPLACE FUNCTION public.precos_regiao(p_ean text DEFAULT NULL::text, p_perto text[] DEFAULT NULL::text[], p_cnpj text DEFAULT NULL::text, p_code text DEFAULT NULL::text)
 RETURNS TABLE(cnpj text, mercado text, cidade text, uf text, semana date, unidade text, preco numeric, notas integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with perto as (
    select distinct p.uf, p.cidade from precos_nota p
    where p.cnpj = any ((coalesce(p_perto, '{}'))[1:20]) and p.cidade is not null
  ), sel as (
    select p.* from precos_nota p
    where auth.uid() is not null and p.semana >= current_date - 120
      and ((p_ean ~ '^\d{8,14}$' and p.ean = p_ean
            and (p.cnpj = any ((coalesce(p_perto, '{}'))[1:20]) or exists (select 1 from perto x where x.uf = p.uf and x.cidade = p.cidade)))
        or (p_ean is null and p_cnpj ~ '^\d{14}$' and p.cnpj = p_cnpj and p.code = left(p_code, 20)))
  )
  select s.cnpj, max(s.mercado), max(s.cidade), max(s.uf), s.semana, s.unidade,
         round(percentile_cont(0.5) within group (order by s.preco)::numeric, 2), count(distinct s.nota_hash)::int
  from sel s
  group by s.cnpj, s.semana, s.unidade
  having s.semana < date_trunc('week', current_date)::date or count(distinct s.casa_hash) >= 2
  order by s.semana desc, 7
  limit 300
$function$
;

CREATE OR REPLACE FUNCTION public.protect_plan()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') and coalesce(current_setting('homya.plan_admin', true), '') <> 'on' then
    new.plan := old.plan;
    new.plan_until := old.plan_until;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.prune_usage()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare cut timestamptz := ((now() at time zone 'America/Sao_Paulo')::date - 180)::timestamp at time zone 'America/Sao_Paulo'; -- dias inteiros
begin
  insert into usage_daily (day, name, k, users, events)
  select (created_at at time zone 'America/Sao_Paulo')::date, name, coalesce(props->>'tab', props->>'type', props->>'v', ''), count(distinct user_id), count(*)
  from usage_events where created_at < cut group by 1, 2, 3
  on conflict (day, name, k) do update set users = usage_daily.users + excluded.users, events = usage_daily.events + excluded.events;
  delete from usage_events where created_at < cut;
  delete from client_errors where created_at < now() - interval '90 days';
  delete from support_codes where expires_at < now() - interval '1 day';
end $function$
;

CREATE OR REPLACE FUNCTION public.purchase_item_brand()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.brand is null then
    select s.brand into new.brand from shopping_items s
    where s.household_id = new.household_id and s.checked and s.title = new.title and s.brand is not null
    limit 1;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.purchase_item_repeat()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d date; t shopping_templates;
begin
  select * into t from shopping_templates
  where household_id = new.household_id and lower(title) = lower(new.title) and repeat_days is not null
  order by uses desc limit 1;
  if not found then return new; end if;
  if t.repeat_days = 0 then
    insert into shopping_items (household_id, title, quantity, added_by, auto)
    select new.household_id, t.title, new.quantity, null, true
    where not exists (select 1 from shopping_items s where s.household_id = new.household_id and lower(s.title) = lower(t.title) and not s.checked);
  else
    select purchased_on into d from purchases where id = new.purchase_id;
    update shopping_templates set repeat_next = d + repeat_days
    where id = t.id and (repeat_next is null or repeat_next < d + repeat_days);
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.purchase_points()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.item_count >= 1 then
    insert into completions (household_id, task_id, title, user_id, points, on_time, due_date)
    values (new.household_id, null, 'Ida ao mercado', new.created_by, 10 + least(10, new.priced_count), true, new.purchased_on);
  end if;
  update households set market_day = null, market_time = null
  where id = new.household_id and market_day is not null and market_day <= new.purchased_on + 1;
  -- ida fixa (toda semana ou todo mês): já agenda a próxima
  update households set market_day = next_market_day(market_repeat, market_repeat_val, new.purchased_on + 1), market_time = market_rep_time
  where id = new.household_id and market_repeat is not null and market_day is null;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.purchase_recalc(p_purchase_id uuid)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p purchases;
begin
  update purchases set
    total = greatest(0, coalesce((select sum(price) from purchase_items where purchase_id = p_purchase_id), 0) - discount),
    priced_count = (select count(price) from purchase_items where purchase_id = p_purchase_id)
  where id = p_purchase_id returning * into p;
  return p;
end $function$
;

CREATE OR REPLACE FUNCTION public.purchase_unpoints()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- compra excluída do histórico: a "Ida ao mercado" que ela gerou (e os pontos) sai junto
  delete from completions where id = (
    select c.id from completions c
    where c.household_id = old.household_id and c.task_id is null and c.title = 'Ida ao mercado'
      and c.user_id = old.created_by and c.due_date = old.purchased_on
      and c.completed_at between old.created_at - interval '1 minute' and old.created_at + interval '1 minute'
    order by abs(extract(epoch from c.completed_at - old.created_at)) limit 1);
  return old;
end $function$
;

CREATE OR REPLACE FUNCTION public.push_config()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'vault'
AS $function$
  select json_build_object(
    'vapid_public', (select decrypted_secret from vault.decrypted_secrets where name = 'casa_vapid_public'),
    'vapid_private', (select decrypted_secret from vault.decrypted_secrets where name = 'casa_vapid_private'),
    'hook_secret', (select decrypted_secret from vault.decrypted_secrets where name = 'casa_hook_secret'))
$function$
;

CREATE OR REPLACE FUNCTION public.push_reach()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when is_app_admin() then json_build_object('users', (select count(distinct user_id) from push_subscriptions), 'devices', (select count(*) from push_subscriptions)) end
$function$
;

CREATE OR REPLACE FUNCTION public.rank_profile()
 RETURNS TABLE(user_id uuid, display_name text, avatar text, title text, border smallint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select distinct on (m.user_id) m.user_id, coalesce(s.rank_name, m.display_name), m.avatar, m.title, m.border
  from members m left join user_state s on s.user_id = m.user_id
  order by m.user_id, (m.household_id = s.rank_from) desc nulls last, m.created_at
$function$
;

CREATE OR REPLACE FUNCTION public.refresh_all_harmony()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; s smallint; n int := 0;
begin
  for r in select id, harmony from households loop
    s := house_harmony(r.id);
    if s is distinct from r.harmony then update households set harmony = s where id = r.id; n := n + 1; end if;
  end loop;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.remove_app_push(p_token text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  delete from push_subscriptions where endpoint = p_token and kind = 'expo' and user_id = auth.uid();
$function$
;

CREATE OR REPLACE FUNCTION public.reward_shop()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household();
begin
  if h is null then return null; end if;
  return json_build_object(
    'rewards', coalesce((select json_agg(r order by r.cost, r.title) from (select id, title, cost from house_rewards where household_id = h) r), '[]'),
    'claims', coalesce((select json_agg(c order by c.created_at desc) from (select id, reward_id, title, cost, user_id, status, decided_by, created_at from reward_claims
       where household_id = h and (status = 'wait' or created_at > now() - interval '30 days') order by created_at desc limit 30) c), '[]'),
    'balance', private.reward_balance(h, auth.uid()));
end $function$
;

CREATE OR REPLACE FUNCTION public.roll_missed_tasks()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform set_config('casa.recorrente', '1', true); -- não é mudança de alguém: sem aviso de atribuição nem trava de quem criou
  update tasks t set due_date = x.d, reminded_at = null
  from (
    select id, private.task_next_due(due_date, v_today - 1, recurrence_days,
             case when coalesce(opts, '{}'::jsonb) ? 'w' or coalesce(opts, '{}'::jsonb) ? 'm' then opts
                  else coalesce(opts, '{}'::jsonb) || '{"fix": true}'::jsonb end) as d, repeat_until
    from tasks
    where status = 'open' and recurrence_days is not null and due_date < v_today
      and not coalesce((opts->>'f')::boolean, false) and not coalesce((opts->>'b')::boolean, false)
      and not coalesce((opts->>'ad')::boolean, false) -- v128: "depois de feita" espera ser feita (a próxima depende do dia)
  ) x
  where t.id = x.id and (x.repeat_until is null or x.d <= x.repeat_until);
  perform set_config('casa.recorrente', '', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.save_app_push(p_token text, p_platform text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  if p_token is null or char_length(p_token) > 200 or p_token !~ '^Expo(nent)?PushToken\[[^]]+\]$' then raise exception 'código inválido'; end if;
  insert into push_subscriptions (endpoint, user_id, kind, p256dh, auth, ua, created_at)
  values (p_token, auth.uid(), 'expo', null, null, left(coalesce(p_platform, ''), 20), now())
  on conflict (endpoint) do update set user_id = excluded.user_id, kind = 'expo', ua = excluded.ua, created_at = now();
end $function$
;

CREATE OR REPLACE FUNCTION public.save_purchase_item(p_purchase_id uuid, p_item_id uuid, p_title text, p_quantity text, p_price numeric, p_brand text)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p purchases; t text := btrim(coalesce(p_title, '')); q text := nullif(btrim(coalesce(p_quantity, '')), ''); br text := nullif(btrim(coalesce(p_brand, '')), '');
begin
  select * into p from purchases where id = p_purchase_id and household_id = my_household();
  if not found then raise exception 'compra não encontrada'; end if;
  if char_length(t) not between 1 and 80 then raise exception 'escreva o nome do item (até 80 letras)'; end if;
  if q is not null and char_length(q) > 20 then raise exception 'quantidade longa demais'; end if;
  if br is not null and char_length(br) > 40 then raise exception 'marca longa demais'; end if;
  if p_price is not null and (p_price < 0 or p_price >= 100000) then raise exception 'preço inválido'; end if;
  perform private.bump_write_quota(); -- conta no limite de gravações por pessoa (v51)
  if p_item_id is not null and exists (select 1 from purchase_items where id = p_item_id) then
    update purchase_items set title = t, quantity = q, price = p_price, brand = br
    where id = p_item_id and purchase_id = p.id; -- item de outra compra (ou de outra casa) não muda
    if not found then raise exception 'item não encontrado'; end if;
  else
    if (select count(*) from purchase_items where purchase_id = p.id) >= 300 then raise exception 'compra com itens demais'; end if;
    insert into purchase_items (id, purchase_id, household_id, title, quantity, price, brand, added_by)
    values (coalesce(p_item_id, gen_random_uuid()), p.id, p.household_id, t, q, p_price, br, auth.uid());
  end if;
  return private.purchase_recount(p.id);
end $function$
;

CREATE OR REPLACE FUNCTION public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_ua text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or char_length(p_endpoint) > 1000 then raise exception 'inscrição inválida'; end if;
  insert into push_subscriptions (endpoint, user_id, p256dh, auth, ua, created_at)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, left(p_ua, 200), now())
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, created_at = now();
end $function$
;

CREATE OR REPLACE FUNCTION public.save_reward(p_id uuid, p_title text, p_cost integer, p_del boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); v uuid;
begin
  if not exists (select 1 from members where user_id = auth.uid() and household_id = h and role = 'admin') then raise exception 'só um responsável muda a loja de prêmios'; end if;
  if p_del then delete from house_rewards where id = p_id and household_id = h; return p_id; end if;
  if (select count(*) from house_rewards where household_id = h and id is distinct from p_id) >= 20 then raise exception 'a loja tem no máximo 20 prêmios'; end if;
  insert into house_rewards (id, household_id, title, cost, created_by) values (coalesce(p_id, gen_random_uuid()), h, btrim(p_title), p_cost, auth.uid())
  on conflict (id) do update set title = excluded.title, cost = excluded.cost where house_rewards.household_id = h
  returning id into v;
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION public.seen_announcements(p_ids uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if auth.uid() is null then return; end if;
  with ins as (
    insert into announcement_views (announcement_id, user_id)
    select a.id, auth.uid() from announcements a where a.id = any(p_ids) and a.audience = 'all' and (a.send_at is null or a.send_at <= now())
    on conflict do nothing returning announcement_id)
  update announcements a set views = a.views + c.n from (select announcement_id, count(*) n from ins group by 1) c where a.id = c.announcement_id;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_away(p_until date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t date := (now() at time zone 'America/Sao_Paulo')::date; a jsonb; last jsonb;
begin
  if auth.uid() is null then raise exception 'entre na conta'; end if;
  select coalesce(away, '[]'::jsonb) into a from user_state where user_id = auth.uid();
  a := coalesce(a, '[]'::jsonb); last := a -> -1;
  -- a pausa de agora (a última, se ainda não acabou) sai ou fecha ontem
  if last is not null and (last ->> 1)::date >= t then
    a := a - (jsonb_array_length(a) - 1);
    if (last ->> 0)::date < t then a := a || jsonb_build_array(jsonb_build_array(last ->> 0, (t - 1)::text)); end if;
  end if;
  if p_until is not null then
    if p_until < t or p_until > t + 30 then raise exception 'A pausa vai de hoje até no máximo 30 dias.'; end if;
    a := a || jsonb_build_array(jsonb_build_array(t::text, p_until::text));
  end if;
  while jsonb_array_length(a) > 8 loop a := a - 0; end loop;
  insert into user_state (user_id, away) values (auth.uid(), a)
  on conflict (user_id) do update set away = excluded.away;
  return a;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_completion_minutes(p_completion_id uuid, p_minutes integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_minutes is not null and (p_minutes < 1 or p_minutes > 1440) then raise exception 'tempo inválido'; end if;
  update completions set minutes = p_minutes
  where id = p_completion_id and household_id = my_household() and user_id = auth.uid();
  if not found then raise exception 'conclusão não encontrada'; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_hide(p_hide text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v text[] := coalesce((select array_agg(distinct x order by x) from unnest(coalesce(p_hide, '{}')) x), '{}');
begin
  if auth.uid() is null then return; end if;
  if not v <@ array['bills', 'goals', 'game']::text[] then raise exception 'parte desconhecida'; end if;
  insert into user_state (user_id, hide) values (auth.uid(), v)
  on conflict (user_id) do update set hide = v;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_house_fx(p_usd numeric, p_eur numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); cur jsonb;
begin
  if h is null then raise exception 'você não está em uma casa'; end if;
  if p_usd is not null and p_usd not between 0.5 and 50 or p_eur is not null and p_eur not between 0.5 and 50 then raise exception 'cotação fora da faixa'; end if;
  select fx into cur from households where id = h;
  if cur ? 'at' and (cur->>'at')::timestamptz > now() - interval '6 hours' then return cur; end if;
  update households set fx = jsonb_strip_nulls(jsonb_build_object('USD', round(p_usd, 4), 'EUR', round(p_eur, 4), 'at', now()))
  where id = h returning fx into cur;
  return cur;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_house_notify(p_household uuid, p_on boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update members set notify = coalesce(p_on, true) where user_id = auth.uid() and household_id = p_household;
  if not found then raise exception 'você não faz parte dessa casa'; end if;
  return coalesce(p_on, true);
end $function$
;

CREATE OR REPLACE FUNCTION public.set_house_push(p_household uuid, p_off text[])
 RETURNS text[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v text[] := coalesce((select array_agg(distinct x) from unnest(coalesce(p_off, '{}')) x), '{}');
begin
  update members set push_off = v where user_id = auth.uid() and household_id = p_household;
  if not found then raise exception 'você não faz parte dessa casa'; end if;
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_house_tz(p_tz text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household();
begin
  if h is null then raise exception 'você não está em uma casa'; end if;
  if not (is_house_admin() or my_perm('house')) then raise exception 'só um responsável pode mudar o fuso da casa'; end if;
  if p_tz is not null and not exists (select 1 from pg_timezone_names where name = p_tz) then raise exception 'fuso desconhecido'; end if;
  update households set tz = nullif(p_tz, 'America/Sao_Paulo') where id = h;
  return coalesce(p_tz, 'America/Sao_Paulo');
end $function$
;

CREATE OR REPLACE FUNCTION public.set_member_access(p_user_id uuid, p_role text, p_perms jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); admins int;
begin
  if not exists (select 1 from members where user_id = auth.uid() and household_id = h and role = 'admin') then raise exception 'só um responsável pode mudar o acesso'; end if;
  if p_role not in ('admin', 'dependent') then raise exception 'nível inválido'; end if;
  if not exists (select 1 from members where user_id = p_user_id and household_id = h) then raise exception 'pessoa não é desta casa'; end if;
  select count(*) into admins from members where household_id = h and role = 'admin' and user_id <> p_user_id;
  if p_role = 'dependent' and admins = 0 then raise exception 'a casa precisa de pelo menos um responsável'; end if;
  update members set role = p_role, perms = case when p_role = 'admin' then '{}'::jsonb else coalesce(p_perms, '{}'::jsonb) end
  where user_id = p_user_id and household_id = h;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_morning(p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, morning) values (auth.uid(), coalesce(p_on, false))
  on conflict (user_id) do update set morning = excluded.morning;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_notify_done(p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, notify_done) values (auth.uid(), p_on) on conflict (user_id) do update set notify_done = p_on;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_nudges(p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, nudges) values (auth.uid(), p_on)
  on conflict (user_id) do update set nudges = p_on;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_order(p_key text, p_ids uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'entre na conta'; end if;
  if p_key not in ('goals', 'bills', 'freq', 'others') then raise exception 'lista inválida'; end if;
  if cardinality(p_ids) > 200 then raise exception 'lista grande demais'; end if;
  insert into user_state (user_id, orders) values (auth.uid(), jsonb_build_object(p_key, to_jsonb(p_ids)))
  on conflict (user_id) do update set orders = coalesce(user_state.orders, '{}'::jsonb) || jsonb_build_object(p_key, to_jsonb(p_ids));
end $function$
;

CREATE OR REPLACE FUNCTION public.set_origin(p_s text DEFAULT NULL::text, p_m text DEFAULT NULL::text, p_c text DEFAULT NULL::text, p_r text DEFAULT NULL::text, p_l text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare u uuid := auth.uid();
begin
  if u is null then return; end if;
  -- só a conta nova (até 3 dias): de quem já usava antes não dá mais para saber de onde veio
  if not exists (select 1 from auth.users where id = u and created_at > now() - interval '3 days') then return; end if;
  insert into user_origins (user_id, s, m, c, r, l)
  values (u, nullif(left(lower(btrim(p_s)), 60), ''), nullif(left(lower(btrim(p_m)), 60), ''), nullif(left(lower(btrim(p_c)), 80), ''),
    nullif(left(lower(btrim(p_r)), 80), ''), nullif(left(lower(btrim(p_l)), 20), ''))
  on conflict (user_id) do nothing;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_photo(p_path text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update public.members set photo = nullif(p_path, '')
  where user_id = auth.uid()
    and (p_path is null or p_path = '' or p_path like auth.uid()::text || '/%');
$function$
;

CREATE OR REPLACE FUNCTION public.set_purchase_discount(p_purchase_id uuid, p_discount numeric)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from purchases where id = p_purchase_id and household_id = my_household()) then raise exception 'compra não encontrada'; end if;
  if p_discount is null or p_discount < 0 or p_discount >= 100000 then raise exception 'desconto inválido'; end if;
  update purchases set discount = p_discount where id = p_purchase_id;
  return purchase_recalc(p_purchase_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.set_purchase_item_price(p_item_id uuid, p_price numeric)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare it purchase_items;
begin
  select * into it from purchase_items where id = p_item_id and household_id = my_household();
  if not found then raise exception 'item não encontrado'; end if;
  if p_price is not null and (p_price < 0 or p_price >= 100000) then raise exception 'preço inválido'; end if;
  update purchase_items set price = p_price where id = it.id;
  return private.purchase_recount(it.purchase_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.set_push_cat(p_cat text, p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  if p_cat not in ('tarefas', 'compras', 'contas', 'metas') then raise exception 'tipo inválido'; end if;
  insert into user_state (user_id, push_off) values (auth.uid(), case when p_on then '{}' else array[p_cat] end)
  on conflict (user_id) do update set push_off = case when p_on then array_remove(user_state.push_off, p_cat) else array_append(array_remove(user_state.push_off, p_cat), p_cat) end;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_push_prefs(p_cap integer, p_from integer, p_to integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  if p_cap not in (2, 4, 6) or p_from not between 18 and 22 or p_to not between 7 and 10 then raise exception 'ajuste inválido'; end if;
  insert into user_state (user_id, push_cap, quiet_from, quiet_to) values (auth.uid(), p_cap, p_from, p_to)
  on conflict (user_id) do update set push_cap = p_cap, quiet_from = p_from, quiet_to = p_to;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_rank_profile(p_name text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_name text := nullif(btrim(coalesce(p_name, '')), ''); v_h uuid := my_household();
begin
  if auth.uid() is null then return; end if;
  if v_name is not null and char_length(v_name) > 20 then raise exception 'nome no ranking com até 20 letras'; end if;
  insert into user_state (user_id, rank_name, rank_from) values (auth.uid(), v_name, v_h)
  on conflict (user_id) do update set rank_name = excluded.rank_name, rank_from = coalesce(excluded.rank_from, user_state.rank_from);
end $function$
;

CREATE OR REPLACE FUNCTION public.set_rank_public(p_on boolean)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  insert into user_state (user_id, rank_public) values (auth.uid(), p_on)
  on conflict (user_id) do update set rank_public = excluded.rank_public
$function$
;

CREATE OR REPLACE FUNCTION public.set_share_prices(p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  insert into user_state (user_id, share_prices) values (auth.uid(), coalesce(p_on, true))
  on conflict (user_id) do update set share_prices = coalesce(p_on, true);
end $function$
;

CREATE OR REPLACE FUNCTION public.set_shopping(p_on boolean)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); t timestamptz := now();
begin
  if h is null then raise exception 'você não está em uma casa'; end if;
  if coalesce(p_on, false) then
    update households set shopper_id = auth.uid(), shopper_at = t where id = h;
    return t;
  end if;
  update households set shopper_id = null, shopper_at = null where id = h and shopper_id = auth.uid();
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.set_tela(p_key text, p_cfg jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v jsonb;
begin
  if auth.uid() is null then raise exception 'entre na conta'; end if;
  if p_key not in ('hoje', 'casa', 'compras') then raise exception 'tela inválida'; end if;
  if p_cfg is null or jsonb_typeof(p_cfg) <> 'object' or length(p_cfg::text) > 2000 then raise exception 'escolha inválida'; end if;
  v := jsonb_build_object('on', public.tela_ids(p_cfg -> 'on'), 'off', public.tela_ids(p_cfg -> 'off'), 'order', public.tela_ids(p_cfg -> 'order'),
    'at', case when jsonb_typeof(p_cfg -> 'at') = 'number' then p_cfg -> 'at' else '0'::jsonb end);
  insert into user_state (user_id, orders) values (auth.uid(), jsonb_build_object('telas', jsonb_build_object(p_key, v)))
  on conflict (user_id) do update set orders = coalesce(user_state.orders, '{}'::jsonb)
    || jsonb_build_object('telas', coalesce(user_state.orders -> 'telas', '{}'::jsonb) || jsonb_build_object(p_key, v));
end $function$
;

CREATE OR REPLACE FUNCTION public.stamp_rules()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.rules is distinct from old.rules then new.rules_by := auth.uid(); new.rules_at := now(); end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.start_vote(p_kind text, p_task_id uuid DEFAULT NULL::uuid, p_change jsonb DEFAULT NULL::jsonb)
 RETURNS house_votes
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); t tasks; v house_votes; c jsonb := '{}'::jsonb; g int;
begin
  -- v135: a meta e o prêmio também pelo dependente com a chave da casa (quem vota continua sendo os responsáveis)
  if h is null or not (is_house_admin() or (p_kind = 'goal' and my_perm('house'))) then raise exception 'só um responsável pode propor uma votação'; end if;
  -- limite de abuso: 20 votações abertas por pessoa por dia
  if (select count(*) from house_votes where created_by = auth.uid() and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Muitas votações hoje. Tente de novo amanhã.' using errcode = 'PT429';
  end if;
  -- votações vencidas fecham antes de abrir outra
  update house_votes set status = 'no', closed_at = now() where household_id = h and status = 'open' and ends_at <= now();
  if p_kind = 'task' then
    select * into t from tasks where id = p_task_id and household_id = h;
    if t.id is null or t.private or t.status <> 'open' then raise exception 'tarefa não encontrada'; end if;
    if t.created_by = auth.uid() then raise exception 'a tarefa é sua: você mesmo pode excluir'; end if;
    insert into house_votes (household_id, kind, task_id, yes_ids) values (h, 'task', t.id, array[auth.uid()]) returning * into v;
  elsif p_kind = 'goal' then
    if p_change is null or jsonb_typeof(p_change) <> 'object' then raise exception 'proposta vazia'; end if;
    if p_change ? 'goal_mode' then
      if p_change->>'goal_mode' not in ('auto', 'fixed') then raise exception 'meta inválida'; end if;
      c := c || jsonb_build_object('goal_mode', p_change->>'goal_mode');
    end if;
    if p_change ? 'week_goal' and p_change->'week_goal' <> 'null'::jsonb then
      g := (p_change->>'week_goal')::int;
      if g < 10 or g > 5000 then raise exception 'meta entre 10 e 5000 pontos'; end if;
      c := c || jsonb_build_object('week_goal', g);
    end if;
    if p_change ? 'week_prize' then
      if char_length(coalesce(p_change->>'week_prize', '')) > 60 then raise exception 'prêmio muito longo'; end if;
      c := c || jsonb_build_object('week_prize', coalesce(btrim(p_change->>'week_prize'), ''));
    end if;
    if p_change ? 'prize_mode' then
      if p_change->>'prize_mode' not in ('goal', 'winner') then raise exception 'prêmio inválido'; end if;
      c := c || jsonb_build_object('prize_mode', p_change->>'prize_mode');
    end if;
    if c = '{}'::jsonb then raise exception 'proposta vazia'; end if;
    -- uma proposta nova substitui a anterior
    update house_votes set status = 'cancel', closed_at = now() where household_id = h and kind = 'goal' and status = 'open';
    insert into house_votes (household_id, kind, change, yes_ids) values (h, 'goal', c, array[auth.uid()]) returning * into v;
  else
    raise exception 'votação inválida';
  end if;
  return private.vote_settle(v.id); -- casa com um responsável só: aplica na hora
end $function$
;

CREATE OR REPLACE FUNCTION public.streak_state(p_user uuid, p_house uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  t date := (now() at time zone 'America/Sao_Paulo')::date;
  d date; v_first date; n int := 0; have int := 0; used date[] := '{}'; rec date[] := '{}'; recw date[] := '{}'; fix date;
  days date[]; hits date[]; cnt jsonb; nx int; away jsonb;
begin
  select coalesce(us.away, '[]'::jsonb) into away from user_state us where us.user_id = p_user;
  away := coalesce(away, '[]'::jsonb);
  select array_agg(x.d), jsonb_object_agg(x.d::text, x.k) into days, cnt from (
    select (c.completed_at at time zone 'America/Sao_Paulo')::date as d, count(*) as k from completions c
    where c.household_id = p_house and c.user_id = p_user and not (c.task_id is null and c.title = 'Missão em dupla')
    group by 1
  ) x where x.d >= t - 112 and x.d <= t;
  if days is null then return jsonb_build_object('n', 0, 'have', 0, 'used', '[]'::jsonb, 'rec', '[]'::jsonb, 'fix', null); end if;
  select min(x) into v_first from unnest(days) x;
  -- semanas encerradas com a meta batida (as mesmas de house_stats: pontos da casa sem os "Só eu" contra a meta da semana)
  select coalesce(array_agg(w.ws), '{}') into hits from (
    select date_trunc('week', (c.completed_at at time zone 'America/Sao_Paulo')::date)::date as ws, sum(c.points) as pts
    from completions c where c.household_id = p_house and not c.private
      and (c.completed_at at time zone 'America/Sao_Paulo')::date >= t - 126
    group by 1
  ) w join households h on h.id = p_house left join house_weeks hw on hw.household_id = p_house and hw.ws = w.ws
  where w.ws < date_trunc('week', t)::date and w.pts >= coalesce(hw.goal, h.week_goal, 150);
  d := v_first;
  while d <= t loop
    if d > v_first and extract(isodow from d) = 1 and (d - 7) = any(hits) then have := least(2, have + 1); end if;
    if d = any(days) then n := n + 1;
    elsif d = t then null; -- hoje ainda dá tempo
    elsif exists (select 1 from jsonb_array_elements(away) p where d between (p ->> 0)::date and (p ->> 1)::date) then null; -- em pausa: segura
    elsif n > 0 and have > 0 then have := have - 1; used := used || d;
    elsif n > 0 and not (date_trunc('week', d)::date = any(recw)) then
      nx := coalesce((cnt ->> (d + 1)::text)::int, 0);
      if nx >= 2 then rec := rec || d; recw := recw || date_trunc('week', d)::date; -- recuperado com uma tarefa a mais no dia seguinte
      elsif d + 1 = t then fix := d;                                                  -- ontem: ainda dá para recuperar hoje
      else n := 0;
      end if;
    else n := 0;
    end if;
    d := d + 1;
  end loop;
  return jsonb_build_object('n', n, 'have', have, 'used', to_jsonb(used), 'rec', to_jsonb(rec), 'fix', fix);
end $function$
;

CREATE OR REPLACE FUNCTION public.switch_household(p_household_id uuid)
 RETURNS households
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h households;
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  if not exists (select 1 from members where user_id = auth.uid() and household_id = p_household_id) then
    raise exception 'você não faz parte dessa casa';
  end if;
  insert into user_state (user_id, household_id) values (auth.uid(), p_household_id)
    on conflict (user_id) do update set household_id = excluded.household_id;
  select * into h from households where id = p_household_id;
  return h;
end $function$
;

CREATE OR REPLACE FUNCTION public.sync_harmony()
 RETURNS smallint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_h uuid := my_household(); s smallint;
begin
  if v_h is null then return null; end if;
  s := house_harmony(v_h);
  update households set harmony = s where id = v_h and harmony is distinct from s;
  return s;
end $function$
;

CREATE OR REPLACE FUNCTION public.task_opts_ok(o jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select o is null or (
    jsonb_typeof(o) = 'object' and length(o::text) <= 400
    and not exists (select 1 from jsonb_object_keys(o) k where k not in ('w', 'n', 'm', 'fix', 'ad', 'r', 'f', 'e', 'a', 'a2', 'c', 'b', 'in', 'rem'))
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
    and (not o ? 'in' or (jsonb_typeof(o->'in') = 'string' and (o->>'in') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
    and not (o ? 'b' and o ? 'in')
    -- v179: o remédio
    and (not o ? 'rem' or (jsonb_typeof(o->'rem') = 'object'
      and not exists (select 1 from jsonb_object_keys(o->'rem') k where k not in ('g', 's', 'd', 'i'))
      and jsonb_typeof(o->'rem'->'g') = 'string' and (o->'rem'->>'g') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and (not o->'rem' ? 's' or (jsonb_typeof(o->'rem'->'s') = 'string' and char_length(o->'rem'->>'s') <= 40))
      and (not o->'rem' ? 'd' or (jsonb_typeof(o->'rem'->'d') = 'string' and char_length(o->'rem'->>'d') <= 40))
      and (not o->'rem' ? 'i' or (o->'rem'->>'i') in ('jejum', 'antes', 'junto', 'depois'))))
  )
$function$
;

CREATE OR REPLACE FUNCTION public.tela_ids(j jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce((select jsonb_agg(x) from (select x from jsonb_array_elements_text(case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end) x
    where x ~ '^[a-z0-9_]{1,24}$' limit 30) t), '[]'::jsonb)
$function$
;

CREATE OR REPLACE FUNCTION public.touch_seen()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid;
begin
  if auth.uid() is null then return; end if;
  select m.household_id into h from members m where m.user_id = auth.uid() and m.household_id = private.casa_pedida();
  insert into user_state (user_id, last_seen, household_id) values (auth.uid(), now(), h)
  on conflict (user_id) do update set last_seen = now(), household_id = coalesce(h, user_state.household_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.undo_complete(p_task_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t tasks;
begin
  select * into t from tasks where id = p_task_id and household_id = my_household() and (not private or created_by = auth.uid()) for update;
  if not found or t.status <> 'done'
     or not (t.completed_by = auth.uid() or exists (select 1 from completions c where c.task_id = t.id and (c.user_id = auth.uid() or c.logged_by = auth.uid()))) then
    raise exception 'não é possível desfazer';
  end if;
  delete from completions where task_id = t.id;
  update tasks set status = 'open', completed_by = null, completed_at = null where id = t.id;
  if t.recurrence_days is not null and t.completed_at is not null then
    perform set_config('casa.recorrente', '1', true);
    delete from tasks where household_id = t.household_id and status = 'open' and id <> t.id
      and created_at = t.completed_at and title = t.title and recurrence_days = t.recurrence_days and created_by is not distinct from t.created_by;
    perform set_config('casa.recorrente', '', true);
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.valid_points(p_from date, p_to date)
 RETURNS TABLE(household_id uuid, user_id uuid, day date, pts integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select hh.hid, v.user_id, v.day, v.pts
  from (select distinct c.household_id as hid from completions c
        where c.completed_at >= (p_from::timestamp at time zone 'America/Sao_Paulo') and c.completed_at < (p_to::timestamp at time zone 'America/Sao_Paulo')
          and not c.private) hh
  cross join lateral private.house_valid_points(hh.hid, p_from, p_to) v
$function$
;

CREATE OR REPLACE FUNCTION public.vote_task_points(p_task_id uuid, p_points integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t tasks; k text; v int;
begin
  select * into t from tasks where id = p_task_id;
  if t.id is null or t.household_id is distinct from my_household() or t.private then raise exception 'tarefa não encontrada'; end if;
  if p_points not in (5, 10, 20) then raise exception 'peso inválido'; end if;
  k := lower(btrim(t.title));
  -- o peso escolhido por quem criou conta como o primeiro voto
  if t.created_by is not null and exists (select 1 from members where household_id = t.household_id and user_id = t.created_by) then
    insert into task_votes (household_id, tkey, user_id, points)
    values (t.household_id, k, t.created_by, case when t.points <= 7 then 5 when t.points <= 14 then 10 else 20 end)
    on conflict do nothing;
  end if;
  insert into task_votes (household_id, tkey, user_id, points) values (t.household_id, k, auth.uid(), p_points)
  on conflict (household_id, tkey, user_id) do update set points = excluded.points, updated_at = now();
  select (round(avg(points) / 5.0) * 5)::int into v from task_votes
  where household_id = t.household_id and tkey = k and user_id in (select user_id from members where household_id = t.household_id);
  perform set_config('casa.pontos', '1', true);
  update tasks set points = v where household_id = t.household_id and lower(btrim(title)) = k and status = 'open' and not private;
  perform set_config('casa.pontos', '', true);
  update templates set points = v where household_id = t.household_id and lower(btrim(title)) = k;
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION public.week_start_sp(p_at timestamp with time zone DEFAULT now())
 RETURNS date
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select (date_trunc('week', p_at at time zone 'America/Sao_Paulo'))::date
$function$
;


-- ======================================================================
-- 5. Valores padrão (254)
-- ======================================================================
alter table only private.coin_codes alter column id set default nextval('private.coin_codes_id_seq'::regclass);
alter table only private.enfeites_livres alter column created_at set default now();
alter table only private.house_rev alter column rev set default 1;
alter table only private.rpc_ops alter column done_at set default now();
alter table only public.admin_log alter column created_at set default now();
alter table only public.agenda_feeds alter column created_at set default now();
alter table only public.announcements alter column audience set default 'me'::text;
alter table only public.announcements alter column created_at set default now();
alter table only public.announcements alter column created_by set default auth.uid();
alter table only public.announcements alter column id set default gen_random_uuid();
alter table only public.announcements alter column views set default 0;
alter table only public.app_admins alter column created_at set default now();
alter table only public.app_config alter column updated_at set default now();
alter table only public.bill_payments alter column created_at set default now();
alter table only public.bill_payments alter column created_by set default auth.uid();
alter table only public.bill_payments alter column id set default gen_random_uuid();
alter table only public.bill_payments alter column left_unpaid set default false;
alter table only public.bill_payments alter column paid set default true;
alter table only public.bill_payments alter column paid_on set default CURRENT_DATE;
alter table only public.bill_shares alter column created_at set default now();
alter table only public.bill_shares alter column created_by set default auth.uid();
alter table only public.bill_shares alter column id set default gen_random_uuid();
alter table only public.bill_shares alter column paid_on set default CURRENT_DATE;
alter table only public.bills alter column active set default true;
alter table only public.bills alter column created_at set default now();
alter table only public.bills alter column created_by set default auth.uid();
alter table only public.bills alter column id set default gen_random_uuid();
alter table only public.bills alter column private set default false;
alter table only public.bills alter column recurring set default true;
alter table only public.bills alter column variable set default false;
alter table only public.bills alter column yearly set default false;
alter table only public.car_items alter column active set default true;
alter table only public.car_items alter column created_at set default now();
alter table only public.car_items alter column created_by set default auth.uid();
alter table only public.car_items alter column hist set default '[]'::jsonb;
alter table only public.car_items alter column id set default gen_random_uuid();
alter table only public.car_items alter column updated_at set default now();
alter table only public.car_items alter column warn_days set default 7;
alter table only public.cars alter column active set default true;
alter table only public.cars alter column budget_period set default 'week'::text;
alter table only public.cars alter column budget_unit set default 'l'::text;
alter table only public.cars alter column created_at set default now();
alter table only public.cars alter column created_by set default auth.uid();
alter table only public.cars alter column id set default gen_random_uuid();
alter table only public.cars alter column kind set default 'car'::text;
alter table only public.cars alter column private set default false;
alter table only public.cars alter column updated_at set default now();
alter table only public.client_errors alter column created_at set default now();
alter table only public.client_errors alter column user_id set default auth.uid();
alter table only public.coin_catalog alter column active set default false;
alter table only public.coin_catalog alter column sort set default 0;
alter table only public.coin_ledger alter column created_at set default now();
alter table only public.coin_ledger alter column id set default nextval('coin_ledger_id_seq'::regclass);
alter table only public.coin_redemptions alter column created_at set default now();
alter table only public.coin_redemptions alter column id set default gen_random_uuid();
alter table only public.completions alter column completed_at set default now();
alter table only public.completions alter column id set default gen_random_uuid();
alter table only public.completions alter column on_time set default true;
alter table only public.completions alter column private set default false;
alter table only public.duo_missions alter column created_at set default now();
alter table only public.duo_missions alter column created_by set default auth.uid();
alter table only public.duo_missions alter column id set default gen_random_uuid();
alter table only public.duo_missions alter column status set default 'open'::text;
alter table only public.events alter column created_at set default now();
alter table only public.events alter column created_by set default auth.uid();
alter table only public.events alter column id set default gen_random_uuid();
alter table only public.events alter column people set default '{}'::uuid[];
alter table only public.events alter column private set default false;
alter table only public.events alter column updated_at set default now();
alter table only public.events alter column yearly set default false;
alter table only public.expenses alter column created_at set default now();
alter table only public.expenses alter column id set default gen_random_uuid();
alter table only public.expenses alter column private set default false;
alter table only public.expenses alter column settle_in set default false;
alter table only public.expenses alter column split set default false;
alter table only public.expenses alter column user_id set default auth.uid();
alter table only public.feedback alter column created_at set default now();
alter table only public.feedback alter column id set default gen_random_uuid();
alter table only public.feedback alter column kind set default 'sugestao'::text;
alter table only public.feedback alter column user_id set default auth.uid();
alter table only public.fuel_logs alter column created_at set default now();
alter table only public.fuel_logs alter column created_by set default auth.uid();
alter table only public.fuel_logs alter column fuel set default 'g'::text;
alter table only public.fuel_logs alter column full_tank set default true;
alter table only public.fuel_logs alter column id set default gen_random_uuid();
alter table only public.goal_entries alter column created_at set default now();
alter table only public.goal_entries alter column id set default gen_random_uuid();
alter table only public.goal_entries alter column on_day set default CURRENT_DATE;
alter table only public.goal_entries alter column user_id set default auth.uid();
alter table only public.goals alter column contrib set default 'me'::text;
alter table only public.goals alter column contributors set default '{}'::uuid[];
alter table only public.goals alter column created_at set default now();
alter table only public.goals alter column created_by set default auth.uid();
alter table only public.goals alter column id set default gen_random_uuid();
alter table only public.goals alter column private set default false;
alter table only public.goals alter column status set default 'active'::text;
alter table only public.house_contribs alter column updated_at set default now();
alter table only public.house_contribs alter column user_id set default auth.uid();
alter table only public.house_posts alter column created_at set default now();
alter table only public.house_posts alter column id set default gen_random_uuid();
alter table only public.house_posts alter column user_id set default auth.uid();
alter table only public.house_rewards alter column created_at set default now();
alter table only public.house_rewards alter column id set default gen_random_uuid();
alter table only public.house_seasons alter column created_at set default now();
alter table only public.house_trophies alter column grp set default 0;
alter table only public.house_trophies alter column hit set default false;
alter table only public.house_trophies alter column moved set default 0;
alter table only public.house_unlocks alter column unlocked_at set default now();
alter table only public.house_video_rounds alter column feitos set default 0;
alter table only public.house_votes alter column created_at set default now();
alter table only public.house_votes alter column created_by set default auth.uid();
alter table only public.house_votes alter column ends_at set default (now() + '2 days'::interval);
alter table only public.house_votes alter column id set default gen_random_uuid();
alter table only public.house_votes alter column no_ids set default '{}'::uuid[];
alter table only public.house_votes alter column status set default 'open'::text;
alter table only public.house_votes alter column voted_at set default '{}'::jsonb;
alter table only public.house_votes alter column yes_ids set default '{}'::uuid[];
alter table only public.house_weeks alter column updated_at set default now();
alter table only public.households alter column avatar set default '🏠'::text;
alter table only public.households alter column created_at set default now();
alter table only public.households alter column goal_mode set default 'auto'::text;
alter table only public.households alter column harmony set default 0;
alter table only public.households alter column id set default gen_random_uuid();
alter table only public.households alter column invite_code set default new_invite_code();
alter table only public.households alter column league set default 0;
alter table only public.households alter column league_best set default 0;
alter table only public.households alter column league_reached set default '{}'::jsonb;
alter table only public.households alter column lives_alone set default false;
alter table only public.households alter column market_budget_period set default 'trip'::text;
alter table only public.households alter column plan set default 'free'::text;
alter table only public.households alter column prize_mode set default 'goal'::text;
alter table only public.households alter column rank_public set default false;
alter table only public.households alter column week_goal set default 150;
alter table only public.income_extras alter column created_at set default now();
alter table only public.income_extras alter column id set default gen_random_uuid();
alter table only public.income_extras alter column private set default false;
alter table only public.income_extras alter column recurring set default false;
alter table only public.income_extras alter column user_id set default auth.uid();
alter table only public.incomes alter column months set default '{}'::jsonb;
alter table only public.incomes alter column shared set default true;
alter table only public.incomes alter column updated_at set default now();
alter table only public.incomes alter column user_id set default auth.uid();
alter table only public.join_attempts alter column at set default now();
alter table only public.members alter column avatar set default '🙂'::text;
alter table only public.members alter column created_at set default now();
alter table only public.members alter column notify set default true;
alter table only public.members alter column perms set default '{}'::jsonb;
alter table only public.members alter column push_off set default '{}'::text[];
alter table only public.members alter column role set default 'admin'::text;
alter table only public.members alter column steps_stage set default 0;
alter table only public.movie_people alter column updated_at set default now();
alter table only public.movie_people alter column user_id set default auth.uid();
alter table only public.movies alter column created_at set default now();
alter table only public.movies alter column created_by set default auth.uid();
alter table only public.movies alter column genres set default '{}'::text[];
alter table only public.movies alter column id set default gen_random_uuid();
alter table only public.movies alter column watched_by set default '{}'::uuid[];
alter table only public.nfce_falhas alter column created_at set default now();
alter table only public.notes alter column archived set default false;
alter table only public.notes alter column created_at set default now();
alter table only public.notes alter column created_by set default auth.uid();
alter table only public.notes alter column id set default gen_random_uuid();
alter table only public.notes alter column pinned set default false;
alter table only public.notes alter column private set default true;
alter table only public.notes alter column updated_at set default now();
alter table only public.person_leagues alter column league set default 0;
alter table only public.person_leagues alter column league_best set default 0;
alter table only public.person_trophies alter column moved set default 0;
alter table only public.pockets alter column created_at set default now();
alter table only public.pockets alter column id set default gen_random_uuid();
alter table only public.pockets alter column user_id set default auth.uid();
alter table only public.purchase_items alter column id set default gen_random_uuid();
alter table only public.purchases alter column created_at set default now();
alter table only public.purchases alter column discount set default 0;
alter table only public.purchases alter column id set default gen_random_uuid();
alter table only public.purchases alter column item_count set default 0;
alter table only public.purchases alter column priced_count set default 0;
alter table only public.purchases alter column private set default false;
alter table only public.purchases alter column purchased_on set default CURRENT_DATE;
alter table only public.purchases alter column total set default 0;
alter table only public.push_log alter column sent_at set default now();
alter table only public.push_queue alter column created_at set default now();
alter table only public.push_queue alter column id set default nextval('push_queue_id_seq'::regclass);
alter table only public.push_subscriptions alter column created_at set default now();
alter table only public.push_subscriptions alter column kind set default 'web'::text;
alter table only public.reward_claims alter column created_at set default now();
alter table only public.reward_claims alter column id set default gen_random_uuid();
alter table only public.reward_claims alter column status set default 'wait'::text;
alter table only public.settlements alter column created_at set default now();
alter table only public.settlements alter column id set default gen_random_uuid();
alter table only public.settlements alter column inbound set default false;
alter table only public.settlements alter column user_id set default auth.uid();
alter table only public.shop_aisles alter column updated_at set default now();
alter table only public.shop_eans alter column updated_at set default now();
alter table only public.shop_others alter column created_at set default now();
alter table only public.shop_others alter column created_by set default auth.uid();
alter table only public.shop_others alter column done set default false;
alter table only public.shop_others alter column id set default gen_random_uuid();
alter table only public.shop_others alter column private set default false;
alter table only public.shopping_items alter column auto set default false;
alter table only public.shopping_items alter column checked set default false;
alter table only public.shopping_items alter column created_at set default now();
alter table only public.shopping_items alter column id set default gen_random_uuid();
alter table only public.shopping_templates alter column created_at set default now();
alter table only public.shopping_templates alter column id set default gen_random_uuid();
alter table only public.shopping_templates alter column repeat_ask set default true;
alter table only public.shopping_templates alter column uses set default 0;
alter table only public.store_events alter column at set default now();
alter table only public.store_events alter column conv set default false;
alter table only public.store_prices alter column created_by set default auth.uid();
alter table only public.store_prices alter column seen_on set default CURRENT_DATE;
alter table only public.store_prices alter column updated_at set default now();
alter table only public.support_codes alter column created_at set default now();
alter table only public.task_votes alter column updated_at set default now();
alter table only public.tasks alter column created_at set default now();
alter table only public.tasks alter column id set default gen_random_uuid();
alter table only public.tasks alter column points set default 10;
alter table only public.tasks alter column private set default false;
alter table only public.tasks alter column status set default 'open'::text;
alter table only public.tasks alter column timer_secs set default 0;
alter table only public.templates alter column created_at set default now();
alter table only public.templates alter column id set default gen_random_uuid();
alter table only public.templates alter column points set default 10;
alter table only public.templates alter column uses set default 0;
alter table only public.timed_alerts alter column updated_at set default now();
alter table only public.timed_alerts alter column user_id set default auth.uid();
alter table only public.usage_daily alter column k set default ''::text;
alter table only public.usage_events alter column created_at set default now();
alter table only public.usage_events alter column user_id set default auth.uid();
alter table only public.user_gifts alter column opened_at set default now();
alter table only public.user_gifts alter column opened_on set default ((now() AT TIME ZONE 'America/Sao_Paulo'::text))::date;
alter table only public.user_origins alter column created_at set default now();
alter table only public.user_plans alter column lifetime set default false;
alter table only public.user_plans alter column source set default 'admin'::text;
alter table only public.user_plans alter column updated_at set default now();
alter table only public.user_state alter column away set default '[]'::jsonb;
alter table only public.user_state alter column gift_carry set default 0;
alter table only public.user_state alter column gift_videos set default 0;
alter table only public.user_state alter column guide_done set default '{}'::text[];
alter table only public.user_state alter column hide set default '{}'::text[];
alter table only public.user_state alter column morning set default false;
alter table only public.user_state alter column notify_done set default true;
alter table only public.user_state alter column nudges set default true;
alter table only public.user_state alter column push_off set default '{}'::text[];
alter table only public.user_state alter column rank_public set default true;
alter table only public.user_state alter column share_prices set default true;
alter table only public.week_checks alter column tags set default '{}'::text[];
alter table only public.week_checks alter column updated_at set default now();
alter table only public.week_checks alter column user_id set default auth.uid();
alter table only public.write_quota alter column day set default CURRENT_DATE;
alter table only public.write_quota alter column minute set default date_trunc('minute'::text, now());
alter table only public.write_quota alter column n_chg set default 0;
alter table only public.write_quota alter column n_day set default 0;
alter table only public.write_quota alter column n_min set default 0;

-- ======================================================================
-- 6. Chaves, únicas e CHECK (334)
-- ======================================================================
alter table only private.coin_codes add constraint coin_codes_code_check CHECK ((char_length(code) <= 120));
alter table only private.coin_codes add constraint coin_codes_pkey PRIMARY KEY (id);
alter table only private.enfeites_livres add constraint enfeites_livres_pkey PRIMARY KEY (user_id);
alter table only private.house_rev add constraint house_rev_pkey PRIMARY KEY (household_id, tbl);
alter table only private.rpc_ops add constraint rpc_ops_pkey PRIMARY KEY (op);
alter table only public.admin_log add constraint admin_log_pkey PRIMARY KEY (id);
alter table only public.agenda_feeds add constraint agenda_feeds_pkey PRIMARY KEY (user_id, household_id);
alter table only public.agenda_feeds add constraint agenda_feeds_token_check CHECK ((char_length(token) >= 40));
alter table only public.agenda_feeds add constraint agenda_feeds_token_key UNIQUE (token);
alter table only public.announcement_views add constraint announcement_views_pkey PRIMARY KEY (announcement_id, user_id);
alter table only public.announcements add constraint announcements_audience_check CHECK ((audience = ANY (ARRAY['me'::text, 'all'::text])));
alter table only public.announcements add constraint announcements_below_version_check CHECK ((below_version ~ '^\d+\.\d+(\.\d+)?$'::text));
alter table only public.announcements add constraint announcements_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 240)));
alter table only public.announcements add constraint announcements_pkey PRIMARY KEY (id);
alter table only public.announcements add constraint announcements_platform_check CHECK ((platform = ANY (ARRAY['ios'::text, 'android'::text, 'desktop'::text])));
alter table only public.announcements add constraint announcements_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 60)));
alter table only public.app_admins add constraint app_admins_pkey PRIMARY KEY (user_id);
alter table only public.app_config add constraint app_config_key_check CHECK ((key = ANY (ARRAY['min_version'::text, 'flags'::text])));
alter table only public.app_config add constraint app_config_pkey PRIMARY KEY (key);
alter table only public.bill_payments add constraint bill_payments_amount_check CHECK (((amount >= (0)::numeric) AND (amount < (1000000)::numeric)));
alter table only public.bill_payments add constraint bill_payments_bill_id_month_key UNIQUE (bill_id, month);
alter table only public.bill_payments add constraint bill_payments_month_day1 CHECK ((EXTRACT(day FROM month) = (1)::numeric)) NOT VALID;
alter table only public.bill_payments add constraint bill_payments_pkey PRIMARY KEY (id);
alter table only public.bill_shares add constraint bill_shares_amount_check CHECK (((amount >= (0)::numeric) AND (amount < (1000000)::numeric)));
alter table only public.bill_shares add constraint bill_shares_bill_id_month_user_id_key UNIQUE (bill_id, month, user_id);
alter table only public.bill_shares add constraint bill_shares_month_day1 CHECK ((EXTRACT(day FROM month) = (1)::numeric)) NOT VALID;
alter table only public.bill_shares add constraint bill_shares_pkey PRIMARY KEY (id);
alter table only public.bills add constraint bills_amount_check CHECK (((amount IS NULL) OR ((amount >= (0)::numeric) AND (amount < (1000000)::numeric))));
alter table only public.bills add constraint bills_amount_hist_check CHECK (((amount_hist IS NULL) OR ((jsonb_typeof(amount_hist) = 'array'::text) AND ((jsonb_array_length(amount_hist) >= 1) AND (jsonb_array_length(amount_hist) <= 36)) AND (pg_column_size(amount_hist) < 3000))));
alter table only public.bills add constraint bills_category_check CHECK (((category IS NULL) OR (char_length(category) <= 20)));
alter table only public.bills add constraint bills_currency_check CHECK (((currency IS NULL) OR (currency = ANY (ARRAY['USD'::text, 'EUR'::text]))));
alter table only public.bills add constraint bills_due_day_check CHECK (((due_day >= 1) AND (due_day <= 31)));
alter table only public.bills add constraint bills_installments_check CHECK (((installments IS NULL) OR ((installments >= 2) AND (installments <= 120))));
alter table only public.bills add constraint bills_month_day1 CHECK (((month IS NULL) OR (EXTRACT(day FROM month) = (1)::numeric))) NOT VALID;
alter table only public.bills add constraint bills_pay_code_check CHECK (((pay_code IS NULL) OR (char_length(pay_code) <= 300)));
alter table only public.bills add constraint bills_pkey PRIMARY KEY (id);
alter table only public.bills add constraint bills_plan_group_check CHECK (((plan_group IS NULL) OR (plan_group = ANY (ARRAY['n'::text, 'w'::text, 's'::text]))));
alter table only public.bills add constraint bills_pocket_chk CHECK (((pocket IS NULL) OR (private AND ((char_length(btrim(pocket)) >= 1) AND (char_length(btrim(pocket)) <= 30)))));
alter table only public.bills add constraint bills_remind_also_check CHECK (((remind_also IS NULL) OR (cardinality(remind_also) <= 8)));
alter table only public.bills add constraint bills_split_check CHECK (((split IS NULL) OR ((jsonb_typeof(split) = 'object'::text) AND ((split ->> 'mode'::text) = ANY (ARRAY['eq'::text, 'val'::text, 'pct'::text])) AND (jsonb_typeof((split -> 'parts'::text)) = 'array'::text) AND ((jsonb_array_length((split -> 'parts'::text)) >= 2) AND (jsonb_array_length((split -> 'parts'::text)) <= 6)) AND (pg_column_size(split) < 2000))));
alter table only public.bills add constraint bills_start_month_day1 CHECK (((start_month IS NULL) OR (EXTRACT(day FROM start_month) = (1)::numeric))) NOT VALID;
alter table only public.bills add constraint bills_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 60)));
alter table only public.bills add constraint bills_yearly_recurring CHECK (((NOT yearly) OR (recurring AND (installments IS NULL)))) NOT VALID;
alter table only public.car_items add constraint car_items_every_km_check CHECK (((every_km IS NULL) OR ((every_km >= 100) AND (every_km <= 500000))));
alter table only public.car_items add constraint car_items_every_months_check CHECK (((every_months IS NULL) OR ((every_months >= 1) AND (every_months <= 120))));
alter table only public.car_items add constraint car_items_hist_check CHECK (((jsonb_typeof(hist) = 'array'::text) AND (jsonb_array_length(hist) <= 200)));
alter table only public.car_items add constraint car_items_pkey PRIMARY KEY (id);
alter table only public.car_items add constraint car_items_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 60)));
alter table only public.car_items add constraint car_items_warn_days_check CHECK (((warn_days >= 0) AND (warn_days <= 60)));
alter table only public.cars add constraint cars_budget_check CHECK (((budget IS NULL) OR ((budget > (0)::numeric) AND (budget < (100000)::numeric))));
alter table only public.cars add constraint cars_budget_period_check CHECK ((budget_period = ANY (ARRAY['week'::text, 'fortnight'::text, 'month'::text])));
alter table only public.cars add constraint cars_budget_unit_check CHECK ((budget_unit = ANY (ARRAY['l'::text, 'r'::text])));
alter table only public.cars add constraint cars_kind_check CHECK ((kind = ANY (ARRAY['car'::text, 'moto'::text])));
alter table only public.cars add constraint cars_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 40)));
alter table only public.cars add constraint cars_pkey PRIMARY KEY (id);
alter table only public.client_errors add constraint client_errors_app_version_check CHECK ((char_length(app_version) <= 20));
alter table only public.client_errors add constraint client_errors_message_check CHECK ((char_length(message) <= 500));
alter table only public.client_errors add constraint client_errors_pkey PRIMARY KEY (id);
alter table only public.client_errors add constraint client_errors_source_check CHECK ((char_length(source) <= 300));
alter table only public.client_errors add constraint client_errors_user_agent_check CHECK ((char_length(user_agent) <= 300));
alter table only public.coin_catalog add constraint coin_catalog_coins_check CHECK (((coins >= 1) AND (coins <= 100000)));
alter table only public.coin_catalog add constraint coin_catalog_id_check CHECK ((char_length(id) <= 30));
alter table only public.coin_catalog add constraint coin_catalog_kind_check CHECK ((kind = ANY (ARRAY['cupom'::text, 'enfeite'::text, 'doacao'::text, 'vale'::text])));
alter table only public.coin_catalog add constraint coin_catalog_name_check CHECK ((char_length(name) <= 60));
alter table only public.coin_catalog add constraint coin_catalog_pkey PRIMARY KEY (id);
alter table only public.coin_catalog add constraint coin_catalog_stock_month_check CHECK (((stock_month IS NULL) OR (stock_month >= 0)));
alter table only public.coin_ledger add constraint coin_ledger_amount_check CHECK (((amount <> 0) AND ((amount >= '-100000'::integer) AND (amount <= 1000))));
alter table only public.coin_ledger add constraint coin_ledger_pkey PRIMARY KEY (id);
alter table only public.coin_ledger add constraint coin_ledger_ref_check CHECK ((char_length(ref) <= 60));
alter table only public.coin_ledger add constraint coin_ledger_rule_check CHECK ((rule = ANY (ARRAY['dia'::text, 'semana'::text, 'desafio'::text, 'mes'::text, 'sequencia'::text, 'indicacao'::text, 'troca'::text, 'ajuste'::text])));
alter table only public.coin_ledger add constraint coin_ledger_user_id_rule_ref_key UNIQUE (user_id, rule, ref);
alter table only public.coin_redemptions add constraint coin_redemptions_op_key UNIQUE (op);
alter table only public.coin_redemptions add constraint coin_redemptions_pkey PRIMARY KEY (id);
alter table only public.completions add constraint completions_held_ok CHECK (((held IS NULL) OR (((held >= 1) AND (held <= 100)) AND (points = 0))));
alter table only public.completions add constraint completions_minutes_check CHECK (((minutes IS NULL) OR ((minutes >= 1) AND (minutes <= 1440))));
alter table only public.completions add constraint completions_pkey PRIMARY KEY (id);
alter table only public.duo_missions add constraint duo_missions_check CHECK ((((kind = 'each'::text) AND ((target >= 1) AND (target <= 30))) OR ((kind = 'sum'::text) AND ((target >= 10) AND (target <= 1000)))));
alter table only public.duo_missions add constraint duo_missions_check1 CHECK ((partner <> created_by));
alter table only public.duo_missions add constraint duo_missions_kind_check CHECK ((kind = ANY (ARRAY['each'::text, 'sum'::text])));
alter table only public.duo_missions add constraint duo_missions_pkey PRIMARY KEY (id);
alter table only public.duo_missions add constraint duo_missions_status_check CHECK ((status = ANY (ARRAY['open'::text, 'active'::text, 'done'::text, 'no'::text, 'cancel'::text])));
alter table only public.duo_missions add constraint duo_missions_ws_check CHECK ((EXTRACT(isodow FROM ws) = (1)::numeric));
alter table only public.events add constraint events_alert_check CHECK (((alert IS NULL) OR (alert = ANY (ARRAY[0, 60, 1440]))));
alter table only public.events add constraint events_end_after CHECK (((end_day IS NULL) OR (end_day >= on_day)));
alter table only public.events add constraint events_end_short CHECK (((end_day IS NULL) OR (end_day <= (on_day + 366))));
alter table only public.events add constraint events_kind_check CHECK (((kind IS NULL) OR (kind = ANY (ARRAY['aniversario'::text, 'consulta'::text, 'escola'::text, 'viagem'::text, 'visita'::text]))));
alter table only public.events add constraint events_people_check CHECK ((cardinality(people) <= 12));
alter table only public.events add constraint events_pkey PRIMARY KEY (id);
alter table only public.events add constraint events_place_check CHECK (((place IS NULL) OR ((char_length(place) >= 1) AND (char_length(place) <= 120))));
alter table only public.events add constraint events_title_check CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 120)));
alter table only public.expenses add constraint expenses_amount_check CHECK (((amount > (0)::numeric) AND (amount < (10000000)::numeric)));
alter table only public.expenses add constraint expenses_category_check CHECK (((category IS NULL) OR ((char_length(category) >= 1) AND (char_length(category) <= 40))));
alter table only public.expenses add constraint expenses_pkey PRIMARY KEY (id);
alter table only public.expenses add constraint expenses_pocket_chk CHECK (((pocket IS NULL) OR (private AND ((char_length(btrim(pocket)) >= 1) AND (char_length(btrim(pocket)) <= 30)))));
alter table only public.expenses add constraint expenses_settle_ok CHECK (((settle_to IS NULL) OR ((NOT private) AND (NOT split) AND (bill_id IS NULL) AND (settle_to <> user_id))));
alter table only public.expenses add constraint expenses_split_casa CHECK ((NOT (split AND private)));
alter table only public.expenses add constraint expenses_split_parts_ok CHECK (((split_parts IS NULL) OR ((jsonb_typeof((split_parts -> 'p'::text)) = 'array'::text) AND ((jsonb_array_length((split_parts -> 'p'::text)) >= 2) AND (jsonb_array_length((split_parts -> 'p'::text)) <= 20)) AND ((split_parts ->> 'm'::text) = ANY (ARRAY['eq'::text, 'val'::text])) AND (pg_column_size(split_parts) < 4000))));
alter table only public.expenses add constraint expenses_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 40)));
alter table only public.feedback add constraint feedback_app_version_check CHECK ((char_length(app_version) <= 20));
alter table only public.feedback add constraint feedback_kind_check CHECK ((kind = ANY (ARRAY['sugestao'::text, 'problema'::text, 'elogio'::text, 'equipe'::text])));
alter table only public.feedback add constraint feedback_message_check CHECK (((char_length(message) >= 1) AND (char_length(message) <= 2000)));
alter table only public.feedback add constraint feedback_pkey PRIMARY KEY (id);
alter table only public.feedback add constraint feedback_reply_check CHECK (((char_length(reply) >= 1) AND (char_length(reply) <= 1000)));
alter table only public.feedback add constraint feedback_user_agent_check CHECK ((char_length(user_agent) <= 300));
alter table only public.fuel_logs add constraint fuel_logs_amount_check CHECK (((amount > (0)::numeric) AND (amount < (100000)::numeric)));
alter table only public.fuel_logs add constraint fuel_logs_fuel_check CHECK ((fuel = ANY (ARRAY['g'::text, 'e'::text, 'd'::text, 'k'::text])));
alter table only public.fuel_logs add constraint fuel_logs_km_check CHECK (((km IS NULL) OR ((km >= 0) AND (km < 10000000))));
alter table only public.fuel_logs add constraint fuel_logs_pkey PRIMARY KEY (id);
alter table only public.fuel_logs add constraint fuel_logs_price_check CHECK (((price > (0)::numeric) AND (price < (1000)::numeric)));
alter table only public.goal_entries add constraint goal_entries_amount_check CHECK (((amount > ('-100000000'::integer)::numeric) AND (amount < (100000000)::numeric)));
alter table only public.goal_entries add constraint goal_entries_info_check CHECK (((info IS NULL) OR ((jsonb_typeof(info) = 'object'::text) AND (pg_column_size(info) <= 1024))));
alter table only public.goal_entries add constraint goal_entries_note_check CHECK (((note IS NULL) OR (char_length(note) <= 60)));
alter table only public.goal_entries add constraint goal_entries_pkey PRIMARY KEY (id);
alter table only public.goals add constraint goals_cfg_check CHECK (((cfg IS NULL) OR ((jsonb_typeof(cfg) = 'object'::text) AND (pg_column_size(cfg) <=
CASE
    WHEN (kind = 'rotina'::text) THEN 16000
    ELSE 2000
END))));
alter table only public.goals add constraint goals_contrib_check CHECK ((contrib = ANY (ARRAY['me'::text, 'all'::text, 'some'::text])));
alter table only public.goals add constraint goals_contributors_check CHECK ((cardinality(contributors) <= 6));
alter table only public.goals add constraint goals_cycle_private CHECK (((kind <> 'cycle'::text) OR (private AND (contrib = 'me'::text))));
alter table only public.goals add constraint goals_emoji_check CHECK (((emoji IS NULL) OR (char_length(emoji) <= 16)));
alter table only public.goals add constraint goals_kind_check CHECK ((kind = ANY (ARRAY['save'::text, 'debt'::text, 'habit'::text, 'tasks'::text, 'count'::text, 'number'::text, 'steps'::text, 'sleep'::text, 'water'::text, 'mood'::text, 'run'::text, 'gym'::text, 'study'::text, 'calm'::text, 'fight'::text, 'read'::text, 'cycle'::text, 'diet'::text, 'quit'::text, 'fast'::text, 'meta'::text, 'rotina'::text])));
alter table only public.goals add constraint goals_period_check CHECK (((period IS NULL) OR (period = ANY (ARRAY['day'::text, 'week'::text, 'month'::text]))));
alter table only public.goals add constraint goals_pkey PRIMARY KEY (id);
alter table only public.goals add constraint goals_rotina_private CHECK (((kind <> 'rotina'::text) OR (private AND (contrib = 'me'::text))));
alter table only public.goals add constraint goals_sleep_check CHECK (((sleep IS NULL) OR ((jsonb_typeof(sleep) = 'object'::text) AND (pg_column_size(sleep) <= 500))));
alter table only public.goals add constraint goals_start_value_check CHECK (((start_value IS NULL) OR ((start_value > ('-10000000'::integer)::numeric) AND (start_value < (100000000)::numeric))));
alter table only public.goals add constraint goals_status_check CHECK ((status = ANY (ARRAY['active'::text, 'paused'::text, 'done'::text])));
alter table only public.goals add constraint goals_steps_check CHECK (((steps IS NULL) OR ((jsonb_typeof(steps) = 'array'::text) AND (pg_column_size(steps) <= 4000))));
alter table only public.goals add constraint goals_target_check CHECK (((target IS NULL) OR ((target > ('-10000000'::integer)::numeric) AND (target < (100000000)::numeric))));
alter table only public.goals add constraint goals_task_title_check CHECK (((task_title IS NULL) OR (char_length(task_title) <= 80)));
alter table only public.goals add constraint goals_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 60)));
alter table only public.goals add constraint goals_unit_check CHECK (((unit IS NULL) OR (char_length(unit) <= 20)));
alter table only public.house_contribs add constraint house_contribs_amount_check CHECK (((amount > (0)::numeric) AND (amount < (10000000)::numeric)));
alter table only public.house_contribs add constraint house_contribs_pkey PRIMARY KEY (household_id, user_id);
alter table only public.house_posts add constraint house_posts_body_check CHECK (((char_length(btrim(body)) >= 1) AND (char_length(btrim(body)) <= 500)));
alter table only public.house_posts add constraint house_posts_pkey PRIMARY KEY (id);
alter table only public.house_rewards add constraint house_rewards_cost_check CHECK (((cost >= 10) AND (cost <= 5000)));
alter table only public.house_rewards add constraint house_rewards_pkey PRIMARY KEY (id);
alter table only public.house_rewards add constraint house_rewards_title_check CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 60)));
alter table only public.house_seasons add constraint house_seasons_pkey PRIMARY KEY (household_id, month);
alter table only public.house_trophies add constraint house_trophies_pkey PRIMARY KEY (household_id, ws);
alter table only public.house_unlocks add constraint house_unlocks_pkey PRIMARY KEY (household_id, item);
alter table only public.house_video_days add constraint house_video_days_pkey PRIMARY KEY (household_id, user_id, on_day);
alter table only public.house_video_rounds add constraint house_video_rounds_pkey PRIMARY KEY (household_id);
alter table only public.house_votes add constraint house_votes_change_check CHECK (((change IS NULL) OR ((jsonb_typeof(change) = 'object'::text) AND (pg_column_size(change) <= 1000))));
alter table only public.house_votes add constraint house_votes_kind_check CHECK ((kind = ANY (ARRAY['task'::text, 'goal'::text])));
alter table only public.house_votes add constraint house_votes_pkey PRIMARY KEY (id);
alter table only public.house_votes add constraint house_votes_status_check CHECK ((status = ANY (ARRAY['open'::text, 'ok'::text, 'no'::text, 'cancel'::text])));
alter table only public.house_weeks add constraint house_weeks_goal_check CHECK (((goal >= 10) AND (goal <= 5000)));
alter table only public.house_weeks add constraint house_weeks_pkey PRIMARY KEY (household_id, ws);
alter table only public.households add constraint households_aisle_orders_check CHECK (((aisle_orders IS NULL) OR ((jsonb_typeof(aisle_orders) = 'object'::text) AND (length((aisle_orders)::text) <= 4000))));
alter table only public.households add constraint households_avatar_check CHECK ((char_length(avatar) <= 16));
alter table only public.households add constraint households_fx_check CHECK (((fx IS NULL) OR ((jsonb_typeof(fx) = 'object'::text) AND (pg_column_size(fx) < 400))));
alter table only public.households add constraint households_goal_mode_check CHECK ((goal_mode = ANY (ARRAY['auto'::text, 'fixed'::text])));
alter table only public.households add constraint households_harmony_check CHECK (((harmony >= 0) AND (harmony <= 9)));
alter table only public.households add constraint households_invite_code_key UNIQUE (invite_code);
alter table only public.households add constraint households_league_check CHECK (((league >= 0) AND (league <= 4)));
alter table only public.households add constraint households_market_budget_check CHECK (((market_budget IS NULL) OR ((market_budget > (0)::numeric) AND (market_budget < (1000000)::numeric))));
alter table only public.households add constraint households_market_budget_extra_check CHECK (((market_budget_extra IS NULL) OR ((market_budget_extra > (0)::numeric) AND (market_budget_extra < (1000000)::numeric))));
alter table only public.households add constraint households_market_budget_period_check CHECK ((market_budget_period = ANY (ARRAY['trip'::text, 'week'::text, 'fortnight'::text, 'month'::text])));
alter table only public.households add constraint households_market_repeat_check CHECK (((market_repeat IS NULL) OR (market_repeat = ANY (ARRAY['weekly'::text, 'monthly'::text]))));
alter table only public.households add constraint households_market_repeat_val_check CHECK (((market_repeat_val IS NULL) OR ((market_repeat_val >= 0) AND (market_repeat_val <= 31))));
alter table only public.households add constraint households_market_store_check CHECK (((market_store IS NULL) OR ((char_length(market_store) >= 1) AND (char_length(market_store) <= 40))));
alter table only public.households add constraint households_money_plan_check CHECK (((money_plan IS NULL) OR ((jsonb_typeof(money_plan) = 'object'::text) AND (length((money_plan)::text) <= 4000))));
alter table only public.households add constraint households_name_len CHECK (((char_length(name) >= 1) AND (char_length(name) <= 30)));
alter table only public.households add constraint households_pkey PRIMARY KEY (id);
alter table only public.households add constraint households_plan_check CHECK ((plan = ANY (ARRAY['free'::text, 'plus'::text])));
alter table only public.households add constraint households_prize_mode_ok CHECK ((prize_mode = ANY (ARRAY['goal'::text, 'winner'::text])));
alter table only public.households add constraint households_rooms_ok CHECK (house_rooms_ok(rooms));
alter table only public.households add constraint households_rules_check CHECK (((rules IS NULL) OR (char_length(rules) <= 3000)));
alter table only public.households add constraint households_tz_check CHECK (((tz IS NULL) OR (tz ~ '^[A-Za-z]+(/[A-Za-z0-9_+-]+){0,2}$'::text)));
alter table only public.households add constraint households_week_goal_range CHECK (((week_goal >= 10) AND (week_goal <= 5000)));
alter table only public.households add constraint households_week_prize_len CHECK (((week_prize IS NULL) OR (char_length(week_prize) <= 60)));
alter table only public.income_extras add constraint income_extras_amount_check CHECK (((amount > (0)::numeric) AND (amount < (10000000)::numeric)));
alter table only public.income_extras add constraint income_extras_currency_check CHECK (((currency IS NULL) OR (currency = ANY (ARRAY['USD'::text, 'EUR'::text]))));
alter table only public.income_extras add constraint income_extras_pkey PRIMARY KEY (id);
alter table only public.income_extras add constraint income_extras_pocket_chk CHECK (((pocket IS NULL) OR (private AND ((char_length(btrim(pocket)) >= 1) AND (char_length(btrim(pocket)) <= 30)))));
alter table only public.income_extras add constraint income_extras_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 40)));
alter table only public.incomes add constraint incomes_amount_check CHECK (((amount >= (0)::numeric) AND (amount < (10000000)::numeric)));
alter table only public.incomes add constraint incomes_currency_check CHECK (((currency IS NULL) OR (currency = ANY (ARRAY['USD'::text, 'EUR'::text]))));
alter table only public.incomes add constraint incomes_months_obj CHECK ((jsonb_typeof(months) = 'object'::text));
alter table only public.incomes add constraint incomes_pkey PRIMARY KEY (household_id, user_id);
alter table only public.join_attempts add constraint join_attempts_pkey PRIMARY KEY (id);
alter table only public.league_groups add constraint league_groups_pkey PRIMARY KEY (ws, household_id);
alter table only public.members add constraint members_avatar_len CHECK (((char_length(avatar) >= 1) AND (char_length(avatar) <= 16)));
alter table only public.members add constraint members_border_check CHECK (((border IS NULL) OR ((border >= 1) AND (border <= 10)) OR ((border = 11) AND (steps_stage >= 2)) OR ((border = 12) AND (steps_stage >= 4)) OR ((border >= 13) AND (border <= 16)) OR ((border >= 101) AND (border <= 147))));
alter table only public.members add constraint members_display_name_len CHECK (((char_length(display_name) >= 1) AND (char_length(display_name) <= 20)));
alter table only public.members add constraint members_pix_len CHECK (((pix IS NULL) OR ((char_length(pix) >= 1) AND (char_length(pix) <= 140))));
alter table only public.members add constraint members_pkey PRIMARY KEY (user_id, household_id);
alter table only public.members add constraint members_push_off_check CHECK ((push_off <@ ARRAY['tarefas'::text, 'compras'::text, 'contas'::text, 'metas'::text, 'lembretes'::text]));
alter table only public.members add constraint members_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'dependent'::text])));
alter table only public.members add constraint members_steps_stage_check CHECK (((steps_stage >= 0) AND (steps_stage <= 4)));
alter table only public.members add constraint members_title_check CHECK (((title IS NULL) OR (char_length(title) <= 40)));
alter table only public.movie_people add constraint movie_people_pkey PRIMARY KEY (movie_id, user_id);
alter table only public.movie_people add constraint movie_people_rating_check CHECK (((rating IS NULL) OR ((rating >= 1) AND (rating <= 5))));
alter table only public.movies add constraint movies_genres_check CHECK ((cardinality(genres) <= 6));
alter table only public.movies add constraint movies_kind_check CHECK (((kind IS NULL) OR (kind = ANY (ARRAY['filme'::text, 'serie'::text, 'novela'::text, 'anime'::text, 'desenho'::text, 'teatro'::text, 'show'::text, 'outro'::text]))));
alter table only public.movies add constraint movies_overview_check CHECK (((overview IS NULL) OR (char_length(overview) <= 700)));
alter table only public.movies add constraint movies_pkey PRIMARY KEY (id);
alter table only public.movies add constraint movies_poster_check CHECK (((poster IS NULL) OR (poster ~ '^/[A-Za-z0-9_.-]{1,80}$'::text)));
alter table only public.movies add constraint movies_runtime_check CHECK (((runtime IS NULL) OR ((runtime >= 1) AND (runtime <= 900))));
alter table only public.movies add constraint movies_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 120)));
alter table only public.movies add constraint movies_tmdb_id_check CHECK (((tmdb_id IS NULL) OR (tmdb_id > 0)));
alter table only public.movies add constraint movies_watched_by_check CHECK ((cardinality(watched_by) <= 12));
alter table only public.movies add constraint movies_year_check CHECK (((year IS NULL) OR ((year >= 1870) AND (year <= 2100))));
alter table only public.nfce_falhas add constraint nfce_falhas_pkey PRIMARY KEY (id);
alter table only public.notes add constraint notes_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 4000)));
alter table only public.notes add constraint notes_due_warned CHECK (((due_warned IS NULL) OR (due_warned = ANY (ARRAY[30, 7]))));
alter table only public.notes add constraint notes_folder_check CHECK (((folder IS NULL) OR ((char_length(folder) >= 1) AND (char_length(folder) <= 24))));
alter table only public.notes add constraint notes_items_check CHECK (((items IS NULL) OR ((jsonb_typeof(items) = 'array'::text) AND (jsonb_array_length(items) <= 50))));
alter table only public.notes add constraint notes_pkey PRIMARY KEY (id);
alter table only public.person_groups add constraint person_groups_pkey PRIMARY KEY (ws, user_id);
alter table only public.person_leagues add constraint person_leagues_pkey PRIMARY KEY (user_id);
alter table only public.person_trophies add constraint person_trophies_pkey PRIMARY KEY (user_id, ws);
alter table only public.pockets add constraint pockets_currency_chk CHECK (((currency IS NULL) OR (currency = ANY (ARRAY['USD'::text, 'EUR'::text]))));
alter table only public.pockets add constraint pockets_income_chk CHECK (((income IS NULL) OR ((income >= (0)::numeric) AND (income < (100000000)::numeric))));
alter table only public.pockets add constraint pockets_name_chk CHECK ((((char_length(btrim(name)) >= 1) AND (char_length(btrim(name)) <= 30)) AND (lower(btrim(name)) <> ALL (ARRAY['casa'::text, 'pessoal'::text, 'tudo'::text]))));
alter table only public.pockets add constraint pockets_pkey PRIMARY KEY (id);
alter table only public.pockets add constraint pockets_plan_chk CHECK (((plan IS NULL) OR ((jsonb_typeof(plan) = 'object'::text) AND (pg_column_size(plan) < 8000))));
alter table only public.pockets add constraint pockets_uniq UNIQUE (household_id, user_id, name);
alter table only public.precos_nota add constraint precos_nota_cidade_check CHECK (((cidade IS NULL) OR ((char_length(cidade) >= 2) AND (char_length(cidade) <= 60))));
alter table only public.precos_nota add constraint precos_nota_cnpj_check CHECK ((cnpj ~ '^\d{14}$'::text));
alter table only public.precos_nota add constraint precos_nota_code_check CHECK (((code IS NULL) OR ((char_length(code) >= 1) AND (char_length(code) <= 20))));
alter table only public.precos_nota add constraint precos_nota_ean_check CHECK (((ean IS NULL) OR (ean ~ '^\d{8,14}$'::text)));
alter table only public.precos_nota add constraint precos_nota_item_check CHECK (((item >= 0) AND (item <= 299)));
alter table only public.precos_nota add constraint precos_nota_mercado_check CHECK (((mercado IS NULL) OR (char_length(mercado) <= 40)));
alter table only public.precos_nota add constraint precos_nota_nome_check CHECK (((char_length(nome) >= 1) AND (char_length(nome) <= 80)));
alter table only public.precos_nota add constraint precos_nota_pkey PRIMARY KEY (nota_hash, item);
alter table only public.precos_nota add constraint precos_nota_preco_check CHECK (((preco > (0)::numeric) AND (preco < (100000)::numeric)));
alter table only public.precos_nota add constraint precos_nota_semana_check CHECK ((EXTRACT(isodow FROM semana) = (1)::numeric));
alter table only public.precos_nota add constraint precos_nota_uf_check CHECK ((uf ~ '^[A-Z]{2}$'::text));
alter table only public.precos_nota add constraint precos_nota_unidade_check CHECK (((char_length(unidade) >= 1) AND (char_length(unidade) <= 6)));
alter table only public.purchase_items add constraint purchase_items_brand_check CHECK (((brand IS NULL) OR (char_length(brand) <= 40)));
alter table only public.purchase_items add constraint purchase_items_code_len CHECK (((code IS NULL) OR ((char_length(code) >= 1) AND (char_length(code) <= 20))));
alter table only public.purchase_items add constraint purchase_items_ean_fmt CHECK (((ean IS NULL) OR (ean ~ '^\d{8,14}$'::text)));
alter table only public.purchase_items add constraint purchase_items_pkey PRIMARY KEY (id);
alter table only public.purchase_items add constraint purchase_items_price_check CHECK (((price IS NULL) OR ((price >= (0)::numeric) AND (price < (100000)::numeric))));
alter table only public.purchase_items add constraint purchase_items_quantity_len CHECK (((quantity IS NULL) OR (char_length(quantity) <= 20))) NOT VALID;
alter table only public.purchase_items add constraint purchase_items_title_len CHECK ((char_length(title) <= 80)) NOT VALID;
alter table only public.purchases add constraint purchases_budget_check CHECK (((budget IS NULL) OR ((budget > (0)::numeric) AND (budget < (1000000)::numeric))));
alter table only public.purchases add constraint purchases_cnpj_fmt CHECK (((cnpj IS NULL) OR (cnpj ~ '^\d{14}$'::text)));
alter table only public.purchases add constraint purchases_discount_check CHECK (((discount >= (0)::numeric) AND (discount < (100000)::numeric)));
alter table only public.purchases add constraint purchases_pkey PRIMARY KEY (id);
alter table only public.purchases add constraint purchases_pocket_chk CHECK (((pocket IS NULL) OR (private AND ((char_length(btrim(pocket)) >= 1) AND (char_length(btrim(pocket)) <= 30)))));
alter table only public.purchases add constraint purchases_store_check CHECK (((store IS NULL) OR (char_length(store) <= 40)));
alter table only public.push_log add constraint push_log_pkey PRIMARY KEY (user_id, kind, day);
alter table only public.push_queue add constraint push_queue_pkey PRIMARY KEY (id);
alter table only public.push_subscriptions add constraint push_subscriptions_kind CHECK ((kind = ANY (ARRAY['web'::text, 'expo'::text])));
alter table only public.push_subscriptions add constraint push_subscriptions_pkey PRIMARY KEY (endpoint);
alter table only public.reward_claims add constraint reward_claims_cost_check CHECK (((cost >= 10) AND (cost <= 5000)));
alter table only public.reward_claims add constraint reward_claims_pkey PRIMARY KEY (id);
alter table only public.reward_claims add constraint reward_claims_status_check CHECK ((status = ANY (ARRAY['wait'::text, 'ok'::text, 'no'::text])));
alter table only public.reward_claims add constraint reward_claims_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 60)));
alter table only public.settlements add constraint settlements_amount_check CHECK (((amount > (0)::numeric) AND (amount < (10000000)::numeric)));
alter table only public.settlements add constraint settlements_pkey PRIMARY KEY (id);
alter table only public.settlements add constraint settlements_two CHECK ((other_id <> user_id));
alter table only public.shop_aisles add constraint shop_aisles_aisle_check CHECK ((aisle = ANY (ARRAY['horti'::text, 'padaria'::text, 'carnes'::text, 'frios'::text, 'mercearia'::text, 'bebidas'::text, 'congelados'::text, 'limpeza'::text, 'higiene'::text, 'pet'::text, 'outros'::text])));
alter table only public.shop_aisles add constraint shop_aisles_aisle_len CHECK (((aisle IS NULL) OR (char_length(aisle) <= 40))) NOT VALID;
alter table only public.shop_aisles add constraint shop_aisles_key_check CHECK (((char_length(key) >= 1) AND (char_length(key) <= 80)));
alter table only public.shop_aisles add constraint shop_aisles_pkey PRIMARY KEY (household_id, key);
alter table only public.shop_eans add constraint shop_eans_ean_check CHECK ((ean ~ '^\d{8,14}$'::text));
alter table only public.shop_eans add constraint shop_eans_pkey PRIMARY KEY (household_id, ean);
alter table only public.shop_eans add constraint shop_eans_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 80)));
alter table only public.shop_others add constraint shop_others_link_check CHECK (((link IS NULL) OR (char_length(link) <= 300)));
alter table only public.shop_others add constraint shop_others_list_check CHECK (((char_length(list) >= 1) AND (char_length(list) <= 24)));
alter table only public.shop_others add constraint shop_others_pkey PRIMARY KEY (id);
alter table only public.shop_others add constraint shop_others_price_check CHECK (((price IS NULL) OR ((price >= (0)::numeric) AND (price < (10000000)::numeric))));
alter table only public.shop_others add constraint shop_others_repeat_days_check CHECK (((repeat_days IS NULL) OR ((repeat_days >= 1) AND (repeat_days <= 365))));
alter table only public.shop_others add constraint shop_others_room_check CHECK (((room IS NULL) OR ((char_length(room) >= 1) AND (char_length(room) <= 40))));
alter table only public.shop_others add constraint shop_others_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 80)));
alter table only public.shopping_items add constraint shopping_items_brand_check CHECK (((brand IS NULL) OR (char_length(brand) <= 40)));
alter table only public.shopping_items add constraint shopping_items_pkey PRIMARY KEY (id);
alter table only public.shopping_items add constraint shopping_items_price_range CHECK (((price IS NULL) OR ((price >= (0)::numeric) AND (price < (100000)::numeric))));
alter table only public.shopping_items add constraint shopping_items_quantity_check CHECK (((quantity IS NULL) OR (char_length(quantity) <= 20)));
alter table only public.shopping_items add constraint shopping_items_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 80)));
alter table only public.shopping_templates add constraint shopping_templates_household_id_title_key UNIQUE (household_id, title);
alter table only public.shopping_templates add constraint shopping_templates_pkey PRIMARY KEY (id);
alter table only public.shopping_templates add constraint shopping_templates_quantity_check CHECK (((quantity IS NULL) OR (char_length(quantity) <= 20)));
alter table only public.shopping_templates add constraint shopping_templates_repeat_days_check CHECK (((repeat_days IS NULL) OR ((repeat_days >= 0) AND (repeat_days <= 365))));
alter table only public.shopping_templates add constraint shopping_templates_stock_check CHECK (((stock IS NULL) OR ((stock >= 0) AND (stock <= 2))));
alter table only public.shopping_templates add constraint shopping_templates_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 80)));
alter table only public.store_events add constraint store_events_pkey PRIMARY KEY (id);
alter table only public.store_prices add constraint store_prices_pkey PRIMARY KEY (household_id, pkey, skey);
alter table only public.store_prices add constraint store_prices_pkey_check CHECK (((char_length(pkey) >= 1) AND (char_length(pkey) <= 80)));
alter table only public.store_prices add constraint store_prices_price_check CHECK (((price > (0)::numeric) AND (price < (100000)::numeric)));
alter table only public.store_prices add constraint store_prices_quantity_check CHECK (((quantity IS NULL) OR ((char_length(quantity) >= 1) AND (char_length(quantity) <= 20))));
alter table only public.store_prices add constraint store_prices_skey_check CHECK (((char_length(skey) >= 1) AND (char_length(skey) <= 40)));
alter table only public.store_prices add constraint store_prices_store_check CHECK (((char_length(store) >= 1) AND (char_length(store) <= 40)));
alter table only public.store_prices add constraint store_prices_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 80)));
alter table only public.support_codes add constraint support_codes_pkey PRIMARY KEY (code);
alter table only public.task_votes add constraint task_votes_pkey PRIMARY KEY (household_id, tkey, user_id);
alter table only public.task_votes add constraint task_votes_points_check CHECK ((points = ANY (ARRAY[5, 10, 20])));
alter table only public.task_votes add constraint task_votes_tkey_len CHECK ((char_length(tkey) <= 80)) NOT VALID;
alter table only public.tasks add constraint tasks_opts_ok CHECK (task_opts_ok(opts));
alter table only public.tasks add constraint tasks_opts_repeat CHECK (((opts IS NULL) OR (((NOT ((opts ? 'w'::text) OR (opts ? 'm'::text) OR (opts ? 'r'::text) OR (opts ? 'fix'::text) OR (opts ? 'ad'::text))) OR (recurrence_days IS NOT NULL)) AND ((NOT (opts ? 'r'::text)) OR (NOT private)))));
alter table only public.tasks add constraint tasks_pkey PRIMARY KEY (id);
alter table only public.tasks add constraint tasks_points_check CHECK (((points >= 1) AND (points <= 100)));
alter table only public.tasks add constraint tasks_private_unassigned CHECK (((NOT private) OR (assigned_to IS NULL)));
alter table only public.tasks add constraint tasks_recurrence_days_check CHECK (((recurrence_days IS NULL) OR ((recurrence_days >= 1) AND (recurrence_days <= 90))));
alter table only public.tasks add constraint tasks_status_check CHECK ((status = ANY (ARRAY['open'::text, 'done'::text])));
alter table only public.tasks add constraint tasks_subtasks_ok CHECK (((subtasks IS NULL) OR ((jsonb_typeof(subtasks) = 'array'::text) AND (jsonb_array_length(subtasks) <= 30) AND (length((subtasks)::text) <= 6000))));
alter table only public.tasks add constraint tasks_timer_secs_check CHECK ((timer_secs >= 0));
alter table only public.tasks add constraint tasks_title_len CHECK ((char_length(title) <= 80)) NOT VALID;
alter table only public.templates add constraint templates_household_id_title_key UNIQUE (household_id, title);
alter table only public.templates add constraint templates_pkey PRIMARY KEY (id);
alter table only public.templates add constraint templates_points_check CHECK (((points >= 1) AND (points <= 100)));
alter table only public.templates add constraint templates_recurrence_days_check CHECK (((recurrence_days IS NULL) OR ((recurrence_days >= 1) AND (recurrence_days <= 90))));
alter table only public.templates add constraint templates_title_len CHECK ((char_length(title) <= 80)) NOT VALID;
alter table only public.timed_alerts add constraint timed_alerts_alerts_check CHECK (((jsonb_typeof(alerts) = 'array'::text) AND ((jsonb_array_length(alerts) >= 1) AND (jsonb_array_length(alerts) <= 24)) AND (pg_column_size(alerts) <= 3000)));
alter table only public.timed_alerts add constraint timed_alerts_pkey PRIMARY KEY (user_id);
alter table only public.usage_daily add constraint usage_daily_pkey PRIMARY KEY (day, name, k);
alter table only public.usage_events add constraint usage_events_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 40)));
alter table only public.usage_events add constraint usage_events_pkey PRIMARY KEY (id);
alter table only public.usage_events add constraint usage_events_props_check CHECK (((props IS NULL) OR (pg_column_size(props) < 1000)));
alter table only public.usage_events add constraint usage_events_props_size CHECK (((props IS NULL) OR (pg_column_size(props) <= 1000))) NOT VALID;
alter table only public.user_gifts add constraint user_gifts_border_check CHECK (((border >= 101) AND (border <= 147)));
alter table only public.user_gifts add constraint user_gifts_pkey PRIMARY KEY (user_id, border);
alter table only public.user_origins add constraint user_origins_pkey PRIMARY KEY (user_id);
alter table only public.user_plans add constraint user_plans_note_check CHECK ((char_length(note) <= 200));
alter table only public.user_plans add constraint user_plans_pkey PRIMARY KEY (user_id);
alter table only public.user_plans add constraint user_plans_source_check CHECK ((source = ANY (ARRAY['admin'::text, 'play'::text, 'apple'::text, 'web'::text])));
alter table only public.user_plans add constraint user_plans_tier_check CHECK ((tier = ANY (ARRAY['plus'::text, 'max'::text])));
alter table only public.user_state add constraint user_state_away_check CHECK (((jsonb_typeof(away) = 'array'::text) AND (pg_column_size(away) <= 2000)));
alter table only public.user_state add constraint user_state_guide_done_len CHECK ((cardinality(guide_done) <= 100));
alter table only public.user_state add constraint user_state_hide_check CHECK ((hide <@ ARRAY['bills'::text, 'goals'::text, 'game'::text]));
alter table only public.user_state add constraint user_state_orders_ok CHECK (((orders IS NULL) OR ((jsonb_typeof(orders) = 'object'::text) AND (length((orders)::text) <= 12000))));
alter table only public.user_state add constraint user_state_pkey PRIMARY KEY (user_id);
alter table only public.user_state add constraint user_state_push_cap_check CHECK (((push_cap IS NULL) OR (push_cap = ANY (ARRAY[2, 4, 6]))));
alter table only public.user_state add constraint user_state_quiet_from_check CHECK (((quiet_from IS NULL) OR ((quiet_from >= 18) AND (quiet_from <= 22))));
alter table only public.user_state add constraint user_state_quiet_to_check CHECK (((quiet_to IS NULL) OR ((quiet_to >= 7) AND (quiet_to <= 10))));
alter table only public.user_state add constraint user_state_rank_name_len CHECK (((rank_name IS NULL) OR ((char_length(rank_name) >= 1) AND (char_length(rank_name) <= 20))));
alter table only public.week_checks add constraint week_checks_pkey PRIMARY KEY (user_id, week);
alter table only public.week_checks add constraint week_checks_rating_check CHECK (((rating >= 1) AND (rating <= 3)));
alter table only public.week_checks add constraint week_checks_tags_check CHECK (((cardinality(tags) <= 6) AND (char_length(array_to_string(tags, ','::text)) <= 120)));
alter table only public.week_checks add constraint week_checks_week_check CHECK ((EXTRACT(isodow FROM week) = (1)::numeric));
alter table only public.write_quota add constraint write_quota_pkey PRIMARY KEY (user_id);

-- ======================================================================
-- 7. Chaves estrangeiras (143)
-- ======================================================================
alter table only private.coin_codes add constraint coin_codes_item_id_fkey FOREIGN KEY (item_id) REFERENCES coin_catalog(id);
alter table only private.coin_codes add constraint coin_codes_redeemed_by_fkey FOREIGN KEY (redeemed_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only private.enfeites_livres add constraint enfeites_livres_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only private.rpc_ops add constraint rpc_ops_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.admin_log add constraint admin_log_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.agenda_feeds add constraint agenda_feeds_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.agenda_feeds add constraint agenda_feeds_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.announcement_views add constraint announcement_views_announcement_id_fkey FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE;
alter table only public.announcement_views add constraint announcement_views_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.announcements add constraint announcements_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.app_admins add constraint app_admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.bill_payments add constraint bill_payments_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE;
alter table only public.bill_payments add constraint bill_payments_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.bill_payments add constraint bill_payments_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.bill_payments add constraint bill_payments_paid_by_fkey FOREIGN KEY (paid_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.bill_shares add constraint bill_shares_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE;
alter table only public.bill_shares add constraint bill_shares_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.bill_shares add constraint bill_shares_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.bill_shares add constraint bill_shares_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.bills add constraint bills_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.bills add constraint bills_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.bills add constraint bills_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.car_items add constraint car_items_car_id_fkey FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE;
alter table only public.car_items add constraint car_items_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.car_items add constraint car_items_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.cars add constraint cars_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.cars add constraint cars_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.client_errors add constraint client_errors_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.coin_ledger add constraint coin_ledger_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.coin_redemptions add constraint coin_redemptions_item_id_fkey FOREIGN KEY (item_id) REFERENCES coin_catalog(id);
alter table only public.coin_redemptions add constraint coin_redemptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.completions add constraint completions_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.completions add constraint completions_logged_by_fkey FOREIGN KEY (logged_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.completions add constraint completions_task_id_fkey FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL;
alter table only public.completions add constraint completions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.duo_missions add constraint duo_missions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.duo_missions add constraint duo_missions_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.duo_missions add constraint duo_missions_partner_fkey FOREIGN KEY (partner) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.events add constraint events_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.events add constraint events_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.expenses add constraint expenses_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE SET NULL;
alter table only public.expenses add constraint expenses_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.expenses add constraint expenses_settle_to_fkey FOREIGN KEY (settle_to) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.expenses add constraint expenses_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.feedback add constraint feedback_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE SET NULL;
alter table only public.feedback add constraint feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.fuel_logs add constraint fuel_logs_car_id_fkey FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE;
alter table only public.fuel_logs add constraint fuel_logs_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.fuel_logs add constraint fuel_logs_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.fuel_logs add constraint fuel_logs_paid_by_fkey FOREIGN KEY (paid_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.goal_entries add constraint goal_entries_goal_id_fkey FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE;
alter table only public.goal_entries add constraint goal_entries_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.goal_entries add constraint goal_entries_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.goals add constraint goals_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE SET NULL;
alter table only public.goals add constraint goals_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.goals add constraint goals_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_contribs add constraint house_contribs_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_contribs add constraint house_contribs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.house_posts add constraint house_posts_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_posts add constraint house_posts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.house_rewards add constraint house_rewards_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.house_rewards add constraint house_rewards_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_seasons add constraint house_seasons_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_trophies add constraint house_trophies_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_unlocks add constraint house_unlocks_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_video_days add constraint house_video_days_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_video_days add constraint house_video_days_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.house_video_rounds add constraint house_video_rounds_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_votes add constraint house_votes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.house_votes add constraint house_votes_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.house_votes add constraint house_votes_task_id_fkey FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL;
alter table only public.house_weeks add constraint house_weeks_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.households add constraint households_rules_by_fkey FOREIGN KEY (rules_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.income_extras add constraint income_extras_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.income_extras add constraint income_extras_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.incomes add constraint incomes_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.incomes add constraint incomes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.join_attempts add constraint join_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.league_groups add constraint league_groups_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.members add constraint members_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.members add constraint members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.movie_people add constraint movie_people_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.movie_people add constraint movie_people_movie_id_fkey FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE;
alter table only public.movie_people add constraint movie_people_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.movies add constraint movies_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.movies add constraint movies_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.notes add constraint notes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.notes add constraint notes_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.person_groups add constraint person_groups_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.person_leagues add constraint person_leagues_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.person_trophies add constraint person_trophies_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.pockets add constraint pockets_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.pockets add constraint pockets_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.purchase_items add constraint purchase_items_added_by_fkey FOREIGN KEY (added_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.purchase_items add constraint purchase_items_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.purchase_items add constraint purchase_items_purchase_id_fkey FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE;
alter table only public.purchases add constraint purchases_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.purchases add constraint purchases_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.push_log add constraint push_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.push_queue add constraint push_queue_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.push_subscriptions add constraint push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.reward_claims add constraint reward_claims_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.reward_claims add constraint reward_claims_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.reward_claims add constraint reward_claims_reward_id_fkey FOREIGN KEY (reward_id) REFERENCES house_rewards(id) ON DELETE SET NULL;
alter table only public.reward_claims add constraint reward_claims_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.settlements add constraint settlements_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.settlements add constraint settlements_other_id_fkey FOREIGN KEY (other_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.settlements add constraint settlements_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.shop_aisles add constraint shop_aisles_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.shop_eans add constraint shop_eans_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.shop_others add constraint shop_others_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.shop_others add constraint shop_others_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.shopping_items add constraint shopping_items_added_by_fkey FOREIGN KEY (added_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.shopping_items add constraint shopping_items_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.shopping_templates add constraint shopping_templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.shopping_templates add constraint shopping_templates_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.store_events add constraint store_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.store_prices add constraint store_prices_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.support_codes add constraint support_codes_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.support_codes add constraint support_codes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.task_votes add constraint task_votes_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.task_votes add constraint task_votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.tasks add constraint tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.tasks add constraint tasks_completed_by_fkey FOREIGN KEY (completed_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.tasks add constraint tasks_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.tasks add constraint tasks_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.tasks add constraint tasks_timer_by_fkey FOREIGN KEY (timer_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.templates add constraint templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.templates add constraint templates_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.timed_alerts add constraint timed_alerts_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.timed_alerts add constraint timed_alerts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.usage_events add constraint usage_events_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE SET NULL;
alter table only public.usage_events add constraint usage_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.user_gifts add constraint user_gifts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.user_origins add constraint user_origins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.user_plans add constraint user_plans_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table only public.user_plans add constraint user_plans_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.user_state add constraint user_state_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE SET NULL;
alter table only public.user_state add constraint user_state_rank_from_fkey FOREIGN KEY (rank_from) REFERENCES households(id) ON DELETE SET NULL;
alter table only public.user_state add constraint user_state_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.week_checks add constraint week_checks_household_id_fkey FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE;
alter table only public.week_checks add constraint week_checks_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table only public.write_quota add constraint write_quota_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- ======================================================================
-- 8. Índices (72)
-- ======================================================================
CREATE INDEX coin_codes_livres ON private.coin_codes USING btree (item_id) WHERE (redeemed_by IS NULL);
CREATE UNIQUE INDEX coin_codes_unico ON private.coin_codes USING btree (item_id, code);
CREATE INDEX rpc_ops_done ON private.rpc_ops USING btree (done_at);
CREATE INDEX announcements_created ON public.announcements USING btree (created_at DESC);
CREATE INDEX bill_payments_household ON public.bill_payments USING btree (household_id, month);
CREATE INDEX bill_shares_household ON public.bill_shares USING btree (household_id, month);
CREATE INDEX bills_household ON public.bills USING btree (household_id);
CREATE INDEX car_items_house ON public.car_items USING btree (household_id);
CREATE INDEX cars_house ON public.cars USING btree (household_id);
CREATE INDEX client_errors_created ON public.client_errors USING btree (created_at DESC);
CREATE INDEX coin_ledger_user ON public.coin_ledger USING btree (user_id, on_day DESC);
CREATE INDEX coin_redemptions_item ON public.coin_redemptions USING btree (item_id, created_at);
CREATE INDEX coin_redemptions_user ON public.coin_redemptions USING btree (user_id, created_at DESC);
CREATE INDEX completions_household_time ON public.completions USING btree (household_id, completed_at DESC);
CREATE INDEX completions_task ON public.completions USING btree (task_id);
CREATE INDEX completions_user ON public.completions USING btree (user_id);
CREATE INDEX duo_missions_house ON public.duo_missions USING btree (household_id, ws);
CREATE INDEX events_alert ON public.events USING btree (on_day) WHERE (alert IS NOT NULL);
CREATE INDEX events_house ON public.events USING btree (household_id, on_day);
CREATE INDEX expenses_house ON public.expenses USING btree (household_id, day);
CREATE INDEX feedback_created ON public.feedback USING btree (created_at DESC);
CREATE INDEX feedback_open ON public.feedback USING btree (created_at DESC) WHERE (resolved_at IS NULL);
CREATE INDEX fuel_logs_house ON public.fuel_logs USING btree (household_id, on_day);
CREATE INDEX goal_entries_goal ON public.goal_entries USING btree (goal_id);
CREATE INDEX goal_entries_house ON public.goal_entries USING btree (household_id);
CREATE INDEX goals_cycle_active ON public.goals USING btree (kind) WHERE ((kind = 'cycle'::text) AND (status = 'active'::text));
CREATE INDEX goals_diet_active ON public.goals USING btree (kind) WHERE ((kind = 'diet'::text) AND (status = 'active'::text));
CREATE INDEX goals_house ON public.goals USING btree (household_id);
CREATE INDEX goals_water_active ON public.goals USING btree (kind) WHERE ((kind = 'water'::text) AND (status = 'active'::text));
CREATE INDEX house_posts_hh ON public.house_posts USING btree (household_id, created_at DESC);
CREATE INDEX house_rewards_house ON public.house_rewards USING btree (household_id);
CREATE INDEX house_votes_house ON public.house_votes USING btree (household_id, status);
CREATE UNIQUE INDEX house_votes_one_goal ON public.house_votes USING btree (household_id) WHERE ((status = 'open'::text) AND (kind = 'goal'::text));
CREATE UNIQUE INDEX house_votes_one_task ON public.house_votes USING btree (task_id) WHERE ((status = 'open'::text) AND (kind = 'task'::text));
CREATE INDEX income_extras_house ON public.income_extras USING btree (household_id, month);
CREATE INDEX join_attempts_user_at ON public.join_attempts USING btree (user_id, at);
CREATE INDEX members_household ON public.members USING btree (household_id);
CREATE INDEX movie_people_house ON public.movie_people USING btree (household_id);
CREATE INDEX movies_house ON public.movies USING btree (household_id, created_at);
CREATE INDEX nfce_falhas_created_at ON public.nfce_falhas USING btree (created_at);
CREATE INDEX notes_due ON public.notes USING btree (due_on) WHERE ((due_on IS NOT NULL) AND (NOT archived));
CREATE INDEX notes_house ON public.notes USING btree (household_id, created_at);
CREATE INDEX notes_remind ON public.notes USING btree (remind_at) WHERE ((remind_at IS NOT NULL) AND (reminded_at IS NULL));
CREATE INDEX person_groups_lg ON public.person_groups USING btree (ws, league, grp);
CREATE INDEX pockets_user_idx ON public.pockets USING btree (user_id, household_id);
CREATE INDEX precos_nota_casa ON public.precos_nota USING btree (casa_hash, semana) WHERE (item = 0);
CREATE INDEX precos_nota_ean ON public.precos_nota USING btree (ean, uf, cidade, semana) WHERE (ean IS NOT NULL);
CREATE INDEX precos_nota_loja ON public.precos_nota USING btree (cnpj, code, semana) WHERE (code IS NOT NULL);
CREATE INDEX purchase_items_added_by ON public.purchase_items USING btree (added_by);
CREATE INDEX purchase_items_household_code ON public.purchase_items USING btree (household_id, code) WHERE (code IS NOT NULL);
CREATE INDEX purchase_items_household_title ON public.purchase_items USING btree (household_id, lower(title));
CREATE INDEX purchase_items_purchase ON public.purchase_items USING btree (purchase_id);
CREATE INDEX purchases_created_by ON public.purchases USING btree (created_by);
CREATE INDEX purchases_household_date ON public.purchases USING btree (household_id, purchased_on DESC);
CREATE INDEX push_subscriptions_user ON public.push_subscriptions USING btree (user_id);
CREATE INDEX reward_claims_house ON public.reward_claims USING btree (household_id, created_at DESC);
CREATE INDEX settlements_house ON public.settlements USING btree (household_id, day);
CREATE INDEX shop_others_house ON public.shop_others USING btree (household_id, created_at);
CREATE INDEX shopping_items_added_by ON public.shopping_items USING btree (added_by);
CREATE INDEX shopping_items_household ON public.shopping_items USING btree (household_id, checked, created_at);
CREATE INDEX shopping_templates_created_by ON public.shopping_templates USING btree (created_by);
CREATE INDEX store_events_user ON public.store_events USING btree (user_id, at);
CREATE INDEX tasks_assigned_to ON public.tasks USING btree (assigned_to);
CREATE INDEX tasks_completed_by ON public.tasks USING btree (completed_by);
CREATE INDEX tasks_created_by ON public.tasks USING btree (created_by);
CREATE INDEX tasks_household_status_due ON public.tasks USING btree (household_id, status, due_date);
CREATE INDEX templates_created_by ON public.templates USING btree (created_by);
CREATE INDEX timed_alerts_next ON public.timed_alerts USING btree (next_at);
CREATE INDEX usage_events_created ON public.usage_events USING btree (created_at);
CREATE INDEX usage_events_user ON public.usage_events USING btree (user_id, created_at);
CREATE INDEX user_state_household ON public.user_state USING btree (household_id);
CREATE INDEX week_checks_house ON public.week_checks USING btree (household_id);

-- ======================================================================
-- 9. Gatilhos (230)
-- ======================================================================
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.agenda_feeds FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.agenda_feeds FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER push_announce AFTER INSERT ON public.announcements FOR EACH ROW EXECUTE FUNCTION notify_push('announce');
CREATE TRIGGER bill_pay_house BEFORE INSERT OR UPDATE OF bill_id, household_id ON public.bill_payments FOR EACH ROW EXECUTE FUNCTION private.bill_pay_house();
CREATE TRIGGER bill_payments_stamp BEFORE INSERT OR UPDATE ON public.bill_payments FOR EACH ROW EXECUTE FUNCTION guard_bill_payment_stamp();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.bill_payments FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.bill_payments FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER push_bill_paid AFTER INSERT OR UPDATE OF paid ON public.bill_payments FOR EACH ROW EXECUTE FUNCTION notify_bill_paid();
CREATE TRIGGER rev_del AFTER DELETE ON public.bill_payments REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.bill_payments REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.bill_payments REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.bill_payments FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.bill_shares FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.bill_shares FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.bill_shares REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.bill_shares REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.bill_shares REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.bill_shares FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.bills FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.bills FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.bills REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.bills REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.bills REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.bills FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.car_items FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.car_items FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.car_items REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.car_items REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.car_items REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.cars FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.cars FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.cars REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.cars REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.cars REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.client_errors FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.client_errors FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.completions FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.completions FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER push_done AFTER INSERT ON public.completions FOR EACH ROW EXECUTE FUNCTION notify_push('done');
CREATE TRIGGER rev_del AFTER DELETE ON public.completions REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.completions REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.completions REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.duo_missions FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.duo_missions FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.duo_missions REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.duo_missions REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.duo_missions REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER events_touch BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION private.events_touch();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.events FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.events REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.events REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.events REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER aa_settle_to_settlements BEFORE INSERT ON public.expenses FOR EACH ROW EXECUTE FUNCTION private.settle_to_settlements();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.expenses FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.expenses REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.expenses REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.expenses REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.feedback FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.feedback FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER push_feedback AFTER INSERT ON public.feedback FOR EACH ROW WHEN ((new.kind <> 'equipe'::text)) EXECUTE FUNCTION notify_push('feedback');
CREATE TRIGGER push_feedback_reply AFTER UPDATE OF reply ON public.feedback FOR EACH ROW WHEN (((new.reply IS NOT NULL) AND (new.reply IS DISTINCT FROM old.reply))) EXECUTE FUNCTION notify_push('feedback_reply');
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.fuel_logs FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.fuel_logs FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.fuel_logs REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.fuel_logs REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.fuel_logs REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER goal_entry_house BEFORE INSERT ON public.goal_entries FOR EACH ROW EXECUTE FUNCTION private.goal_entry_house();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.goal_entries FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.goal_entries FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.goal_entries REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.goal_entries REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.goal_entries REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.goal_entries FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER goal_bill_check BEFORE INSERT OR UPDATE OF bill_id ON public.goals FOR EACH ROW EXECUTE FUNCTION private.goal_bill_check();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.goals FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.goals FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.goals REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.goals REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.goals REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.goals FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.house_contribs FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.house_contribs FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.house_contribs REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.house_contribs REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.house_contribs REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.house_posts FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.house_posts FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER push_post AFTER INSERT ON public.house_posts FOR EACH ROW EXECUTE FUNCTION notify_push('post');
CREATE TRIGGER rev_del AFTER DELETE ON public.house_posts REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.house_posts REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.house_posts REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.house_rewards FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.house_rewards FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER house_votes_notify AFTER INSERT ON public.house_votes FOR EACH ROW EXECUTE FUNCTION notify_vote();
CREATE TRIGGER rev_del AFTER DELETE ON public.house_votes REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.house_votes REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.house_votes REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.house_weeks FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.house_weeks FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.house_weeks REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.house_weeks REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.house_weeks REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.households FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.households FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER households_cosmetics BEFORE UPDATE OF frame, banner, house_title ON public.households FOR EACH ROW EXECUTE FUNCTION guard_house_cosmetics();
CREATE TRIGGER households_guard_dep BEFORE UPDATE ON public.households FOR EACH ROW EXECUTE FUNCTION guard_dep_house();
CREATE TRIGGER households_guard_goal BEFORE UPDATE ON public.households FOR EACH ROW EXECUTE FUNCTION guard_goal_vote();
CREATE TRIGGER households_stamp_rules BEFORE UPDATE OF rules ON public.households FOR EACH ROW EXECUTE FUNCTION stamp_rules();
CREATE TRIGGER protect_plan BEFORE UPDATE ON public.households FOR EACH ROW EXECUTE FUNCTION protect_plan();
CREATE TRIGGER rev_del AFTER DELETE ON public.households REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.households REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.households REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.households FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.income_extras FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.income_extras FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.income_extras REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.income_extras REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.income_extras REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.income_extras FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.incomes FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.incomes FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.incomes REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.incomes REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.incomes REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.members FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.members FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER members_border_gift BEFORE INSERT OR UPDATE OF border ON public.members FOR EACH ROW EXECUTE FUNCTION private.border_gift_ok();
CREATE TRIGGER members_fill_auth_name AFTER INSERT OR UPDATE OF display_name ON public.members FOR EACH ROW EXECUTE FUNCTION fill_auth_name();
CREATE TRIGGER members_max_houses BEFORE INSERT ON public.members FOR EACH ROW EXECUTE FUNCTION guard_max_houses();
CREATE TRIGGER members_votes_close AFTER DELETE ON public.members FOR EACH ROW EXECUTE FUNCTION private.votes_close_on_leave();
CREATE TRIGGER rev_del AFTER DELETE ON public.members REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.members REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.members REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.members FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.movie_people FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.movie_people FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.movies FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.movies FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.notes FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.notes FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER notes_due_reset BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE FUNCTION private.notes_due_reset();
CREATE TRIGGER pockets_limit BEFORE INSERT ON public.pockets FOR EACH ROW EXECUTE FUNCTION private.pockets_limit();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER purchase_item_brand BEFORE INSERT ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION purchase_item_brand();
CREATE TRIGGER purchase_item_house BEFORE INSERT OR UPDATE OF purchase_id, household_id ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION private.purchase_item_house();
CREATE TRIGGER purchase_item_repeat AFTER INSERT ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION purchase_item_repeat();
CREATE TRIGGER rev_del AFTER DELETE ON public.purchase_items REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.purchase_items REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.purchase_items REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.purchases FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER purchase_points AFTER INSERT ON public.purchases FOR EACH ROW EXECUTE FUNCTION purchase_points();
CREATE TRIGGER purchases_unpoints AFTER DELETE ON public.purchases FOR EACH ROW EXECUTE FUNCTION purchase_unpoints();
CREATE TRIGGER push_purchase AFTER INSERT ON public.purchases FOR EACH ROW EXECUTE FUNCTION notify_push('purchase');
CREATE TRIGGER rev_del AFTER DELETE ON public.purchases REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.purchases REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.purchases REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.reward_claims FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.reward_claims FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.settlements FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.settlements FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.settlements REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.settlements REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER settlement_same_house BEFORE INSERT ON public.settlements FOR EACH ROW EXECUTE FUNCTION private.settlement_same_house();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.shop_aisles FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.shop_aisles FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.shop_aisles REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.shop_aisles REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.shop_aisles REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.shop_eans FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.shop_eans FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.shop_eans REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.shop_eans REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.shop_eans REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.shop_others FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.shop_others FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.shop_others REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.shop_others REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.shop_others REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.shop_others FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.shopping_items FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.shopping_items FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER push_shop AFTER INSERT ON public.shopping_items FOR EACH ROW EXECUTE FUNCTION notify_push('shop');
CREATE TRIGGER rev_del AFTER DELETE ON public.shopping_items REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.shopping_items REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.shopping_items REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.shopping_items FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.shopping_templates FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.shopping_templates FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.shopping_templates REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.shopping_templates REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.shopping_templates REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.shopping_templates FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.store_prices FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.store_prices FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.store_prices REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.store_prices REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.store_prices REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.task_votes FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.task_votes FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.task_votes REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.task_votes REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.task_votes REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.tasks FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER push_assign_ins AFTER INSERT ON public.tasks FOR EACH ROW EXECUTE FUNCTION notify_assign();
CREATE TRIGGER push_assign_upd AFTER UPDATE OF assigned_to ON public.tasks FOR EACH ROW EXECUTE FUNCTION notify_assign();
CREATE TRIGGER rev_del AFTER DELETE ON public.tasks REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.tasks REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.tasks REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER tasks_guard_dep BEFORE INSERT OR DELETE OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION guard_dep_tasks();
CREATE TRIGGER tasks_guard_owner BEFORE DELETE OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION guard_task_owner();
CREATE TRIGGER tasks_stamp BEFORE INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION guard_task_stamp();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.templates FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.templates FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER rev_del AFTER DELETE ON public.templates REFERENCING OLD TABLE AS ot FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_ins AFTER INSERT ON public.templates REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER rev_upd AFTER UPDATE ON public.templates REFERENCING NEW TABLE AS nt FOR EACH STATEMENT EXECUTE FUNCTION private.bump_rev();
CREATE TRIGGER zz_stamp_updated BEFORE UPDATE ON public.templates FOR EACH ROW EXECUTE FUNCTION private.stamp_updated();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.timed_alerts FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.timed_alerts FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.usage_events FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.usage_events FOR EACH ROW EXECUTE FUNCTION private.guard_writes();
CREATE TRIGGER guard_changes BEFORE DELETE OR UPDATE ON public.week_checks FOR EACH ROW EXECUTE FUNCTION private.guard_changes();
CREATE TRIGGER guard_writes BEFORE INSERT ON public.week_checks FOR EACH ROW EXECUTE FUNCTION private.guard_writes();

-- ======================================================================
-- 10. RLS ligado (75)
-- ======================================================================
alter table public.admin_log enable row level security;
alter table public.agenda_feeds enable row level security;
alter table public.announcement_views enable row level security;
alter table public.announcements enable row level security;
alter table public.app_admins enable row level security;
alter table public.app_config enable row level security;
alter table public.bill_payments enable row level security;
alter table public.bill_shares enable row level security;
alter table public.bills enable row level security;
alter table public.car_items enable row level security;
alter table public.cars enable row level security;
alter table public.client_errors enable row level security;
alter table public.coin_catalog enable row level security;
alter table public.coin_ledger enable row level security;
alter table public.coin_redemptions enable row level security;
alter table public.completions enable row level security;
alter table public.duo_missions enable row level security;
alter table public.events enable row level security;
alter table public.expenses enable row level security;
alter table public.feedback enable row level security;
alter table public.fuel_logs enable row level security;
alter table public.goal_entries enable row level security;
alter table public.goals enable row level security;
alter table public.house_contribs enable row level security;
alter table public.house_posts enable row level security;
alter table public.house_rewards enable row level security;
alter table public.house_seasons enable row level security;
alter table public.house_trophies enable row level security;
alter table public.house_unlocks enable row level security;
alter table public.house_video_days enable row level security;
alter table public.house_video_rounds enable row level security;
alter table public.house_votes enable row level security;
alter table public.house_weeks enable row level security;
alter table public.households enable row level security;
alter table public.income_extras enable row level security;
alter table public.incomes enable row level security;
alter table public.join_attempts enable row level security;
alter table public.league_groups enable row level security;
alter table public.members enable row level security;
alter table public.movie_people enable row level security;
alter table public.movies enable row level security;
alter table public.nfce_falhas enable row level security;
alter table public.notes enable row level security;
alter table public.person_groups enable row level security;
alter table public.person_leagues enable row level security;
alter table public.person_trophies enable row level security;
alter table public.pockets enable row level security;
alter table public.precos_nota enable row level security;
alter table public.purchase_items enable row level security;
alter table public.purchases enable row level security;
alter table public.push_log enable row level security;
alter table public.push_queue enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reward_claims enable row level security;
alter table public.settlements enable row level security;
alter table public.shop_aisles enable row level security;
alter table public.shop_eans enable row level security;
alter table public.shop_others enable row level security;
alter table public.shopping_items enable row level security;
alter table public.shopping_templates enable row level security;
alter table public.store_events enable row level security;
alter table public.store_prices enable row level security;
alter table public.support_codes enable row level security;
alter table public.task_votes enable row level security;
alter table public.tasks enable row level security;
alter table public.templates enable row level security;
alter table public.timed_alerts enable row level security;
alter table public.usage_daily enable row level security;
alter table public.usage_events enable row level security;
alter table public.user_gifts enable row level security;
alter table public.user_origins enable row level security;
alter table public.user_plans enable row level security;
alter table public.user_state enable row level security;
alter table public.week_checks enable row level security;
alter table public.write_quota enable row level security;

-- ======================================================================
-- 11. Políticas de acesso (RLS) (173)
-- ======================================================================
create policy announcements_delete on public.announcements as permissive for delete to authenticated
  using (is_app_admin());
create policy announcements_insert on public.announcements as permissive for insert to authenticated
  with check (((created_by = ( SELECT auth.uid() AS uid)) AND is_app_admin()));
create policy announcements_select on public.announcements as permissive for select to authenticated
  using ((((audience = 'all'::text) AND ((send_at IS NULL) OR (send_at <= now()))) OR (created_by = ( SELECT auth.uid() AS uid)) OR is_app_admin()));
create policy app_admins_self on public.app_admins as permissive for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy app_config_read on public.app_config as permissive for select to anon, authenticated
  using (true);
create policy bill_payments_all on public.bill_payments as permissive for all to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM bills b
  WHERE ((b.id = bill_payments.bill_id) AND ((NOT b.private) OR (b.created_by = ( SELECT auth.uid() AS uid))))))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM bills b
  WHERE ((b.id = bill_payments.bill_id) AND ((NOT b.private) OR (b.created_by = ( SELECT auth.uid() AS uid))))))));
create policy billpay_dep_del on public.bill_payments as restrictive for delete to public
  using (is_house_admin());
create policy billpay_dep_read on public.bill_payments as restrictive for select to public
  using (my_perm('bills'::text));
create policy billpay_dep_upd on public.bill_payments as restrictive for update to public
  using (is_house_admin());
create policy billpay_dep_write on public.bill_payments as restrictive for insert to public
  with check (is_house_admin());
create policy bill_shares_all on public.bill_shares as permissive for all to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM bills b
  WHERE ((b.id = bill_shares.bill_id) AND (NOT b.private))))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM bills b
  WHERE ((b.id = bill_shares.bill_id) AND (NOT b.private) AND (b.household_id = bill_shares.household_id)))) AND (EXISTS ( SELECT 1
   FROM members m
  WHERE ((m.household_id = bill_shares.household_id) AND (m.user_id = bill_shares.user_id))))));
create policy bill_shares_dep_del on public.bill_shares as restrictive for delete to public
  using (is_house_admin());
create policy bill_shares_dep_read on public.bill_shares as restrictive for select to public
  using (my_perm('bills'::text));
create policy bill_shares_dep_upd on public.bill_shares as restrictive for update to public
  using (is_house_admin());
create policy bill_shares_dep_write on public.bill_shares as restrictive for insert to public
  with check (is_house_admin());
create policy bills_all on public.bills as permissive for all to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy bills_dep_del on public.bills as restrictive for delete to public
  using (is_house_admin());
create policy bills_dep_read on public.bills as restrictive for select to public
  using (my_perm('bills'::text));
create policy bills_dep_upd on public.bills as restrictive for update to public
  using (is_house_admin());
create policy bills_dep_write on public.bills as restrictive for insert to public
  with check (is_house_admin());
create policy car_items_all on public.car_items as permissive for all to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM cars c
  WHERE ((c.id = car_items.car_id) AND (c.household_id = car_items.household_id) AND ((NOT c.private) OR (c.created_by = ( SELECT auth.uid() AS uid))))))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM cars c
  WHERE ((c.id = car_items.car_id) AND (c.household_id = car_items.household_id) AND ((NOT c.private) OR (c.created_by = ( SELECT auth.uid() AS uid))))))));
create policy car_items_dep_del on public.car_items as restrictive for delete to authenticated
  using (is_house_admin());
create policy car_items_dep_read on public.car_items as restrictive for select to authenticated
  using (my_perm('bills'::text));
create policy car_items_dep_upd on public.car_items as restrictive for update to authenticated
  using (is_house_admin());
create policy car_items_dep_write on public.car_items as restrictive for insert to authenticated
  with check (is_house_admin());
create policy cars_all on public.cars as permissive for all to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy cars_dep_del on public.cars as restrictive for delete to authenticated
  using (is_house_admin());
create policy cars_dep_read on public.cars as restrictive for select to authenticated
  using (my_perm('bills'::text));
create policy cars_dep_upd on public.cars as restrictive for update to authenticated
  using (is_house_admin());
create policy cars_dep_write on public.cars as restrictive for insert to authenticated
  with check (is_house_admin());
create policy client_errors_insert on public.client_errors as permissive for insert to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));
create policy coin_catalog_read on public.coin_catalog as permissive for select to authenticated
  using (active);
create policy coin_ledger_read on public.coin_ledger as permissive for select to authenticated
  using ((user_id = auth.uid()));
create policy coin_redemptions_read on public.coin_redemptions as permissive for select to authenticated
  using ((user_id = auth.uid()));
create policy completions_select on public.completions as permissive for select to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (user_id = ( SELECT auth.uid() AS uid)))));
create policy duo_missions_select on public.duo_missions as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy events_delete on public.events as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy events_insert on public.events as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy events_select on public.events as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy events_update on public.events as permissive for update to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy expenses_delete on public.expenses as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy expenses_dep_del on public.expenses as restrictive for delete to public
  using (is_house_admin());
create policy expenses_dep_read on public.expenses as restrictive for select to public
  using (my_perm('bills'::text));
create policy expenses_dep_upd on public.expenses as restrictive for update to public
  using (is_house_admin());
create policy expenses_dep_write on public.expenses as restrictive for insert to public
  with check (is_house_admin());
create policy expenses_insert on public.expenses as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy expenses_select on public.expenses as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (user_id = ( SELECT auth.uid() AS uid)))));
create policy expenses_update on public.expenses as permissive for update to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy feedback_insert on public.feedback as permissive for insert to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));
create policy feedback_select_own on public.feedback as permissive for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy fuel_logs_all on public.fuel_logs as permissive for all to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM cars c
  WHERE ((c.id = fuel_logs.car_id) AND (c.household_id = fuel_logs.household_id) AND ((NOT c.private) OR (c.created_by = ( SELECT auth.uid() AS uid))))))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM cars c
  WHERE ((c.id = fuel_logs.car_id) AND (c.household_id = fuel_logs.household_id) AND ((NOT c.private) OR (c.created_by = ( SELECT auth.uid() AS uid))))))));
create policy fuel_logs_dep_del on public.fuel_logs as restrictive for delete to authenticated
  using (is_house_admin());
create policy fuel_logs_dep_read on public.fuel_logs as restrictive for select to authenticated
  using (my_perm('bills'::text));
create policy fuel_logs_dep_upd on public.fuel_logs as restrictive for update to authenticated
  using (is_house_admin());
create policy fuel_logs_dep_write on public.fuel_logs as restrictive for insert to authenticated
  with check (is_house_admin());
create policy gentries_delete on public.goal_entries as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((user_id = ( SELECT auth.uid() AS uid)) OR goal_owner(goal_id))));
create policy gentries_insert on public.goal_entries as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid)) AND goal_can_add(goal_id)));
create policy gentries_select on public.goal_entries as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND goal_visible(goal_id)));
create policy gentries_update on public.goal_entries as permissive for update to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND goal_can_add(goal_id)));
create policy goals_delete on public.goals as permissive for delete to authenticated
  using ((created_by = ( SELECT auth.uid() AS uid)));
create policy goals_insert on public.goals as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy goals_select on public.goals as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy goals_update on public.goals as permissive for update to authenticated
  using ((created_by = ( SELECT auth.uid() AS uid)))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy contribs_delete on public.house_contribs as permissive for delete to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy contribs_dep_del on public.house_contribs as restrictive for delete to public
  using (is_house_admin());
create policy contribs_dep_read on public.house_contribs as restrictive for select to public
  using (my_perm('bills'::text));
create policy contribs_dep_upd on public.house_contribs as restrictive for update to public
  using (is_house_admin());
create policy contribs_dep_write on public.house_contribs as restrictive for insert to public
  with check (is_house_admin());
create policy contribs_insert on public.house_contribs as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy contribs_select on public.house_contribs as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy contribs_update on public.house_contribs as permissive for update to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy house_posts_delete on public.house_posts as permissive for delete to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy house_posts_insert on public.house_posts as permissive for insert to public
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy house_posts_select on public.house_posts as permissive for select to public
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy posts_dep_ins on public.house_posts as restrictive for insert to public
  with check (my_perm('mural'::text));
create policy house_rewards_select on public.house_rewards as permissive for select to public
  using ((household_id = my_household()));
create policy house_seasons_select on public.house_seasons as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy house_trophies_select on public.house_trophies as permissive for select to public
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy house_unlocks_select on public.house_unlocks as permissive for select to public
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy house_video_days_read on public.house_video_days as permissive for select to authenticated
  using ((household_id = my_household()));
create policy house_video_rounds_read on public.house_video_rounds as permissive for select to authenticated
  using ((household_id = my_household()));
create policy house_votes_select on public.house_votes as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy house_weeks_insert on public.house_weeks as permissive for insert to authenticated
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy house_weeks_select on public.house_weeks as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy house_weeks_update on public.house_weeks as permissive for update to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy weeks_dep_upd on public.house_weeks as restrictive for update to public
  using (my_perm('house'::text));
create policy weeks_dep_write on public.house_weeks as restrictive for insert to public
  with check (my_perm('house'::text));
create policy households_select on public.households as permissive for select to public
  using ((id = ( SELECT my_household() AS my_household)));
create policy households_update on public.households as permissive for update to public
  using ((id = ( SELECT my_household() AS my_household)))
  with check ((id = ( SELECT my_household() AS my_household)));
create policy iextras_delete on public.income_extras as permissive for delete to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy iextras_dep_del on public.income_extras as restrictive for delete to public
  using (is_house_admin());
create policy iextras_dep_read on public.income_extras as restrictive for select to public
  using (my_perm('bills'::text));
create policy iextras_dep_upd on public.income_extras as restrictive for update to public
  using (is_house_admin());
create policy iextras_dep_write on public.income_extras as restrictive for insert to public
  with check (is_house_admin());
create policy iextras_insert on public.income_extras as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy iextras_select on public.income_extras as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (user_id = ( SELECT auth.uid() AS uid)))));
create policy iextras_update on public.income_extras as permissive for update to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy incomes_delete on public.incomes as permissive for delete to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy incomes_dep_del on public.incomes as restrictive for delete to public
  using (is_house_admin());
create policy incomes_dep_read on public.incomes as restrictive for select to public
  using (my_perm('bills'::text));
create policy incomes_dep_upd on public.incomes as restrictive for update to public
  using (is_house_admin());
create policy incomes_dep_write on public.incomes as restrictive for insert to public
  with check (is_house_admin());
create policy incomes_insert on public.incomes as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy incomes_select on public.incomes as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (shared OR (user_id = ( SELECT auth.uid() AS uid)))));
create policy incomes_update on public.incomes as permissive for update to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy members_select on public.members as permissive for select to public
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy members_update_self on public.members as permissive for update to public
  using (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))));
create policy mpeople_delete on public.movie_people as permissive for delete to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))));
create policy mpeople_insert on public.movie_people as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM movies m
  WHERE ((m.id = movie_people.movie_id) AND (m.household_id = ( SELECT my_household() AS my_household)))))));
create policy mpeople_select on public.movie_people as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy mpeople_update on public.movie_people as permissive for update to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))));
create policy movies_delete on public.movies as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy movies_insert on public.movies as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy movies_select on public.movies as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy movies_update on public.movies as permissive for update to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy notes_delete on public.notes as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy notes_insert on public.notes as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy notes_select on public.notes as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy notes_update on public.notes as permissive for update to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy pockets_own on public.pockets as permissive for all to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy purchase_items_select on public.purchase_items as permissive for select to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND (EXISTS ( SELECT 1
   FROM purchases p
  WHERE ((p.id = purchase_items.purchase_id) AND ((NOT p.private) OR (p.created_by = ( SELECT auth.uid() AS uid))))))));
create policy purchases_delete on public.purchases as permissive for delete to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy purchases_select on public.purchases as permissive for select to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy purchases_update on public.purchases as permissive for update to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy reward_claims_select on public.reward_claims as permissive for select to public
  using ((household_id = my_household()));
create policy settlements_delete on public.settlements as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy settlements_dep_del on public.settlements as restrictive for delete to public
  using (is_house_admin());
create policy settlements_dep_read on public.settlements as restrictive for select to public
  using (my_perm('bills'::text));
create policy settlements_dep_write on public.settlements as restrictive for insert to public
  with check (is_house_admin());
create policy settlements_insert on public.settlements as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy settlements_select on public.settlements as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy aisles_delete on public.shop_aisles as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)));
create policy aisles_insert on public.shop_aisles as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)));
create policy aisles_select on public.shop_aisles as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy aisles_update on public.shop_aisles as permissive for update to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy eans_delete on public.shop_eans as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)));
create policy eans_insert on public.shop_eans as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)));
create policy eans_select on public.shop_eans as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy eans_update on public.shop_eans as permissive for update to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy sothers_delete on public.shop_others as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy sothers_dep_del on public.shop_others as restrictive for delete to public
  using (my_perm('shop'::text));
create policy sothers_dep_ins on public.shop_others as restrictive for insert to public
  with check (my_perm('shop'::text));
create policy sothers_dep_upd on public.shop_others as restrictive for update to public
  using (my_perm('shop'::text));
create policy sothers_insert on public.shop_others as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy sothers_select on public.shop_others as permissive for select to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy sothers_update on public.shop_others as permissive for update to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy shop_dep_del on public.shopping_items as restrictive for delete to public
  using (my_perm('shop'::text));
create policy shop_dep_ins on public.shopping_items as restrictive for insert to public
  with check (my_perm('shop'::text));
create policy shop_dep_upd on public.shopping_items as restrictive for update to public
  using (my_perm('shop'::text));
create policy shopping_items_all on public.shopping_items as permissive for all to public
  using ((household_id = ( SELECT my_household() AS my_household)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy shopping_templates_all on public.shopping_templates as permissive for all to public
  using ((household_id = ( SELECT my_household() AS my_household)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy sprices_delete on public.store_prices as permissive for delete to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)));
create policy sprices_insert on public.store_prices as permissive for insert to authenticated
  with check (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)));
create policy sprices_select on public.store_prices as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy sprices_update on public.store_prices as permissive for update to authenticated
  using (((household_id = ( SELECT my_household() AS my_household)) AND my_perm('shop'::text)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy task_votes_select on public.task_votes as permissive for select to authenticated
  using ((household_id = ( SELECT my_household() AS my_household)));
create policy tasks_all on public.tasks as permissive for all to public
  using (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))))
  with check (((household_id = ( SELECT my_household() AS my_household)) AND ((NOT private) OR (created_by = ( SELECT auth.uid() AS uid)))));
create policy templates_all on public.templates as permissive for all to public
  using ((household_id = ( SELECT my_household() AS my_household)))
  with check ((household_id = ( SELECT my_household() AS my_household)));
create policy talerts_delete on public.timed_alerts as permissive for delete to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy talerts_insert on public.timed_alerts as permissive for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))));
create policy talerts_select on public.timed_alerts as permissive for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy talerts_update on public.timed_alerts as permissive for update to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))));
create policy usage_events_insert on public.usage_events as permissive for insert to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));
create policy user_gifts_own on public.user_gifts as permissive for select to authenticated
  using ((user_id = auth.uid()));
create policy user_plans_read on public.user_plans as permissive for select to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR (user_id IN ( SELECT m.user_id
   FROM members m
  WHERE (m.household_id = ( SELECT my_household() AS my_household))))));
create policy week_checks_delete on public.week_checks as permissive for delete to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy week_checks_insert on public.week_checks as permissive for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))));
create policy week_checks_select on public.week_checks as permissive for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy week_checks_update on public.week_checks as permissive for update to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND (household_id = ( SELECT my_household() AS my_household))));
create policy "avatars: apagar a sua" on storage.objects as permissive for delete to authenticated
  using (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "avatars: gravar a sua" on storage.objects as permissive for insert to authenticated
  with check (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "avatars: trocar a sua" on storage.objects as permissive for update to authenticated
  using (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "avatars: ver quem mora junto" on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'avatars'::text) AND (EXISTS ( SELECT 1
   FROM (members a
     JOIN members b ON ((a.household_id = b.household_id)))
  WHERE ((a.user_id = auth.uid()) AND ((b.user_id)::text = (storage.foldername(objects.name))[1]))))));

-- ======================================================================
-- 12. Permissões (301)
-- ======================================================================
revoke all on function private.best_streak(p_user uuid, p_house uuid) from public, anon, authenticated, service_role;
revoke all on function private.bill_pay_house() from public, anon, authenticated, service_role;
revoke all on function private.bump_change_quota() from public, anon, authenticated, service_role; grant execute on function private.bump_change_quota() to authenticated;
revoke all on function private.bump_rev() from public, anon, authenticated, service_role;
revoke all on function private.bump_write_quota() from public, anon, authenticated, service_role; grant execute on function private.bump_write_quota() to authenticated;
revoke all on function private.casa_pedida() from public, anon, authenticated, service_role;
revoke all on function private.coin_award(p_day date) from public, anon, authenticated, service_role;
revoke all on table private.coin_codes from public, anon, authenticated, service_role;
revoke all on function private.coin_give(p_user uuid, p_rule text, p_ref text, p_amount integer, p_day date) from public, anon, authenticated, service_role;
revoke all on function private.coin_saldo(p_user uuid, p_hoje date) from public, anon, authenticated, service_role;
revoke all on function private.coin_streak(p_user uuid, p_day date) from public, anon, authenticated, service_role;
revoke all on function private.duo_progress(m duo_missions) from public, anon, authenticated, service_role;
revoke all on table private.enfeites_livres from public, anon, authenticated, service_role;
revoke all on function private.events_touch() from public, anon, authenticated, service_role; grant execute on function private.events_touch() to authenticated; grant execute on function private.events_touch() to public;
revoke all on function private.gift_points(p_user uuid, p_from date, p_to date) from public, anon, authenticated, service_role;
revoke all on function private.guard_changes() from public, anon, authenticated, service_role; grant execute on function private.guard_changes() to authenticated; grant execute on function private.guard_changes() to public;
revoke all on function private.guard_writes() from public, anon, authenticated, service_role; grant execute on function private.guard_writes() to authenticated; grant execute on function private.guard_writes() to public;
revoke all on function private.house_valid_points(p_house uuid, p_from date, p_to date) from public, anon, authenticated, service_role;
revoke all on function private.junta_moedas(p_user uuid) from public, anon, authenticated, service_role;
revoke all on function private.libera_enfeites(p_user uuid) from public, anon, authenticated, service_role;
revoke all on function private.month_board(p_from date, p_to date, p_extra uuid) from public, anon, authenticated, service_role;
revoke all on function private.notes_due_reset() from public, anon, authenticated, service_role; grant execute on function private.notes_due_reset() to authenticated; grant execute on function private.notes_due_reset() to public;
revoke all on function private.op_seen(p_op uuid) from public, anon, authenticated, service_role;
revoke all on function private.parados(p_house uuid) from public, anon, authenticated, service_role;
revoke all on function private.purchase_item_house() from public, anon, authenticated, service_role;
revoke all on function private.purchase_recount(p_id uuid) from public, anon, authenticated, service_role;
revoke all on function private.raise_league(p_h uuid, p_lg smallint) from public, anon, authenticated, service_role;
revoke all on function private.reward_balance(p_house uuid, p_user uuid) from public, anon, authenticated, service_role;
revoke all on table private.rpc_ops from public, anon, authenticated, service_role;
revoke all on function private.settle_same_house() from public, anon, authenticated, service_role;
revoke all on function private.settle_to_settlements() from public, anon, authenticated, service_role;
revoke all on function private.settlement_same_house() from public, anon, authenticated, service_role;
revoke all on function private.stamp_updated() from public, anon, authenticated, service_role;
revoke all on function private.subtask_list(s jsonb) from public, anon, authenticated, service_role;
revoke all on function private.task_next_due(p_due date, p_base date, p_days integer, p_opts jsonb) from public, anon, authenticated, service_role;
revoke all on function private.vote_apply(v house_votes) from public, anon, authenticated, service_role;
revoke all on function private.vote_settle(p_id uuid) from public, anon, authenticated, service_role;
revoke all on function private.vote_voters(p_house uuid) from public, anon, authenticated, service_role;
revoke all on function private.votes_close_on_leave() from public, anon, authenticated, service_role;
revoke all on function public.add_repeat_items() from public, anon, authenticated, service_role; grant execute on function public.add_repeat_items() to service_role;
revoke all on function public.add_repeat_others() from public, anon, authenticated, service_role; grant execute on function public.add_repeat_others() to service_role;
revoke all on function public.admin_canal(p_s text, p_r text, p_l text) from public, anon, authenticated, service_role; grant execute on function public.admin_canal(p_s text, p_r text, p_l text) to anon; grant execute on function public.admin_canal(p_s text, p_r text, p_l text) to authenticated; grant execute on function public.admin_canal(p_s text, p_r text, p_l text) to public; grant execute on function public.admin_canal(p_s text, p_r text, p_l text) to service_role;
revoke all on function public.admin_edit_announcement(p_id uuid, p_title text, p_body text) from public, anon, authenticated, service_role; grant execute on function public.admin_edit_announcement(p_id uuid, p_title text, p_body text) to authenticated; grant execute on function public.admin_edit_announcement(p_id uuid, p_title text, p_body text) to service_role;
revoke all on function public.admin_engagement(p_days integer) from public, anon, authenticated, service_role; grant execute on function public.admin_engagement(p_days integer) to authenticated; grant execute on function public.admin_engagement(p_days integer) to service_role;
revoke all on function public.admin_errors(p_days integer, p_src text) from public, anon, authenticated, service_role; grant execute on function public.admin_errors(p_days integer, p_src text) to authenticated; grant execute on function public.admin_errors(p_days integer, p_src text) to service_role;
revoke all on function public.admin_feedback(p_open boolean, p_kind text) from public, anon, authenticated, service_role; grant execute on function public.admin_feedback(p_open boolean, p_kind text) to authenticated; grant execute on function public.admin_feedback(p_open boolean, p_kind text) to service_role;
revoke all on function public.admin_feedback_email(p_id uuid) from public, anon, authenticated, service_role; grant execute on function public.admin_feedback_email(p_id uuid) to authenticated; grant execute on function public.admin_feedback_email(p_id uuid) to service_role;
revoke all on function public.admin_feedback_reply(p_id uuid, p_reply text) from public, anon, authenticated, service_role; grant execute on function public.admin_feedback_reply(p_id uuid, p_reply text) to authenticated; grant execute on function public.admin_feedback_reply(p_id uuid, p_reply text) to service_role;
revoke all on function public.admin_feedback_resolve(p_id uuid, p_done boolean) from public, anon, authenticated, service_role; grant execute on function public.admin_feedback_resolve(p_id uuid, p_done boolean) to authenticated; grant execute on function public.admin_feedback_resolve(p_id uuid, p_done boolean) to service_role;
revoke all on function public.admin_growth(p_days integer) from public, anon, authenticated, service_role; grant execute on function public.admin_growth(p_days integer) to authenticated; grant execute on function public.admin_growth(p_days integer) to service_role;
revoke all on function public.admin_h3(n bigint) from public, anon, authenticated, service_role; grant execute on function public.admin_h3(n bigint) to authenticated; grant execute on function public.admin_h3(n bigint) to service_role;
revoke all on function public.admin_households(p_days integer, p_q text, p_state text) from public, anon, authenticated, service_role; grant execute on function public.admin_households(p_days integer, p_q text, p_state text) to authenticated; grant execute on function public.admin_households(p_days integer, p_q text, p_state text) to service_role;
revoke all on function public.admin_inbox() from public, anon, authenticated, service_role; grant execute on function public.admin_inbox() to authenticated; grant execute on function public.admin_inbox() to service_role;
revoke all on function public.admin_k3(n bigint) from public, anon, authenticated, service_role; grant execute on function public.admin_k3(n bigint) to service_role;
revoke all on table public.admin_log from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.admin_log to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.admin_log to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.admin_log to service_role;
revoke all on function public.admin_message(p_user uuid, p_text text) from public, anon, authenticated, service_role; grant execute on function public.admin_message(p_user uuid, p_text text) to authenticated; grant execute on function public.admin_message(p_user uuid, p_text text) to service_role;
revoke all on function public.admin_overview(p_days integer) from public, anon, authenticated, service_role; grant execute on function public.admin_overview(p_days integer) to authenticated; grant execute on function public.admin_overview(p_days integer) to service_role;
revoke all on function public.admin_people(p_days integer, p_q text) from public, anon, authenticated, service_role; grant execute on function public.admin_people(p_days integer, p_q text) to authenticated; grant execute on function public.admin_people(p_days integer, p_q text) to service_role;
revoke all on function public.admin_retention(p_weeks integer) from public, anon, authenticated, service_role; grant execute on function public.admin_retention(p_weeks integer) to authenticated; grant execute on function public.admin_retention(p_weeks integer) to service_role;
revoke all on function public.admin_set_config(p_key text, p_value jsonb) from public, anon, authenticated, service_role; grant execute on function public.admin_set_config(p_key text, p_value jsonb) to authenticated; grant execute on function public.admin_set_config(p_key text, p_value jsonb) to service_role;
revoke all on function public.admin_set_user_plan(p_user uuid, p_tier text, p_days integer, p_lifetime boolean, p_note text) from public, anon, authenticated, service_role; grant execute on function public.admin_set_user_plan(p_user uuid, p_tier text, p_days integer, p_lifetime boolean, p_note text) to authenticated; grant execute on function public.admin_set_user_plan(p_user uuid, p_tier text, p_days integer, p_lifetime boolean, p_note text) to service_role;
revoke all on function public.admin_stats(p_days integer) from public, anon, authenticated, service_role; grant execute on function public.admin_stats(p_days integer) to authenticated; grant execute on function public.admin_stats(p_days integer) to service_role;
revoke all on function public.admin_support(p_code text) from public, anon, authenticated, service_role; grant execute on function public.admin_support(p_code text) to authenticated; grant execute on function public.admin_support(p_code text) to service_role;
revoke all on function public.admin_support_plan(p_code text, p_plan text, p_days integer) from public, anon, authenticated, service_role; grant execute on function public.admin_support_plan(p_code text, p_plan text, p_days integer) to authenticated; grant execute on function public.admin_support_plan(p_code text, p_plan text, p_days integer) to service_role;
revoke all on function public.admin_surface(p jsonb) from public, anon, authenticated, service_role; grant execute on function public.admin_surface(p jsonb) to anon; grant execute on function public.admin_surface(p jsonb) to authenticated; grant execute on function public.admin_surface(p jsonb) to public; grant execute on function public.admin_surface(p jsonb) to service_role;
revoke all on function public.admin_surfaces(p_days integer) from public, anon, authenticated, service_role; grant execute on function public.admin_surfaces(p_days integer) to authenticated; grant execute on function public.admin_surfaces(p_days integer) to service_role;
revoke all on function public.admin_test_gift(p_action text) from public, anon, authenticated, service_role; grant execute on function public.admin_test_gift(p_action text) to authenticated; grant execute on function public.admin_test_gift(p_action text) to service_role;
revoke all on function public.admin_test_stage(p_stage integer) from public, anon, authenticated, service_role; grant execute on function public.admin_test_stage(p_stage integer) to authenticated; grant execute on function public.admin_test_stage(p_stage integer) to service_role;
revoke all on function public.admin_user_plans() from public, anon, authenticated, service_role; grant execute on function public.admin_user_plans() to authenticated; grant execute on function public.admin_user_plans() to service_role;
revoke all on function public.admin_votes(p_days integer) from public, anon, authenticated, service_role; grant execute on function public.admin_votes(p_days integer) to authenticated; grant execute on function public.admin_votes(p_days integer) to service_role;
revoke all on function public.advance_market_days() from public, anon, authenticated, service_role; grant execute on function public.advance_market_days() to service_role;
revoke all on table public.agenda_feeds from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.agenda_feeds to service_role;
revoke all on function public.agenda_link(p_new boolean) from public, anon, authenticated, service_role; grant execute on function public.agenda_link(p_new boolean) to authenticated; grant execute on function public.agenda_link(p_new boolean) to service_role;
revoke all on table public.announcement_views from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.announcement_views to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.announcement_views to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.announcement_views to service_role;
revoke all on table public.announcements from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.announcements to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.announcements to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.announcements to service_role;
revoke all on table public.app_admins from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.app_admins to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.app_admins to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.app_admins to service_role;
revoke all on table public.app_config from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.app_config to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.app_config to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.app_config to service_role;
revoke all on function public.approve_completion(p_id uuid, p_ok boolean) from public, anon, authenticated, service_role; grant execute on function public.approve_completion(p_id uuid, p_ok boolean) to authenticated; grant execute on function public.approve_completion(p_id uuid, p_ok boolean) to service_role;
revoke all on function public.assign_groups(p_ws date) from public, anon, authenticated, service_role; grant execute on function public.assign_groups(p_ws date) to service_role;
revoke all on table public.bill_payments from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bill_payments to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bill_payments to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bill_payments to service_role;
revoke all on table public.bill_shares from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bill_shares to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bill_shares to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bill_shares to service_role;
revoke all on table public.bills from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bills to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bills to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.bills to service_role;
revoke all on function public.build_league_groups(p_ws date, p_ids uuid[]) from public, anon, authenticated, service_role; grant execute on function public.build_league_groups(p_ws date, p_ids uuid[]) to service_role;
revoke all on function public.cancel_support_code() from public, anon, authenticated, service_role; grant execute on function public.cancel_support_code() to authenticated; grant execute on function public.cancel_support_code() to service_role;
revoke all on function public.cancel_vote(p_vote_id uuid) from public, anon, authenticated, service_role; grant execute on function public.cancel_vote(p_vote_id uuid) to authenticated; grant execute on function public.cancel_vote(p_vote_id uuid) to service_role;
revoke all on table public.car_items from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.car_items to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.car_items to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.car_items to service_role;
revoke all on table public.cars from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.cars to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.cars to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.cars to service_role;
revoke all on function public.cast_vote(p_vote_id uuid, p_yes boolean) from public, anon, authenticated, service_role; grant execute on function public.cast_vote(p_vote_id uuid, p_yes boolean) to authenticated; grant execute on function public.cast_vote(p_vote_id uuid, p_yes boolean) to service_role;
revoke all on function public.claim_reward(p_reward_id uuid) from public, anon, authenticated, service_role; grant execute on function public.claim_reward(p_reward_id uuid) to authenticated; grant execute on function public.claim_reward(p_reward_id uuid) to service_role;
revoke all on table public.client_errors from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.client_errors to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.client_errors to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.client_errors to service_role;
revoke all on function public.close_house_month(p_month date) from public, anon, authenticated, service_role; grant execute on function public.close_house_month(p_month date) to service_role;
revoke all on function public.close_house_week(p_ws date) from public, anon, authenticated, service_role; grant execute on function public.close_house_week(p_ws date) to service_role;
revoke all on function public.close_person_week(p_ws date) from public, anon, authenticated, service_role; grant execute on function public.close_person_week(p_ws date) to service_role;
revoke all on function public.coin_admin_codes(p_item text, p_codes text[]) from public, anon, authenticated, service_role; grant execute on function public.coin_admin_codes(p_item text, p_codes text[]) to authenticated; grant execute on function public.coin_admin_codes(p_item text, p_codes text[]) to service_role;
revoke all on function public.coin_admin_list() from public, anon, authenticated, service_role; grant execute on function public.coin_admin_list() to authenticated; grant execute on function public.coin_admin_list() to service_role;
revoke all on function public.coin_admin_save(p_id text, p_name text, p_kind text, p_coins integer, p_stock integer, p_active boolean) from public, anon, authenticated, service_role; grant execute on function public.coin_admin_save(p_id text, p_name text, p_kind text, p_coins integer, p_stock integer, p_active boolean) to authenticated; grant execute on function public.coin_admin_save(p_id text, p_name text, p_kind text, p_coins integer, p_stock integer, p_active boolean) to service_role;
revoke all on table public.coin_catalog from public, anon, authenticated, service_role; grant SELECT on table public.coin_catalog to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.coin_catalog to service_role;
revoke all on table public.coin_ledger from public, anon, authenticated, service_role; grant SELECT on table public.coin_ledger to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.coin_ledger to service_role;
revoke all on table public.coin_ledger_id_seq from public, anon, authenticated, service_role; grant SELECT, UPDATE, USAGE on table public.coin_ledger_id_seq to service_role;
revoke all on function public.coin_redeem(p_item text, p_op uuid) from public, anon, authenticated, service_role; grant execute on function public.coin_redeem(p_item text, p_op uuid) to authenticated; grant execute on function public.coin_redeem(p_item text, p_op uuid) to service_role;
revoke all on table public.coin_redemptions from public, anon, authenticated, service_role; grant SELECT on table public.coin_redemptions to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.coin_redemptions to service_role;
revoke all on function public.coin_set_goal(p_item text) from public, anon, authenticated, service_role; grant execute on function public.coin_set_goal(p_item text) to authenticated; grant execute on function public.coin_set_goal(p_item text) to service_role;
revoke all on function public.coin_state() from public, anon, authenticated, service_role; grant execute on function public.coin_state() to authenticated; grant execute on function public.coin_state() to service_role;
revoke all on function public.complete_task(p_task_id uuid, p_today date, p_by uuid[], p_day date, p_done_at timestamp with time zone) from public, anon, authenticated, service_role; grant execute on function public.complete_task(p_task_id uuid, p_today date, p_by uuid[], p_day date, p_done_at timestamp with time zone) to authenticated; grant execute on function public.complete_task(p_task_id uuid, p_today date, p_by uuid[], p_day date, p_done_at timestamp with time zone) to service_role;
revoke all on table public.completions from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.completions to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.completions to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.completions to service_role;
revoke all on function public.create_household(p_name text, p_display_name text, p_avatar text) from public, anon, authenticated, service_role; grant execute on function public.create_household(p_name text, p_display_name text, p_avatar text) to authenticated; grant execute on function public.create_household(p_name text, p_display_name text, p_avatar text) to service_role;
revoke all on function public.create_support_code() from public, anon, authenticated, service_role; grant execute on function public.create_support_code() to authenticated; grant execute on function public.create_support_code() to service_role;
revoke all on function public.decide_claim(p_claim_id uuid, p_ok boolean) from public, anon, authenticated, service_role; grant execute on function public.decide_claim(p_claim_id uuid, p_ok boolean) to authenticated; grant execute on function public.decide_claim(p_claim_id uuid, p_ok boolean) to service_role;
revoke all on function public.delete_purchase_item(p_item_id uuid) from public, anon, authenticated, service_role; grant execute on function public.delete_purchase_item(p_item_id uuid) to authenticated; grant execute on function public.delete_purchase_item(p_item_id uuid) to service_role;
revoke all on function public.duo_answer(p_id uuid, p_yes boolean) from public, anon, authenticated, service_role; grant execute on function public.duo_answer(p_id uuid, p_yes boolean) to authenticated; grant execute on function public.duo_answer(p_id uuid, p_yes boolean) to service_role;
revoke all on function public.duo_cancel(p_id uuid) from public, anon, authenticated, service_role; grant execute on function public.duo_cancel(p_id uuid) to authenticated; grant execute on function public.duo_cancel(p_id uuid) to service_role;
revoke all on function public.duo_claim(p_id uuid) from public, anon, authenticated, service_role; grant execute on function public.duo_claim(p_id uuid) to authenticated; grant execute on function public.duo_claim(p_id uuid) to service_role;
revoke all on table public.duo_missions from public, anon, authenticated, service_role; grant MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.duo_missions to anon; grant MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.duo_missions to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.duo_missions to service_role;
revoke all on function public.duo_propose(p_partner uuid, p_kind text, p_target integer, p_id uuid) from public, anon, authenticated, service_role; grant execute on function public.duo_propose(p_partner uuid, p_kind text, p_target integer, p_id uuid) to authenticated; grant execute on function public.duo_propose(p_partner uuid, p_kind text, p_target integer, p_id uuid) to service_role;
revoke all on function public.ean_nome(p_ean text) from public, anon, authenticated, service_role; grant execute on function public.ean_nome(p_ean text) to authenticated; grant execute on function public.ean_nome(p_ean text) to service_role;
revoke all on function public.edit_purchase_item(p_item_id uuid, p_title text, p_quantity text, p_brand text, p_price numeric) from public, anon, authenticated, service_role; grant execute on function public.edit_purchase_item(p_item_id uuid, p_title text, p_quantity text, p_brand text, p_price numeric) to authenticated; grant execute on function public.edit_purchase_item(p_item_id uuid, p_title text, p_quantity text, p_brand text, p_price numeric) to service_role;
revoke all on function public.ensure_league_group(p_hid uuid) from public, anon, authenticated, service_role; grant execute on function public.ensure_league_group(p_hid uuid) to service_role;
revoke all on function public.ensure_person_group(p_uid uuid) from public, anon, authenticated, service_role; grant execute on function public.ensure_person_group(p_uid uuid) to service_role;
revoke all on table public.events from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.events to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.events to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.events to service_role;
revoke all on table public.expenses from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.expenses to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.expenses to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.expenses to service_role;
revoke all on table public.feedback from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.feedback to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.feedback to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.feedback to service_role;
revoke all on function public.feedback_seen(p_ids uuid[]) from public, anon, authenticated, service_role; grant execute on function public.feedback_seen(p_ids uuid[]) to authenticated; grant execute on function public.feedback_seen(p_ids uuid[]) to service_role;
revoke all on function public.fill_auth_name() from public, anon, authenticated, service_role; grant execute on function public.fill_auth_name() to service_role;
revoke all on function public.finish_purchase(p_date date, p_store text, p_id uuid, p_items jsonb, p_cnpj text) from public, anon, authenticated, service_role; grant execute on function public.finish_purchase(p_date date, p_store text, p_id uuid, p_items jsonb, p_cnpj text) to authenticated; grant execute on function public.finish_purchase(p_date date, p_store text, p_id uuid, p_items jsonb, p_cnpj text) to service_role;
revoke all on table public.fuel_logs from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.fuel_logs to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.fuel_logs to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.fuel_logs to service_role;
revoke all on function public.get_nudges() from public, anon, authenticated, service_role; grant execute on function public.get_nudges() to authenticated; grant execute on function public.get_nudges() to service_role;
revoke all on function public.get_orders() from public, anon, authenticated, service_role; grant execute on function public.get_orders() to authenticated; grant execute on function public.get_orders() to service_role;
revoke all on function public.get_prefs() from public, anon, authenticated, service_role; grant execute on function public.get_prefs() to authenticated; grant execute on function public.get_prefs() to service_role;
revoke all on function public.gift_state() from public, anon, authenticated, service_role; grant execute on function public.gift_state() to authenticated; grant execute on function public.gift_state() to service_role;
revoke all on function public.gift_video(p_op uuid) from public, anon, authenticated, service_role; grant execute on function public.gift_video(p_op uuid) to authenticated; grant execute on function public.gift_video(p_op uuid) to service_role;
revoke all on function public.global_ranking(p_range text) from public, anon, authenticated, service_role; grant execute on function public.global_ranking(p_range text) to service_role;
revoke all on function public.goal_can_add(p_goal uuid) from public, anon, authenticated, service_role; grant execute on function public.goal_can_add(p_goal uuid) to authenticated; grant execute on function public.goal_can_add(p_goal uuid) to service_role;
revoke all on function public.goal_day_add(p_goal uuid, p_day date, p_delta numeric, p_id uuid, p_op uuid) from public, anon, authenticated, service_role; grant execute on function public.goal_day_add(p_goal uuid, p_day date, p_delta numeric, p_id uuid, p_op uuid) to authenticated; grant execute on function public.goal_day_add(p_goal uuid, p_day date, p_delta numeric, p_id uuid, p_op uuid) to service_role;
revoke all on table public.goal_entries from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.goal_entries to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.goal_entries to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.goal_entries to service_role;
revoke all on function public.goal_owner(p_goal uuid) from public, anon, authenticated, service_role; grant execute on function public.goal_owner(p_goal uuid) to authenticated; grant execute on function public.goal_owner(p_goal uuid) to service_role;
revoke all on function public.goal_visible(p_goal uuid) from public, anon, authenticated, service_role; grant execute on function public.goal_visible(p_goal uuid) to authenticated; grant execute on function public.goal_visible(p_goal uuid) to service_role;
revoke all on table public.goals from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.goals to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.goals to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.goals to service_role;
revoke all on function public.guard_bill_payment_stamp() from public, anon, authenticated, service_role; grant execute on function public.guard_bill_payment_stamp() to service_role;
revoke all on function public.guard_dep_house() from public, anon, authenticated, service_role; grant execute on function public.guard_dep_house() to service_role;
revoke all on function public.guard_dep_tasks() from public, anon, authenticated, service_role; grant execute on function public.guard_dep_tasks() to service_role;
revoke all on function public.guard_goal_vote() from public, anon, authenticated, service_role; grant execute on function public.guard_goal_vote() to service_role;
revoke all on function public.guard_house_cosmetics() from public, anon, authenticated, service_role; grant execute on function public.guard_house_cosmetics() to service_role;
revoke all on function public.guard_max_houses() from public, anon, authenticated, service_role; grant execute on function public.guard_max_houses() to service_role;
revoke all on function public.guard_task_owner() from public, anon, authenticated, service_role; grant execute on function public.guard_task_owner() to service_role;
revoke all on function public.guard_task_stamp() from public, anon, authenticated, service_role; grant execute on function public.guard_task_stamp() to service_role;
revoke all on function public.house_bills_due(p_household uuid, p_from date, p_to date) from public, anon, authenticated, service_role; grant execute on function public.house_bills_due(p_household uuid, p_from date, p_to date) to service_role;
revoke all on table public.house_contribs from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_contribs to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_contribs to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_contribs to service_role;
revoke all on function public.house_detail(p_id uuid) from public, anon, authenticated, service_role; grant execute on function public.house_detail(p_id uuid) to authenticated; grant execute on function public.house_detail(p_id uuid) to service_role;
revoke all on function public.house_group_size(p_ws date, p_league smallint, p_grp integer) from public, anon, authenticated, service_role; grant execute on function public.house_group_size(p_ws date, p_league smallint, p_grp integer) to service_role;
revoke all on function public.house_group_size_of(p_ws date, p_hid uuid) from public, anon, authenticated, service_role; grant execute on function public.house_group_size_of(p_ws date, p_hid uuid) to service_role;
revoke all on function public.house_harmony(p_household uuid) from public, anon, authenticated, service_role; grant execute on function public.house_harmony(p_household uuid) to service_role;
revoke all on function public.house_parados() from public, anon, authenticated, service_role; grant execute on function public.house_parados() to authenticated; grant execute on function public.house_parados() to service_role;
revoke all on table public.house_posts from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_posts to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_posts to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_posts to service_role;
revoke all on function public.house_ranking() from public, anon, authenticated, service_role; grant execute on function public.house_ranking() to authenticated; grant execute on function public.house_ranking() to service_role;
revoke all on function public.house_revs() from public, anon, authenticated, service_role; grant execute on function public.house_revs() to authenticated; grant execute on function public.house_revs() to service_role;
revoke all on table public.house_rewards from public, anon, authenticated, service_role; grant SELECT on table public.house_rewards to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_rewards to service_role;
revoke all on function public.house_rooms_ok(r jsonb) from public, anon, authenticated, service_role; grant execute on function public.house_rooms_ok(r jsonb) to authenticated; grant execute on function public.house_rooms_ok(r jsonb) to service_role;
revoke all on table public.house_seasons from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_seasons to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_seasons to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_seasons to service_role;
revoke all on function public.house_stats() from public, anon, authenticated, service_role; grant execute on function public.house_stats() to authenticated; grant execute on function public.house_stats() to service_role;
revoke all on function public.house_titles_unlocked(p_household uuid) from public, anon, authenticated, service_role; grant execute on function public.house_titles_unlocked(p_household uuid) to service_role;
revoke all on table public.house_trophies from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_trophies to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_trophies to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_trophies to service_role;
revoke all on table public.house_unlocks from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_unlocks to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_unlocks to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_unlocks to service_role;
revoke all on function public.house_video(p_op uuid) from public, anon, authenticated, service_role; grant execute on function public.house_video(p_op uuid) to authenticated; grant execute on function public.house_video(p_op uuid) to service_role;
revoke all on table public.house_video_days from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_video_days to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_video_days to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_video_days to service_role;
revoke all on table public.house_video_rounds from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_video_rounds to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_video_rounds to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_video_rounds to service_role;
revoke all on function public.house_video_state() from public, anon, authenticated, service_role; grant execute on function public.house_video_state() to authenticated; grant execute on function public.house_video_state() to service_role;
revoke all on table public.house_votes from public, anon, authenticated, service_role; grant MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.house_votes to anon; grant MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.house_votes to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_votes to service_role;
revoke all on table public.house_weeks from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_weeks to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_weeks to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.house_weeks to service_role;
revoke all on table public.households from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.households to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.households to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.households to service_role;
revoke all on table public.income_extras from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.income_extras to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.income_extras to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.income_extras to service_role;
revoke all on table public.incomes from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.incomes to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.incomes to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.incomes to service_role;
revoke all on function public.is_app_admin() from public, anon, authenticated, service_role; grant execute on function public.is_app_admin() to authenticated; grant execute on function public.is_app_admin() to service_role;
revoke all on function public.is_house_admin() from public, anon, authenticated, service_role; grant execute on function public.is_house_admin() to authenticated; grant execute on function public.is_house_admin() to service_role;
revoke all on table public.join_attempts from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.join_attempts to service_role;
revoke all on function public.join_household(p_code text, p_display_name text, p_avatar text) from public, anon, authenticated, service_role; grant execute on function public.join_household(p_code text, p_display_name text, p_avatar text) to authenticated; grant execute on function public.join_household(p_code text, p_display_name text, p_avatar text) to service_role;
revoke all on function public.league_board(p_ws date, p_league smallint, p_grp integer) from public, anon, authenticated, service_role; grant execute on function public.league_board(p_ws date, p_league smallint, p_grp integer) to service_role;
revoke all on function public.league_down_n(p_n integer) from public, anon, authenticated, service_role; grant execute on function public.league_down_n(p_n integer) to anon; grant execute on function public.league_down_n(p_n integer) to authenticated; grant execute on function public.league_down_n(p_n integer) to public; grant execute on function public.league_down_n(p_n integer) to service_role;
revoke all on table public.league_groups from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.league_groups to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.league_groups to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.league_groups to service_role;
revoke all on function public.league_marks() from public, anon, authenticated, service_role; grant execute on function public.league_marks() to anon; grant execute on function public.league_marks() to authenticated; grant execute on function public.league_marks() to public; grant execute on function public.league_marks() to service_role;
revoke all on function public.league_of_pts(p integer) from public, anon, authenticated, service_role; grant execute on function public.league_of_pts(p integer) to anon; grant execute on function public.league_of_pts(p integer) to authenticated; grant execute on function public.league_of_pts(p integer) to public; grant execute on function public.league_of_pts(p integer) to service_role;
revoke all on function public.league_zone_n(p_n integer) from public, anon, authenticated, service_role; grant execute on function public.league_zone_n(p_n integer) to anon; grant execute on function public.league_zone_n(p_n integer) to authenticated; grant execute on function public.league_zone_n(p_n integer) to public; grant execute on function public.league_zone_n(p_n integer) to service_role;
revoke all on function public.leave_household(p_household_id uuid) from public, anon, authenticated, service_role; grant execute on function public.leave_household(p_household_id uuid) to authenticated; grant execute on function public.leave_household(p_household_id uuid) to service_role;
revoke all on function public.link_goal_step(p_goal uuid, p_step text, p_link jsonb) from public, anon, authenticated, service_role; grant execute on function public.link_goal_step(p_goal uuid, p_step text, p_link jsonb) to authenticated; grant execute on function public.link_goal_step(p_goal uuid, p_step text, p_link jsonb) to service_role;
revoke all on function public.mark_guide_done(p_id text) from public, anon, authenticated, service_role; grant execute on function public.mark_guide_done(p_id text) to authenticated; grant execute on function public.mark_guide_done(p_id text) to service_role;
revoke all on table public.members from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.members to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.members to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.members to service_role;
revoke all on function public.merge_item_titles(p_from text[], p_to text) from public, anon, authenticated, service_role; grant execute on function public.merge_item_titles(p_from text[], p_to text) to authenticated; grant execute on function public.merge_item_titles(p_from text[], p_to text) to service_role;
revoke all on function public.money_review(p_t text, p_id uuid, p_op text, p_to uuid, p_note text, p_month date) from public, anon, authenticated, service_role; grant execute on function public.money_review(p_t text, p_id uuid, p_op text, p_to uuid, p_note text, p_month date) to authenticated; grant execute on function public.money_review(p_t text, p_id uuid, p_op text, p_to uuid, p_note text, p_month date) to service_role;
revoke all on function public.month_start_sp() from public, anon, authenticated, service_role; grant execute on function public.month_start_sp() to anon; grant execute on function public.month_start_sp() to authenticated; grant execute on function public.month_start_sp() to public; grant execute on function public.month_start_sp() to service_role;
revoke all on table public.movie_people from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.movie_people to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.movie_people to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.movie_people to service_role;
revoke all on table public.movies from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.movies to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.movies to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.movies to service_role;
revoke all on function public.my_house_titles() from public, anon, authenticated, service_role; grant execute on function public.my_house_titles() to authenticated; grant execute on function public.my_house_titles() to service_role;
revoke all on function public.my_household() from public, anon, authenticated, service_role; grant execute on function public.my_household() to authenticated; grant execute on function public.my_household() to service_role;
revoke all on function public.my_households() from public, anon, authenticated, service_role; grant execute on function public.my_households() to authenticated; grant execute on function public.my_households() to service_role;
revoke all on function public.my_perm(p_key text) from public, anon, authenticated, service_role; grant execute on function public.my_perm(p_key text) to authenticated; grant execute on function public.my_perm(p_key text) to service_role;
revoke all on function public.my_support_code() from public, anon, authenticated, service_role; grant execute on function public.my_support_code() to authenticated; grant execute on function public.my_support_code() to service_role;
revoke all on function public.new_invite_code() from public, anon, authenticated, service_role; grant execute on function public.new_invite_code() to service_role;
revoke all on function public.next_market_day(p_rep text, p_val integer, p_from date) from public, anon, authenticated, service_role; grant execute on function public.next_market_day(p_rep text, p_val integer, p_from date) to anon; grant execute on function public.next_market_day(p_rep text, p_val integer, p_from date) to authenticated; grant execute on function public.next_market_day(p_rep text, p_val integer, p_from date) to public; grant execute on function public.next_market_day(p_rep text, p_val integer, p_from date) to service_role;
revoke all on table public.nfce_falhas from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.nfce_falhas to service_role;
revoke all on table public.notes from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.notes to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.notes to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.notes to service_role;
revoke all on function public.notify_assign() from public, anon, authenticated, service_role; grant execute on function public.notify_assign() to service_role;
revoke all on function public.notify_bill_paid() from public, anon, authenticated, service_role; grant execute on function public.notify_bill_paid() to service_role;
revoke all on function public.notify_push() from public, anon, authenticated, service_role; grant execute on function public.notify_push() to service_role;
revoke all on function public.notify_vote() from public, anon, authenticated, service_role; grant execute on function public.notify_vote() to service_role;
revoke all on function public.open_gift() from public, anon, authenticated, service_role; grant execute on function public.open_gift() to authenticated; grant execute on function public.open_gift() to service_role;
revoke all on function public.person_group_size(p_ws date, p_league smallint, p_grp integer) from public, anon, authenticated, service_role; grant execute on function public.person_group_size(p_ws date, p_league smallint, p_grp integer) to service_role;
revoke all on table public.person_groups from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.person_groups to service_role;
revoke all on table public.person_leagues from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.person_leagues to service_role;
revoke all on function public.person_points(p_ws date) from public, anon, authenticated, service_role; grant execute on function public.person_points(p_ws date) to service_role;
revoke all on function public.person_public(p_uid uuid) from public, anon, authenticated, service_role; grant execute on function public.person_public(p_uid uuid) to service_role;
revoke all on function public.person_ranking() from public, anon, authenticated, service_role; grant execute on function public.person_ranking() to service_role;
revoke all on table public.person_trophies from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.person_trophies to service_role;
revoke all on function public.place_league_group(p_ws date, p_hid uuid) from public, anon, authenticated, service_role; grant execute on function public.place_league_group(p_ws date, p_hid uuid) to service_role;
revoke all on table public.pockets from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.pockets to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.pockets to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.pockets to service_role;
revoke all on function public.postpone_task(p_task_id uuid, p_skip boolean, p_op uuid) from public, anon, authenticated, service_role; grant execute on function public.postpone_task(p_task_id uuid, p_skip boolean, p_op uuid) to authenticated; grant execute on function public.postpone_task(p_task_id uuid, p_skip boolean, p_op uuid) to service_role;
revoke all on table public.precos_nota from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.precos_nota to service_role;
revoke all on function public.precos_regiao(p_ean text, p_perto text[], p_cnpj text, p_code text) from public, anon, authenticated, service_role; grant execute on function public.precos_regiao(p_ean text, p_perto text[], p_cnpj text, p_code text) to authenticated; grant execute on function public.precos_regiao(p_ean text, p_perto text[], p_cnpj text, p_code text) to service_role;
revoke all on function public.protect_plan() from public, anon, authenticated, service_role; grant execute on function public.protect_plan() to service_role;
revoke all on function public.prune_usage() from public, anon, authenticated, service_role; grant execute on function public.prune_usage() to service_role;
revoke all on function public.purchase_item_brand() from public, anon, authenticated, service_role; grant execute on function public.purchase_item_brand() to service_role;
revoke all on function public.purchase_item_repeat() from public, anon, authenticated, service_role; grant execute on function public.purchase_item_repeat() to service_role;
revoke all on table public.purchase_items from public, anon, authenticated, service_role; grant MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.purchase_items to anon; grant MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.purchase_items to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.purchase_items to service_role;
revoke all on function public.purchase_points() from public, anon, authenticated, service_role; grant execute on function public.purchase_points() to service_role;
revoke all on function public.purchase_recalc(p_purchase_id uuid) from public, anon, authenticated, service_role; grant execute on function public.purchase_recalc(p_purchase_id uuid) to service_role;
revoke all on function public.purchase_unpoints() from public, anon, authenticated, service_role; grant execute on function public.purchase_unpoints() to service_role;
revoke all on table public.purchases from public, anon, authenticated, service_role; grant DELETE, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.purchases to anon; grant DELETE, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE on table public.purchases to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.purchases to service_role;
revoke all on function public.push_config() from public, anon, authenticated, service_role; grant execute on function public.push_config() to service_role;
revoke all on table public.push_log from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.push_log to service_role;
revoke all on table public.push_queue from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.push_queue to service_role;
revoke all on table public.push_queue_id_seq from public, anon, authenticated, service_role; grant SELECT, UPDATE, USAGE on table public.push_queue_id_seq to service_role;
revoke all on function public.push_reach() from public, anon, authenticated, service_role; grant execute on function public.push_reach() to authenticated; grant execute on function public.push_reach() to service_role;
revoke all on table public.push_subscriptions from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.push_subscriptions to service_role;
revoke all on function public.rank_profile() from public, anon, authenticated, service_role; grant execute on function public.rank_profile() to service_role;
revoke all on function public.refresh_all_harmony() from public, anon, authenticated, service_role; grant execute on function public.refresh_all_harmony() to service_role;
revoke all on function public.remove_app_push(p_token text) from public, anon, authenticated, service_role; grant execute on function public.remove_app_push(p_token text) to authenticated; grant execute on function public.remove_app_push(p_token text) to service_role;
revoke all on table public.reward_claims from public, anon, authenticated, service_role; grant SELECT on table public.reward_claims to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.reward_claims to service_role;
revoke all on function public.reward_shop() from public, anon, authenticated, service_role; grant execute on function public.reward_shop() to authenticated; grant execute on function public.reward_shop() to service_role;
revoke all on function public.roll_missed_tasks() from public, anon, authenticated, service_role; grant execute on function public.roll_missed_tasks() to service_role;
revoke all on function public.save_app_push(p_token text, p_platform text) from public, anon, authenticated, service_role; grant execute on function public.save_app_push(p_token text, p_platform text) to authenticated; grant execute on function public.save_app_push(p_token text, p_platform text) to service_role;
revoke all on function public.save_purchase_item(p_purchase_id uuid, p_item_id uuid, p_title text, p_quantity text, p_price numeric, p_brand text) from public, anon, authenticated, service_role; grant execute on function public.save_purchase_item(p_purchase_id uuid, p_item_id uuid, p_title text, p_quantity text, p_price numeric, p_brand text) to authenticated; grant execute on function public.save_purchase_item(p_purchase_id uuid, p_item_id uuid, p_title text, p_quantity text, p_price numeric, p_brand text) to service_role;
revoke all on function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_ua text) from public, anon, authenticated, service_role; grant execute on function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_ua text) to authenticated; grant execute on function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_ua text) to service_role;
revoke all on function public.save_reward(p_id uuid, p_title text, p_cost integer, p_del boolean) from public, anon, authenticated, service_role; grant execute on function public.save_reward(p_id uuid, p_title text, p_cost integer, p_del boolean) to authenticated; grant execute on function public.save_reward(p_id uuid, p_title text, p_cost integer, p_del boolean) to service_role;
revoke all on function public.seen_announcements(p_ids uuid[]) from public, anon, authenticated, service_role; grant execute on function public.seen_announcements(p_ids uuid[]) to authenticated; grant execute on function public.seen_announcements(p_ids uuid[]) to service_role;
revoke all on function public.set_away(p_until date) from public, anon, authenticated, service_role; grant execute on function public.set_away(p_until date) to authenticated; grant execute on function public.set_away(p_until date) to service_role;
revoke all on function public.set_completion_minutes(p_completion_id uuid, p_minutes integer) from public, anon, authenticated, service_role; grant execute on function public.set_completion_minutes(p_completion_id uuid, p_minutes integer) to authenticated; grant execute on function public.set_completion_minutes(p_completion_id uuid, p_minutes integer) to service_role;
revoke all on function public.set_hide(p_hide text[]) from public, anon, authenticated, service_role; grant execute on function public.set_hide(p_hide text[]) to authenticated; grant execute on function public.set_hide(p_hide text[]) to service_role;
revoke all on function public.set_house_fx(p_usd numeric, p_eur numeric) from public, anon, authenticated, service_role; grant execute on function public.set_house_fx(p_usd numeric, p_eur numeric) to authenticated; grant execute on function public.set_house_fx(p_usd numeric, p_eur numeric) to service_role;
revoke all on function public.set_house_notify(p_household uuid, p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_house_notify(p_household uuid, p_on boolean) to authenticated; grant execute on function public.set_house_notify(p_household uuid, p_on boolean) to service_role;
revoke all on function public.set_house_push(p_household uuid, p_off text[]) from public, anon, authenticated, service_role; grant execute on function public.set_house_push(p_household uuid, p_off text[]) to authenticated; grant execute on function public.set_house_push(p_household uuid, p_off text[]) to service_role;
revoke all on function public.set_house_tz(p_tz text) from public, anon, authenticated, service_role; grant execute on function public.set_house_tz(p_tz text) to authenticated; grant execute on function public.set_house_tz(p_tz text) to service_role;
revoke all on function public.set_member_access(p_user_id uuid, p_role text, p_perms jsonb) from public, anon, authenticated, service_role; grant execute on function public.set_member_access(p_user_id uuid, p_role text, p_perms jsonb) to authenticated; grant execute on function public.set_member_access(p_user_id uuid, p_role text, p_perms jsonb) to service_role;
revoke all on function public.set_morning(p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_morning(p_on boolean) to authenticated; grant execute on function public.set_morning(p_on boolean) to service_role;
revoke all on function public.set_notify_done(p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_notify_done(p_on boolean) to authenticated; grant execute on function public.set_notify_done(p_on boolean) to service_role;
revoke all on function public.set_nudges(p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_nudges(p_on boolean) to authenticated; grant execute on function public.set_nudges(p_on boolean) to service_role;
revoke all on function public.set_order(p_key text, p_ids uuid[]) from public, anon, authenticated, service_role; grant execute on function public.set_order(p_key text, p_ids uuid[]) to authenticated; grant execute on function public.set_order(p_key text, p_ids uuid[]) to service_role;
revoke all on function public.set_origin(p_s text, p_m text, p_c text, p_r text, p_l text) from public, anon, authenticated, service_role; grant execute on function public.set_origin(p_s text, p_m text, p_c text, p_r text, p_l text) to authenticated; grant execute on function public.set_origin(p_s text, p_m text, p_c text, p_r text, p_l text) to service_role;
revoke all on function public.set_photo(p_path text) from public, anon, authenticated, service_role; grant execute on function public.set_photo(p_path text) to authenticated; grant execute on function public.set_photo(p_path text) to service_role;
revoke all on function public.set_purchase_discount(p_purchase_id uuid, p_discount numeric) from public, anon, authenticated, service_role; grant execute on function public.set_purchase_discount(p_purchase_id uuid, p_discount numeric) to authenticated; grant execute on function public.set_purchase_discount(p_purchase_id uuid, p_discount numeric) to service_role;
revoke all on function public.set_purchase_item_price(p_item_id uuid, p_price numeric) from public, anon, authenticated, service_role; grant execute on function public.set_purchase_item_price(p_item_id uuid, p_price numeric) to authenticated; grant execute on function public.set_purchase_item_price(p_item_id uuid, p_price numeric) to service_role;
revoke all on function public.set_push_cat(p_cat text, p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_push_cat(p_cat text, p_on boolean) to authenticated; grant execute on function public.set_push_cat(p_cat text, p_on boolean) to service_role;
revoke all on function public.set_push_prefs(p_cap integer, p_from integer, p_to integer) from public, anon, authenticated, service_role; grant execute on function public.set_push_prefs(p_cap integer, p_from integer, p_to integer) to authenticated; grant execute on function public.set_push_prefs(p_cap integer, p_from integer, p_to integer) to service_role;
revoke all on function public.set_rank_profile(p_name text) from public, anon, authenticated, service_role; grant execute on function public.set_rank_profile(p_name text) to authenticated; grant execute on function public.set_rank_profile(p_name text) to service_role;
revoke all on function public.set_rank_public(p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_rank_public(p_on boolean) to authenticated; grant execute on function public.set_rank_public(p_on boolean) to service_role;
revoke all on function public.set_share_prices(p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_share_prices(p_on boolean) to authenticated; grant execute on function public.set_share_prices(p_on boolean) to service_role;
revoke all on function public.set_shopping(p_on boolean) from public, anon, authenticated, service_role; grant execute on function public.set_shopping(p_on boolean) to authenticated; grant execute on function public.set_shopping(p_on boolean) to service_role;
revoke all on function public.set_tela(p_key text, p_cfg jsonb) from public, anon, authenticated, service_role; grant execute on function public.set_tela(p_key text, p_cfg jsonb) to authenticated; grant execute on function public.set_tela(p_key text, p_cfg jsonb) to service_role;
revoke all on table public.settlements from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.settlements to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.settlements to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.settlements to service_role;
revoke all on table public.shop_aisles from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_aisles to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_aisles to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_aisles to service_role;
revoke all on table public.shop_eans from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_eans to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_eans to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_eans to service_role;
revoke all on table public.shop_others from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_others to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_others to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shop_others to service_role;
revoke all on table public.shopping_items from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shopping_items to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shopping_items to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shopping_items to service_role;
revoke all on table public.shopping_templates from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shopping_templates to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shopping_templates to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.shopping_templates to service_role;
revoke all on function public.stamp_rules() from public, anon, authenticated, service_role; grant execute on function public.stamp_rules() to service_role;
revoke all on function public.start_vote(p_kind text, p_task_id uuid, p_change jsonb) from public, anon, authenticated, service_role; grant execute on function public.start_vote(p_kind text, p_task_id uuid, p_change jsonb) to authenticated; grant execute on function public.start_vote(p_kind text, p_task_id uuid, p_change jsonb) to service_role;
revoke all on table public.store_events from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.store_events to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.store_events to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.store_events to service_role;
revoke all on table public.store_prices from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.store_prices to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.store_prices to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.store_prices to service_role;
revoke all on function public.streak_state(p_user uuid, p_house uuid) from public, anon, authenticated, service_role; grant execute on function public.streak_state(p_user uuid, p_house uuid) to service_role;
revoke all on table public.support_codes from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.support_codes to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.support_codes to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.support_codes to service_role;
revoke all on function public.switch_household(p_household_id uuid) from public, anon, authenticated, service_role; grant execute on function public.switch_household(p_household_id uuid) to authenticated; grant execute on function public.switch_household(p_household_id uuid) to service_role;
revoke all on function public.sync_harmony() from public, anon, authenticated, service_role; grant execute on function public.sync_harmony() to authenticated; grant execute on function public.sync_harmony() to service_role;
revoke all on function public.task_opts_ok(o jsonb) from public, anon, authenticated, service_role; grant execute on function public.task_opts_ok(o jsonb) to authenticated; grant execute on function public.task_opts_ok(o jsonb) to service_role;
revoke all on table public.task_votes from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.task_votes to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.task_votes to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.task_votes to service_role;
revoke all on table public.tasks from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.tasks to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.tasks to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.tasks to service_role;
revoke all on function public.tela_ids(j jsonb) from public, anon, authenticated, service_role; grant execute on function public.tela_ids(j jsonb) to service_role;
revoke all on table public.templates from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.templates to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.templates to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.templates to service_role;
revoke all on table public.timed_alerts from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.timed_alerts to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.timed_alerts to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.timed_alerts to service_role;
revoke all on function public.touch_seen() from public, anon, authenticated, service_role; grant execute on function public.touch_seen() to authenticated; grant execute on function public.touch_seen() to service_role;
revoke all on function public.undo_complete(p_task_id uuid) from public, anon, authenticated, service_role; grant execute on function public.undo_complete(p_task_id uuid) to authenticated; grant execute on function public.undo_complete(p_task_id uuid) to service_role;
revoke all on table public.usage_daily from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.usage_daily to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.usage_daily to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.usage_daily to service_role;
revoke all on table public.usage_events from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.usage_events to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.usage_events to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.usage_events to service_role;
revoke all on table public.user_gifts from public, anon, authenticated, service_role; grant SELECT on table public.user_gifts to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_gifts to service_role;
revoke all on table public.user_origins from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_origins to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_origins to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_origins to service_role;
revoke all on table public.user_plans from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_plans to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_plans to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_plans to service_role;
revoke all on table public.user_state from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.user_state to service_role;
revoke all on function public.valid_points(p_from date, p_to date) from public, anon, authenticated, service_role; grant execute on function public.valid_points(p_from date, p_to date) to service_role;
revoke all on function public.vote_task_points(p_task_id uuid, p_points integer) from public, anon, authenticated, service_role; grant execute on function public.vote_task_points(p_task_id uuid, p_points integer) to service_role;
revoke all on table public.week_checks from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.week_checks to anon; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.week_checks to authenticated; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.week_checks to service_role;
revoke all on function public.week_start_sp(p_at timestamp with time zone) from public, anon, authenticated, service_role; grant execute on function public.week_start_sp(p_at timestamp with time zone) to anon; grant execute on function public.week_start_sp(p_at timestamp with time zone) to authenticated; grant execute on function public.week_start_sp(p_at timestamp with time zone) to public; grant execute on function public.week_start_sp(p_at timestamp with time zone) to service_role;
revoke all on table public.write_quota from public, anon, authenticated, service_role; grant DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table public.write_quota to service_role;
grant UPDATE (name, market_day, week_goal, week_prize, prize_mode, market_time, goal_mode, market_budget, rules, market_repeat, market_repeat_val, market_rep_time, lives_alone, avatar, rank_public, frame, banner, house_title, market_budget_period, market_budget_extra, market_budget_extra_from, money_plan, rooms, aisle_orders, market_store) on table public.households to authenticated;
grant UPDATE (display_name, avatar, title, border, steps_stage, notify, pix) on table public.members to authenticated;
grant UPDATE (purchased_on, store) on table public.purchases to authenticated;

-- ======================================================================
-- 13. Permissões nos esquemas (2)
-- ======================================================================
revoke all on schema private from public, anon, authenticated, service_role; grant usage on schema private to authenticated;
revoke all on schema public from public, anon, authenticated, service_role; grant usage on schema public to anon; grant usage on schema public to authenticated; grant usage on schema public to pg_database_owner; grant create on schema public to pg_database_owner; grant usage on schema public to service_role; grant usage on schema public to public;

-- ======================================================================
-- 15. Tempo real (publicação supabase_realtime) (31)
-- ======================================================================
do $$ begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;
alter publication supabase_realtime add table only public.bill_payments;
alter publication supabase_realtime add table only public.bill_shares;
alter publication supabase_realtime add table only public.bills;
alter publication supabase_realtime add table only public.car_items;
alter publication supabase_realtime add table only public.cars;
alter publication supabase_realtime add table only public.completions;
alter publication supabase_realtime add table only public.duo_missions;
alter publication supabase_realtime add table only public.events;
alter publication supabase_realtime add table only public.expenses;
alter publication supabase_realtime add table only public.fuel_logs;
alter publication supabase_realtime add table only public.goal_entries;
alter publication supabase_realtime add table only public.goals;
alter publication supabase_realtime add table only public.house_posts;
alter publication supabase_realtime add table only public.house_votes;
alter publication supabase_realtime add table only public.households;
alter publication supabase_realtime add table only public.members;
alter publication supabase_realtime add table only public.movie_people;
alter publication supabase_realtime add table only public.movies;
alter publication supabase_realtime add table only public.notes;
alter publication supabase_realtime add table only public.purchase_items;
alter publication supabase_realtime add table only public.purchases;
alter publication supabase_realtime add table only public.settlements;
alter publication supabase_realtime add table only public.shop_aisles;
alter publication supabase_realtime add table only public.shop_eans;
alter publication supabase_realtime add table only public.shop_others;
alter publication supabase_realtime add table only public.shopping_items;
alter publication supabase_realtime add table only public.shopping_templates;
alter publication supabase_realtime add table only public.store_prices;
alter publication supabase_realtime add table only public.tasks;
alter publication supabase_realtime add table only public.templates;
alter publication supabase_realtime add table only public.week_checks;

-- ======================================================================
-- 16. Buckets do Storage (2)
-- ======================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('avatars', 'avatars', 'f', 2097152, '{image/jpeg,image/png,image/webp}') on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('backups', 'backups', 'f', null, NULL) on conflict (id) do nothing;

-- ======================================================================
-- 17. Agendamentos (pg_cron; URL e segredo vêm do Vault) (16)
-- ======================================================================
select cron.schedule('casa-backup-diario', '0 6 * * *', '
      select net.http_post(
        url := replace((select decrypted_secret from vault.decrypted_secrets where name = ''casa_push_url''), ''/push'', ''/backup''),
        headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-casa-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''casa_hook_secret'')),
        body := ''{}''::jsonb, timeout_milliseconds := 60000)
    ');
select cron.schedule('casa-compras-repetir', '10 9 * * *', 'select add_repeat_items()');
select cron.schedule('casa-fim-de-tarde-18h', '0 21 * * *', '
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = ''casa_push_url''),
        headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-casa-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''casa_hook_secret'')),
        body := ''{"type":"evening","slot":"deadline"}''::jsonb)
    ');
select cron.schedule('casa-harmonia-semanal', '0 3 * * 1', 'select refresh_all_harmony()');
select cron.schedule('casa-lembretes-5min', '*/5 * * * *', '
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = ''casa_push_url''),
        headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-casa-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''casa_hook_secret'')),
        body := ''{"type":"remind"}''::jsonb)
    ');
select cron.schedule('casa-limpeza-uso', '30 6 * * *', 'select prune_usage()');
select cron.schedule('casa-mercado-fixo', '5 3 * * *', 'select advance_market_days()');
select cron.schedule('casa-noite-19h', '0 22 * * *', '
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = ''casa_push_url''),
        headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-casa-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''casa_hook_secret'')),
        body := ''{"type":"evening","slot":"plan"}''::jsonb)
    ');
select cron.schedule('casa-noite-20h', '0 23 * * *', '
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = ''casa_push_url''),
        headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-casa-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''casa_hook_secret'')),
        body := ''{"type":"evening","slot":"streak"}''::jsonb)
    ');
select cron.schedule('casa-outras-repetir', '12 9 * * *', 'select add_repeat_others()');
select cron.schedule('casa-ranking-semanal', '5 3 * * 1', 'select close_person_week();');
select cron.schedule('casa-repetidas-perdidas', '1 3 * * *', 'select roll_missed_tasks()');
select cron.schedule('casa-resumo-8h', '0 11 * * *', '
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = ''casa_push_url''),
    headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-casa-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''casa_hook_secret'')),
    body := ''{"type":"daily"}''::jsonb)
');
select cron.schedule('homya-avisos-1min', '* * * * *', '
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = ''casa_push_url''),
        headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-casa-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''casa_hook_secret'')),
        body := ''{"type":"alerts"}''::jsonb)
      where exists (select 1 from timed_alerts where next_at <= now())
    ');
select cron.schedule('homya-liga-mensal', '5 3 1 * *', 'select close_house_month();');
select cron.schedule('homya-moedas', '15 6 * * *', 'select private.coin_award()');

-- ======================================================================
-- 18. Comentários (1)
-- ======================================================================
comment on column public.bill_payments.left_unpaid is 'A pessoa deixou este mês sem pagar: não segue como atrasada (v176)';
