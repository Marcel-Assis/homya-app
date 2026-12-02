-- Candidata: somente gerar migração no workdir H2 descartável. NÃO aplicar remotamente.
-- Reutiliza recibos, papel limitado, RLS e gate de conta/sessão da primeira fatia.
create index operacoes_tarefas_titular_criacao_idx
  on homya_privado.operacoes_tarefas(titular_id,criado_em desc,operacao_id desc);

create function homya_privado.api_recibos_tarefas_h2(p jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  u uuid; limite int; cursor_data timestamptz; cursor_id uuid; c jsonb;
  linha record; itens jsonb:='[]'::jsonb; n int:=0; estado text:='completo';
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if p is null or jsonb_typeof(p) is distinct from 'object'
     or p->'versao' is distinct from '1'::jsonb
     or not (p ?& array['versao','limite','cursor'])
     or p-array['versao','limite','cursor'] <> '{}'::jsonb
     or jsonb_typeof(p->'limite') is distinct from 'number'
     or p->>'limite' !~ '^([1-9]|[1-4][0-9]|50)$' then
    raise exception 'Consulta inválida' using errcode='22023';
  end if;
  limite:=(p->>'limite')::int; c:=p->'cursor';
  if c<>'null'::jsonb then
    if jsonb_typeof(c) is distinct from 'object' or not (c ?& array['criadoEm','operacaoId'])
       or c-array['criadoEm','operacaoId'] <> '{}'::jsonb
       or jsonb_typeof(c->'criadoEm') is distinct from 'string'
       or jsonb_typeof(c->'operacaoId') is distinct from 'string'
       or c->>'criadoEm' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$'
       or c->>'operacaoId' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
      raise exception 'Consulta inválida' using errcode='22023';
    end if;
    begin
      cursor_data:=(c->>'criadoEm')::timestamptz;
      cursor_id:=(c->>'operacaoId')::uuid;
    exception when invalid_datetime_format or datetime_field_overflow then
      raise exception 'Consulta inválida' using errcode='22023';
    end;
    if to_char(cursor_data at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')<>c->>'criadoEm' then
      raise exception 'Consulta inválida' using errcode='22023';
    end if;
  end if;
  for linha in
    select o.operacao_id,o.tipo,o.resultado,o.revisao,o.criado_em
    from homya_privado.operacoes_tarefas o
    where o.titular_id=u and (cursor_data is null or (o.criado_em,o.operacao_id)<(cursor_data,cursor_id))
    order by o.criado_em desc,o.operacao_id desc limit limite+1
  loop
    if n=limite then estado:='mais'; exit; end if;
    n:=n+1;
    itens:=itens||jsonb_build_array(jsonb_build_object(
      'operacaoId',linha.operacao_id,'tipo',linha.tipo,'estado',linha.resultado,
      'criadoEm',to_char(linha.criado_em at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
      ||case when linha.resultado='confirmado' then jsonb_build_object('revisao',linha.revisao) else '{}'::jsonb end);
  end loop;
  return jsonb_build_object('versao',1,'estado',estado,'recibos',itens);
end;
$$;
revoke all on function homya_privado.api_recibos_tarefas_h2(jsonb) from public,anon,authenticated,service_role;
grant create on schema homya_privado to homya_h2_executor;
alter function homya_privado.api_recibos_tarefas_h2(jsonb) owner to homya_h2_executor;
revoke create on schema homya_privado from homya_h2_executor;
grant execute on function homya_privado.api_recibos_tarefas_h2(jsonb) to authenticated;

create function public.h2_recibos_tarefas(p jsonb)
returns jsonb language sql security invoker set search_path='' as $$
  select homya_privado.api_recibos_tarefas_h2(p);
$$;
revoke all on function public.h2_recibos_tarefas(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.h2_recibos_tarefas(jsonb) to authenticated;
