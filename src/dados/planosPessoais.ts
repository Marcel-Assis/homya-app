/* Dados da conta, nunca da casa. Apenas memória; não compartilhar cache,
   não guardar informações de saúde em AsyncStorage. Toda mutação usa faixa privada da fila. */
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { chamarFuncaoPrivada, novoId } from './fila';
import type { Database, Json } from './banco.tipos';
import { diaDoPlano, deslocarDiaPlano, lerPlanoPessoal, periodoDoIndicador, projetarExcecoesPlano, resumirDiaPlano, calendarioPlano, type RevisaoCalendarioPlano, type PlanoPessoalV1 } from './regras/planosPessoais';
import type { PlanoNaLinha } from './regras/linhaDoTempo';
type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type PlanoSalvo = Row<'personal_plans'> & { nome: string };
export type SeriePlano = Row<'personal_plan_series'>;
export type RevisaoPlano = { revision: number; effective_on: string; plano: PlanoPessoalV1 };
export type VinculoPlano = Row<'personal_plan_habit_links'>;
export type ValorVinculado = {series_id:string;dia:string;estado:string;valor:number|null};
export type FonteVinculo = Pick<Row<'goals'>,'id'|'kind'|'title'>;
export type OperacaoVinculo = Omit<Database['public']['Functions']['personal_plan_habit_link']['Args'],'p_goal'|'p_open'> & {p_goal:string|null;p_open:string|null};
export type ExcecaoPlano = Row<'personal_plan_day_overrides'>;
export type LembretesPlano = {version:number;activity_enabled:boolean;checkin_time:string|null};
export type OperacaoExcecao = Omit<Database['public']['Functions']['personal_plan_day_override']['Args'],'p_time'|'p_duration'> & {p_time:string|null;p_duration:number|null};
export type OperacaoPular = Database['public']['Functions']['personal_plan_set_skipped']['Args'];
export type OperacaoLembretes = Omit<Database['public']['Functions']['personal_plan_set_reminders']['Args'],'p_checkin'> & {p_checkin:string|null};
export type DiaSalvo = { revisao: RevisaoPlano | null; dia: string; series: SeriePlano[]; registros: Row<'personal_plan_entries'>[]; atividades: Row<'personal_plan_activity_entries'>[]; vinculados:ValorVinculado[]; vinculos:VinculoPlano[]; excecoes:ExcecaoPlano[] };
export type OperacaoFavoritos = Database['public']['Functions']['personal_plan_set_favorites']['Args'];
export type OperacaoEscala = Omit<Database['public']['Functions']['personal_plan_schedule_link']['Args'],'p_source'> & {p_source:string|null};
export type EscalaVinculada = {source_id:string|null;timezone:string;type_map:Record<string,string>;version:number};
export type OperacaoComparar = Omit<Database['public']['Functions']['personal_plan_compare_record']['Args'],'p_undo_of'> & {p_undo_of:string|null};
export type OperacaoPlano = Database['public']['Functions']['personal_plan_mutate']['Args'];
const mensagem = () => new Error('Não foi possível carregar os planos. Confira a conexão.');
async function verificarConta(owner: string) {
  const s = await supabase.auth.getSession();
  if (s.data.session?.user.id !== owner) throw mensagem();
}
function modelo(doc: Json) {
  return lerPlanoPessoal(JSON.stringify(doc)).plan;
}
export async function listarPlanosPessoais(owner: string): Promise<PlanoSalvo[]> {
  await verificarConta(owner);
  const r = await supabase.from('personal_plans').select('*,personal_plan_revisions!personal_plans_revision_fk(nome:document->plan->>name)').eq('owner_id',owner).order('updated_at',{ascending:false}).limit(200);
  if (r.error) throw mensagem();
  await verificarConta(owner);
  return (r.data ?? []).map(x => {
    const { personal_plan_revisions: rel, ...row } = x;
    const ligado = Array.isArray(rel) ? rel[0] : rel;
    const nome = ligado && typeof ligado === 'object' && 'nome' in ligado && typeof ligado.nome === 'string' ? ligado.nome : 'Plano pessoal';
    return { ...row, nome };
  });
}
export async function lerUltimaRevisao(owner: string, plano: PlanoSalvo): Promise<RevisaoPlano> {
  await verificarConta(owner);
  const r = await supabase.from('personal_plan_revisions').select('revision,effective_on,document').eq('owner_id',owner).eq('plan_id',plano.id).eq('revision',plano.current_revision).single();
  if (r.error || !r.data) throw mensagem();
  await verificarConta(owner);
  return { revision:r.data.revision, effective_on:r.data.effective_on, plano:modelo(r.data.document) };
}
export async function lerDiaPlano(owner: string, plano: PlanoSalvo, ultima: RevisaoPlano, dia = diaDoPlano(ultima.plano.timezone)): Promise<DiaSalvo> {
  await verificarConta(owner);
  const r = await supabase.from('personal_plan_revisions').select('revision,effective_on,document').eq('owner_id',owner).eq('plan_id',plano.id).lte('effective_on',dia).order('effective_on',{ascending:false}).order('revision',{ascending:false}).limit(1).maybeSingle();
  if (r.error) throw mensagem();
  if (!r.data) { await verificarConta(owner); return { revisao:null,dia,series:[],registros:[],atividades:[],vinculados:[],vinculos:[],excecoes:[] }; }
  const revisao = {revision:r.data.revision,effective_on:r.data.effective_on,plano:modelo(r.data.document)};
  /* Prévia futura: só a revisão efetiva, sem ler ou apresentar observações como registros futuros. */
  if(dia>diaDoPlano(revisao.plano.timezone)){await verificarConta(owner);return {revisao,dia,series:[],registros:[],atividades:[],vinculados:[],vinculos:[],excecoes:[]};}
  const [s,e,a,vinculos,x] = await Promise.all([
    supabase.from('personal_plan_series').select('*').eq('owner_id',owner).eq('plan_id',plano.id).lte('introduced_revision',revisao.revision).or('retired_revision.is.null,retired_revision.gt.'+revisao.revision).limit(128),
    supabase.from('personal_plan_entries').select('*').eq('owner_id',owner).eq('plan_id',plano.id).in('period_start',[dia,periodoDoIndicador(dia,'weekly')]).limit(256),
    supabase.from('personal_plan_activity_entries').select('*').eq('owner_id',owner).eq('plan_id',plano.id).eq('on_day',dia).limit(256),
    lerVinculosPlano(owner,plano.id,dia),
    supabase.from('personal_plan_day_overrides').select('*').eq('owner_id',owner).eq('plan_id',plano.id).eq('on_day',dia).limit(256)
  ]);
  if(s.error||e.error||a.error||x.error) throw mensagem();
  await verificarConta(owner);
  const ids=[...new Set(vinculos.filter(v=>v.starts_on<=dia&&(v.ends_before===null||dia<v.ends_before)&&s.data?.some(x=>x.id===v.series_id)).map(v=>v.series_id))];
  const vinculados=await lerValoresVinculados(owner,plano.id,ids,dia,dia);
  if(vinculados.length!==ids.length){throw mensagem();}
  return {revisao,dia,series:s.data??[],registros:e.data??[],atividades:a.data??[],vinculados,vinculos,excecoes:x.data??[]};
}
export async function lerSeriesPlano(owner:string, plano:string): Promise<SeriePlano[]> {
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_series').select('*').eq('owner_id',owner).eq('plan_id',plano).order('introduced_revision',{ascending:false}).limit(1000);
  if (r.error) { throw mensagem(); }
  await verificarConta(owner);
  return r.data??[];
}
export async function historicoPlano(owner:string, plano:string, serie:string, dia:string, dias:number) {
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_entries').select('period_start,value').eq('owner_id',owner).eq('plan_id',plano).eq('series_id',serie).gte('period_start',deslocarDiaPlano(dia,1-dias)).lte('period_start',dia).order('period_start').limit(100);
  if (r.error) { throw mensagem(); }
  await verificarConta(owner);
  const vinculados=await lerValoresVinculados(owner,plano,[serie],deslocarDiaPlano(dia,1-dias),dia);
  const porDia=new Map((r.data??[]).map(x=>[x.period_start,x]));
  for(const v of vinculados){porDia.delete(v.dia);if(v.estado==='registrado'&&v.valor!==null){porDia.set(v.dia,{period_start:v.dia,value:v.valor});}}
  return [...porDia.values()].sort((a,b)=>a.period_start.localeCompare(b.period_start));
}
export function operacaoPlano(owner:string, plano:string, acao:string, revisao:number, payload:Json): OperacaoPlano {
  return {p_owner:owner,p_plan:plano,p_request:novoId(),p_action:acao,p_expected:revisao,p_payload:payload};
}
/* Sinal efêmero: só conta e invalidação, nunca conteúdo ou cache privado. */
const ouvintesPlanos=new Set<(owner:string)=>void>();
export function useRevisaoPlanos(owner:string|undefined) {
  const [versao,setVersao]=useState(0);
  useEffect(()=>{if(!owner){return;}const ouvir=(conta:string)=>{if(conta===owner){setVersao(v=>v+1);}};ouvintesPlanos.add(ouvir);return()=>{ouvintesPlanos.delete(ouvir);};},[owner]);
  return versao;
}
export async function enviarOperacaoPlano(op:OperacaoPlano|OperacaoFavoritos|OperacaoVinculo|OperacaoExcecao|OperacaoLembretes|OperacaoPular|OperacaoComparar|OperacaoEscala) {
  const r=await chamarFuncaoPrivada(op);
  if(r.estado==='ok'){ouvintesPlanos.forEach(fn=>fn(op.p_owner));}
  return r;
}

