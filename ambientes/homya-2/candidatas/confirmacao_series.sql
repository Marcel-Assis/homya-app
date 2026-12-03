-- Candidata: seleção de versões editáveis e confirmação atômica de séries.
-- Não é ferramenta de IA. Uma ref sN só vale no recorte autenticado.
create table homya_privado.recorte_series (
  titular_id uuid not null,
  recorte_id uuid not null,
  ref text not null check(ref ~ '^s[1-9][0-9]{0,8}$'),
  serie_id uuid not null,
  revisao bigint not null check(revisao between 0 and 9007199254740991),
  primary key(titular_id,recorte_id,ref),
  unique(titular_id,recorte_id,serie_id),
  foreign key(titular_id,recorte_id) references homya_privado.recortes(titular_id,id) on delete cascade,
  foreign key(titular_id,serie_id) references homya_privado.series_tarefas(titular_id,id) on delete restrict
);
create index recorte_series_alvo_idx on homya_privado.recorte_series(titular_id,serie_id);
-- Somente fingerprint do comando externo confirmado e recibo terminal.
-- Não guardar novamente títulos ou parâmetros; recorte pode expirar.
create table homya_privado.confirmacoes_series (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  fingerprint bytea not null check(octet_length(fingerprint)=32),
  resultado text not null check(resultado in ('confirmado','conflito','recusado')),
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id)
);
alter table homya_privado.recorte_series enable row level security;
alter table homya_privado.confirmacoes_series enable row level security;
revoke all on homya_privado.recorte_series,homya_privado.confirmacoes_series from public,anon,authenticated,service_role;
grant select,insert on homya_privado.recorte_series,homya_privado.confirmacoes_series to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.recorte_series for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recorte_series for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.confirmacoes_series for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.confirmacoes_series for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);

create function homya_privado.consultar_series_h2(ini date,fim date,zona text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; rec uuid; s record; candidatos uuid[]; n int:=0;
  itens jsonb:='[]'::jsonb; estado text:='completo'; r text;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2(); sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if ini is null or fim is null or ini<date '1001-01-01' or fim>date '9998-12-31' or fim-ini not between 0 and 30
    or zona is null or char_length(zona)>100 or zona !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona)
    then raise exception 'Consulta inválida' using errcode='22023'; end if;
  select array(select t.id from homya_privado.series_tarefas t where t.titular_id=u
    and t.primeira<=fim and (t.ate is null or t.ate>=ini)
    and not exists(select 1 from homya_privado.substituicoes_series v where v.titular_id=u and v.predecessora_id=t.id)
    order by t.primeira,t.id limit 201) into candidatos;
  if cardinality(candidatos)>200 then estado:='limite';
  elsif exists(select 1 from homya_privado.series_tarefas t where t.titular_id=u and t.id=any(candidatos) and t.fuso<>zona)
    then raise exception 'Conversão de fuso não disponível' using errcode='22023';
  else
    for s in select t.* from homya_privado.series_tarefas t where t.titular_id=u and t.id=any(candidatos)
      order by t.primeira,t.id
    loop
      if rec is null then
        insert into homya_privado.recortes(titular_id,sessao_id,expira_em)
          values(u,sessao,clock_timestamp()+interval '10 minutes') returning id into rec;
      end if;
      n:=n+1; r:='s'||n::text;
      insert into homya_privado.recorte_series(titular_id,recorte_id,ref,serie_id,revisao) values(u,rec,r,s.id,s.revisao);
      itens:=itens||jsonb_build_array(jsonb_build_object('ref',r,'revisao',s.revisao,'titulo',s.titulo,
        'primeira',to_char(s.primeira,'YYYY-MM-DD'),'ate',to_char(s.ate,'YYYY-MM-DD'),
        'hora',to_char(s.hora::interval,'HH24:MI'),'fuso',s.fuso,
        'duracaoMin',s.duracao_min,'prioridade',s.prioridade,'avisoMin',s.aviso_min,
        'regra',case s.regra when 'dias' then jsonb_build_object('tipo','dias','intervalo',s.intervalo)
          when 'semanal' then jsonb_build_object('tipo','semanal','mascara',s.mascara_semana)
          else jsonb_build_object('tipo','mensal','dia',s.dia_mensal) end));
    end loop;
  end if;
  return jsonb_build_object('recorte',rec,'resposta',jsonb_build_object('versao',1,'inicio',to_char(ini,'YYYY-MM-DD'),
    'fim',to_char(fim,'YYYY-MM-DD'),'fuso',zona,'estado',estado,'itens',itens));
