-- v233 (Gus 13/12/2026, DEC-M-175): a versão mínima do app instalado (Android e iPhone).
--  app_config ganha a chave 'versao_minima' = {"android": 23, "ios": null}: o NÚMERO DO BUILD (versionCode / CFBundleVersion) abaixo do
--  qual o app mostra só a tela "Atualize o Homya". null ou sem a linha = ninguém bloqueado. Muda pelo painel do admin (Ajustes), sem
--  build novo. Todos já leem app_config (inclusive antes do login: a política app_config_read). A chave antiga 'min_version' era do PWA
--  aposentado e fica como está.
begin;

alter table public.app_config drop constraint if exists app_config_key_check;
alter table public.app_config add constraint app_config_key_check check (key = any (array['min_version', 'flags', 'versao_minima']));

create or replace function public.admin_set_config(p_key text, p_value jsonb)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if p_key = 'min_version' then
    if not (p_value = 'null'::jsonb or (jsonb_typeof(p_value) = 'string' and p_value #>> '{}' ~ '^\d+\.\d+\.\d+$')) then raise exception 'versão inválida (use 0.48.0)'; end if;
  elsif p_key = 'flags' then
    if jsonb_typeof(p_value) <> 'object' or exists (select 1 from jsonb_each(p_value) where jsonb_typeof(value) <> 'boolean') then raise exception 'recursos inválidos'; end if;
  elsif p_key = 'versao_minima' then
    -- só "android" e "ios", cada um null ou um número de build inteiro de 1 a 2.100.000.000 (o maior versionCode que a Play aceita)
    if jsonb_typeof(p_value) <> 'object'
       or exists (select 1 from jsonb_each(p_value) where key not in ('android', 'ios')
                  or not (jsonb_typeof(value) = 'null'
                          or (jsonb_typeof(value) = 'number' and (value #>> '{}') ~ '^\d+$' and (value #>> '{}')::numeric between 1 and 2100000000)))
    then raise exception 'versão mínima inválida (use o número do build, ex.: 23)'; end if;
  else raise exception 'ajuste desconhecido'; end if;
  insert into app_config (key, value, updated_at) values (p_key, p_value, now()) on conflict (key) do update set value = excluded.value, updated_at = now();
  insert into admin_log (admin_id, action, detail) values (auth.uid(), 'config', jsonb_build_object('key', p_key, 'value', p_value));
end $function$;

-- (a linha em supabase_migrations.schema_migrations vai só na cópia para colar no SQL Editor: aqui o CLI do Supabase grava sozinho)

commit;
