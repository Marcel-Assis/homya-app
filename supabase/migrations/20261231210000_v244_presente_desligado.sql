-- v244: o presente de 14 dias do Plus fica desligado (Marcel 31/12/2026, thread "Dar o Plus pelo painel de administração", DEC-M-262).
-- O Plus passa a vir só da loja ou do painel do admin. abrir_presente só abre com app_config.flags.presente = true; sem a chave, responde
-- 'desligado'. Quem já tem o presente aberto continua até a data. O resto da função é igual à v202.
-- Desfazer: ligar flags.presente em app_config (e PRESENTE_LIGADO em src/dados/regras/planos.ts), ou voltar abrir_presente à v202.

create or replace function public.abrir_presente()
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_casa uuid; v_ate timestamptz := now() + interval '14 days';
begin
  if v_uid is null then raise exception 'sem login' using errcode = '42501'; end if;
  if not exists (select 1 from public.app_config c where c.key = 'flags' and c.value -> 'presente' = 'true'::jsonb) then
    return jsonb_build_object('ok', false, 'motivo', 'desligado');
  end if;
  perform pg_advisory_xact_lock(hashtext('homya.presente'));
  if private.plus_de(v_uid) then return jsonb_build_object('ok', false, 'motivo', 'ja_tem_plus'); end if;
  if exists (select 1 from private.presentes p where p.user_id = v_uid
             or p.household_id in (select m.household_id from public.members m where m.user_id = v_uid)) then
    return jsonb_build_object('ok', false, 'motivo', 'ja_usou');
  end if;
  select m.household_id into v_casa from public.members m where m.user_id = v_uid limit 1;
  insert into private.presentes(user_id, household_id) values (v_uid, v_casa);
  insert into public.user_plans(user_id, tier, until, lifetime, source, teste, casa, note, updated_at)
    values (v_uid, 'plus', v_ate, false, 'presente', true, true, 'presente de 14 dias', now())
    on conflict (user_id) do update set tier = 'plus', until = v_ate, lifetime = false, source = 'presente', teste = true, casa = true,
      note = 'presente de 14 dias', updated_at = now()
    where not public.user_plans.lifetime and public.user_plans.until is not null and public.user_plans.until <= now();
  return jsonb_build_object('ok', true, 'ate', v_ate);
end $function$;
revoke all on function public.abrir_presente() from public, anon;
grant execute on function public.abrir_presente() to authenticated, service_role;
