-- Compromissos: operação manual candidata; IA não move compromisso protegido.
create table homya_privado.operacoes_compromissos (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  fingerprint bytea not null check(octet_length(fingerprint)=32),
  resultado text not null check(resultado in ('confirmado','recusado','conflito')),
  compromisso_id uuid,
  revisao bigint check(revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  foreign key(titular_id,compromisso_id) references public.compromissos(titular_id,id) on delete restrict,
  unique(titular_id,compromisso_id,revisao),
  check((resultado='confirmado' and compromisso_id is not null and revisao is not null)
    or (resultado<>'confirmado' and compromisso_id is null and revisao is null))
);
alter table homya_privado.operacoes_compromissos enable row level security;
revoke all on homya_privado.operacoes_compromissos from public,anon,authenticated,service_role;
grant select,insert on homya_privado.operacoes_compromissos to homya_h2_executor;
grant insert(titular_id,titulo,dia,hora,fim,fuso), update(titulo,dia,hora,fim,fuso,revisao,atualizado_em)
  on public.compromissos to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.operacoes_compromissos for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.operacoes_compromissos for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on public.compromissos for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_atualizacao_titular on public.compromissos for update to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id) with check ((select homya_privado.titular_h2())=titular_id);

-- Fuso único por consulta civil nesta fase; não inferir duração ausente.
-- Política conservadora provisória: recusar sobreposição/horário desconhecido
-- no dia, sem alterar compromisso existente. Exceção explícita exige revisão.
create function homya_privado.salvar_compromisso_h2(
  op uuid, alvo uuid, esperada bigint, nome text, data_civil date,
  inicio time without time zone, termino time without time zone, zona text
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; anterior homya_privado.operacoes_compromissos%rowtype;
  atual public.compromissos%rowtype; id_resultado uuid; nova bigint;
  resultado text:='recusado'; resposta jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or (alvo is null)<>(esperada is null) or (esperada is not null and esperada not between 0 and 9007199254740990)
    or nome is null or char_length(nome) not between 1 and 120 or nome !~ '[^[:space:]]'
    or nome<>btrim(regexp_replace(nome,'[[:space:]]+',' ','g'))
    or data_civil is null or data_civil not between date '1001-01-01' and date '9998-12-31'
    or inicio is null or termino is null or inicio>=termino or termino>=time '24:00'
    or extract(second from inicio)<>0 or extract(second from termino)<>0
    or zona is null or char_length(zona)>100 or zona !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona)
    then raise exception 'Compromisso inválido' using errcode='22023'; end if;
  marca:=sha256(convert_to(jsonb_build_array('compromisso-v1',alvo,esperada,nome,data_civil-date '2000-01-01',
    extract(epoch from inicio),extract(epoch from termino),zona)::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142706,hashtext(u::text||':'||op::text));
  select * into anterior from homya_privado.operacoes_compromissos x where x.titular_id=u and x.operacao_id=op;
  if found then
    if anterior.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',anterior.revisao); end if;
    return resposta;
  end if;
  -- Serializar agenda do titular (inclui mudança de dia), evitando conflito
  -- entre duas inserções que não têm ainda uma linha para bloquear.
  perform pg_advisory_xact_lock(142707,hashtext(u::text));
  if alvo is not null then
    select * into atual from public.compromissos c where c.titular_id=u and c.id=alvo for update;
    if not found then resultado:='recusado';
    elsif atual.revisao<>esperada then resultado:='conflito';
    elsif atual.fuso=zona then resultado:='candidato'; end if;
  else resultado:='candidato'; end if;
  if resultado='candidato' then
    if exists(select 1 from public.compromissos c where c.titular_id=u and c.id is distinct from alvo
      and (c.fuso<>zona or (c.dia=data_civil and
        (c.hora is null or c.fim is null or (c.hora<termino and inicio<c.fim))))) then
      resultado:='conflito';
    elsif alvo is null then
      insert into public.compromissos(titular_id,titulo,dia,hora,fim,fuso)
        values(u,nome,data_civil,inicio,termino,zona) returning id,revisao into id_resultado,nova;
      resultado:='confirmado';
    else
      update public.compromissos c set titulo=nome,dia=data_civil,hora=inicio,fim=termino,
        revisao=c.revisao+1,atualizado_em=greatest(clock_timestamp(),c.atualizado_em)
        where c.titular_id=u and c.id=alvo returning c.id,c.revisao into id_resultado,nova;
      resultado:='confirmado';
    end if;
  end if;
  insert into homya_privado.operacoes_compromissos(titular_id,operacao_id,fingerprint,resultado,compromisso_id,revisao)
    values(u,op,marca,resultado,id_resultado,nova);
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end $$;
revoke all on function homya_privado.salvar_compromisso_h2(uuid,uuid,bigint,text,date,time without time zone,time without time zone,text)
  from public,anon,authenticated,service_role;
grant execute on function homya_privado.salvar_compromisso_h2(uuid,uuid,bigint,text,date,time without time zone,time without time zone,text)
  to homya_h2_executor;
