-- v243: a chave "Resumo da semana" em Seu perfil › Avisos (Gus 27/12/2026, thread "Avisar o resumo da semana aos domingos", DEC-M-247).
-- O aviso de domingo 19h com o essencial da semana da casa sai pela função push (resumoSemanal) e respeita push_off 'semana'.
-- Só set_push_cat muda: passa a aceitar 'semana' (o resto igual à v221).
-- Desfazer: set_push_cat de volta à lista da v221 (sem 'semana').

create or replace function public.set_push_cat(p_cat text, p_on boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if auth.uid() is null then return; end if;
  if p_cat not in ('tarefas', 'compras', 'contas', 'metas', 'mya', 'semana') then raise exception 'tipo inválido'; end if;
  insert into user_state (user_id, push_off) values (auth.uid(), case when p_on then '{}' else array[p_cat] end)
  on conflict (user_id) do update set push_off = case when p_on then array_remove(user_state.push_off, p_cat) else array_append(array_remove(user_state.push_off, p_cat), p_cat) end;
end $function$;
revoke all on function public.set_push_cat(text, boolean) from public, anon;
grant execute on function public.set_push_cat(text, boolean) to authenticated, service_role;
