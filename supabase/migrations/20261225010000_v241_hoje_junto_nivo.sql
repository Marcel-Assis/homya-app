-- v241: Hoje junto com o Nivo (Gus 24/12/2026 23:16Z a 23:17Z, ok aos prints 25/12 01:24Z; DEC-M-241; combinado integracao-homya v9,
-- seção 10). Quem usa os dois apps vê no Hoje de um o que tem para fazer no outro.
-- 1. public.nivo_ligacao: a pessoa ligou o Hoje junto e onde quer ver tudo (no Homya, no Nivo ou nos dois). Uma linha por pessoa.
-- 2. public.nivo_hoje: os passos e hábitos de hoje que o Nivo manda (só títulos, área e minutos). Só a própria pessoa lê: não tem
--    household_id, fica fora da leitura da casa, da Mya e do conector, e não conta na Liga.
-- 3. Funções: o Nivo (pela homya-mcp, com o token dele, que é o da pessoa) liga, troca a lista do dia e pega o que a pessoa marcou
--    no Homya; o app do Homya marca, muda a escolha e desliga. Todas só mexem nas linhas de auth.uid().
-- Desfazer: drop function public.nivo_ligar(text), public.nivo_escolher(text), public.nivo_desligar(), public.nivo_trocar_hoje(date, jsonb),
--   public.nivo_marcar(text, boolean), public.nivo_pegar_mudancas(); drop table public.nivo_hoje, public.nivo_ligacao.

create table if not exists public.nivo_ligacao (
  user_id uuid primary key references auth.users(id) on delete cascade,
  onde text not null default 'homya' check (onde in ('homya', 'nivo', 'dois')),
  ligado_em timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.nivo_ligacao enable row level security;
revoke all on public.nivo_ligacao from public, anon, authenticated;
grant select on public.nivo_ligacao to authenticated;
drop policy if exists nivo_ligacao_minha on public.nivo_ligacao;
create policy nivo_ligacao_minha on public.nivo_ligacao for select to authenticated using (user_id = (select auth.uid()));

create table if not exists public.nivo_hoje (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  dia date not null,
  titulo text not null check (char_length(titulo) between 1 and 120),
  area text check (area is null or char_length(area) <= 40),
  minutos smallint check (minutos is null or minutos between 0 and 1440),
  tipo text not null check (tipo in ('passo', 'habito')),
  feito boolean not null default false,
  -- a pessoa marcou (ou desmarcou) no Homya e o Nivo ainda não pegou: enquanto não pega, a marca do Homya vale
  mudou_no_homya_em timestamptz,
  ordem smallint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.nivo_hoje enable row level security;
revoke all on public.nivo_hoje from public, anon, authenticated;
grant select on public.nivo_hoje to authenticated;
drop policy if exists nivo_hoje_minha on public.nivo_hoje;
create policy nivo_hoje_minha on public.nivo_hoje for select to authenticated using (user_id = (select auth.uid()));

-- ligar (o Nivo chama depois do Entrar com o Homya); ligar de novo só confirma, sem mudar a escolha já feita
create or replace function public.nivo_ligar(p_onde text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if auth.uid() is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  if p_onde is not null and p_onde not in ('homya', 'nivo', 'dois') then raise exception 'escolha inválida' using errcode = '23514'; end if;
  insert into public.nivo_ligacao (user_id, onde) values (auth.uid(), coalesce(p_onde, 'homya'))
    on conflict (user_id) do update set onde = coalesce(p_onde, public.nivo_ligacao.onde), updated_at = now()
    returning onde into v;
  return v;
end $$;

-- onde ver tudo (o app do Homya e o Nivo); sem ligação, não faz nada
create or replace function public.nivo_escolher(p_onde text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  if p_onde not in ('homya', 'nivo', 'dois') then raise exception 'escolha inválida' using errcode = '23514'; end if;
  update public.nivo_ligacao set onde = p_onde, updated_at = now() where user_id = auth.uid();
end $$;

-- desligar num app desliga nos dois: some a ligação e a lista do Nivo guardada aqui
create or replace function public.nivo_desligar()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  delete from public.nivo_hoje where user_id = auth.uid();
  delete from public.nivo_ligacao where user_id = auth.uid();
end $$;

-- a lista de hoje do Nivo: troca a do dia inteira (até 40 itens). O que a pessoa mudou no Homya e o Nivo ainda não pegou fica como
-- está no Homya. Sem ligação, recusa (o Nivo sabe que foi desligado).
create or replace function public.nivo_trocar_hoje(p_dia date, p_itens jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  if not exists (select 1 from public.nivo_ligacao where user_id = auth.uid()) then raise exception 'sem ligação' using errcode = 'P0002'; end if;
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) > 40 then raise exception 'lista inválida' using errcode = '23514'; end if;
  delete from public.nivo_hoje h where h.user_id = auth.uid()
    and (h.dia <> p_dia or not exists (select 1 from jsonb_array_elements(p_itens) x where left(x->>'id', 80) = h.id));
  insert into public.nivo_hoje (user_id, id, dia, titulo, area, minutos, tipo, feito, ordem)
    select auth.uid(), left(x->>'id', 80), p_dia, left(x->>'titulo', 120), nullif(left(x->>'area', 40), ''),
           case when (x->>'minutos') ~ '^\d{1,4}$' then least((x->>'minutos')::int, 1440)::smallint end,
           x->>'tipo', coalesce((x->>'feito')::boolean, false), (o - 1)::smallint
    from jsonb_array_elements(p_itens) with ordinality as t(x, o)
    on conflict (user_id, id) do update set dia = excluded.dia, titulo = excluded.titulo, area = excluded.area, minutos = excluded.minutos,
      tipo = excluded.tipo, ordem = excluded.ordem, updated_at = now(),
      feito = case when public.nivo_hoje.mudou_no_homya_em is null then excluded.feito else public.nivo_hoje.feito end;
  get diagnostics n = row_count;
  return n;
end $$;

-- o app do Homya marca (ou desmarca) um passo do Nivo
create or replace function public.nivo_marcar(p_id text, p_feito boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  update public.nivo_hoje set feito = p_feito, mudou_no_homya_em = now(), updated_at = now() where user_id = auth.uid() and id = p_id;
end $$;

-- o Nivo pega o que a pessoa marcou no Homya e limpa a marca (o Nivo grava do lado dele)
create or replace function public.nivo_pegar_mudancas()
returns table (id text, feito boolean, em timestamptz) language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  return query
    update public.nivo_hoje h set mudou_no_homya_em = null
    from (select x.id, x.mudou_no_homya_em from public.nivo_hoje x where x.user_id = auth.uid() and x.mudou_no_homya_em is not null for update) a
    where h.user_id = auth.uid() and h.id = a.id
    returning h.id, h.feito, a.mudou_no_homya_em;
end $$;

revoke all on function public.nivo_ligar(text), public.nivo_escolher(text), public.nivo_desligar(), public.nivo_trocar_hoje(date, jsonb),
  public.nivo_marcar(text, boolean), public.nivo_pegar_mudancas() from public, anon;
grant execute on function public.nivo_ligar(text), public.nivo_escolher(text), public.nivo_desligar(), public.nivo_trocar_hoje(date, jsonb),
  public.nivo_marcar(text, boolean), public.nivo_pegar_mudancas() to authenticated;