/* Exportação separada do modelo importável. Paginação determinística, sem
   armazenamento local automático. Falha explícita em vez de exportar parcial. */
export async function exportarPlanosPessoais(owner:string, plano?:string) {
  await verificarConta(owner);
  const tamanho=200, limite=100000;
  async function todas<T>(pagina:(inicio:number,fim:number)=>PromiseLike<{data:T[]|null;error:unknown}>) {
    const xs:T[]=[];
    for(let inicio=0;inicio<limite;inicio+=tamanho) {
      await verificarConta(owner);
      const r=await pagina(inicio,inicio+tamanho-1);
      if(r.error||!r.data)throw mensagem();
      xs.push(...r.data);
      if(r.data.length<tamanho)return xs;
    }
    throw new Error('Exportação muito grande. Exporte um plano por vez.');
  }
  const planos=await todas((a,b)=>{let q=supabase.from('personal_plans').select('*').eq('owner_id',owner);if(plano){q=q.eq('id',plano);}return q.order('id').range(a,b);});
  if(plano&&!planos.length)throw mensagem();
  const revisoes=await todas((a,b)=>{let q=supabase.from('personal_plan_revisions').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('plan_id').order('revision').range(a,b);});
  const series=await todas((a,b)=>{let q=supabase.from('personal_plan_series').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('id').range(a,b);});
  const registros=await todas((a,b)=>{let q=supabase.from('personal_plan_entries').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('series_id').order('period_start').range(a,b);});
  const atividades=await todas((a,b)=>{let q=supabase.from('personal_plan_activity_entries').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('plan_id').order('activity_id').order('on_day').range(a,b);});
  await verificarConta(owner);
  const preferencias=await todas((a,b)=>{let q=supabase.from('personal_plan_preferences').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('plan_id').range(a,b);});
  await verificarConta(owner);
  const vinculos=await todas((a,b)=>{let q=supabase.from('personal_plan_habit_links').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('id').range(a,b);});
  await verificarConta(owner);
  const excecoes=await todas((a,b)=>{let q=supabase.from('personal_plan_day_overrides').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('plan_id').order('activity_id').order('on_day').range(a,b);});
  const lembretes=await todas((a,b)=>{let q=supabase.from('personal_plan_reminder_settings').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('plan_id').range(a,b);});
  await verificarConta(owner);
  const escalas=await todas((a,b)=>{let q=supabase.from('personal_plan_schedule_links').select('*').eq('owner_id',owner);if(plano){q=q.eq('plan_id',plano);}return q.order('plan_id').range(a,b);});
  await verificarConta(owner);
  return {format:'homya.personal-plan-history',version:1,exportedAt:new Date().toISOString(),planos,revisoes,series,registros,atividades,preferencias,vinculos,excecoes,lembretes,escalas,notaVinculos:'Valores vinculados permanecem nos hábitos originais; não são copiados neste arquivo.'};
}
export async function contarPlanosAtivos(owner:string):Promise<number> {
  await verificarConta(owner);
  const r=await supabase.from('personal_plans').select('id',{count:'exact',head:true}).eq('owner_id',owner).eq('status','active');
  if(r.error||r.count===null)throw mensagem();
  await verificarConta(owner);
  return r.count;
}

