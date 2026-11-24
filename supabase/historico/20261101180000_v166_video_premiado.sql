-- v166: o vídeo premiado (Gus, 01/11). Só no banco do app novo (homya-app); o PWA não tem anúncio.
-- 1. Surpresa do dia: com os anúncios ligados (app_config.flags.anuncios), os pontos do uso enchem a barra só no Plus;
--    no Grátis, só os vídeos. Cada vídeo vale 50 dos 150 (3 vídeos abrem uma surpresa); no Plus os vídeos somam aos pontos.
--    Com os anúncios desligados, tudo fica como antes (os pontos valem para todo mundo).
-- 2. Surpresa da casa: um vídeo por morador por dia; com 3, a casa ganha a próxima borda vd1..vd8 (house_unlocks "frame:vdN").
-- Limites: 3 vídeos por pessoa por dia na surpresa do dia, 1 por pessoa por dia na da casa, dependente não entra.
-- Sem a verificação no servidor do AdMob por enquanto (fica para quando o app estiver na loja): o limite diário segura o abuso.

alter table public.user_state
  add column if not exists gift_videos smallint not null default 0,
  add column if not exists gift_videos_on date;

-- a rodada da surpresa da casa numa tabela própria (mudar households dispara as travas e a releitura da casa inteira)
create table if not exists public.house_video_rounds (
  household_id uuid primary key references public.households(id) on delete cascade,
  feitos smallint not null default 0
);
alter table public.house_video_rounds enable row level security;
create policy house_video_rounds_read on public.house_video_rounds for select to authenticated using (household_id = public.my_household());

create table if not exists public.house_video_days (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  on_day date not null,
  primary key (household_id, user_id, on_day)
);
alter table public.house_video_days enable row level security;
create policy house_video_days_read on public.house_video_days for select to authenticated using (household_id = public.my_household());

create or replace function private.plus_de(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_plans where user_id = p_user and tier in ('plus', 'max') and (lifetime or until is null or until > now()))
$$;

create or replace function private.anuncios_ligados() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (value ->> 'anuncios')::boolean from app_config where key = 'flags'), false)
$$;

-- os pontos do uso valem para a surpresa? (no Plus, ou com os anúncios desligados)
create or replace function private.pontos_da_surpresa(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select private.plus_de(p_user) or not private.anuncios_ligados()
$$;

-- os vídeos de hoje (zera na virada do dia)
create or replace function private.videos_de_hoje(s public.user_state) returns int
language sql stable as $$
  select case when s.gift_videos_on = (now() at time zone 'America/Sao_Paulo')::date then s.gift_videos else 0 end
$$;

create or replace function public.gift_state()
 returns json language plpgsql security definer set search_path to 'public'
as $function$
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
end $function$;

-- um vídeo visto na surpresa do dia
create or replace function public.gift_video(p_op uuid default null)
 returns json language plpgsql security definer set search_path to 'public'
as $function$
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
end $function$;

create or replace function public.open_gift()
 returns json language plpgsql security definer set search_path to 'public'
as $function$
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
end $function$;

-- a surpresa da casa: quantos vídeos na rodada e se você já somou hoje
create or replace function public.house_video_state()
 returns json language sql stable security definer set search_path to 'public'
as $function$
  select json_build_object(
    'feitos', coalesce((select feitos from house_video_rounds where household_id = public.my_household()), 0),
    'euHoje', exists (select 1 from house_video_days d where d.household_id = public.my_household() and d.user_id = auth.uid()
                      and d.on_day = (now() at time zone 'America/Sao_Paulo')::date))
$function$;

-- a sua parte de hoje na surpresa da casa; com 3, sai a próxima borda vd1..vd8
create or replace function public.house_video(p_op uuid default null)
 returns json language plpgsql security definer set search_path to 'public'
as $function$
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
end $function$;

revoke all on function public.gift_video(uuid), public.house_video(uuid), public.house_video_state() from public, anon;
grant execute on function public.gift_video(uuid), public.house_video(uuid), public.house_video_state() to authenticated;
