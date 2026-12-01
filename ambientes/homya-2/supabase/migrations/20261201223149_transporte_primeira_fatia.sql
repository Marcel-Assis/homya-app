-- Candidata do transporte H2. Não aplicar remotamente sem autorização.
-- Funções expostas são INVOKER; a elevação limitada fica no schema privado.
-- Papel proprietário sem login, sem bypass RLS e sem grants a clientes.
create role homya_h2_executor nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant homya_h2_executor to postgres;
grant usage on schema public,homya_privado to homya_h2_executor;
grant select on public.tarefas,public.compromissos,public.historico_tarefas to homya_h2_executor;
grant insert(titular_id,titulo,dia_planejado,hora), update(estado,dia_planejado,hora,revisao,atualizado_em) on public.tarefas to homya_h2_executor;
grant insert(titular_id,tarefa_id,revisao,tipo,operacao_id) on public.historico_tarefas to homya_h2_executor;
grant select,insert on homya_privado.recortes,homya_privado.recorte_tarefas,homya_privado.operacoes_tarefas to homya_h2_executor;
grant execute on function homya_privado.sessao_primeira_fatia(),homya_privado.consultar_primeira_fatia(jsonb),homya_privado.executar_primeira_fatia(jsonb,uuid) to homya_h2_executor;

-- A identidade vem exclusivamente das claims verificadas pelo PostgREST.
-- O papel não possui LOGIN e nenhuma função pública permite definir claims.
-- Somente os helpers de Auth, privados e sem SQL dinâmico, mantêm o proprietário
-- administrativo original para consultar o schema auth gerenciado pelo provedor.
create function homya_privado.titular_h2()
returns uuid language sql stable security invoker set search_path='' as $$
  select case when c->>'is_anonymous'='false' and c->>'role'='authenticated'
    then (c->>'sub')::uuid else null end
  from (select nullif(current_setting('request.jwt.claims',true),'')::jsonb c) q;
$$;
revoke all on function homya_privado.titular_h2() from public,anon,authenticated,service_role;
grant execute on function homya_privado.titular_h2() to homya_h2_executor;
alter function homya_privado.sessao_primeira_fatia() security definer;