/* Só solicitado quando a pessoa liga a exibição na linha do tempo. Uma
   revisão por plano, sem copiar hábitos, nem enviar conteúdo ao widget.
   Fuso diferente do aparelho fica no próprio plano (sem converter horas
   silenciosamente). As atividades condicionadas e vínculos ficam no plano. */
export type PainelPlanosHoje = {linhas:PlanoNaLinha[];ativos:number;unicoId:string|null;unicoNome:string|null;tipoDia:string|null;resumo:ReturnType<typeof resumirDiaPlano>};
export async function lerPainelPlanos(owner:string,dia:string,fuso:string):Promise<PainelPlanosHoje> {
  const planos=(await listarPlanosPessoais(owner)).filter(p=>p.status==='active');
  const linhas:PlanoNaLinha[]=[];
  const resumos:NonNullable<ReturnType<typeof resumirDiaPlano>>[]=[];
  const tipos:string[]=[];
  for(let i=0;i<planos.length;i+=4) {
    const lote=await Promise.all(planos.slice(i,i+4).map(async p=>{
      const u=await lerUltimaRevisao(owner,p);
      const d=await lerDiaPlano(owner,p,u,dia);
      if(!d.revisao||d.revisao.plano.timezone!==fuso){return null;}
      const revisao=d.revisao;
      const prev=projetarExcecoesPlano(revisao.plano,dia,revisao.revision,d.excecoes);
      if(prev.estado!=='previa'){return null;}
      const feitas=d.atividades.map(e=>e.activity_id);
      return {tipo:prev.tipo.name,resumo:resumirDiaPlano(revisao.plano,dia,feitas,d.series,observacoesDiaPlano(d),d.excecoes.filter(x=>x.skipped&&x.revision===revisao.revision&&x.on_day===dia).map(x=>x.activity_id)),linhas:prev.atividades.flatMap(a=>{if(a.recordMode==='link'||d.excecoes.some(x=>x.activity_id===a.id&&x.revision===revisao.revision&&x.skipped)){return [];}const metrica=revisao.plano.metrics.find(m=>m.id===a.metricId&&(revisao.plano.checkInFrequency!=='off'||m.kind!=='rating'));const serie=d.series.find(s=>s.metric_id===metrica?.id);const vinculo=d.vinculados.find(v=>v.series_id===serie?.id);const registro=serie?d.registros.find(e=>e.series_id===serie.id&&e.period_start===periodoDoIndicador(dia,serie.frequency)):undefined;const valor=vinculo?(vinculo.estado==='registrado'?vinculo.valor:null):registro?.value??null;return [{id:p.id+':'+a.id,planId:p.id,titulo:a.name,hora:a.time??'',feito:feitas.includes(a.id),opcional:a.optional,activityId:a.id,revision:revisao.revision,exceptionVersion:d.excecoes.find(x=>x.activity_id===a.id)?.version??0,day:dia,marcavel:a.recordMode==='done',modo:a.recordMode,metricId:a.recordMode!=='done'?metrica?.id:undefined,valorRegistro:serie&&valor!==null?String(valor)+' '+serie.unit:undefined}];})};
    }));
    for(const x of lote){if(x){linhas.push(...x.linhas);tipos.push(x.tipo);if(x.resumo){resumos.push(x.resumo);}}}
  }
  await verificarConta(owner);
  const unico=planos.length===1?planos[0]:null;
  const resumo=resumos.length===1&&unico?resumos[0]:resumos.length?{numeroDia:0,duracao:null,fase:null,atividades:resumos.reduce((n,r)=>n+r.atividades,0),feitas:resumos.reduce((n,r)=>n+r.feitas,0),indicadores:resumos.reduce((n,r)=>n+r.indicadores,0),registrados:resumos.reduce((n,r)=>n+r.registrados,0)}:null;
  linhas.sort((a,b)=>a.hora.localeCompare(b.hora)||a.id.localeCompare(b.id)); return {linhas,ativos:planos.length,unicoId:unico?.id??null,unicoNome:unico?.nome??null,tipoDia:unico&&tipos.length===1?tipos[0]:null,resumo};
}
export async function lerLinhaPlanos(owner:string,dia:string,fuso:string):Promise<PlanoNaLinha[]> {
  return (await lerPainelPlanos(owner,dia,fuso)).linhas;
}

