-- Candidata: hábitos genéricos, sem exposição pública ou DDL remota.
-- Métrica imutável nesta versão: não alterar significado de registros antigos.
create table homya_privado.habitos (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references auth.users(id) on delete restrict,
  titulo text not null check(char_length(titulo) between 1 and 60 and titulo ~ '[^[:space:]]'),
  tipo text not null check(tipo in ('frequencia','contador','medida','corrida')),
  meta numeric not null check(abs(meta)<100000000 and meta=round(meta,2)),
  unidade text check(char_length(unidade) between 1 and 20 and unidade ~ '[^[:space:]]'),
  periodo text check(periodo in ('day','week','month')),
  inicial numeric check(abs(inicial)<100000000 and inicial=round(inicial,2)),
  primeira date not null check(primeira between date '1001-01-01' and date '9998-12-31'),
  fuso text not null,
  estado text not null default 'ativo' check(estado in ('ativo','pausado','arquivado')),
  revisao bigint not null default 0 check(revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  unique(titular_id,id),
  check(case tipo
    when 'frequencia' then meta between 1 and 9999 and meta=trunc(meta) and periodo is not null and unidade is null and inicial is null
    when 'contador' then meta>0 and unidade is not null and periodo is null and (inicial is null or inicial>=0)
    when 'medida' then unidade is not null and periodo is null and inicial is not null
    when 'corrida' then unidade is not null and unidade in ('km','dias') and periodo is not distinct from 'week' and inicial is null
      and (case when unidade='km' then meta>0 and meta<=300 else meta between 1 and 7 and meta=trunc(meta) end)
    else false end)
);
create index habitos_titular_estado_idx on homya_privado.habitos(titular_id,estado,id);

-- Ausência não é zero. Retificação mantém uma nova versão, sem sobrescrever a anterior.
create table homya_privado.registros_habitos (
  titular_id uuid not null,
  habito_id uuid not null,
  dia date not null check(dia between date '1001-01-01' and date '9998-12-31'),
  revisao bigint not null check(revisao between 1 and 9007199254740991),
  valor numeric check(abs(valor)<100000000 and valor=round(valor,2)),
  criado_em timestamptz not null default now(),
  primary key(titular_id,habito_id,dia,revisao),
  foreign key(titular_id,habito_id) references homya_privado.habitos(titular_id,id) on delete restrict
);
-- valor nulo em revisão posterior = retirada explícita do registro do dia.
create table homya_privado.operacoes_habitos (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  fingerprint bytea not null check(octet_length(fingerprint)=32),
  tipo text not null check(tipo in ('criar','renomear','pausar','retomar','arquivar','registrar','retirar')),
  resultado text not null check(resultado in ('confirmado','conflito','recusado')),
  habito_id uuid,
  dia date,
  revisao bigint check(revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  foreign key(titular_id,habito_id) references homya_privado.habitos(titular_id,id) on delete restrict,
  foreign key(titular_id,habito_id,dia,revisao) references homya_privado.registros_habitos(titular_id,habito_id,dia,revisao) on delete restrict,
  check((resultado='confirmado' and habito_id is not null and revisao is not null
    and ((tipo in ('registrar','retirar'))=(dia is not null)))
    or (resultado<>'confirmado' and habito_id is null and dia is null and revisao is null))
);
create index operacoes_habitos_alvo_idx on homya_privado.operacoes_habitos(titular_id,habito_id,dia,revisao);
alter table homya_privado.habitos enable row level security;
alter table homya_privado.registros_habitos enable row level security;
alter table homya_privado.operacoes_habitos enable row level security;
revoke all on homya_privado.habitos,homya_privado.registros_habitos,homya_privado.operacoes_habitos from public,anon,authenticated,service_role;
grant select on homya_privado.habitos,homya_privado.registros_habitos,homya_privado.operacoes_habitos to homya_h2_executor;
grant insert(titular_id,titulo,tipo,meta,unidade,periodo,inicial,primeira,fuso),update(titulo,estado,revisao)
  on homya_privado.habitos to homya_h2_executor;
grant insert(titular_id,habito_id,dia,revisao,valor) on homya_privado.registros_habitos to homya_h2_executor;
grant insert on homya_privado.operacoes_habitos to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.habitos for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.habitos for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_atualizacao_titular on homya_privado.habitos for update to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id) with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.registros_habitos for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.registros_habitos for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.operacoes_habitos for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.operacoes_habitos for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);