end $$;

-- Confirmação e escrita na mesma transação. O chamador confiável apresenta
-- a proposta antes do gesto; autenticação não prova gesto humano.
-- Replay terminal do próprio titular resolve antes da validade do recorte.
create function homya_privado.confirmar_serie_h2(
  op uuid,rec uuid,referencia text,esperada bigint,corte date,
  nome text,inicio date,limite date,horario time without time zone,zona text,
  padrao text,passo int,mascara int,mensal int,duracao int,nivel text,aviso int
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; marca bytea; anterior homya_privado.confirmacoes_series%rowtype;
  alvo uuid; resposta jsonb; resultado text;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2(); sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or (rec is null)<>(referencia is null) or (rec is null)<>(esperada is null) or (rec is null)<>(corte is null)
    or (referencia is not null and referencia !~ '^s[1-9][0-9]{0,8}$')
    or (esperada is not null and esperada not between 0 and 9007199254740990)
    or (corte is not null and (corte not between date '1001-01-01' and date '9998-12-31' or inicio<corte))
    or (duracao is not null and duracao not between 1 and 1440)
    or (nivel is not null and nivel not in ('baixa','normal','alta'))
    or (aviso is not null and aviso not between 0 and 10080)
    or not coalesce(homya_privado.dados_serie_validos_h2(nome,inicio,limite,horario,zona,padrao,passo,mascara,mensal),false)
    then raise exception 'Confirmação inválida' using errcode='22023'; end if;
  marca:=sha256(convert_to(jsonb_build_array('confirmacao-serie-v1',rec,referencia,esperada,corte-date '2000-01-01',
    nome,inicio-date '2000-01-01',limite-date '2000-01-01',extract(epoch from horario),zona,padrao,passo,mascara,mensal,duracao,nivel,aviso)::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142703,hashtext(u::text||':'||op::text));
  select * into anterior from homya_privado.confirmacoes_series x where x.titular_id=u and x.operacao_id=op;
  if found then
    if anterior.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',0); end if;
    return resposta;
  end if;
  if exists(select 1 from homya_privado.operacoes_series x where x.titular_id=u and x.operacao_id=op) then return resposta; end if;
  if rec is null then
    resposta:=homya_privado.criar_serie_detalhada_h2(op,nome,inicio,limite,horario,zona,padrao,passo,mascara,mensal,duracao,nivel,aviso);
  else
    select m.serie_id into alvo from homya_privado.recorte_series m join homya_privado.recortes c
      on c.titular_id=m.titular_id and c.id=m.recorte_id
      where m.titular_id=u and m.recorte_id=rec and m.ref=referencia and m.revisao=esperada
        and c.sessao_id=sessao and c.expira_em>clock_timestamp();
    if found then
      resposta:=homya_privado.substituir_serie_detalhada_h2(op,alvo,esperada,corte,nome,inicio,limite,horario,zona,padrao,passo,mascara,mensal,duracao,nivel,aviso);
    else
      -- Recorte vivo de outra sessão ainda pode ter execução em trânsito.
      if exists(select 1 from homya_privado.recortes c where c.titular_id=u and c.id=rec and c.expira_em>clock_timestamp()) then
        return jsonb_build_object('versao',1,'operacaoId',op,'estado','pendente');
      end if;
      -- Recorte expirado/removido: lock e recibo impedem nova execução.
      resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
    end if;
  end if;
  resultado:=resposta->>'estado';
  insert into homya_privado.confirmacoes_series(titular_id,operacao_id,fingerprint,resultado) values(u,op,marca,resultado);
  return resposta;
end $$;
create function homya_privado.consultar_recibo_serie_h2(op uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; r homya_privado.confirmacoes_series%rowtype; resposta jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null then raise exception 'Operação inválida' using errcode='22023'; end if;
  select * into r from homya_privado.confirmacoes_series x where x.titular_id=u and x.operacao_id=op;
  if not found then return jsonb_build_object('versao',1,'operacaoId',op,'estado','pendente'); end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',r.resultado);
  if r.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',0); end if;
  return resposta;
end $$;
revoke all on function homya_privado.consultar_series_h2(date,date,text),
  homya_privado.confirmar_serie_h2(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int),
  homya_privado.consultar_recibo_serie_h2(uuid) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_series_h2(date,date,text),
  homya_privado.confirmar_serie_h2(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int),
  homya_privado.consultar_recibo_serie_h2(uuid) to homya_h2_executor;