/* Primeira observação disponível da mesma série; não é baseline clínico
   retrospectivo e não atravessa revisões que mudaram a escala. */
export async function primeiroRegistroPlano(owner:string,plano:string,serie:string) {
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_entries').select('period_start,value').eq('owner_id',owner).eq('plan_id',plano).eq('series_id',serie).order('period_start').limit(1).maybeSingle();
  if(r.error){throw mensagem();}
  await verificarConta(owner);
  return r.data;
}

/* Calendário privado: uma revisão anterior ao intervalo, as revisões do mês e
   registros confirmados. Paginação determinística e falha explícita, sem cache. */
export async function lerCalendarioPlano(owner:string, plano:string, inicio:string, fim:string, hoje:string) {
  await verificarConta(owner);
  calendarioPlano([],inicio,fim,hoje,[]);
  const anterior=await supabase.from('personal_plan_revisions').select('revision,effective_on,document').eq('owner_id',owner).eq('plan_id',plano).lt('effective_on',inicio).order('effective_on',{ascending:false}).order('revision',{ascending:false}).limit(1).maybeSingle();
  if(anterior.error){throw mensagem();}
  const revisoes:RevisaoCalendarioPlano[]=[];
  const atividades:{on_day:string;activity_id:string}[]=[];
  if(anterior.data){revisoes.push({revision:anterior.data.revision,effective_on:anterior.data.effective_on,plano:modelo(anterior.data.document)});}
  for(let offset=0;;offset+=50){
    await verificarConta(owner);
    const r=await supabase.from('personal_plan_revisions').select('revision,effective_on,document').eq('owner_id',owner).eq('plan_id',plano).gte('effective_on',inicio).lte('effective_on',fim).order('effective_on').order('revision').range(offset,offset+49);
    if(r.error||!r.data||offset>=3700){throw mensagem();}
    revisoes.push(...r.data.map(x=>({revision:x.revision,effective_on:x.effective_on,plano:modelo(x.document)})));
    if(r.data.length<50){break;}
  }
  for(let offset=0;;offset+=500){
    await verificarConta(owner);
    const r=await supabase.from('personal_plan_activity_entries').select('on_day,activity_id').eq('owner_id',owner).eq('plan_id',plano).gte('on_day',inicio).lte('on_day',fim).lte('on_day',hoje).order('on_day').order('activity_id').range(offset,offset+499);
    if(r.error||!r.data||offset>=10000){throw mensagem();}
    atividades.push(...r.data);
    if(r.data.length<500){break;}
  }
  await verificarConta(owner);
  return calendarioPlano(revisoes,inicio,fim,hoje,atividades);
}

