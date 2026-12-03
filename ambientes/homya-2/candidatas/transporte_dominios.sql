-- Candidata: recortes manuais por domínio; não disponibilizar à IA.
create table homya_privado.recortes_dominios (
  titular_id uuid not null,recorte_id uuid not null,
  dominio text not null check(dominio in ('tarefas','compromissos','habitos','rotinas')),
  inicio date not null,fim date not null,fuso text not null,
  primary key(titular_id,recorte_id),
  foreign key(titular_id,recorte_id) references homya_privado.recortes(titular_id,id) on delete cascade,
  check(fim-inicio between 0 and 30)
);
create table homya_privado.recorte_dominios (
  titular_id uuid not null,recorte_id uuid not null,
  ref text not null check(ref ~ '^e[1-9][0-9]{0,8}$'),
  tipo text not null check(tipo in ('tarefa','passo','compromisso','habito','rotina','atividade','serie')),
  alvo uuid not null,pai uuid,
  revisao bigint not null check(revisao between 0 and 9007199254740991),
  primary key(titular_id,recorte_id,ref),
  unique(titular_id,recorte_id,tipo,alvo),
  foreign key(titular_id,recorte_id) references homya_privado.recortes_dominios(titular_id,recorte_id) on delete cascade,
  check((tipo in ('passo','atividade'))=(pai is not null))
);
-- Mapa derivado e tipado, não fonte de autoridade: primitivas revalidam
-- titularidade e existência de cada entidade. Não aceita IDs reais do cliente.
create table homya_privado.confirmacoes_dominios (
  titular_id uuid not null references auth.users(id) on delete restrict,
  dominio text not null check(dominio in ('tarefas','compromissos','habitos','rotinas')),
  operacao_id uuid not null,fingerprint bytea not null check(octet_length(fingerprint)=32),
  resultado text not null check(resultado in ('confirmado','conflito','recusado')),
  revisao bigint check(revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  primary key(titular_id,dominio,operacao_id),
  check((resultado='confirmado')=(revisao is not null))
);
alter table homya_privado.recortes_dominios enable row level security;
revoke all on homya_privado.recortes_dominios from public,anon,authenticated,service_role;
grant select,insert on homya_privado.recortes_dominios to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.recortes_dominios for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recortes_dominios for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);
alter table homya_privado.recorte_dominios enable row level security;
revoke all on homya_privado.recorte_dominios from public,anon,authenticated,service_role;
grant select,insert on homya_privado.recorte_dominios to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.recorte_dominios for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recorte_dominios for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);
alter table homya_privado.confirmacoes_dominios enable row level security;
revoke all on homya_privado.confirmacoes_dominios from public,anon,authenticated,service_role;
grant select,insert on homya_privado.confirmacoes_dominios to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.confirmacoes_dominios for select to homya_h2_executor using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.confirmacoes_dominios for insert to homya_h2_executor with check ((select homya_privado.titular_h2())=titular_id);

