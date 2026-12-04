-- v194: as cores do anel de luz que a pessoa escolhe desde o começo (Gus 04/12/2026, prints v42 aprovados às 21:28Z).
-- members.border passa a aceitar 201 a 213: 201 a 210 são as dez cores livres; 211 a 213, Cobre, Prata e Ouro, que o app só
-- deixa escolher no nível certo (como fazia com as bordas 1 a 10). Os valores antigos seguem válidos e o app os mostra pelo nível.
-- Amplia a regra (nenhuma linha muda) e confere o nível de Prata e Ouro no gatilho (Codex, #362).
alter table public.members drop constraint if exists members_border_check;
alter table public.members add constraint members_border_check CHECK (
  (border IS NULL)
  OR ((border >= 1) AND (border <= 10))
  OR ((border = 11) AND (steps_stage >= 2))
  OR ((border = 12) AND (steps_stage >= 4))
  OR ((border >= 13) AND (border <= 16))
  OR ((border >= 101) AND (border <= 147))
  OR ((border >= 201) AND (border <= 213))
);

-- Prata (212) e Ouro (213) só no nível certo, conferido no banco (a regra não fica só no app): os pontos da pessoa na casa
-- (completions, como em LEVELS de src/dados/regras/perfil.ts: nível 4 = 360 pts, nível 7 = 1300 pts). O resto da função fica igual.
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
  if new.border in (212, 213) and new.border is distinct from (case when tg_op = 'UPDATE' then old.border end)
     and (select coalesce(sum(c.points), 0) from completions c where c.household_id = new.household_id and c.user_id = new.user_id)
         < (case new.border when 212 then 360 else 1300 end) then
    raise exception 'cor do anel ainda não liberada';
  end if;
  return new;
end $function$;
