-- Candidata: recorte confiável de ocorrências, sem RPC pública ou execução.
-- Reutiliza o portão e TTL dos recortes da primeira fatia.
create table homya_privado.recortes_ocorrencias (
  titular_id uuid not null,
  recorte_id uuid not null,
  inicio date not null,
  fim date not null,
  fuso text not null,
  primary key(titular_id,recorte_id),
  foreign key(titular_id,recorte_id) references homya_privado.recortes(titular_id,id) on delete cascade,
  check(inicio>=date '1001-01-01' and fim<=date '9998-12-31' and fim-inicio between 0 and 30)
);
create table homya_privado.recorte_ocorrencias (
  titular_id uuid not null,
  recorte_id uuid not null,
  ref text not null check(ref ~ '^o[1-9][0-9]{0,8}$'),
  serie_id uuid not null,
  origem date not null,
  dia date not null,
  estado text not null check(estado in ('prevista','reagendada','concluida','pulada')),
  revisao bigint not null check(revisao between 0 and 9007199254740991),
  operacao_original uuid,
  primary key(titular_id,recorte_id,ref),
  unique(titular_id,recorte_id,serie_id,origem),
  foreign key(titular_id,recorte_id) references homya_privado.recortes_ocorrencias(titular_id,recorte_id) on delete cascade,
  foreign key(titular_id,serie_id) references homya_privado.series_tarefas(titular_id,id) on delete restrict,
  foreign key(titular_id,operacao_original) references homya_privado.operacoes_ocorrencias(titular_id,operacao_id) on delete restrict,
  check(operacao_original is null or revisao>0)
);
create index recorte_ocorrencias_serie_idx on homya_privado.recorte_ocorrencias(titular_id,serie_id);
create index recorte_ocorrencias_operacao_idx on homya_privado.recorte_ocorrencias(titular_id,operacao_original);
alter table homya_privado.recortes_ocorrencias enable row level security;
alter table homya_privado.recorte_ocorrencias enable row level security;
revoke all on homya_privado.recortes_ocorrencias,homya_privado.recorte_ocorrencias from public,anon,authenticated,service_role;
grant select,insert on homya_privado.recortes_ocorrencias,homya_privado.recorte_ocorrencias to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.recortes_ocorrencias for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recortes_ocorrencias for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.recorte_ocorrencias for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recorte_ocorrencias for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);

create function homya_privado.consultar_ocorrencias_h2(ini date, fim_periodo date, zona text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; rec uuid; item record; n int:=0; r text;
  itens jsonb:='[]'::jsonb; apresentacao jsonb:='[]'::jsonb; estado text:='completo'; candidatos uuid[];
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2(); sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if ini is null or fim_periodo is null or ini<date '1001-01-01' or fim_periodo>date '9998-12-31'
    or fim_periodo-ini not between 0 and 30 or zona is null or char_length(zona)>100
    or zona !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona) then
    raise exception 'Consulta inválida' using errcode='22023';
  end if;
  -- Mesmo filtro para seleção e limite, preservando exceções transferidas.
  select array(select s.id from homya_privado.series_tarefas s
    where s.titular_id=u and (
      (s.primeira<=fim_periodo and (s.ate is null or s.ate>=ini)
        and homya_privado.antes_corte_serie_h2(u,s.id,ini))
      or exists(select 1 from homya_privado.excecoes_tarefas e
        where e.titular_id=u and e.serie_id=s.id and e.dia_exibido between ini and fim_periodo))
    order by s.id limit 201) into candidatos;
  if cardinality(candidatos)>200 then estado:='limite';
  elsif exists(select 1 from homya_privado.series_tarefas s
      where s.titular_id=u and s.id=any(candidatos) and s.fuso<>zona) then
    raise exception 'Conversão de fuso não disponível' using errcode='22023';
  else
    -- Um único SELECT materializa a projeção usada para refs e recibos.
    -- A escrita futura deve revalidar sessão, revisão e vigência sob lock.
    begin
    for item in
      select s.id as serie_id,s.titulo,s.hora,p.origem,p.dia,p.estado,p.revisao,
        case when o.tipo<>'desfazer' and o.estado_novo=case when p.estado='reagendada' then 'prevista' else p.estado end
          and o.dia_novo=p.dia and o.dia_anterior between ini and fim_periodo
          and homya_privado.antes_corte_serie_h2(u,s.id,o.dia_anterior)
          and p.revisao<9007199254740991 then o.operacao_id else null end as original
      from homya_privado.series_tarefas s
      cross join lateral homya_privado.projetar_serie_h2(s.id,ini,fim_periodo) p
      left join homya_privado.operacoes_ocorrencias o on o.titular_id=u and o.serie_id=s.id
        and o.origem=p.origem and o.revisao=p.revisao and o.resultado='confirmado'
      where s.titular_id=u and s.id=any(candidatos) and p.na_janela
      order by p.dia,s.id,p.origem limit 201
    loop
      if n=200 then raise exception 'Limite de ocorrências' using errcode='H2001'; end if;
      if rec is null then
        insert into homya_privado.recortes(titular_id,sessao_id,expira_em)
          values(u,sessao,clock_timestamp()+interval '10 minutes') returning id into rec;
        insert into homya_privado.recortes_ocorrencias(titular_id,recorte_id,inicio,fim,fuso)
          values(u,rec,ini,fim_periodo,zona);
      end if;
      n:=n+1; r:='o'||n::text;
      insert into homya_privado.recorte_ocorrencias(titular_id,recorte_id,ref,serie_id,origem,dia,estado,revisao,operacao_original)
        values(u,rec,r,item.serie_id,item.origem,item.dia,item.estado,item.revisao,item.original);
      itens:=itens||jsonb_build_array(jsonb_build_object('ref',r,'origem',to_char(item.origem,'YYYY-MM-DD'),
        'dia',to_char(item.dia,'YYYY-MM-DD'),'estado',item.estado,'revisao',item.revisao,'desfazivel',item.original is not null));
      apresentacao:=apresentacao||jsonb_build_array(jsonb_build_object('ref',r,'titulo',item.titulo,'hora',to_char(item.hora::interval,'HH24:MI')));
    end loop;
    exception when sqlstate 'H2001' then
      estado:='limite'; rec:=null; itens:='[]'::jsonb;
    end;
  end if;
  -- Subtransação desfaz inserções parciais quando excede o limite.
  if estado='limite' then rec:=null; itens:='[]'::jsonb; apresentacao:='[]'::jsonb; end if;
  return jsonb_build_object('recorte',rec,'apresentacao',apresentacao,'resposta',jsonb_build_object(
    'versao',1,'inicio',to_char(ini,'YYYY-MM-DD'),'fim',to_char(fim_periodo,'YYYY-MM-DD'),
    'fuso',zona,'estado',estado,'itens',itens));
end $$;
revoke all on function homya_privado.consultar_ocorrencias_h2(date,date,text) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_ocorrencias_h2(date,date,text) to homya_h2_executor;
