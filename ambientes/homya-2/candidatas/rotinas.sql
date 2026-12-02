-- Rotina é uma coleção ordenada de atividades recorrentes existentes.
-- Não duplicar tarefas, ocorrências, check ou métricas.
create table homya_privado.rotinas (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references auth.users(id) on delete restrict,
  titulo text not null check(char_length(titulo) between 1 and 120 and titulo ~ '[^[:space:]]'),
  estado text not null default 'ativa' check(estado in ('ativa','arquivada')),
  revisao bigint not null default 0 check(revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  unique(titular_id,id)
);
create table homya_privado.atividades_rotinas (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null,
  rotina_id uuid not null,
  serie_id uuid not null,
  posicao bigint not null check(posicao>0),
  arquivada boolean not null default false,
  unique(titular_id,rotina_id,id),
  unique(titular_id,rotina_id,posicao),
  unique(titular_id,rotina_id,serie_id),
  foreign key(titular_id,rotina_id) references homya_privado.rotinas(titular_id,id) on delete restrict,
  foreign key(titular_id,serie_id) references homya_privado.series_tarefas(titular_id,id) on delete restrict
);
create index atividades_rotinas_serie_idx on homya_privado.atividades_rotinas(titular_id,serie_id);
create table homya_privado.operacoes_rotinas (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  fingerprint bytea not null check(octet_length(fingerprint)=32),
  tipo text not null check(tipo in ('criar','renomear','vincular','retirar','restaurar','arquivar')),
  resultado text not null check(resultado in ('confirmado','conflito','recusado')),
  rotina_id uuid,
  atividade_id uuid,
  revisao bigint check(revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  unique(titular_id,rotina_id,revisao),
  foreign key(titular_id,rotina_id) references homya_privado.rotinas(titular_id,id) on delete restrict,
  foreign key(titular_id,rotina_id,atividade_id) references homya_privado.atividades_rotinas(titular_id,rotina_id,id) on delete restrict,
  check((resultado='confirmado' and rotina_id is not null and revisao is not null
    and ((tipo in ('vincular','retirar','restaurar'))=(atividade_id is not null)))
    or (resultado<>'confirmado' and rotina_id is null and atividade_id is null and revisao is null))
);
create index operacoes_rotinas_atividade_idx on homya_privado.operacoes_rotinas(titular_id,rotina_id,atividade_id);
alter table homya_privado.rotinas enable row level security;
alter table homya_privado.atividades_rotinas enable row level security;
alter table homya_privado.operacoes_rotinas enable row level security;
revoke all on homya_privado.rotinas,homya_privado.atividades_rotinas,homya_privado.operacoes_rotinas from public,anon,authenticated,service_role;
grant select on homya_privado.rotinas,homya_privado.atividades_rotinas,homya_privado.operacoes_rotinas to homya_h2_executor;
grant insert(titular_id,titulo),update(titulo,estado,revisao) on homya_privado.rotinas to homya_h2_executor;
grant insert(titular_id,rotina_id,serie_id,posicao),update(arquivada) on homya_privado.atividades_rotinas to homya_h2_executor;
grant insert on homya_privado.operacoes_rotinas to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.rotinas for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.rotinas for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_atualizacao_titular on homya_privado.rotinas for update to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id) with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.atividades_rotinas for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.atividades_rotinas for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_atualizacao_titular on homya_privado.atividades_rotinas for update to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id) with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.operacoes_rotinas for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.operacoes_rotinas for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);

