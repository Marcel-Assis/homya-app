-- Candidata H2 exclusiva. Não aplicar remotamente. Sem conteúdo de conversa.
-- Backend confiável usa service_role exclusivamente para as três RPCs
-- fechadas. Clientes não podem reservar, reconciliar ou consultar diretamente.
create table homya_privado.ia_reservas_h2 (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references auth.users(id) on delete restrict,
  consulta uuid not null,
  mes date not null,
  criado_em timestamptz not null default clock_timestamp(),
  reserva_micro bigint not null check(reserva_micro between 1 and 5000000),
  custo_micro bigint check(custo_micro between 0 and 1000000000),
  entrada int check(entrada between 0 and 10000000),
  saida int check(saida between 0 and 20000000),
  resultado text check(resultado in ('ok','invalida','falha')),
  recibo_confirmado boolean,
  unique(titular_id,consulta),
  check((resultado is null)=(custo_micro is null)),
  check((resultado is null)=(entrada is null)),
  check((resultado is null)=(saida is null)),
  check((resultado is null)=(recibo_confirmado is null)),
  check(resultado is distinct from 'ok' or recibo_confirmado is true)
);
alter table homya_privado.ia_reservas_h2 enable row level security;
revoke all on homya_privado.ia_reservas_h2 from public,anon,authenticated,service_role,homya_h2_executor;
create index ia_reservas_mes_h2 on homya_privado.ia_reservas_h2(mes,titular_id);

-- Identidade é obtida pelo backend via Auth, nunca do corpo do usuário.
-- Revalida sessão e app_metadata atuais a cada reserva/leitura.
create function homya_privado.ia_sessao_h2(u uuid,s uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth.users a join auth.sessions b on b.user_id=a.id
    where a.id=u and b.id=s and not coalesce(a.is_anonymous,true)
      and a.raw_app_meta_data->'homya_h2'='true'::jsonb
      and a.raw_app_meta_data->'homya_h2_ia'='true'::jsonb
      and (b.not_after is null or b.not_after>statement_timestamp())
      and (a.banned_until is null or a.banned_until<=statement_timestamp()));
$$;
revoke all on function homya_privado.ia_sessao_h2(uuid,uuid) from public,anon,authenticated,service_role,homya_h2_executor;

