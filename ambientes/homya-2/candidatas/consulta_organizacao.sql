-- Consulta de organização pessoal para visualização, sem criar recortes de escrita.
-- Nenhum identificador persistido sai desta função. Refs vN são só apresentação.
-- Recortes específicos de mutação exigem nova consulta e confirmação.
create function homya_privado.projetar_organizacao_h2(ini date,fim date,zona text,mapear boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; candidatos uuid[]; itens jsonb; mapas jsonb; rec uuid; resultado text:='completo';
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if ini is null or fim is null or ini<date '1001-01-01' or fim>date '9998-12-31' or fim-ini not between 0 and 30
    or zona is null or char_length(zona)>100 or zona !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona)
    then raise exception 'Consulta inválida' using errcode='22023'; end if;
  if mapear is null then raise exception 'Modo inválido' using errcode='22023'; end if;
  -- Tarefas avulsas não têm fuso persistido nesta fase: datas e horas civis.
  if exists(select 1 from public.compromissos c where c.titular_id=u and c.fuso<>zona)
    then raise exception 'Conversão de fuso não disponível' using errcode='22023'; end if;
  select array(select s.id from homya_privado.series_tarefas s where s.titular_id=u and (
    (s.primeira<=fim and (s.ate is null or s.ate>=ini) and homya_privado.antes_corte_serie_h2(u,s.id,ini))
    or exists(select 1 from homya_privado.excecoes_tarefas e where e.titular_id=u and e.serie_id=s.id and e.dia_exibido between ini and fim))
    order by s.id limit 201) into candidatos;
  if cardinality(candidatos)>200 then
    resultado:='limite'; itens:='[]'::jsonb;
  elsif exists(select 1 from homya_privado.series_tarefas s where s.titular_id=u and s.id=any(candidatos) and s.fuso<>zona) then
    raise exception 'Conversão de fuso não disponível' using errcode='22023';
  else
    with tarefas as (
      select t.id,t.dia_planejado as dia,t.hora,t.titulo,t.estado,t.revisao,t.duracao_min,t.prioridade,t.aviso_min,t.prazo
      from public.tarefas t where t.titular_id=u and t.dia_planejado between ini and fim
      order by t.dia_planejado,t.hora nulls last,t.id limit 201
    ), compromissos as (
      select c.id,c.dia,c.hora,c.fim,c.titulo,c.revisao from public.compromissos c
      where c.titular_id=u and c.dia between projetar_organizacao_h2.ini and projetar_organizacao_h2.fim order by c.dia,c.hora nulls last,c.id limit 201
    ), ocorrencias as (
      select s.id,p.dia,s.hora,s.titulo,p.estado,p.revisao,p.origem,s.duracao_min,s.prioridade,s.aviso_min
      from homya_privado.series_tarefas s cross join lateral homya_privado.projetar_serie_h2(s.id,ini,fim) p
      where s.titular_id=u and s.id=any(candidatos) and p.na_janela
      order by p.dia,s.hora nulls last,s.id,p.origem limit 201
    ), combinados as (
      select t.id,t.dia,t.hora,'tarefa'::text as tipo,t.dia as origem,
        jsonb_build_object('titulo',t.titulo,'estado',t.estado,'revisao',t.revisao,
        'duracaoMin',t.duracao_min,'prioridade',t.prioridade,'avisoMin',t.aviso_min,'prazo',to_char(t.prazo,'YYYY-MM-DD'),
        'passosTotal',(select count(*) from homya_privado.passos_tarefas p where p.titular_id=u and p.tarefa_id=t.id and not p.arquivado),
        'passosFeitos',(select count(*) from homya_privado.passos_tarefas p where p.titular_id=u and p.tarefa_id=t.id and not p.arquivado and p.concluido)) as dados
      from tarefas t
      union all
      select c.id,c.dia,c.hora,'compromisso',c.dia,
        jsonb_build_object('titulo',c.titulo,'revisao',c.revisao,'fim',to_char(c.fim::interval,'HH24:MI'))
      from compromissos c
      union all
      select o.id,o.dia,o.hora,'ocorrencia',o.origem,
        jsonb_build_object('titulo',o.titulo,'estado',o.estado,'revisao',o.revisao,'origem',to_char(o.origem,'YYYY-MM-DD'),
          'duracaoMin',o.duracao_min,'prioridade',o.prioridade,'avisoMin',o.aviso_min)
      from ocorrencias o
    ), janela as (
      select * from combinados order by dia,hora nulls last,tipo,id,origem limit 201
    ), numerados as (
      select row_number() over(order by j.dia,j.hora nulls last,j.tipo,j.id,j.origem) as n,j.* from janela j
    )
    select coalesce(jsonb_agg(jsonb_build_object('ref','v'||n.n::text,'tipo',n.tipo,'dia',to_char(n.dia,'YYYY-MM-DD'),
      'hora',to_char(n.hora::interval,'HH24:MI'))||n.dados order by n.n),'[]'::jsonb)
      ,coalesce(jsonb_agg(jsonb_build_object('ref','t'||n.n::text,'alvo',n.id,'revisao',n.dados->'revisao')) filter(where n.tipo='tarefa'),'[]'::jsonb)
      into itens,mapas from numerados n;
    if jsonb_array_length(itens)>200 then resultado:='limite'; itens:='[]'::jsonb; end if;
  end if;
  if mapear and resultado='completo' and jsonb_array_length(mapas)>0 then
    insert into homya_privado.recortes(titular_id,sessao_id,expira_em)
      values(u,homya_privado.sessao_primeira_fatia(),clock_timestamp()+interval '10 minutes') returning id into rec;
    insert into homya_privado.recorte_tarefas(titular_id,recorte_id,ref,tarefa_id,revisao)
      select u,rec,x.ref,x.alvo,x.revisao from jsonb_to_recordset(mapas) x(ref text,alvo uuid,revisao bigint);
  end if;
  return jsonb_build_object('recorte',rec,'resposta',jsonb_build_object('versao',1,'inicio',to_char(ini,'YYYY-MM-DD'),'fim',to_char(fim,'YYYY-MM-DD'),
    'fuso',zona,'estado',resultado,'itens',itens));