/* Preferências privadas, separadas da revisão do plano. Sem armazenamento local. */
export async function lerFavoritosPlano(owner:string,plano:string) {
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_preferences').select('version,favorite_series').eq('owner_id',owner).eq('plan_id',plano).maybeSingle();
  if(r.error){throw mensagem();}
  await verificarConta(owner);
  return {version:r.data?.version??0,ids:r.data?.favorite_series??[]};
}
export function operacaoFavoritos(owner:string,plano:string,version:number,ids:string[]):OperacaoFavoritos {
  return {p_owner:owner,p_plan:plano,p_request:novoId(),p_expected:version,p_favorites:ids};
}

/* Vínculos: apenas leitura da fonte por RLS, sem copiar valores para o plano. */
export function observacoesDiaPlano(d:DiaSalvo) {
  const ids=new Set(d.vinculados.map(v=>v.series_id));
  return [...d.registros.filter(e=>!ids.has(e.series_id)),...d.vinculados.flatMap(v=>v.estado==='registrado'&&v.valor!==null?[{series_id:v.series_id,period_start:v.dia}]:[])];
}
export async function lerVinculosPlano(owner:string,plano:string,dia?:string):Promise<VinculoPlano[]> {
  await verificarConta(owner);
  let q=supabase.from('personal_plan_habit_links').select('*').eq('owner_id',owner).eq('plan_id',plano);
  if(dia){q=q.or('ends_before.is.null,and(starts_on.lte.'+dia+',ends_before.gt.'+dia+')');}
  const r=await q.order('id').limit(1000);
  if(r.error||!r.data||r.data.length>=1000){throw mensagem();}
  await verificarConta(owner);
  return r.data;
}
export async function lerValoresVinculados(owner:string,plano:string,ids:string[],inicio:string,fim:string):Promise<ValorVinculado[]> {
  if(!ids.length){return [];}
  await verificarConta(owner);
  const r=await supabase.rpc('personal_plan_habit_values',{p_plan:plano,p_series:ids,p_inicio:inicio,p_fim:fim});
  if(r.error||!r.data){throw mensagem();}
  await verificarConta(owner);
  return r.data;
}
export async function lerFontesVinculo(owner:string):Promise<FonteVinculo[]> {
  await verificarConta(owner);
  const r=await supabase.from('goals').select('id,kind,title').eq('created_by',owner).eq('private',true).eq('status','active').in('kind',['water','sleep','run','study','calm','gym']).order('title').limit(100);
  if(r.error||!r.data){throw mensagem();}
  await verificarConta(owner);
  return r.data;
}
export function operacaoVinculo(owner:string,plano:string,serie:string,goal:string|null,revision:number,aberto:string|null,timezone:string):OperacaoVinculo {
  return {p_owner:owner,p_plan:plano,p_series:serie,p_goal:goal,p_expected:revision,p_open:aberto,p_timezone:timezone,p_request:novoId()};
}