create function homya_privado.ia_reservar_h2(u uuid,s uuid,consulta_id uuid,teto_global bigint,teto_pessoa bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare mes_atual date:=(date_trunc('month',statement_timestamp() at time zone 'UTC'))::date;
  global_usado bigint; pessoa_usado bigint; rid uuid; reserva constant bigint:=60000;
begin
  if not homya_privado.ia_sessao_h2(u,s) then raise exception 'Acesso negado' using errcode='42501'; end if;
  if consulta_id is null or teto_global is null or teto_pessoa is null or teto_global not between 0 and 5000000
    or teto_pessoa not between 0 and teto_global then raise exception 'Limite inválido' using errcode='22023'; end if;
  -- Serializa todas as reservas e reconciliações. Mantém reserva indeterminada
  -- integralmente, inclusive se a função morrer após a chamada externa.
  perform pg_advisory_xact_lock(142710,1);
  if exists(select 1 from homya_privado.ia_reservas_h2 r where r.titular_id=u and r.consulta=consulta_id)
    then return jsonb_build_object('estado','duplicada'); end if;
  select coalesce(sum(coalesce(r.custo_micro,r.reserva_micro)),0),
    coalesce(sum(coalesce(r.custo_micro,r.reserva_micro)) filter(where r.titular_id=u),0)
    into global_usado,pessoa_usado from homya_privado.ia_reservas_h2 r where r.mes=mes_atual;
  if global_usado+reserva>teto_global or pessoa_usado+reserva>teto_pessoa
    then return jsonb_build_object('estado','limite'); end if;
  insert into homya_privado.ia_reservas_h2(titular_id,consulta,mes,reserva_micro)
    values(u,consulta_id,mes_atual,reserva) returning id into rid;
  return jsonb_build_object('estado','reservada','reserva',rid);
end $$;

-- Só o backend reconcilia, mesmo se a sessão se encerrar depois do envio.
-- Sem recibo confiável, custo da reserva nunca é liberado.
create function homya_privado.ia_reconciliar_h2(rid uuid,u uuid,tin int,tout int,resultado_ia text,recibo boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
  if rid is null or u is null or tin is null or tout is null or tin not between 0 and 10000000 or tout not between 0 and 20000000
    or resultado_ia is null or resultado_ia not in ('ok','invalida','falha') or recibo is null
    or (recibo and tin=0) or (resultado_ia='ok' and not recibo) then raise exception 'Recibo inválido' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(142710,1);
  update homya_privado.ia_reservas_h2 r set entrada=tin,saida=tout,resultado=resultado_ia,recibo_confirmado=recibo,
    custo_micro=case when recibo then ceil(tin::numeric*1.5+tout::numeric*7.5)::bigint else r.reserva_micro end
    where r.id=rid and r.titular_id=u and r.resultado is null;
  get diagnostics n=row_count; return n=1;
end $$;

create function homya_privado.ia_consumo_h2(u uuid,s uuid,teto_global bigint,teto_pessoa bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare mes_atual date:=(date_trunc('month',statement_timestamp() at time zone 'UTC'))::date; usado bigint; global_usado bigint; pendentes bigint; chamadas bigint;
begin
  if not homya_privado.ia_sessao_h2(u,s) then raise exception 'Acesso negado' using errcode='42501'; end if;
  if teto_global is null or teto_pessoa is null or teto_global not between 0 and 5000000 or teto_pessoa not between 0 and teto_global
    then raise exception 'Limite inválido' using errcode='22023'; end if;
  select coalesce(sum(coalesce(r.custo_micro,r.reserva_micro)) filter(where r.titular_id=u),0),
    coalesce(sum(coalesce(r.custo_micro,r.reserva_micro)),0),
    count(*) filter(where r.titular_id=u and r.recibo_confirmado is not true),count(*) filter(where r.titular_id=u)
    into usado,global_usado,pendentes,chamadas from homya_privado.ia_reservas_h2 r where r.mes=mes_atual;
  return jsonb_build_object('mes',to_char(mes_atual,'YYYY-MM'),'usadoMicro',usado,'tetoMicro',teto_pessoa,
    'saldoMicro',greatest(0,least(teto_pessoa-usado,teto_global-global_usado)),'pendentes',pendentes,'chamadas',chamadas);
end $$;
grant usage on schema homya_privado to service_role;
revoke all on function homya_privado.ia_reservar_h2(uuid,uuid,uuid,bigint,bigint) from public,anon,authenticated,service_role,homya_h2_executor;
grant execute on function homya_privado.ia_reservar_h2(uuid,uuid,uuid,bigint,bigint) to service_role;
create function public.h2_ia_reservar(u uuid,s uuid,consulta_id uuid,teto_global bigint,teto_pessoa bigint) returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.ia_reservar_h2(u,s,consulta_id,teto_global,teto_pessoa);
$$;
revoke all on function public.h2_ia_reservar(uuid,uuid,uuid,bigint,bigint) from public,anon,authenticated,service_role,homya_h2_executor;
grant execute on function public.h2_ia_reservar(uuid,uuid,uuid,bigint,bigint) to service_role;
revoke all on function homya_privado.ia_reconciliar_h2(uuid,uuid,int,int,text,boolean) from public,anon,authenticated,service_role,homya_h2_executor;
grant execute on function homya_privado.ia_reconciliar_h2(uuid,uuid,int,int,text,boolean) to service_role;
create function public.h2_ia_reconciliar(rid uuid,u uuid,tin int,tout int,resultado_ia text,recibo boolean) returns boolean language sql volatile security invoker set search_path='' as $$
  select homya_privado.ia_reconciliar_h2(rid,u,tin,tout,resultado_ia,recibo);
$$;
revoke all on function public.h2_ia_reconciliar(uuid,uuid,int,int,text,boolean) from public,anon,authenticated,service_role,homya_h2_executor;
grant execute on function public.h2_ia_reconciliar(uuid,uuid,int,int,text,boolean) to service_role;
revoke all on function homya_privado.ia_consumo_h2(uuid,uuid,bigint,bigint) from public,anon,authenticated,service_role,homya_h2_executor;
grant execute on function homya_privado.ia_consumo_h2(uuid,uuid,bigint,bigint) to service_role;
create function public.h2_ia_consumo(u uuid,s uuid,teto_global bigint,teto_pessoa bigint) returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.ia_consumo_h2(u,s,teto_global,teto_pessoa);
$$;
revoke all on function public.h2_ia_consumo(uuid,uuid,bigint,bigint) from public,anon,authenticated,service_role,homya_h2_executor;
grant execute on function public.h2_ia_consumo(uuid,uuid,bigint,bigint) to service_role;
