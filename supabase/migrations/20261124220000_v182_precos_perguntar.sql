-- v182: compartilhar os preços das notas passa a ser uma pergunta (F-022, decisão do Gus DEC-M-002, 24/11/2026; layout e
-- aplicação aprovados por ele na thread do R1). Antes vinha ligado sem perguntar.
--
-- user_state.share_prices: null = ainda não respondeu (o app pergunta na confirmação da próxima nota); true = compartilha; false = não.
-- Quem estava com true nunca escolheu de fato (era o padrão): volta a null e responde na próxima nota (pedido aprovado pelo Gus).
-- Quem desligou (false) continua desligado. A função nfce só compartilha com true.

alter table public.user_state alter column share_prices drop not null;
alter table public.user_state alter column share_prices drop default;
update public.user_state set share_prices = null where share_prices is true;

-- get_prefs devolve null para "ainda não respondeu" (antes: coalesce com true)
CREATE OR REPLACE FUNCTION public.get_prefs()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object('nudges', coalesce(s.nudges, true), 'notify_done', coalesce(s.notify_done, true), 'rank_public', coalesce(s.rank_public, true),
    'push_off', coalesce(s.push_off, '{}'), 'guide_done', coalesce(s.guide_done, '{}'),
    'push_cap', coalesce(s.push_cap, 4), 'quiet_from', coalesce(s.quiet_from, 22), 'quiet_to', coalesce(s.quiet_to, 7),
    'hide', coalesce(s.hide, '{}'), 'share_prices', s.share_prices,
    'morning', coalesce(s.morning, false), 'away', coalesce(s.away, '[]'::jsonb),
    -- nome que o ranking mostra hoje (o escolhido, ou o apelido da casa do perfil)
    'rank_name', coalesce(s.rank_name, (select m.display_name from members m where m.user_id = auth.uid()
                                        order by (m.household_id = s.rank_from) desc nulls last, m.created_at limit 1)))
  from (select 1) x left join user_state s on s.user_id = auth.uid()
$function$
;
