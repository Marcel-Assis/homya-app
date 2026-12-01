-- Candidata do transporte H2. Não aplicar remotamente sem autorização.
-- Funções expostas são INVOKER; a elevação limitada fica no schema privado.
-- Papel proprietário sem login, sem bypass RLS e sem grants a clientes.
create role homya_h2_executor nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant homya_h2_executor to postgres;
grant usage on schema public,auth,homya_privado to homya_h2_executor;
grant select(id,is_anonymous,raw_app_meta_data) on auth.users to homya_h2_executor;
grant select(id,user_id,not_after) on auth.sessions to homya_h2_executor;
grant execute on function auth.uid(),auth.jwt() to homya_h2_executor;
grant select on public.tarefas,public.compromissos,public.historico_tarefas to homya_h2_executor;
grant insert(titular_id,titulo,dia_planejado,hora), update(estado,dia_planejado,hora,revisao,atualizado_em) on public.tarefas to homya_h2_executor;
grant insert(titular_id,tarefa_id,revisao,tipo,operacao_id) on public.historico_tarefas to homya_h2_executor;
grant select,insert on homya_privado.recortes,homya_privado.recorte_tarefas,homya_privado.operacoes_tarefas to homya_h2_executor;
grant execute on function homya_privado.sessao_primeira_fatia(),homya_privado.consultar_primeira_fatia(jsonb),homya_privado.executar_primeira_fatia(jsonb,uuid) to homya_h2_executor;

-- O cliente não lê tabelas diretamente: toda leitura passa pelo recorte e gate.
revoke select on public.tarefas,public.compromissos,public.historico_tarefas from authenticated;
drop policy tarefas_leitura_titular on public.tarefas;
drop policy compromissos_leitura_titular on public.compromissos;
drop policy historico_leitura_titular on public.historico_tarefas;
create policy h2_leitura_titular on public.tarefas for select to homya_h2_executor
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_leitura_titular on public.compromissos for select to homya_h2_executor
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_leitura_titular on public.historico_tarefas for select to homya_h2_executor
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_leitura_titular on homya_privado.recortes for select to homya_h2_executor
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_leitura_titular on homya_privado.recorte_tarefas for select to homya_h2_executor
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_leitura_titular on homya_privado.operacoes_tarefas for select to homya_h2_executor
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_insercao_titular on public.tarefas for insert to homya_h2_executor
  with check ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_insercao_titular on public.historico_tarefas for insert to homya_h2_executor
  with check ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_insercao_titular on homya_privado.recortes for insert to homya_h2_executor
  with check ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_insercao_titular on homya_privado.recorte_tarefas for insert to homya_h2_executor
  with check ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_insercao_titular on homya_privado.operacoes_tarefas for insert to homya_h2_executor
  with check ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy h2_atualizacao_titular on public.tarefas for update to homya_h2_executor
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false')
  with check ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');

-- Gate de conta: app_metadata consultada no banco, não do token antigo.
-- Não habilitar flag em usuário real neste lote. Não confiar em user_metadata.
create function homya_privado.autorizar_h2()
returns void language plpgsql security invoker set search_path='' as $$
begin
  perform homya_privado.sessao_primeira_fatia();
  if not exists(select 1 from auth.users u where u.id=auth.uid()
    and u.raw_app_meta_data->'homya_h2' = 'true'::jsonb) then
    raise exception 'Acesso H2 não autorizado' using errcode='42501';
  end if;
end;
$$;
revoke all on function homya_privado.autorizar_h2() from public,anon,authenticated,service_role;
grant execute on function homya_privado.autorizar_h2() to homya_h2_executor;

create function homya_privado.api_consultar_h2(p jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  perform homya_privado.autorizar_h2();
  return homya_privado.consultar_primeira_fatia(p);
end;
$$;
create function homya_privado.api_executar_h2(p jsonb, recorte uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  perform homya_privado.autorizar_h2();
  return homya_privado.executar_primeira_fatia(p,recorte);
end;
$$;
revoke all on function homya_privado.api_consultar_h2(jsonb),homya_privado.api_executar_h2(jsonb,uuid) from public,anon,authenticated,service_role;
-- Apenas para a transferência de propriedade; revogado em seguida.
grant create on schema homya_privado to homya_h2_executor;
alter function homya_privado.api_consultar_h2(jsonb) owner to homya_h2_executor;
alter function homya_privado.api_executar_h2(jsonb,uuid) owner to homya_h2_executor;
revoke create on schema homya_privado from homya_h2_executor;
grant usage on schema homya_privado to authenticated;
grant execute on function homya_privado.api_consultar_h2(jsonb),homya_privado.api_executar_h2(jsonb,uuid) to authenticated;

create function public.h2_consultar_primeira_fatia(p jsonb)
returns jsonb language sql security invoker set search_path='' as $$
  select homya_privado.api_consultar_h2(p);
$$;
create function public.h2_executar_primeira_fatia(p jsonb, recorte uuid default null)
returns jsonb language sql security invoker set search_path='' as $$
  select homya_privado.api_executar_h2(p,recorte);
$$;
revoke all on function public.h2_consultar_primeira_fatia(jsonb),public.h2_executar_primeira_fatia(jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_primeira_fatia(jsonb),public.h2_executar_primeira_fatia(jsonb,uuid) to authenticated;