-- Vínculo aponta à raiz da linhagem, não à versão vigente.
-- Sucessoras pertencem à mesma atividade, sem copiar o vínculo ao editar.
create function homya_privado.alterar_rotina_h2(
  op uuid,alvo uuid,esperada bigint,acao text,nome text default null,serie uuid default null,atividade uuid default null
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; r homya_privado.operacoes_rotinas%rowtype; rot homya_privado.rotinas%rowtype;
  a homya_privado.atividades_rotinas%rowtype; raiz uuid; id_rotina uuid; id_atividade uuid;
  resultado text:='recusado'; nova bigint; pos bigint; resposta jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or acao is null or acao not in ('criar','renomear','vincular','retirar','restaurar','arquivar')
    or ((acao='criar')<>(alvo is null)) or ((acao='criar')<>(esperada is null))
    or (esperada is not null and esperada not between 0 and 9007199254740990)
    or ((acao in ('criar','renomear'))<>(nome is not null))
    or ((acao='vincular')<>(serie is not null))
    or ((acao in ('retirar','restaurar'))<>(atividade is not null))
    or (nome is not null and (char_length(nome) not between 1 and 120 or nome !~ '[^[:space:]]' or nome<>btrim(regexp_replace(nome,'[[:space:]]+',' ','g'))))
    then raise exception 'Rotina inválida' using errcode='22023'; end if;
  marca:=sha256(convert_to(jsonb_build_array('rotina-v1',alvo,esperada,acao,nome,serie,atividade)::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142709,hashtext(u::text||':'||op::text));
  select * into r from homya_privado.operacoes_rotinas x where x.titular_id=u and x.operacao_id=op;
  if found then
    if r.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',r.resultado);
    if r.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',r.revisao); end if;
    return resposta;
  end if;
  if acao='criar' then
    insert into homya_privado.rotinas(titular_id,titulo) values(u,nome) returning id into id_rotina;
    nova:=0; resultado:='confirmado';
  else
    select * into rot from homya_privado.rotinas x where x.titular_id=u and x.id=alvo for update;
    if found then
      if rot.revisao<>esperada then resultado:='conflito';
      elsif rot.estado='ativa' then
        if acao in ('renomear','arquivar') then
          update homya_privado.rotinas x set titulo=case when acao='renomear' then nome else x.titulo end,
            estado=case when acao='arquivar' then 'arquivada' else x.estado end where x.titular_id=u and x.id=alvo;
          resultado:='confirmado';
        elsif acao='vincular' then
          -- UNION e não UNION ALL: ciclo inválido não entra em loop.
          with recursive cadeia(id) as (
            select s.id from homya_privado.series_tarefas s where s.titular_id=u and s.id=serie
            union
            select v.predecessora_id from cadeia c join homya_privado.substituicoes_series v
              on v.titular_id=u and v.sucessora_id=c.id
          )
          select c.id into raiz from cadeia c where not exists(
            select 1 from homya_privado.substituicoes_series v where v.titular_id=u and v.sucessora_id=c.id);
          if raiz is not null and not exists(select 1 from homya_privado.atividades_rotinas x where x.titular_id=u and x.rotina_id=alvo and x.serie_id=raiz)
            and (select count(*) from homya_privado.atividades_rotinas x where x.titular_id=u and x.rotina_id=alvo and not x.arquivada)<100 then
            select coalesce(max(x.posicao),0)+1 into pos from homya_privado.atividades_rotinas x where x.titular_id=u and x.rotina_id=alvo;
            insert into homya_privado.atividades_rotinas(titular_id,rotina_id,serie_id,posicao)
              values(u,alvo,raiz,pos) returning id into id_atividade;
            resultado:='confirmado';
          end if;
        else
          select * into a from homya_privado.atividades_rotinas x where x.titular_id=u and x.rotina_id=alvo and x.id=atividade;
          if found and ((acao='retirar' and not a.arquivada) or (acao='restaurar' and a.arquivada
            and (select count(*) from homya_privado.atividades_rotinas x where x.titular_id=u and x.rotina_id=alvo and not x.arquivada)<100)) then
            update homya_privado.atividades_rotinas x set arquivada=(acao='retirar') where x.titular_id=u and x.rotina_id=alvo and x.id=atividade;
            id_atividade:=atividade; resultado:='confirmado';
          end if;
        end if;
        if resultado='confirmado' then
          update homya_privado.rotinas x set revisao=x.revisao+1 where x.titular_id=u and x.id=alvo returning x.revisao into nova;
          id_rotina:=alvo;
        end if;
      end if;
    end if;
  end if;
  insert into homya_privado.operacoes_rotinas(titular_id,operacao_id,fingerprint,tipo,resultado,rotina_id,atividade_id,revisao)
    values(u,op,marca,acao,resultado,id_rotina,id_atividade,nova);
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end $$;
revoke all on function homya_privado.alterar_rotina_h2(uuid,uuid,bigint,text,text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function homya_privado.alterar_rotina_h2(uuid,uuid,bigint,text,text,uuid,uuid) to homya_h2_executor;

-- Leitura privada da composição atual da rotina, seguindo sucessoras.
-- Não é histórico de associação: retirar atividade não apaga a série.
-- Limite fechado: nunca devolver projeção parcial como se fosse completa.
create function homya_privado.projetar_rotina_h2(alvo uuid,ini date,fim date,zona text)
returns table(atividade_id uuid,serie_id uuid,posicao bigint,titulo text,hora time without time zone,
  origem date,dia date,estado text,revisao bigint)
language plpgsql security invoker set search_path='' as $$
declare u uuid; itens jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if alvo is null or ini is null or fim is null or ini<date '1001-01-01' or fim>date '9998-12-31'
    or fim-ini not between 0 and 30 or zona is null
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona)
    then raise exception 'Consulta inválida' using errcode='22023'; end if;
  if not exists(select 1 from homya_privado.rotinas r where r.titular_id=u and r.id=alvo and r.estado='ativa')
    then raise exception 'Rotina indisponível' using errcode='42501'; end if;
  if exists(select 1 from homya_privado.atividades_rotinas a join homya_privado.series_tarefas s
    on s.titular_id=a.titular_id and s.id=a.serie_id
    where a.titular_id=u and a.rotina_id=alvo and not a.arquivada and s.fuso<>zona)
    then raise exception 'Conversão de fuso não disponível' using errcode='22023'; end if;
  with recursive cadeia(atividade,serie,ordem) as (
    select a.id,a.serie_id,a.posicao from homya_privado.atividades_rotinas a
      where a.titular_id=u and a.rotina_id=alvo and not a.arquivada
    union
    select c.atividade,v.sucessora_id,c.ordem from cadeia c join homya_privado.substituicoes_series v
      on v.titular_id=u and v.predecessora_id=c.serie
  ), candidatos as (
    select c.atividade,c.serie,c.ordem,s.titulo,s.hora from cadeia c join homya_privado.series_tarefas s
      on s.titular_id=u and s.id=c.serie
      where (s.primeira<=fim and (s.ate is null or s.ate>=ini) and homya_privado.antes_corte_serie_h2(u,s.id,ini))
       or exists(select 1 from homya_privado.excecoes_tarefas e where e.titular_id=u and e.serie_id=s.id and e.dia_exibido between ini and fim)
  ), linhas as (
    select c.atividade as atividade_id,c.serie as serie_id,c.ordem as posicao,c.titulo,c.hora,
      p.origem,p.dia,p.estado,p.revisao
    from candidatos c cross join lateral homya_privado.projetar_serie_h2(c.serie,ini,fim) p
    where p.na_janela order by p.dia,c.hora nulls last,c.ordem,p.origem limit 201
  )
  select coalesce(jsonb_agg(to_jsonb(l) order by l.dia,l.hora nulls last,l.posicao,l.origem),'[]'::jsonb)
    into itens from linhas l;
  if jsonb_array_length(itens)>200 then raise exception 'Limite de rotina' using errcode='22023'; end if;
  return query select x.atividade_id,x.serie_id,x.posicao,x.titulo,x.hora,x.origem,x.dia,x.estado,x.revisao
    from jsonb_to_recordset(itens) as x(atividade_id uuid,serie_id uuid,posicao bigint,titulo text,hora time without time zone,
      origem date,dia date,estado text,revisao bigint)
    order by x.dia,x.hora nulls last,x.posicao,x.origem;
end $$;
revoke all on function homya_privado.projetar_rotina_h2(uuid,date,date,text) from public,anon,authenticated,service_role;
grant execute on function homya_privado.projetar_rotina_h2(uuid,date,date,text) to homya_h2_executor;
