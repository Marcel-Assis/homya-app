-- v220: aceite de dados de saúde (LGPD art. 11; P0 da avaliação crítica, F-011, Gus 12/12/2026, print s1, DEC-M-104).
-- Ciclo, humor e remédios são dados de saúde: o app pede o aceite antes de guardar o primeiro. O aceite fica aqui, com a data.
-- 1) private.aceites: um aceite por pessoa e por tipo ('saude'), com quando aceitou e quando tirou. RLS ligado, sem acesso direto.
-- 2) aceite_saude(): o aceite da própria pessoa ({ aceito, em }).
-- 3) set_aceite_saude(p_aceito): aceitar grava a data; tirar o aceite grava a data e apaga os dados de saúde da pessoa:
--    os hábitos de ciclo e humor que ela criou (goals.kind 'cycle' e 'mood'; os registros vão junto, on delete cascade) e os
--    remédios que ela criou (tasks com opts.rem, e as vezes marcadas deles em completions). Devolve quantos itens apagou.
-- 4) A regra também no banco (achado do Codex no PR #457): criar hábito de ciclo ou humor, ou remédio, sem o aceite é recusado
--    (gatilhos em goals e tasks), venha do app, da Mya ou do conector. Só vale com login (auth.uid()); o service_role passa.
-- Nenhuma tabela existente muda. Desfazer: drop function public.set_aceite_saude(boolean); drop function public.aceite_saude();
--   drop trigger aceite_saude_goals on goals; drop trigger aceite_saude_tasks on tasks; drop function private.exige_aceite_saude_goals(); drop function private.exige_aceite_saude_tasks();
--   drop table private.aceites. (O que foi apagado ao tirar o aceite não volta: está nos backups diários do R2.)

create table if not exists private.aceites (
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('saude')),
  aceito_em timestamptz,
  retirado_em timestamptz,
  primary key (user_id, tipo)
);
alter table private.aceites enable row level security;
revoke all on private.aceites from public, anon, authenticated;

create or replace function public.aceite_saude()
returns jsonb
language sql
stable
security definer
set search_path = public, private
as $$
  select jsonb_build_object(
    'aceito', coalesce(a.aceito_em is not null and (a.retirado_em is null or a.retirado_em < a.aceito_em), false),
    'em', a.aceito_em)
  from (select 1) x
  left join private.aceites a on a.user_id = auth.uid() and a.tipo = 'saude';
$$;
revoke all on function public.aceite_saude() from public, anon;
grant execute on function public.aceite_saude() to authenticated;

create or replace function public.set_aceite_saude(p_aceito boolean)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  eu uuid := auth.uid();
  n integer := 0;
  m integer := 0;
begin
  if eu is null then
    raise exception 'sem login' using errcode = '42501';
  end if;
  if p_aceito then
    insert into private.aceites (user_id, tipo, aceito_em, retirado_em) values (eu, 'saude', now(), null)
    on conflict (user_id, tipo) do update set aceito_em = now(), retirado_em = null;
    return 0;
  end if;
  insert into private.aceites (user_id, tipo, aceito_em, retirado_em) values (eu, 'saude', null, now())
  on conflict (user_id, tipo) do update set retirado_em = now();
  delete from goals where created_by = eu and kind in ('cycle', 'mood');
  get diagnostics n = row_count;
  -- as vezes marcadas dos remédios também (completions.task_id ficaria null, com o nome do remédio)
  delete from completions where task_id in (select id from tasks where created_by = eu and opts ? 'rem');
  delete from tasks where created_by = eu and opts ? 'rem';
  get diagnostics m = row_count;
  return n + m;
end $$;
revoke all on function public.set_aceite_saude(boolean) from public, anon;
grant execute on function public.set_aceite_saude(boolean) to authenticated;

create or replace function private.tem_aceite_saude(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select exists (select 1 from private.aceites a where a.user_id = p_user and a.tipo = 'saude'
    and a.aceito_em is not null and (a.retirado_em is null or a.retirado_em < a.aceito_em));
$$;
revoke all on function private.tem_aceite_saude(uuid) from public, anon, authenticated;

-- um gatilho para cada tabela: em plpgsql, "new.kind" numa linha de tasks quebra mesmo depois de um "and" falso
create or replace function private.exige_aceite_saude_goals()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if auth.uid() is not null and new.kind in ('cycle', 'mood') and not private.tem_aceite_saude(auth.uid()) then
    raise exception 'sem aceite de dados de saude' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.exige_aceite_saude_goals() from public, anon, authenticated;

create or replace function private.exige_aceite_saude_tasks()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if auth.uid() is not null and coalesce(new.opts ? 'rem', false) and not private.tem_aceite_saude(auth.uid()) then
    raise exception 'sem aceite de dados de saude' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.exige_aceite_saude_tasks() from public, anon, authenticated;

drop trigger if exists aceite_saude_goals on goals;
create trigger aceite_saude_goals before insert on goals for each row execute function private.exige_aceite_saude_goals();
drop trigger if exists aceite_saude_tasks on tasks;
create trigger aceite_saude_tasks before insert on tasks for each row execute function private.exige_aceite_saude_tasks();
drop function if exists private.exige_aceite_saude();
