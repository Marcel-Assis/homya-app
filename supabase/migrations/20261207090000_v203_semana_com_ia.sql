-- v203: a semana com a IA (Gus 06/12/2026 20:33Z e cartão das 20:36Z, DEC-M-054): toda semana a IA escreve, para cada pessoa, como
-- foi a semana em cada área e o que melhorar pelo objetivo dela, sem gastar os pedidos do plano. Grátis: resumo e 1 sugestão;
-- Plus: todas as áreas. Roda no domingo às 19h (Brasília) pela função semana-ia, com o Haiku e um teto de custo próprio.
-- 1. private.semana_pref: os objetivos escolhidos nas boas-vindas e o ok da pessoa para a IA ler a semana (regra 5.1.2 da Apple: sem
--    o ok, nada vai para a IA). A pessoa grava pelo app (set_semana_ia).
-- 2. public.semanas_ia: o texto de cada semana, que só a própria pessoa lê.
-- 3. private.resumo_da_semana: só números e nomes (tarefas, contas, gastos, hábitos), o que vai para a IA.
-- 4. semana_ia_alvos / semana_ia_gravar: só a função semana-ia (service_role) chama. Teto do mês em semana_ia_alvos.
-- 5. cron no domingo 22h UTC (19h de Brasília), como os outros (casa_push_url e casa_hook_secret do Vault).
-- Desfazer: select cron.unschedule('homya-semana-ia'); drop das funções e tabelas novas.

create table if not exists private.semana_pref (
  user_id uuid primary key references auth.users(id) on delete cascade,
  objetivos text[] not null default '{}',
  ligada boolean not null default false,
  em timestamptz not null default now()
);
alter table private.semana_pref enable row level security;
revoke all on private.semana_pref from public, anon, authenticated;

create table if not exists public.semanas_ia (
  user_id uuid not null references auth.users(id) on delete cascade,
  semana date not null,
  texto jsonb not null,
  completo boolean not null default false,
  custo_micro bigint not null default 0 check (custo_micro >= 0),
  criado_em timestamptz not null default now(),
  primary key (user_id, semana)
);
alter table public.semanas_ia enable row level security;
revoke all on public.semanas_ia from public, anon, authenticated;
grant select on public.semanas_ia to authenticated;
drop policy if exists semanas_ia_minha on public.semanas_ia;
create policy semanas_ia_minha on public.semanas_ia for select to authenticated using (user_id = (select auth.uid()));