create function homya_privado.consultar_dominio_h2(dominio text,ini date,fim date,zona text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; rec uuid; linhas jsonb; itens jsonb; estado text:='completo';
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2(); sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if dominio is null or dominio not in ('tarefas','compromissos','habitos','rotinas') or ini is null or fim is null
    or ini<date '1001-01-01' or fim>date '9998-12-31' or fim-ini not between 0 and 30
    or zona is null or char_length(zona)>100 or zona !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona)
    then raise exception 'Consulta inválida' using errcode='22023'; end if;
  if dominio='compromissos' and exists(select 1 from public.compromissos c where c.titular_id=u and c.fuso<>zona)
    then raise exception 'Conversão de fuso indisponível' using errcode='22023'; end if;
  with tarefas as (
    select t.* from public.tarefas t where consultar_dominio_h2.dominio='tarefas' and t.titular_id=u and t.dia_planejado between ini and fim
  ), rotinas as (
    select r.* from homya_privado.rotinas r where consultar_dominio_h2.dominio='rotinas' and r.titular_id=u and r.estado='ativa'
  ), entidades as (
    select 'tarefa'::text as tipo,t.id as alvo,null::uuid as pai,t.revisao,0::bigint as ordem,
      jsonb_build_object('titulo',t.titulo,'dia',to_char(t.dia_planejado,'YYYY-MM-DD'),'hora',to_char(t.hora::interval,'HH24:MI'),'estado',t.estado,
        'duracaoMin',t.duracao_min,'prioridade',t.prioridade,'prazo',to_char(t.prazo,'YYYY-MM-DD'),'avisoMin',t.aviso_min) as dados
      from tarefas t
    union all select 'passo',p.id,p.tarefa_id,t.revisao,p.posicao,jsonb_build_object('titulo',p.titulo,'posicao',p.posicao,'concluido',p.concluido)
      from tarefas t join homya_privado.passos_tarefas p on p.titular_id=u and p.tarefa_id=t.id and not p.arquivado
    union all select 'compromisso',c.id,null,c.revisao,0,jsonb_build_object('titulo',c.titulo,'dia',to_char(c.dia,'YYYY-MM-DD'),
      'hora',to_char(c.hora::interval,'HH24:MI'),'fim',to_char(c.fim::interval,'HH24:MI'),'fuso',c.fuso)
      from public.compromissos c where consultar_dominio_h2.dominio='compromissos' and c.titular_id=u and c.dia between consultar_dominio_h2.ini and consultar_dominio_h2.fim
    union all select 'habito',h.id,null,h.revisao,0,jsonb_build_object('titulo',h.titulo,'tipo',h.tipo,'meta',h.meta,'unidade',h.unidade,
      'periodo',h.periodo,'inicial',h.inicial,'primeira',to_char(h.primeira,'YYYY-MM-DD'),'fuso',h.fuso,'estado',h.estado)
      from homya_privado.habitos h where consultar_dominio_h2.dominio='habitos' and h.titular_id=u and h.estado<>'arquivado'
    union all select 'rotina',r.id,null,r.revisao,0,jsonb_build_object('titulo',r.titulo,'estado',r.estado) from rotinas r
    union all select 'atividade',a.id,a.rotina_id,r.revisao,a.posicao,jsonb_build_object('titulo',s.titulo,'posicao',a.posicao,'arquivada',a.arquivada)
      from rotinas r join homya_privado.atividades_rotinas a on a.titular_id=u and a.rotina_id=r.id
      join homya_privado.series_tarefas s on s.titular_id=u and s.id=a.serie_id
    union all select 'serie',s.id,null,s.revisao,0,jsonb_build_object('titulo',s.titulo,'primeira',to_char(s.primeira,'YYYY-MM-DD'),'fuso',s.fuso)
      from homya_privado.series_tarefas s where consultar_dominio_h2.dominio='rotinas' and s.titular_id=u and s.fuso=zona
        and s.primeira<=fim and (s.ate is null or s.ate>=ini)
        and not exists(select 1 from homya_privado.substituicoes_series v where v.titular_id=u and v.predecessora_id=s.id)
  ), limitados as (
    select * from entidades order by tipo,coalesce(pai,alvo),ordem,alvo limit 201
  ), numerados as (
    select 'e'||(row_number() over(order by tipo,coalesce(pai,alvo),ordem,alvo))::text as ref,l.* from limitados l
  )
  select coalesce(jsonb_agg(jsonb_build_object('ref',n.ref,'tipo',n.tipo,'alvo',n.alvo,'pai',n.pai,'revisao',n.revisao,
    'dados',n.dados,'paiRef',p.ref) order by substring(n.ref from 2)::int),'[]'::jsonb)
  into linhas from numerados n left join numerados p on p.alvo=n.pai and p.pai is null
    and ((n.tipo='passo' and p.tipo='tarefa') or (n.tipo='atividade' and p.tipo='rotina'));
  if jsonb_array_length(linhas)>200 then estado:='limite'; itens:='[]'::jsonb;
  else
    if jsonb_array_length(linhas)>0 then
      insert into homya_privado.recortes(titular_id,sessao_id,expira_em) values(u,sessao,clock_timestamp()+interval '10 minutes') returning id into rec;
      insert into homya_privado.recortes_dominios values(u,rec,dominio,ini,fim,zona);
      insert into homya_privado.recorte_dominios(titular_id,recorte_id,ref,tipo,alvo,pai,revisao)
        select u,rec,x.ref,x.tipo,x.alvo,x.pai,x.revisao
        from jsonb_to_recordset(linhas) as x(ref text,tipo text,alvo uuid,pai uuid,revisao bigint);
    end if;
    select coalesce(jsonb_agg((v-'alvo'-'pai'-'paiRef')||jsonb_build_object('pai',v->'paiRef') order by n),'[]'::jsonb)
      into itens from jsonb_array_elements(linhas) with ordinality as x(v,n);
  end if;
  return jsonb_build_object('recorte',rec,'resposta',jsonb_build_object('versao',1,'dominio',dominio,'inicio',to_char(ini,'YYYY-MM-DD'),
    'fim',to_char(fim,'YYYY-MM-DD'),'fuso',zona,'estado',estado,'itens',itens));
