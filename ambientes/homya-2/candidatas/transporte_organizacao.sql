-- Candidata de transporte autenticado, não aplicar remotamente.
-- O papel executor é NOLOGIN/NOBYPASSRLS. A função definer privada não usa
-- postgres nem service_role; as funções internas revalidam sessão e flag.
-- Endpoints não são ferramentas de IA. O cliente confiável é responsável
-- pelo gesto explícito; autenticação não comprova interação humana.
grant create on schema homya_privado to homya_h2_executor;
create function homya_privado.api_consultar_organizacao_h2(ini date,fim date,zona text)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_organizacao_h2(ini,fim,zona);
$$;
revoke all on function homya_privado.api_consultar_organizacao_h2(date,date,text) from public,anon,authenticated,service_role;
alter function homya_privado.api_consultar_organizacao_h2(date,date,text) owner to homya_h2_executor;
grant execute on function homya_privado.api_consultar_organizacao_h2(date,date,text) to authenticated;
create function public.h2_consultar_organizacao(ini date,fim date,zona text)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_consultar_organizacao_h2(ini,fim,zona);
$$;
revoke all on function public.h2_consultar_organizacao(date,date,text) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_organizacao(date,date,text) to authenticated;

create function homya_privado.api_consultar_series_h2(ini date,fim date,zona text)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_series_h2(ini,fim,zona);
$$;
revoke all on function homya_privado.api_consultar_series_h2(date,date,text) from public,anon,authenticated,service_role;
alter function homya_privado.api_consultar_series_h2(date,date,text) owner to homya_h2_executor;
grant execute on function homya_privado.api_consultar_series_h2(date,date,text) to authenticated;
create function public.h2_consultar_series(ini date,fim date,zona text)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_consultar_series_h2(ini,fim,zona);
$$;
revoke all on function public.h2_consultar_series(date,date,text) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_series(date,date,text) to authenticated;

create function homya_privado.api_consultar_ocorrencias_h2(ini date,fim date,zona text)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_ocorrencias_h2(ini,fim,zona);
$$;
revoke all on function homya_privado.api_consultar_ocorrencias_h2(date,date,text) from public,anon,authenticated,service_role;
alter function homya_privado.api_consultar_ocorrencias_h2(date,date,text) owner to homya_h2_executor;
grant execute on function homya_privado.api_consultar_ocorrencias_h2(date,date,text) to authenticated;
create function public.h2_consultar_ocorrencias(ini date,fim date,zona text)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_consultar_ocorrencias_h2(ini,fim,zona);
$$;
revoke all on function public.h2_consultar_ocorrencias(date,date,text) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_ocorrencias(date,date,text) to authenticated;

create function homya_privado.api_aprovar_ocorrencia_h2(op uuid,rec uuid,referencia text,esperada bigint,comando text,dia_destino date)
returns text language sql volatile security definer set search_path='' as $$
  select homya_privado.aprovar_ocorrencia_h2(op,rec,referencia,esperada,comando,dia_destino);
$$;
revoke all on function homya_privado.api_aprovar_ocorrencia_h2(uuid,uuid,text,bigint,text,date) from public,anon,authenticated,service_role;
alter function homya_privado.api_aprovar_ocorrencia_h2(uuid,uuid,text,bigint,text,date) owner to homya_h2_executor;
grant execute on function homya_privado.api_aprovar_ocorrencia_h2(uuid,uuid,text,bigint,text,date) to authenticated;
create function public.h2_aprovar_ocorrencia(op uuid,rec uuid,referencia text,esperada bigint,comando text,dia_destino date)
returns text language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_aprovar_ocorrencia_h2(op,rec,referencia,esperada,comando,dia_destino);
$$;
revoke all on function public.h2_aprovar_ocorrencia(uuid,uuid,text,bigint,text,date) from public,anon,authenticated,service_role;
grant execute on function public.h2_aprovar_ocorrencia(uuid,uuid,text,bigint,text,date) to authenticated;