-- Recebimento privado de criação, com UUID de operação distinto da entidade.
create function homya_privado.criar_habito_h2(
  op uuid,nome text,classe text,alvo numeric,un text,per text,base numeric,inicio date,zona text
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; r homya_privado.operacoes_habitos%rowtype; h uuid; resultado text:='recusado'; resposta jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or nome is null or char_length(nome) not between 1 and 60 or nome !~ '[^[:space:]]'
    or nome<>btrim(regexp_replace(nome,'[[:space:]]+',' ','g'))
    or classe is null or classe not in ('frequencia','contador','medida','corrida')
    or alvo is null or abs(alvo)>=100000000 or alvo<>round(alvo,2)
    or (base is not null and (abs(base)>=100000000 or base<>round(base,2)))
    or (un is not null and (char_length(un) not between 1 and 20 or un !~ '[^[:space:]]' or un<>btrim(un)))
    or not coalesce(case classe
      when 'frequencia' then alvo between 1 and 9999 and alvo=trunc(alvo) and per in ('day','week','month') and un is null and base is null
      when 'contador' then alvo>0 and un is not null and per is null and (base is null or base>=0)
      when 'medida' then un is not null and per is null and base is not null
      when 'corrida' then un in ('km','dias') and per='week' and base is null
        and (case when un='km' then alvo>0 and alvo<=300 else alvo between 1 and 7 and alvo=trunc(alvo) end)
      else false end,false)
    or inicio is null or inicio not between date '1001-01-01' and date '9998-12-31'
    or zona is null or char_length(zona)>100 or zona !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona)
    then raise exception 'Hábito inválido' using errcode='22023'; end if;
  marca:=sha256(convert_to(jsonb_build_array('habito-criar-v1',nome,classe,trim_scale(alvo),un,per,trim_scale(base),inicio-date '2000-01-01',zona)::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142708,hashtext(u::text||':'||op::text));
  select * into r from homya_privado.operacoes_habitos x where x.titular_id=u and x.operacao_id=op;
  if found then
    if r.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',r.resultado);
    if r.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',r.revisao); end if;
    return resposta;
  end if;
  if inicio>=(statement_timestamp() at time zone zona)::date then
    insert into homya_privado.habitos(titular_id,titulo,tipo,meta,unidade,periodo,inicial,primeira,fuso)
      values(u,nome,classe,alvo,un,per,base,inicio,zona) returning id into h;
    resultado:='confirmado';
  end if;
  insert into homya_privado.operacoes_habitos(titular_id,operacao_id,fingerprint,tipo,resultado,habito_id,revisao)
    values(u,op,marca,'criar',resultado,h,case when h is not null then 0 else null end);
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',0); end if;
  return resposta;
end $$;

-- Configuração tem revisão independente das revisões civis de cada registro.
-- Pausa e arquivamento não apagam histórico. Registro novo exige hábito ativo.
create function homya_privado.alterar_habito_h2(op uuid,alvo uuid,esperada bigint,acao text,nome text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; r homya_privado.operacoes_habitos%rowtype; h homya_privado.habitos%rowtype;
  resultado text:='recusado'; nova bigint; resposta jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or alvo is null or esperada is null or esperada not between 0 and 9007199254740990
    or acao is null or acao not in ('renomear','pausar','retomar','arquivar')
    or ((acao='renomear')<>(nome is not null))
    or (nome is not null and (char_length(nome) not between 1 and 60 or nome !~ '[^[:space:]]' or nome<>btrim(regexp_replace(nome,'[[:space:]]+',' ','g'))))
    then raise exception 'Alteração inválida' using errcode='22023'; end if;
  marca:=sha256(convert_to(jsonb_build_array('habito-alterar-v1',alvo,esperada,acao,nome)::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142708,hashtext(u::text||':'||op::text));
  select * into r from homya_privado.operacoes_habitos x where x.titular_id=u and x.operacao_id=op;
  if found then
    if r.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',r.resultado);
    if r.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',r.revisao); end if;
    return resposta;
  end if;
  select * into h from homya_privado.habitos x where x.titular_id=u and x.id=alvo for update;
  if found then
    if h.revisao<>esperada then resultado:='conflito';
    elsif h.estado<>'arquivado' and (acao in ('renomear','arquivar') or (acao='pausar' and h.estado='ativo') or (acao='retomar' and h.estado='pausado')) then
      update homya_privado.habitos x set titulo=case when acao='renomear' then nome else x.titulo end,
        estado=case acao when 'pausar' then 'pausado' when 'retomar' then 'ativo' when 'arquivar' then 'arquivado' else x.estado end,
        revisao=x.revisao+1 where x.titular_id=u and x.id=alvo returning x.revisao into nova;
      resultado:='confirmado';
    end if;
  end if;
  insert into homya_privado.operacoes_habitos(titular_id,operacao_id,fingerprint,tipo,resultado,habito_id,revisao)
    values(u,op,marca,acao,resultado,case when resultado='confirmado' then alvo else null end,nova);
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end $$;

-- Valor absoluto diário, não incremento cego. Medida guarda observação, não soma.
create function homya_privado.registrar_habito_h2(op uuid,alvo uuid,data_civil date,esperada bigint,valor_diario numeric)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; r homya_privado.operacoes_habitos%rowtype; h homya_privado.habitos%rowtype;
  registro homya_privado.registros_habitos%rowtype; atual bigint:=0; acao text;
  resultado text:='recusado'; nova bigint; resposta jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or alvo is null or esperada is null or esperada not between 0 and 9007199254740990
    or data_civil is null or data_civil not between date '1001-01-01' and date '9998-12-31'
    or (valor_diario is not null and (abs(valor_diario)>=100000000 or valor_diario<>round(valor_diario,2)))
    then raise exception 'Registro inválido' using errcode='22023'; end if;
  acao:=case when valor_diario is null then 'retirar' else 'registrar' end;
  marca:=sha256(convert_to(jsonb_build_array('habito-registro-v1',alvo,data_civil-date '2000-01-01',esperada,trim_scale(valor_diario))::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142708,hashtext(u::text||':'||op::text));
  select * into r from homya_privado.operacoes_habitos x where x.titular_id=u and x.operacao_id=op;
  if found then
    if r.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',r.resultado);
    if r.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',r.revisao); end if;
    return resposta;
  end if;
  select * into h from homya_privado.habitos x where x.titular_id=u and x.id=alvo for update;
  if found and h.estado='ativo' and data_civil between h.primeira and (statement_timestamp() at time zone h.fuso)::date then
    select * into registro from homya_privado.registros_habitos x where x.titular_id=u and x.habito_id=alvo and x.dia=data_civil order by x.revisao desc limit 1;
    if found then atual:=registro.revisao; end if;
    if atual<>esperada then resultado:='conflito';
    elsif (valor_diario is null and atual>0 and registro.valor is not null) or
      (valor_diario is not null and (case
        when h.tipo='medida' then true
        when h.tipo='frequencia' then valor_diario between 0 and 9999 and valor_diario=trunc(valor_diario)
        when h.tipo='corrida' and h.unidade='dias' then valor_diario in (0,1)
        else valor_diario>=0 end)) then
      nova:=atual+1;
      insert into homya_privado.registros_habitos(titular_id,habito_id,dia,revisao,valor)
        values(u,alvo,data_civil,nova,valor_diario);
      resultado:='confirmado';
    end if;
  end if;
  insert into homya_privado.operacoes_habitos(titular_id,operacao_id,fingerprint,tipo,resultado,habito_id,dia,revisao)
    values(u,op,marca,acao,resultado,case when resultado='confirmado' then alvo else null end,
      case when resultado='confirmado' then data_civil else null end,nova);
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end $$;

-- Leitura interna limitada por hábito e período. Tombstone preserva revisão,
-- para novo registro não reutilizar revisão zero após retirada.
create function homya_privado.consultar_registros_habito_h2(alvo uuid,ini date,fim date)
returns table(dia date,revisao bigint,valor numeric)
language plpgsql security invoker set search_path='' as $$
declare u uuid;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if alvo is null or ini is null or fim is null or ini<date '1001-01-01' or fim>date '9998-12-31' or fim-ini not between 0 and 30
    then raise exception 'Janela inválida' using errcode='22023'; end if;
  if not exists(select 1 from homya_privado.habitos h where h.titular_id=u and h.id=alvo) then
    raise exception 'Hábito indisponível' using errcode='42501'; end if;
  return query select distinct on (x.dia) x.dia,x.revisao,x.valor
    from homya_privado.registros_habitos x where x.titular_id=u and x.habito_id=alvo and x.dia between ini and fim
    order by x.dia,x.revisao desc;
end $$;
revoke all on function homya_privado.criar_habito_h2(uuid,text,text,numeric,text,text,numeric,date,text),
  homya_privado.alterar_habito_h2(uuid,uuid,bigint,text,text),
  homya_privado.registrar_habito_h2(uuid,uuid,date,bigint,numeric),
  homya_privado.consultar_registros_habito_h2(uuid,date,date) from public,anon,authenticated,service_role;
grant execute on function homya_privado.criar_habito_h2(uuid,text,text,numeric,text,text,numeric,date,text),
  homya_privado.alterar_habito_h2(uuid,uuid,bigint,text,text),
  homya_privado.registrar_habito_h2(uuid,uuid,date,bigint,numeric),
  homya_privado.consultar_registros_habito_h2(uuid,date,date) to homya_h2_executor;
