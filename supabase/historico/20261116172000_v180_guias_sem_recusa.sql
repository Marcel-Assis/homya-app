-- v180: o "já vi" das dicas, passos e prévias (user_state.guide_done) nunca mais é recusado.
-- Antes: a função mark_guide_done aceitava até 100, mas a regra da tabela ficou em 40; quem chegou a 40 recebia
-- "tentou mudar e não foi possível" a cada dica nova, e a dica voltava. Subir o número só adiava o problema.
-- Agora: a lista guarda as 100 mais recentes. Com ela cheia, a dica nova entra e a mais antiga sai (em geral, uma
-- do site antigo). A regra da tabela vai para 100 só como proteção; a função nunca chega a passar dela.
alter table public.user_state drop constraint if exists user_state_guide_done_len;
alter table public.user_state add constraint user_state_guide_done_len check (cardinality(guide_done) <= 100);

create or replace function public.mark_guide_done(p_id text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if auth.uid() is null then return; end if;
  if p_id is null or p_id !~ '^[a-z]{1,20}$' then raise exception 'item do guia inválido'; end if;
  insert into user_state (user_id, guide_done) values (auth.uid(), array[p_id])
  on conflict (user_id) do update
    set guide_done = (user_state.guide_done || p_id)[greatest(1, cardinality(user_state.guide_done) + 2 - 100):]
  where not (p_id = any(user_state.guide_done));
end $function$;
