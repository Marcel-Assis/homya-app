-- v221: as ideias da Mya no celular (Gus 12/12/2026, prints notificacoes-mya/1 e 2, DEC-M-108).
-- 1) user_state.mya_fin: o que Finanças calculou no aparelho para o aviso das 19h (o tipo de gasto mais perto do limite e quanto
--    falta no mês), para o aviso usar o mesmo número da tela. Só números e o nome do tipo de gasto; nada de conta ou pessoa.
-- 2) mya_guardar_financas(p_dados): a pessoa grava o dela (pequeno e no formato esperado; outra coisa é recusada).
-- 3) set_push_cat aceita 'mya': a chave "Ideias da Mya" em Seu perfil › Avisos (a função push lê push_off, como as outras).
-- Desfazer: drop function public.mya_guardar_financas(jsonb); alter table user_state drop column mya_fin;
--   e set_push_cat de volta à lista sem 'mya' (linha de base).

alter table public.user_state add column if not exists mya_fin jsonb;

create or replace function public.mya_guardar_financas(p_dados jsonb)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or length(p_dados::text) > 600
     or coalesce(p_dados->>'mes', '') !~ '^\d{4}-\d{2}$' then
    raise exception 'dados inválidos';
  end if;
  insert into user_state (user_id, mya_fin) values (auth.uid(), p_dados || jsonb_build_object('em', now()))
  on conflict (user_id) do update set mya_fin = excluded.mya_fin;
end $function$;
revoke all on function public.mya_guardar_financas(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.mya_guardar_financas(jsonb) to authenticated;

create or replace function public.set_push_cat(p_cat text, p_on boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if auth.uid() is null then return; end if;
  if p_cat not in ('tarefas', 'compras', 'contas', 'metas', 'mya') then raise exception 'tipo inválido'; end if;
  insert into user_state (user_id, push_off) values (auth.uid(), case when p_on then '{}' else array[p_cat] end)
  on conflict (user_id) do update set push_off = case when p_on then array_remove(user_state.push_off, p_cat) else array_append(array_remove(user_state.push_off, p_cat), p_cat) end;
end $function$;
