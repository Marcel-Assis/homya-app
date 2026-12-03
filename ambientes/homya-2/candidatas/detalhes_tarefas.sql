-- Candidata H2, posterior à aprovação de ocorrências; somente ambiente descartável.
-- A revisão da tarefa é compartilhada com o executor já existente.
alter table public.tarefas
  add column duracao_min integer check(duracao_min between 1 and 1440),
  add column prioridade text check(prioridade in ('baixa','normal','alta')),
  add column prazo date check(prazo between date '1001-01-01' and date '9998-12-31'),
  add column aviso_min integer check(aviso_min between 0 and 10080);
grant update(titulo,duracao_min,prioridade,prazo,aviso_min) on public.tarefas to homya_h2_executor;

create table homya_privado.passos_tarefas (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null,
  tarefa_id uuid not null,
  titulo text not null check(char_length(titulo) between 1 and 120 and titulo ~ '[^[:space:]]'),
  posicao bigint not null check(posicao>0),
  concluido boolean not null default false,
  arquivado boolean not null default false,
  unique(titular_id,tarefa_id,id),
  unique(titular_id,tarefa_id,posicao),
  foreign key(titular_id,tarefa_id) references public.tarefas(titular_id,id) on delete restrict
);
create table homya_privado.operacoes_detalhes_tarefas (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  fingerprint bytea not null check(octet_length(fingerprint)=32),
  tipo text not null check(tipo in ('detalhes','adicionar_passo','editar_passo','marcar_passo','arquivar_passo')),
  resultado text not null check(resultado in ('confirmado','conflito','recusado')),
  tarefa_id uuid,
  passo_id uuid,
  revisao bigint,
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  unique(titular_id,tarefa_id,revisao),
  foreign key(titular_id,tarefa_id) references public.tarefas(titular_id,id) on delete restrict,
  foreign key(titular_id,tarefa_id,passo_id) references homya_privado.passos_tarefas(titular_id,tarefa_id,id) on delete restrict,
  check((resultado='confirmado' and tarefa_id is not null and revisao is not null and revisao between 1 and 9007199254740991
      and (tipo='detalhes')=(passo_id is null)) or
    (resultado<>'confirmado' and tarefa_id is null and passo_id is null and revisao is null))
);
alter table homya_privado.passos_tarefas enable row level security;
alter table homya_privado.operacoes_detalhes_tarefas enable row level security;
revoke all on homya_privado.passos_tarefas,homya_privado.operacoes_detalhes_tarefas from public,anon,authenticated,service_role;
grant select on homya_privado.passos_tarefas to homya_h2_executor;
grant insert(titular_id,tarefa_id,titulo,posicao),update(titulo,concluido,arquivado)
  on homya_privado.passos_tarefas to homya_h2_executor;
grant select,insert on homya_privado.operacoes_detalhes_tarefas to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.passos_tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.passos_tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_atualizacao_titular on homya_privado.passos_tarefas for update to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id) with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.operacoes_detalhes_tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.operacoes_detalhes_tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);