create function homya_privado.api_executar_ocorrencia_h2(op uuid)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.executar_aprovacao_ocorrencia_h2(op);
$$;
revoke all on function homya_privado.api_executar_ocorrencia_h2(uuid) from public,anon,authenticated,service_role;
alter function homya_privado.api_executar_ocorrencia_h2(uuid) owner to homya_h2_executor;
grant execute on function homya_privado.api_executar_ocorrencia_h2(uuid) to authenticated;
create function public.h2_executar_ocorrencia(op uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_executar_ocorrencia_h2(op);
$$;
revoke all on function public.h2_executar_ocorrencia(uuid) from public,anon,authenticated,service_role;
grant execute on function public.h2_executar_ocorrencia(uuid) to authenticated;

create function homya_privado.api_recibo_ocorrencia_h2(op uuid)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_recibo_aprovacao_ocorrencia_h2(op);
$$;
revoke all on function homya_privado.api_recibo_ocorrencia_h2(uuid) from public,anon,authenticated,service_role;
alter function homya_privado.api_recibo_ocorrencia_h2(uuid) owner to homya_h2_executor;
grant execute on function homya_privado.api_recibo_ocorrencia_h2(uuid) to authenticated;
create function public.h2_recibo_ocorrencia(op uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_recibo_ocorrencia_h2(op);
$$;
revoke all on function public.h2_recibo_ocorrencia(uuid) from public,anon,authenticated,service_role;
grant execute on function public.h2_recibo_ocorrencia(uuid) to authenticated;

create function homya_privado.api_confirmar_serie_h2(op uuid,rec uuid,referencia text,esperada bigint,corte date,nome text,inicio date,limite date,horario time without time zone,zona text,padrao text,passo int,mascara int,mensal int,duracao int,nivel text,aviso int)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.confirmar_serie_h2(op,rec,referencia,esperada,corte,nome,inicio,limite,horario,zona,padrao,passo,mascara,mensal,duracao,nivel,aviso);
$$;
revoke all on function homya_privado.api_confirmar_serie_h2(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int) from public,anon,authenticated,service_role;
alter function homya_privado.api_confirmar_serie_h2(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int) owner to homya_h2_executor;
grant execute on function homya_privado.api_confirmar_serie_h2(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int) to authenticated;
create function public.h2_confirmar_serie(op uuid,rec uuid,referencia text,esperada bigint,corte date,nome text,inicio date,limite date,horario time without time zone,zona text,padrao text,passo int,mascara int,mensal int,duracao int,nivel text,aviso int)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_confirmar_serie_h2(op,rec,referencia,esperada,corte,nome,inicio,limite,horario,zona,padrao,passo,mascara,mensal,duracao,nivel,aviso);
$$;
revoke all on function public.h2_confirmar_serie(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int) from public,anon,authenticated,service_role;
grant execute on function public.h2_confirmar_serie(uuid,uuid,text,bigint,date,text,date,date,time without time zone,text,text,int,int,int,int,text,int) to authenticated;

create function homya_privado.api_recibo_serie_h2(op uuid)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.consultar_recibo_serie_h2(op);
$$;
revoke all on function homya_privado.api_recibo_serie_h2(uuid) from public,anon,authenticated,service_role;
alter function homya_privado.api_recibo_serie_h2(uuid) owner to homya_h2_executor;
grant execute on function homya_privado.api_recibo_serie_h2(uuid) to authenticated;
create function public.h2_recibo_serie(op uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_recibo_serie_h2(op);
$$;
revoke all on function public.h2_recibo_serie(uuid) from public,anon,authenticated,service_role;
grant execute on function public.h2_recibo_serie(uuid) to authenticated;

create function homya_privado.api_consultar_planejamento_h2(ini date,fim date,zona text)
returns jsonb language sql volatile security definer set search_path='' as $$
 select homya_privado.consultar_planejamento_h2(ini,fim,zona);
$$;
revoke all on function homya_privado.api_consultar_planejamento_h2(date,date,text) from public,anon,authenticated,service_role;
alter function homya_privado.api_consultar_planejamento_h2(date,date,text) owner to homya_h2_executor;
grant execute on function homya_privado.api_consultar_planejamento_h2(date,date,text) to authenticated;
create function public.h2_consultar_planejamento(ini date,fim date,zona text)
returns jsonb language sql volatile security invoker set search_path='' as $$
 select homya_privado.api_consultar_planejamento_h2(ini,fim,zona);
$$;
revoke all on function public.h2_consultar_planejamento(date,date,text) from public,anon,authenticated,service_role;
grant execute on function public.h2_consultar_planejamento(date,date,text) to authenticated;
create function homya_privado.api_encerrar_ocorrencia_h2(op uuid)
returns jsonb language sql volatile security definer set search_path='' as $$
  select homya_privado.encerrar_aprovacao_ocorrencia_h2(op);
$$;
revoke all on function homya_privado.api_encerrar_ocorrencia_h2(uuid) from public,anon,authenticated,service_role;
alter function homya_privado.api_encerrar_ocorrencia_h2(uuid) owner to homya_h2_executor;
grant execute on function homya_privado.api_encerrar_ocorrencia_h2(uuid) to authenticated;
create function public.h2_encerrar_ocorrencia(op uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select homya_privado.api_encerrar_ocorrencia_h2(op);
$$;
revoke all on function public.h2_encerrar_ocorrencia(uuid) from public,anon,authenticated,service_role;
grant execute on function public.h2_encerrar_ocorrencia(uuid) to authenticated;
revoke create on schema homya_privado from homya_h2_executor;