-- Mantém a mesma lógica aprovada do executor/consulta, só altera a origem da
-- identidade para o helper que não depende de USAGE no schema gerenciado auth.
create or replace function homya_privado.executar_primeira_fatia(p jsonb, recorte uuid default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  u uuid := homya_privado.titular_h2(); s uuid := homya_privado.sessao_primeira_fatia();
  op uuid; tipo text; campos text[]; v_titulo text; v_dia date; v_hora time;
  v_revisao bigint; alvo uuid; atual public.tarefas%rowtype;
  anterior homya_privado.operacoes_tarefas%rowtype;
  marca bytea; resultado text := 'recusado'; nova bigint; resposta jsonb;
begin
  -- Envelope fechado, sem titular, SQL ou ID de entidade vindo do cliente.
  if p is null or jsonb_typeof(p) <> 'object' or p->'versao' is distinct from '1'::jsonb
     or jsonb_typeof(p->'operacaoId') is distinct from 'string'
     or p->>'operacaoId' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    raise exception 'Envelope inválido' using errcode='22023';
  end if;
  op := (p->>'operacaoId')::uuid; tipo := p->>'tipo';
  resposta := jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  if tipo='criar' then campos:=array['versao','tipo','operacaoId','titulo','dia','hora'];
  elsif tipo in ('concluir','reabrir') then campos:=array['versao','tipo','operacaoId','ref','revisao'];
  elsif tipo='reagendar' then campos:=array['versao','tipo','operacaoId','ref','revisao','dia','hora'];
  else return resposta; end if;
  if not (p ?& campos) or p-campos <> '{}'::jsonb then return resposta; end if;
  if tipo='criar' then
    if recorte is not null or jsonb_typeof(p->'titulo') <> 'string' or char_length(p->>'titulo')>120 then return resposta; end if;
    v_titulo := btrim(regexp_replace(p->>'titulo','[[:space:]]+',' ','g'));
    if v_titulo='' then return resposta; end if;
  else
    if recorte is null or jsonb_typeof(p->'ref') <> 'string' or p->>'ref' !~ '^t[1-9][0-9]{0,8}$'
       or jsonb_typeof(p->'revisao') <> 'number' or p->>'revisao' !~ '^[0-9]{1,16}$' then return resposta; end if;
    v_revisao := (p->>'revisao')::bigint;
    if v_revisao >= 9007199254740991 then return resposta; end if;
  end if;
  if tipo in ('criar','reagendar') then
    if jsonb_typeof(p->'dia') <> 'string' or p->>'dia' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
       or (p->>'dia') like '0000-%' then return resposta; end if;
    begin
      v_dia := (p->>'dia')::date;
    exception when datetime_field_overflow or invalid_datetime_format then return resposta; end;
    if p->'hora' <> 'null'::jsonb then
      if jsonb_typeof(p->'hora') <> 'string' or p->>'hora' !~ '^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$' then return resposta; end if;
      v_hora := (p->>'hora')::time;
    end if;
  end if;

  -- Fingerprint do envelope validado + recorte original. Replay após expiração
  -- ou relogin devolve somente o recibo do mesmo titular e mesmo comando, nunca
  -- resolve uma nova ref. Novo comando precisa de recorte vivo da sessão atual.
  marca := sha256(convert_to(jsonb_build_object('pedido',p,'recorte',recorte)::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended(u::text||':'||op::text,0));
  select * into anterior from homya_privado.operacoes_tarefas where titular_id=u and operacao_id=op;
  if found then
    if anterior.fingerprint<>marca then return resposta; end if;
    resposta := jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',anterior.revisao); end if;
    return resposta;
  end if;

  if tipo='criar' then
    insert into public.tarefas(titular_id,titulo,dia_planejado,hora)
      values(u,v_titulo,v_dia,v_hora) returning id,public.tarefas.revisao into alvo,nova;
    resultado:='confirmado';
  else
    select rt.tarefa_id into alvo from homya_privado.recorte_tarefas rt
      join homya_privado.recortes rc on rc.id=rt.recorte_id and rc.titular_id=rt.titular_id
      where rc.id=recorte and rc.titular_id=u and rc.sessao_id=s and rc.expira_em>clock_timestamp()
        and rt.ref=p->>'ref' and rt.revisao=v_revisao;
    if found then
      select * into atual from public.tarefas t where t.id=alvo and t.titular_id=u for update;
      if found then
        if atual.revisao<>v_revisao then resultado:='conflito';
        elsif (tipo='reabrir' and atual.estado='concluida') or (tipo in ('concluir','reagendar') and atual.estado='aberta') then
          update public.tarefas t set
            estado=case tipo when 'concluir' then 'concluida' when 'reabrir' then 'aberta' else t.estado end,
            dia_planejado=case when tipo='reagendar' then v_dia else t.dia_planejado end,
            hora=case when tipo='reagendar' then v_hora else t.hora end,
            revisao=t.revisao+1, atualizado_em=greatest(clock_timestamp(),t.atualizado_em)
          where t.id=alvo and t.titular_id=u returning t.revisao into nova;
          resultado:='confirmado';
        end if;
      end if;
    end if;
  end if;
  if resultado<>'confirmado' then alvo:=null; nova:=null; end if;
  insert into homya_privado.operacoes_tarefas(titular_id,operacao_id,sessao_id,tipo,fingerprint,resultado,tarefa_id,revisao)
    values(u,op,s,tipo,marca,resultado,alvo,nova);
  if resultado='confirmado' and tipo in ('concluir','reabrir') then
    insert into public.historico_tarefas(titular_id,tarefa_id,revisao,tipo,operacao_id) values(u,alvo,nova,tipo,op);
  end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end;
$$;

create or replace function homya_privado.consultar_primeira_fatia(p jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  u uuid := homya_privado.titular_h2(); s uuid := homya_privado.sessao_primeira_fatia();
  ini date; fim_periodo date; v_fuso text; rec uuid; item record;
  itens jsonb := '[]'::jsonb; n int := 0; ref text; estado text := 'completo';
begin
  if p is null or jsonb_typeof(p)<>'object' or p->'versao' is distinct from '1'::jsonb
     or p->>'tipo' is distinct from 'consultar'
     or not (p ?& array['versao','tipo','inicio','fim','fuso'])
     or p-array['versao','tipo','inicio','fim','fuso'] <> '{}'::jsonb
     or jsonb_typeof(p->'inicio')<>'string' or jsonb_typeof(p->'fim')<>'string'
     or p->>'inicio' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or p->>'fim' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or p->>'inicio' like '0000-%' or p->>'fim' like '0000-%'
     or jsonb_typeof(p->'fuso')<>'string' then
    raise exception 'Consulta inválida' using errcode='22023';
  end if;
  ini:=(p->>'inicio')::date; fim_periodo:=(p->>'fim')::date; v_fuso:=p->>'fuso';
  if fim_periodo-ini not between 0 and 30 or char_length(v_fuso)>100
     or v_fuso !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
     or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=v_fuso) then
    raise exception 'Consulta inválida' using errcode='22023';
  end if;
  if exists(select 1 from public.compromissos c where c.titular_id=u and c.fuso<>v_fuso) then
    raise exception 'Conversão de fuso não disponível' using errcode='22023';
  end if;
  insert into homya_privado.recortes(titular_id,sessao_id,expira_em)
    values(u,s,clock_timestamp()+interval '10 minutes') returning id into rec;
  for item in
    select x.* from (
      select t.id,'tarefa'::text as tipo,t.titulo,t.dia_planejado as dia,t.hora,
        null::time as fim,t.revisao,t.estado from public.tarefas t where t.titular_id=u and t.dia_planejado between ini and fim_periodo
      union all
      select c.id,'compromisso',c.titulo,c.dia,c.hora,c.fim,c.revisao,null::text
        from public.compromissos c where c.titular_id=u and c.dia between ini and fim_periodo
    ) x order by x.dia,x.hora nulls last,x.tipo,x.id limit 201
  loop
    if n=200 then estado:='limite'; exit; end if;
    n:=n+1;
    ref:=case when item.tipo='tarefa' then 't' else 'c' end||n::text;
    if item.tipo='tarefa' then
      insert into homya_privado.recorte_tarefas(titular_id,recorte_id,ref,tarefa_id,revisao)
        values(u,rec,ref,item.id,item.revisao);
    end if;
    itens:=itens||jsonb_build_array(jsonb_build_object('tipo',item.tipo,'ref',ref,'titulo',item.titulo,
      'dia',to_char(item.dia,'YYYY-MM-DD'),'hora',to_char(item.hora::interval,'HH24:MI'),'revisao',item.revisao)
      || case when item.tipo='tarefa' then jsonb_build_object('estado',item.estado)
        else jsonb_build_object('fim',to_char(item.fim::interval,'HH24:MI')) end);
  end loop;
  return jsonb_build_object('recorte',rec,'resposta',jsonb_build_object(
    'versao',1,'inicio',p->>'inicio','fim',p->>'fim','fuso',v_fuso,'estado',estado,'itens',itens));
end;
$$;

-- O cliente não lê tabelas diretamente: toda leitura passa pelo recorte e gate.
revoke select on public.tarefas,public.compromissos,public.historico_tarefas from authenticated;
drop policy tarefas_leitura_titular on public.tarefas;
drop policy compromissos_leitura_titular on public.compromissos;
drop policy historico_leitura_titular on public.historico_tarefas;
create policy h2_leitura_titular on public.tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on public.compromissos for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on public.historico_tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.recortes for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.recorte_tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.operacoes_tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on public.tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on public.historico_tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recortes for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recorte_tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.operacoes_tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_atualizacao_titular on public.tarefas for update to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id)
  with check ((select homya_privado.titular_h2())=titular_id);

-- Gate de conta: app_metadata consultada no banco, não do token antigo.
-- Não habilitar flag em usuário real neste lote. Não confiar em user_metadata.
create function homya_privado.autorizar_h2()
returns void language plpgsql security definer set search_path='' as $$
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