end $$;

-- Comando manual, validado por domínio/ação. Fingerprint vincula todos os campos,
-- recorte e referência; replay terminal não depende do mapa ainda existir.
create function homya_privado.confirmar_dominio_h2(op uuid,dominio text,rec uuid,referencia text,esperada bigint,acao text,p jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; marca bytea; anterior homya_privado.confirmacoes_dominios%rowtype;
  alvo uuid; filho uuid; tipo_alvo text; tipo_filho text; criacao boolean; lock_id int;
  janela record; resposta jsonb; resultado text; nova bigint;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2(); sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or p is null or jsonb_typeof(p)<>'object' or octet_length(p::text)>4096 then raise exception 'Comando inválido' using errcode='22023'; end if;
  if dominio='tarefas' and acao='detalhes' then
    if not (p ?& array['titulo','duracaoMin','prioridade','prazo','avisoMin']::text[]) or p-array['titulo','duracaoMin','prioridade','prazo','avisoMin']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false)
      or not coalesce((p->'duracaoMin'='null'::jsonb or (jsonb_typeof(p->'duracaoMin')='number' and p->>'duracaoMin' ~ '^-?[0-9]{1,9}$')),false)
      or not coalesce((p->'prioridade'='null'::jsonb or (jsonb_typeof(p->'prioridade')='string' and char_length(p->>'prioridade') between 1 and 120)),false)
      or not coalesce((p->'prazo'='null'::jsonb or (jsonb_typeof(p->'prazo')='string' and p->>'prazo' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')),false)
      or not coalesce((p->'avisoMin'='null'::jsonb or (jsonb_typeof(p->'avisoMin')='number' and p->>'avisoMin' ~ '^-?[0-9]{1,9}$')),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='tarefa';
  elsif dominio='tarefas' and acao='adicionar_passo' then
    if not (p ?& array['titulo']::text[]) or p-array['titulo']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='tarefa';
  elsif dominio='tarefas' and acao='editar_passo' then
    if not (p ?& array['filho','titulo']::text[]) or p-array['filho','titulo']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'filho')='string' and p->>'filho' ~ '^e[1-9][0-9]{0,8}$')),false)
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='tarefa'; tipo_filho:='passo';
  elsif dominio='tarefas' and acao='marcar_passo' then
    if not (p ?& array['filho','marcado']::text[]) or p-array['filho','marcado']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'filho')='string' and p->>'filho' ~ '^e[1-9][0-9]{0,8}$')),false)
      or not coalesce(((jsonb_typeof(p->'marcado')='boolean')),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='tarefa'; tipo_filho:='passo';
  elsif dominio='tarefas' and acao='arquivar_passo' then
    if not (p ?& array['filho']::text[]) or p-array['filho']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'filho')='string' and p->>'filho' ~ '^e[1-9][0-9]{0,8}$')),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='tarefa'; tipo_filho:='passo';
  elsif dominio='compromissos' and acao='criar' then
    if not (p ?& array['titulo','dia','hora','fim','fuso']::text[]) or p-array['titulo','dia','hora','fim','fuso']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false)
      or not coalesce(((jsonb_typeof(p->'dia')='string' and p->>'dia' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')),false)
      or not coalesce(((jsonb_typeof(p->'hora')='string' and p->>'hora' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')),false)
      or not coalesce(((jsonb_typeof(p->'fim')='string' and p->>'fim' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')),false)
      or not coalesce(((jsonb_typeof(p->'fuso')='string' and char_length(p->>'fuso') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=true; tipo_alvo:='compromisso';
  elsif dominio='compromissos' and acao='editar' then
    if not (p ?& array['titulo','dia','hora','fim','fuso']::text[]) or p-array['titulo','dia','hora','fim','fuso']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false)
      or not coalesce(((jsonb_typeof(p->'dia')='string' and p->>'dia' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')),false)
      or not coalesce(((jsonb_typeof(p->'hora')='string' and p->>'hora' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')),false)
      or not coalesce(((jsonb_typeof(p->'fim')='string' and p->>'fim' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')),false)
      or not coalesce(((jsonb_typeof(p->'fuso')='string' and char_length(p->>'fuso') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='compromisso';
  elsif dominio='habitos' and acao='criar' then
    if not (p ?& array['titulo','tipo','meta','unidade','periodo','inicial','primeira','fuso']::text[]) or p-array['titulo','tipo','meta','unidade','periodo','inicial','primeira','fuso']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false)
      or not coalesce(((jsonb_typeof(p->'tipo')='string' and char_length(p->>'tipo') between 1 and 120)),false)
      or not coalesce(((jsonb_typeof(p->'meta')='number' and p->>'meta' ~ '^-?[0-9]{1,8}([.][0-9]{1,2})?$')),false)
      or not coalesce((p->'unidade'='null'::jsonb or (jsonb_typeof(p->'unidade')='string' and char_length(p->>'unidade') between 1 and 120)),false)
      or not coalesce((p->'periodo'='null'::jsonb or (jsonb_typeof(p->'periodo')='string' and char_length(p->>'periodo') between 1 and 120)),false)
      or not coalesce((p->'inicial'='null'::jsonb or (jsonb_typeof(p->'inicial')='number' and p->>'inicial' ~ '^-?[0-9]{1,8}([.][0-9]{1,2})?$')),false)
      or not coalesce(((jsonb_typeof(p->'primeira')='string' and p->>'primeira' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')),false)
      or not coalesce(((jsonb_typeof(p->'fuso')='string' and char_length(p->>'fuso') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=true; tipo_alvo:='habito';
  elsif dominio='habitos' and acao='renomear' then
    if not (p ?& array['titulo']::text[]) or p-array['titulo']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='habito';
  elsif dominio='habitos' and acao='pausar' then
    if not (p ?& array[]::text[]) or p-array[]::text[]<>'{}'::jsonb then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='habito';
  elsif dominio='habitos' and acao='retomar' then
    if not (p ?& array[]::text[]) or p-array[]::text[]<>'{}'::jsonb then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='habito';
  elsif dominio='habitos' and acao='arquivar' then
    if not (p ?& array[]::text[]) or p-array[]::text[]<>'{}'::jsonb then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='habito';
  elsif dominio='habitos' and acao='registrar' then
    if not (p ?& array['dia','valor']::text[]) or p-array['dia','valor']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'dia')='string' and p->>'dia' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')),false)
      or not coalesce((p->'valor'='null'::jsonb or (jsonb_typeof(p->'valor')='number' and p->>'valor' ~ '^-?[0-9]{1,8}([.][0-9]{1,2})?$')),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='habito';
  elsif dominio='rotinas' and acao='criar' then
    if not (p ?& array['titulo']::text[]) or p-array['titulo']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=true; tipo_alvo:='rotina';
  elsif dominio='rotinas' and acao='renomear' then
    if not (p ?& array['titulo']::text[]) or p-array['titulo']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'titulo')='string' and char_length(p->>'titulo') between 1 and 120)),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='rotina';
  elsif dominio='rotinas' and acao='arquivar' then
    if not (p ?& array[]::text[]) or p-array[]::text[]<>'{}'::jsonb then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='rotina';
  elsif dominio='rotinas' and acao='vincular' then
    if not (p ?& array['filho']::text[]) or p-array['filho']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'filho')='string' and p->>'filho' ~ '^e[1-9][0-9]{0,8}$')),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='rotina'; tipo_filho:='serie';
  elsif dominio='rotinas' and acao='retirar' then
    if not (p ?& array['filho']::text[]) or p-array['filho']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'filho')='string' and p->>'filho' ~ '^e[1-9][0-9]{0,8}$')),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='rotina'; tipo_filho:='atividade';
  elsif dominio='rotinas' and acao='restaurar' then
    if not (p ?& array['filho']::text[]) or p-array['filho']::text[]<>'{}'::jsonb
      or not coalesce(((jsonb_typeof(p->'filho')='string' and p->>'filho' ~ '^e[1-9][0-9]{0,8}$')),false) then raise exception 'Parâmetros inválidos' using errcode='22023'; end if;
    criacao:=false; tipo_alvo:='rotina'; tipo_filho:='atividade';
  else raise exception 'Ação inválida' using errcode='22023'; end if;
  if (criacao and (rec is not null or referencia is not null or esperada is not null))
    or (not criacao and (rec is null or referencia is null or referencia !~ '^e[1-9][0-9]{0,8}$' or esperada is null or esperada not between 0 and 9007199254740990))
    then raise exception 'Alvo inválido' using errcode='22023'; end if;
  marca:=sha256(convert_to(jsonb_build_array('dominio-v1',dominio,rec,referencia,esperada,acao,p)::text,'UTF8'));
  lock_id:=case dominio when 'tarefas' then 142705 when 'compromissos' then 142706 when 'habitos' then 142708 when 'rotinas' then 142709 end;
  perform pg_advisory_xact_lock(lock_id,hashtext(u::text||':'||op::text));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  select * into anterior from homya_privado.confirmacoes_dominios x where x.titular_id=u and x.dominio=confirmar_dominio_h2.dominio and x.operacao_id=op;
  if found then
    if anterior.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',anterior.revisao); end if;
    return resposta;
  end if;
  if (dominio='tarefas' and exists(select 1 from homya_privado.operacoes_detalhes_tarefas x where x.titular_id=u and x.operacao_id=op))
    or (dominio='compromissos' and exists(select 1 from homya_privado.operacoes_compromissos x where x.titular_id=u and x.operacao_id=op))
    or (dominio='habitos' and exists(select 1 from homya_privado.operacoes_habitos x where x.titular_id=u and x.operacao_id=op))
    or (dominio='rotinas' and exists(select 1 from homya_privado.operacoes_rotinas x where x.titular_id=u and x.operacao_id=op)) then return resposta; end if;
  if not criacao then
    select m.alvo,d.inicio,d.fim,d.fuso into janela from homya_privado.recorte_dominios m
      join homya_privado.recortes_dominios d on d.titular_id=m.titular_id and d.recorte_id=m.recorte_id
      join homya_privado.recortes c on c.titular_id=m.titular_id and c.id=m.recorte_id
      where m.titular_id=u and m.recorte_id=rec and m.ref=referencia and m.tipo=tipo_alvo
        and d.dominio=confirmar_dominio_h2.dominio and c.sessao_id=sessao and c.expira_em>clock_timestamp()
        and (confirmar_dominio_h2.dominio='habitos' and acao='registrar' or m.revisao=esperada);
    if not found then
      -- Recorte vivo de outra sessão pode ter operação em trânsito.
      -- Recorte expirado/removido não pode mais autorizar escrita.
      if exists(select 1 from homya_privado.recortes c where c.titular_id=u and c.id=rec and c.expira_em>clock_timestamp()) then
        return jsonb_build_object('versao',1,'operacaoId',op,'estado','pendente');
      end if;
      insert into homya_privado.confirmacoes_dominios(titular_id,dominio,operacao_id,fingerprint,resultado,revisao)
        values(u,dominio,op,marca,'recusado',null);
      return resposta;
    end if;
    alvo:=janela.alvo;
    if dominio='habitos' and acao='registrar' and ((p->>'dia')::date not between janela.inicio and janela.fim
      or not exists(select 1 from homya_privado.habitos h where h.titular_id=u and h.id=alvo and h.fuso=janela.fuso))
      then return resposta; end if;
    if dominio='compromissos' and p->>'fuso'<>janela.fuso then return resposta; end if;
    if tipo_filho is not null then
      select m.alvo into filho from homya_privado.recorte_dominios m where m.titular_id=u and m.recorte_id=rec
        and m.ref=(p->>'filho') and m.tipo=tipo_filho and (tipo_filho='serie' and m.pai is null or m.pai=confirmar_dominio_h2.alvo);
      if not found then return resposta; end if;
    end if;
  end if;
  -- Falhas semânticas das primitivas são recusas terminais. A subtransação
  -- desfaz qualquer escrita parcial antes de gravar o recibo.
  begin
  if dominio='tarefas' and acao='detalhes' then resposta:=homya_privado.alterar_detalhes_tarefa_h2(op,alvo,esperada,acao,p->>'titulo',(p->>'duracaoMin')::int,p->>'prioridade',(p->>'prazo')::date,(p->>'avisoMin')::int);
  elsif dominio='tarefas' and acao='adicionar_passo' then resposta:=homya_privado.alterar_detalhes_tarefa_h2(op,alvo,esperada,acao,p->>'titulo');
  elsif dominio='tarefas' and acao='editar_passo' then resposta:=homya_privado.alterar_detalhes_tarefa_h2(op,alvo,esperada,acao,p->>'titulo',passo=>filho);
  elsif dominio='tarefas' and acao='marcar_passo' then resposta:=homya_privado.alterar_detalhes_tarefa_h2(op,alvo,esperada,acao,passo=>filho,marcado=>(p->>'marcado')::boolean);
  elsif dominio='tarefas' and acao='arquivar_passo' then resposta:=homya_privado.alterar_detalhes_tarefa_h2(op,alvo,esperada,acao,passo=>filho);
  elsif dominio='compromissos' and acao='criar' then resposta:=homya_privado.salvar_compromisso_h2(op,null,null,p->>'titulo',(p->>'dia')::date,(p->>'hora')::time,(p->>'fim')::time,p->>'fuso');
  elsif dominio='compromissos' and acao='editar' then resposta:=homya_privado.salvar_compromisso_h2(op,alvo,esperada,p->>'titulo',(p->>'dia')::date,(p->>'hora')::time,(p->>'fim')::time,p->>'fuso');
  elsif dominio='habitos' and acao='criar' then resposta:=homya_privado.criar_habito_h2(op,p->>'titulo',p->>'tipo',(p->>'meta')::numeric,p->>'unidade',p->>'periodo',(p->>'inicial')::numeric,(p->>'primeira')::date,p->>'fuso');
  elsif dominio='habitos' and acao='renomear' then resposta:=homya_privado.alterar_habito_h2(op,alvo,esperada,acao,p->>'titulo');
  elsif dominio='habitos' and acao='pausar' then resposta:=homya_privado.alterar_habito_h2(op,alvo,esperada,acao,p->>'titulo');
  elsif dominio='habitos' and acao='retomar' then resposta:=homya_privado.alterar_habito_h2(op,alvo,esperada,acao,p->>'titulo');
  elsif dominio='habitos' and acao='arquivar' then resposta:=homya_privado.alterar_habito_h2(op,alvo,esperada,acao,p->>'titulo');
  elsif dominio='habitos' and acao='registrar' then resposta:=homya_privado.registrar_habito_h2(op,alvo,(p->>'dia')::date,esperada,(p->>'valor')::numeric);
  elsif dominio='rotinas' and acao='criar' then resposta:=homya_privado.alterar_rotina_h2(op,null,null,acao,p->>'titulo');
  elsif dominio='rotinas' and acao='renomear' then resposta:=homya_privado.alterar_rotina_h2(op,alvo,esperada,acao,p->>'titulo');
  elsif dominio='rotinas' and acao='arquivar' then resposta:=homya_privado.alterar_rotina_h2(op,alvo,esperada,acao);
  elsif dominio='rotinas' and acao='vincular' then resposta:=homya_privado.alterar_rotina_h2(op,alvo,esperada,acao,serie=>filho);
  elsif dominio='rotinas' and acao='retirar' then resposta:=homya_privado.alterar_rotina_h2(op,alvo,esperada,acao,atividade=>filho);
  elsif dominio='rotinas' and acao='restaurar' then resposta:=homya_privado.alterar_rotina_h2(op,alvo,esperada,acao,atividade=>filho);
  else raise exception 'Ação inválida' using errcode='22023'; end if;
  exception when invalid_parameter_value or invalid_datetime_format or datetime_field_overflow then
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  end;
  resultado:=resposta->>'estado'; nova:=(resposta->>'revisao')::bigint;
  insert into homya_privado.confirmacoes_dominios(titular_id,dominio,operacao_id,fingerprint,resultado,revisao)
    values(u,dominio,op,marca,resultado,nova);
  return resposta;
end $$;

create function homya_privado.consultar_recibo_dominio_h2(dominio text,op uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; r homya_privado.confirmacoes_dominios%rowtype; resposta jsonb;
begin
  perform homya_privado.autorizar_h2();u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if dominio is null or dominio not in ('tarefas','compromissos','habitos','rotinas') or op is null then raise exception 'Consulta inválida' using errcode='22023'; end if;
  select * into r from homya_privado.confirmacoes_dominios x where x.titular_id=u and x.dominio=consultar_recibo_dominio_h2.dominio and x.operacao_id=op;
  if not found then return jsonb_build_object('versao',1,'operacaoId',op,'estado','pendente'); end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',r.resultado);
  if r.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',r.revisao); end if;
  return resposta;
end $$;

-- Registros sensíveis: somente consulta manual de um hábito do recorte vivo.
create function homya_privado.consultar_registros_recorte_h2(rec uuid,referencia text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; janela record; itens jsonb;
begin
  perform homya_privado.autorizar_h2();u:=homya_privado.titular_h2();sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  select m.alvo,d.inicio,d.fim,d.fuso into janela from homya_privado.recorte_dominios m
    join homya_privado.recortes_dominios d on d.titular_id=m.titular_id and d.recorte_id=m.recorte_id
    join homya_privado.recortes c on c.titular_id=m.titular_id and c.id=m.recorte_id
    join homya_privado.habitos h on h.titular_id=u and h.id=m.alvo
    where m.titular_id=u and m.recorte_id=rec and m.ref=referencia and m.tipo='habito' and d.dominio='habitos'
      and c.sessao_id=sessao and c.expira_em>clock_timestamp() and h.fuso=d.fuso;
  if not found then raise exception 'Recorte indisponível' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('dia',to_char(x.dia,'YYYY-MM-DD'),'revisao',x.revisao,'valor',x.valor) order by x.dia),'[]'::jsonb)
    into itens from homya_privado.consultar_registros_habito_h2(janela.alvo,janela.inicio,janela.fim) x;
  return jsonb_build_object('estado','completo','itens',itens);
end $$;

revoke all on function homya_privado.consultar_dominio_h2(text,date,date,text) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_dominio_h2(text,date,date,text) to homya_h2_executor;

revoke all on function homya_privado.confirmar_dominio_h2(uuid,text,uuid,text,bigint,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function homya_privado.confirmar_dominio_h2(uuid,text,uuid,text,bigint,text,jsonb) to homya_h2_executor;

revoke all on function homya_privado.consultar_recibo_dominio_h2(text,uuid) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_recibo_dominio_h2(text,uuid) to homya_h2_executor;

revoke all on function homya_privado.consultar_registros_recorte_h2(uuid,text) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_registros_recorte_h2(uuid,text) to homya_h2_executor;
grant create on schema homya_privado to homya_h2_executor;
create function homya_privado.api_consultar_dominio_h2(dominio text,ini date,fim date,zona text) returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_dominio_h2(dominio,ini,fim,zona);
$$;
revoke all on function homya_privado.api_consultar_dominio_h2(text,date,date,text) from public,anon,authenticated,service_role;
alter function homya_privado.api_consultar_dominio_h2(text,date,date,text) owner to homya_h2_executor;
grant execute on function homya_privado.api_consultar_dominio_h2(text,date,date,text) to authenticated;
create function public.h2_consultar_dominio(dominio text,ini date,fim date,zona text) returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_consultar_dominio_h2(dominio,ini,fim,zona);
$$;
revoke all on function public.h2_consultar_dominio(text,date,date,text) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_dominio(text,date,date,text) to authenticated;
create function homya_privado.api_confirmar_dominio_h2(op uuid,dominio text,rec uuid,referencia text,esperada bigint,acao text,p jsonb) returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.confirmar_dominio_h2(op,dominio,rec,referencia,esperada,acao,p);
$$;
revoke all on function homya_privado.api_confirmar_dominio_h2(uuid,text,uuid,text,bigint,text,jsonb) from public,anon,authenticated,service_role;
alter function homya_privado.api_confirmar_dominio_h2(uuid,text,uuid,text,bigint,text,jsonb) owner to homya_h2_executor;
grant execute on function homya_privado.api_confirmar_dominio_h2(uuid,text,uuid,text,bigint,text,jsonb) to authenticated;
create function public.h2_confirmar_dominio(op uuid,dominio text,rec uuid,referencia text,esperada bigint,acao text,p jsonb) returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_confirmar_dominio_h2(op,dominio,rec,referencia,esperada,acao,p);
$$;
revoke all on function public.h2_confirmar_dominio(uuid,text,uuid,text,bigint,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.h2_confirmar_dominio(uuid,text,uuid,text,bigint,text,jsonb) to authenticated;
create function homya_privado.api_consultar_recibo_dominio_h2(dominio text,op uuid) returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_recibo_dominio_h2(dominio,op);
$$;
revoke all on function homya_privado.api_consultar_recibo_dominio_h2(text,uuid) from public,anon,authenticated,service_role;
alter function homya_privado.api_consultar_recibo_dominio_h2(text,uuid) owner to homya_h2_executor;
grant execute on function homya_privado.api_consultar_recibo_dominio_h2(text,uuid) to authenticated;
create function public.h2_consultar_recibo_dominio(dominio text,op uuid) returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_consultar_recibo_dominio_h2(dominio,op);
$$;
revoke all on function public.h2_consultar_recibo_dominio(text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_recibo_dominio(text,uuid) to authenticated;
create function homya_privado.api_consultar_registros_recorte_h2(rec uuid,referencia text) returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_registros_recorte_h2(rec,referencia);
$$;
revoke all on function homya_privado.api_consultar_registros_recorte_h2(uuid,text) from public,anon,authenticated,service_role;
alter function homya_privado.api_consultar_registros_recorte_h2(uuid,text) owner to homya_h2_executor;
grant execute on function homya_privado.api_consultar_registros_recorte_h2(uuid,text) to authenticated;
create function public.h2_consultar_registros_recorte(rec uuid,referencia text) returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_consultar_registros_recorte_h2(rec,referencia);
$$;
revoke all on function public.h2_consultar_registros_recorte(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_registros_recorte(uuid,text) to authenticated;
revoke create on schema homya_privado from homya_h2_executor;