export function operacaoExcecao(owner:string,plano:string,revision:number,dia:string,atividade:string,version:number,active:boolean,time:string|null,duration:number|null):OperacaoExcecao {
  return {p_owner:owner,p_request:novoId(),p_plan:plano,p_revision:revision,p_day:dia,p_activity:atividade,p_version:version,p_active:active,p_time:time,p_duration:duration};
}
export async function lerLembretesPlano(owner:string,plano:string):Promise<LembretesPlano> {
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_reminder_settings').select('version,activity_enabled,checkin_time').eq('owner_id',owner).eq('plan_id',plano).maybeSingle();
  if(r.error){throw mensagem();}
  await verificarConta(owner);
  return r.data??{version:0,activity_enabled:false,checkin_time:null};
}
export function operacaoLembretes(owner:string,plano:string,version:number,activities:boolean,checkin:string|null):OperacaoLembretes {
  return {p_owner:owner,p_request:novoId(),p_plan:plano,p_version:version,p_activities:activities,p_checkin:checkin};
}

export function operacaoPular(owner:string,plano:string,revision:number,dia:string,atividade:string,version:number,skipped:boolean):OperacaoPular {
  return {p_owner:owner,p_request:novoId(),p_plan:plano,p_revision:revision,p_day:dia,p_activity:atividade,p_version:version,p_skipped:skipped};
}

export function operacaoComparar(owner:string,plano:string,revisao:number,acao:'activity'|'record'|'clear-record',payload:Json,antes:boolean|number|null):OperacaoComparar {
  return {p_owner:owner,p_plan:plano,p_revision:revisao,p_request:novoId(),p_action:acao,p_payload:payload,p_before:antes,p_undo_of:null};
}
/* Só chamar após confirmação do servidor; a inversa conserva identidade e revisão. */
export function inversaComparar(op:OperacaoComparar):OperacaoComparar|null {
  if(op.p_undo_of||!op.p_payload||typeof op.p_payload!=='object'||Array.isArray(op.p_payload)){return null;}
  const p=op.p_payload;
  if(op.p_action==='activity'&&typeof op.p_before==='boolean'&&typeof p.done==='boolean'&&p.done!==op.p_before){
    return {...op,p_request:novoId(),p_undo_of:op.p_request,p_before:p.done,p_payload:{...p,done:op.p_before}};
  }
  if((op.p_action==='record'||op.p_action==='clear-record')&&(op.p_before===null||typeof op.p_before==='number')){
    const atual=op.p_action==='record'?p.value:null;
    if((atual!==null&&typeof atual!=='number')||atual===op.p_before){return null;}
    const payload:Json=op.p_before===null?{series:p.series,day:p.day}:{series:p.series,day:p.day,value:op.p_before};
    return {...op,p_request:novoId(),p_undo_of:op.p_request,p_before:atual,p_action:op.p_before===null?'clear-record':'record',p_payload:payload};
  }
  return null;
}

export async function lerEscalaVinculada(owner:string,plano:string):Promise<EscalaVinculada|null>{
  await verificarConta(owner);
  const r=await supabase.from('personal_plan_schedule_links').select('source_id,timezone,type_map,version').eq('owner_id',owner).eq('plan_id',plano).maybeSingle();
  if(r.error){throw mensagem();}
  await verificarConta(owner);
  if(!r.data){return null;}
  const m=r.data.type_map;
  if(!m||typeof m!=='object'||Array.isArray(m)||Object.values(m).some(x=>typeof x!=='string')){throw mensagem();}
  return {...r.data,type_map:m as Record<string,string>};
}
export function operacaoEscala(owner:string,plano:string,revisao:number,version:number,mode:'link'|'sync'|'unlink',source:string|null=null,mapping:Record<string,string>={}):OperacaoEscala{
  return {p_owner:owner,p_plan:plano,p_request:novoId(),p_revision:revisao,p_version:version,p_mode:mode,p_source:source,p_mapping:mapping};
}