end $$;
revoke all on function homya_privado.projetar_organizacao_h2(date,date,text,boolean) from public,anon,authenticated,service_role;
grant execute on function homya_privado.projetar_organizacao_h2(date,date,text,boolean) to homya_h2_executor;

-- Consulta anterior continua estritamente sem efeitos de escrita.
create function homya_privado.consultar_organizacao_h2(ini date,fim date,zona text)
returns jsonb language sql volatile security invoker set search_path='' as $$
 select homya_privado.projetar_organizacao_h2(ini,fim,zona,false)->'resposta';
$$;
revoke all on function homya_privado.consultar_organizacao_h2(date,date,text) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_organizacao_h2(date,date,text) to homya_h2_executor;

-- Projeção e mapa nascem da mesma consulta, nunca de associação por título.
-- Somente tN das tarefas avulsas são mapeadas, inclusive quando vN tem lacunas.
create function homya_privado.consultar_planejamento_h2(ini date,fim date,zona text)
returns jsonb language sql volatile security invoker set search_path='' as $$
 select homya_privado.projetar_organizacao_h2(ini,fim,zona,true);
$$;
revoke all on function homya_privado.consultar_planejamento_h2(date,date,text) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_planejamento_h2(date,date,text) to homya_h2_executor;

-- Retenção operacional de mapas vencidos, sem deletar recibos ou dados pessoais.
-- Execução manual por administrador no banco isolado; sem grant a cliente,
-- executor ou job agendado. Limite por chamada; CASCADE só nos mapas derivados.
create function homya_privado.limpar_recortes_h2(limite int)
returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
  if limite is null or limite not between 1 and 1000 then raise exception 'Limite inválido' using errcode='22023'; end if;
  with vencidos as (
    select c.id from homya_privado.recortes c where c.expira_em<=clock_timestamp()
    order by c.expira_em,c.id limit limite for update skip locked
  )
  delete from homya_privado.recortes c using vencidos v where c.id=v.id;
  get diagnostics n=row_count;
  return n;
end $$;
revoke all on function homya_privado.limpar_recortes_h2(int) from public,anon,authenticated,service_role,homya_h2_executor;