-- o app grava o ok e os objetivos (os mesmos valores das boas-vindas, regras/boasvindas.ts METAS)
create or replace function public.set_semana_ia(p_ligada boolean, p_objetivos text[] default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'não autenticado' using errcode = '42501'; end if;
  if p_objetivos is not null and (cardinality(p_objetivos) > 9 or not p_objetivos <@ array['lembrar', 'dividir', 'mercado', 'contas', 'gastos', 'juntar', 'cuidar', 'agenda', 'grande']) then
    raise exception 'objetivo inválido' using errcode = '23514';
  end if;
  insert into private.semana_pref (user_id, ligada, objetivos) values (auth.uid(), p_ligada, coalesce(p_objetivos, '{}'))
    on conflict (user_id) do update set ligada = excluded.ligada,
      objetivos = coalesce(p_objetivos, private.semana_pref.objetivos), em = now();
end $$;
revoke all on function public.set_semana_ia(boolean, text[]) from public, anon;
grant execute on function public.set_semana_ia(boolean, text[]) to authenticated;

-- a semana da pessoa em números (de segunda a domingo); nada de texto livre além dos nomes dos hábitos
create or replace function private.resumo_da_semana(p_user uuid, p_de date)
returns jsonb language sql stable security definer set search_path = '' as $$
  with casas as (select m.household_id from public.members m where m.user_id = p_user),
  sem as (select p_de as de, p_de + 6 as ate)
  select jsonb_build_object(
    'tarefas_feitas', (select count(*) from public.completions c, sem where c.user_id = p_user and c.completed_at::date between sem.de and sem.ate),
    'tarefas_no_prazo', (select count(*) from public.completions c, sem where c.user_id = p_user and c.on_time and c.completed_at::date between sem.de and sem.ate),
    'tarefas_da_casa', (select count(*) from public.completions c, sem where c.household_id in (select household_id from casas) and not c.private and c.completed_at::date between sem.de and sem.ate),
    'tarefas_atrasadas', (select count(*) from public.tasks t, sem where t.household_id in (select household_id from casas) and t.status <> 'done'
                            and coalesce(t.assigned_to, t.created_by) = p_user and t.due_date < sem.ate),
    'contas_pagas', (select count(*) from public.bill_payments b, sem where b.household_id in (select household_id from casas) and b.paid and b.paid_on between sem.de and sem.ate),
    'gastos', (select count(*) from public.expenses e, sem where e.user_id = p_user and e.day between sem.de and sem.ate),
    'gastos_total', (select coalesce(sum(e.amount), 0) from public.expenses e, sem where e.user_id = p_user and e.day between sem.de and sem.ate),
    'gastos_semana_anterior', (select coalesce(sum(e.amount), 0) from public.expenses e, sem where e.user_id = p_user and e.day between sem.de - 7 and sem.de - 1),
    'categoria_que_mais_gastou', (select e.category from public.expenses e, sem where e.user_id = p_user and e.day between sem.de and sem.ate and e.category is not null
                                    group by e.category order by sum(e.amount) desc limit 1),
    'habitos', coalesce((select jsonb_agg(jsonb_build_object('nome', left(g.title, 40), 'registros', (select count(*) from public.goal_entries x, sem
                            where x.goal_id = g.id and x.user_id = p_user and x.on_day between sem.de and sem.ate)))
                         from (select * from public.goals g where g.created_by = p_user and g.status = 'active' and g.kind not in ('meta', 'rotina')
                               order by g.created_at limit 8) g), '[]'::jsonb)
  )
$$;
revoke all on function private.resumo_da_semana(uuid, date) from public, anon, authenticated;

-- quem recebe nesta semana: deu o ok, ainda não tem o texto da semana e o teto do mês não passou
create or replace function public.semana_ia_alvos(p_de date, p_teto_micro bigint, p_limite integer default 500)
returns table (user_id uuid, plus boolean, objetivos text[], resumo jsonb)
language plpgsql security definer set search_path = '' as $$
begin
  if (select coalesce(sum(s.custo_micro), 0) from public.semanas_ia s where s.criado_em >= date_trunc('month', now())) >= p_teto_micro then
    return;
  end if;
  return query
    select p.user_id, private.plus_de(p.user_id), p.objetivos, private.resumo_da_semana(p.user_id, p_de)
    from private.semana_pref p
    where p.ligada and not exists (select 1 from public.semanas_ia s where s.user_id = p.user_id and s.semana = p_de)
    order by p.user_id limit p_limite;
end $$;
revoke all on function public.semana_ia_alvos(date, bigint, integer) from public, anon, authenticated;
grant execute on function public.semana_ia_alvos(date, bigint, integer) to service_role;

create or replace function public.semana_ia_gravar(p_user uuid, p_semana date, p_texto jsonb, p_completo boolean, p_custo bigint)
returns void language sql security definer set search_path = '' as $$
  insert into public.semanas_ia (user_id, semana, texto, completo, custo_micro) values (p_user, p_semana, p_texto, p_completo, greatest(0, p_custo))
    on conflict (user_id, semana) do nothing
$$;
revoke all on function public.semana_ia_gravar(uuid, date, jsonb, boolean, bigint) from public, anon, authenticated;
grant execute on function public.semana_ia_gravar(uuid, date, jsonb, boolean, bigint) to service_role;

-- domingo 22h UTC = 19h de Brasília (a mesma URL e o mesmo segredo dos outros agendamentos, trocando /push por /semana-ia)
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('homya-semana-ia', '0 22 * * 0', $cron$
      select net.http_post(
        url := replace((select decrypted_secret from vault.decrypted_secrets where name = 'casa_push_url'), '/push', '/semana-ia'),
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-casa-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'casa_hook_secret')),
        body := '{}'::jsonb, timeout_milliseconds := 150000)
    $cron$);
  end if;
end $$;