-- UUIDs reais somente de composição confiável, não expor à IA nem como RPC.
-- Os campos nulos dos detalhes são explícitos: limpar, não inferir.
create function homya_privado.alterar_detalhes_tarefa_h2(
  op uuid, alvo uuid, esperada bigint, acao text, nome text default null,
  duracao integer default null, nivel text default null, data_prazo date default null,
  aviso integer default null, passo uuid default null, marcado boolean default null
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; anterior homya_privado.operacoes_detalhes_tarefas%rowtype;
  t public.tarefas%rowtype; p homya_privado.passos_tarefas%rowtype; destino_passo uuid;
  resultado text:='recusado'; nova bigint; pos bigint; resposta jsonb;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or alvo is null or esperada is null or esperada not between 0 and 9007199254740990
    or acao is null or acao not in ('detalhes','adicionar_passo','editar_passo','marcar_passo','arquivar_passo')
    or (nome is not null and (char_length(nome) not between 1 and 120 or nome<>btrim(regexp_replace(nome,'[[:space:]]+',' ','g')) or nome !~ '[^[:space:]]'))
    or (duracao is not null and duracao not between 1 and 1440)
    or (nivel is not null and nivel not in ('baixa','normal','alta'))
    or (data_prazo is not null and data_prazo not between date '1001-01-01' and date '9998-12-31')
    or (aviso is not null and aviso not between 0 and 10080)
    or ((acao in ('detalhes','adicionar_passo','editar_passo'))<>(nome is not null))
    or ((acao in ('editar_passo','marcar_passo','arquivar_passo'))<>(passo is not null))
    or ((acao='marcar_passo')<>(marcado is not null))
    or (acao<>'detalhes' and (duracao is not null or nivel is not null or data_prazo is not null or aviso is not null))
    then raise exception 'Comando de detalhes inválido' using errcode='22023'; end if;
  marca:=sha256(convert_to(jsonb_build_array('detalhes-v1',alvo,esperada,acao,nome,duracao,nivel,
    data_prazo-date '2000-01-01',aviso,passo,marcado)::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142705,hashtext(u::text||':'||op::text));
  select * into anterior from homya_privado.operacoes_detalhes_tarefas x where x.titular_id=u and x.operacao_id=op;
  if found then
    if anterior.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',anterior.revisao); end if;
    return resposta;
  end if;
  -- Mesmo row lock do executor de tarefas já existente.
  select * into t from public.tarefas x where x.titular_id=u and x.id=alvo for update;
  if found then
    if t.revisao<>esperada then resultado:='conflito';
    elsif t.estado='aberta' then
      if acao='detalhes' then
        update public.tarefas x set titulo=nome,duracao_min=duracao,prioridade=nivel,prazo=data_prazo,aviso_min=aviso
          where x.titular_id=u and x.id=alvo;
        resultado:='confirmado';
      elsif acao='adicionar_passo' then
        if (select count(*) from homya_privado.passos_tarefas x where x.titular_id=u and x.tarefa_id=alvo and not x.arquivado)<100 then
          select coalesce(max(x.posicao),0)+1 into pos from homya_privado.passos_tarefas x where x.titular_id=u and x.tarefa_id=alvo;
          insert into homya_privado.passos_tarefas(titular_id,tarefa_id,titulo,posicao) values(u,alvo,nome,pos) returning id into destino_passo;
          resultado:='confirmado';
        end if;
      else
        select * into p from homya_privado.passos_tarefas x where x.titular_id=u and x.tarefa_id=alvo and x.id=passo and not x.arquivado;
        if found then
          update homya_privado.passos_tarefas x set
            titulo=case when acao='editar_passo' then nome else x.titulo end,
            concluido=case when acao='marcar_passo' then marcado else x.concluido end,
            arquivado=(acao='arquivar_passo')
            where x.titular_id=u and x.tarefa_id=alvo and x.id=passo;
          destino_passo:=passo; resultado:='confirmado';
        end if;
      end if;
      if resultado='confirmado' then
        update public.tarefas x set revisao=x.revisao+1,atualizado_em=greatest(clock_timestamp(),x.atualizado_em)
          where x.titular_id=u and x.id=alvo returning x.revisao into nova;
      end if;
    end if;
  end if;
  insert into homya_privado.operacoes_detalhes_tarefas(titular_id,operacao_id,fingerprint,tipo,resultado,tarefa_id,passo_id,revisao)
    values(u,op,marca,acao,resultado,case when resultado='confirmado' then alvo else null end,destino_passo,nova);
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end $$;
revoke all on function homya_privado.alterar_detalhes_tarefa_h2(uuid,uuid,bigint,text,text,integer,text,date,integer,uuid,boolean)
  from public,anon,authenticated,service_role;
grant execute on function homya_privado.alterar_detalhes_tarefa_h2(uuid,uuid,bigint,text,text,integer,text,date,integer,uuid,boolean)
  to homya_h2_executor;
