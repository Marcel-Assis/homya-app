-- v226: fechar o dia aceita até 60 dias atrás (revisão do PR #475). O fechamento feito sem internet entra na fila e pode sincronizar
-- dias depois; com a janela de 2 dias da v225 ele era recusado e se perdia. Futuro continua recusado (só até amanhã, por fuso).
CREATE OR REPLACE FUNCTION public.close_day(p_day date, p_done integer, p_moved integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then return; end if;
  if p_day is null or p_day > current_date + 1 or p_day < current_date - 60 then raise exception 'dia inválido'; end if;
  insert into day_closes (user_id, day, done, moved) values (auth.uid(), p_day, least(greatest(coalesce(p_done, 0), 0), 500), least(greatest(coalesce(p_moved, 0), 0), 500))
  on conflict (user_id, day) do update set done = excluded.done, moved = excluded.moved, closed_at = now();
  delete from day_closes where user_id = auth.uid() and day < current_date - 400; -- guarda pouco mais de um ano
end $function$;
revoke all on function public.close_day(date, integer, integer) from public, anon;
grant execute on function public.close_day(date, integer, integer) to authenticated, service_role;
