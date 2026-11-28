/* Contrato de intercâmbio v1, independente de tela, fila, conta e banco.
   Apenas valida modelos; não grava, não executa instruções e não consulta referências. */
type Obj = Record<string, unknown>;
export class ErroPlano extends Error {
  constructor(readonly caminho: string, motivo: string) {
    super(caminho + ': ' + motivo);
    this.name = 'ErroPlano';
  }
}
function falha(p: string, m: string): never { throw new ErroPlano(p, m); }
function objeto(v: unknown, p: string, campos: string): Obj {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return falha(p, 'esperado objeto');
  const o = v as Obj, permitidos = campos.split(' ');
  // Não reproduzir nomes/valores fornecidos pelo arquivo nas mensagens de erro.
  if (Object.keys(o).some(k => !permitidos.includes(k))) falha(p, 'campo desconhecido');
  for (const k of permitidos) if (!Object.prototype.hasOwnProperty.call(o, k)) falha(p + '.' + k, 'campo obrigatório');
  return o;
}
function texto(v: unknown, p: string, max = 160, vazio = false): string {
  if (typeof v !== 'string' || v.length > max || (!vazio && !v.trim())) return falha(p, 'texto inválido');
  return v;
}
function id(v: unknown, p: string): string {
  const s = texto(v, p, 80);
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(s) ? s : falha(p, 'identificador inválido');
}
function escolha<T extends string>(v: unknown, p: string, opcoes: readonly T[]): T {
  if (typeof v !== 'string' || !opcoes.includes(v as T)) return falha(p, 'opção inválida');
  return v as T;
}
function bool(v: unknown, p: string): boolean {
  return typeof v === 'boolean' ? v : falha(p, 'esperado booleano');
}
function numero(v: unknown, p: string): number {
  return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e15 ? v : falha(p, 'número inválido');
}
function inteiro(v: unknown, p: string, max: number): number {
  const n = numero(v, p);
  return Number.isInteger(n) && n >= 1 && n <= max ? n : falha(p, 'inteiro fora do limite');
}
function nulo<T>(v: unknown, p: string, f: (v: unknown, p: string) => T): T | null {
  return v === null ? null : f(v, p);
}
function lista<T>(v: unknown, p: string, max: number, f: (v: unknown, p: string) => T): T[] {
  if (!Array.isArray(v) || v.length > max) return falha(p, 'lista inválida ou extensa demais');
  return v.map((x, i) => f(x, p + '[' + i + ']'));
}
function unicos(ids: string[], p: string): Set<string> {
  const s = new Set(ids);
  if (s.size !== ids.length) falha(p, 'identificadores repetidos');
  return s;
}
function data(v: unknown, p: string): string {
  const s = texto(v, p, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith('0000')) return falha(p, 'data inválida');
  const d = new Date(s + 'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : falha(p, 'data inválida');
}
function hora(v: unknown, p: string): string {
  const s = texto(v, p, 5);
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : falha(p, 'horário inválido');
}
function fuso(v: unknown, p: string): string {
  const s = texto(v, p, 80);
  if (!/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(s)) return falha(p, 'fuso inválido');
  try { new Intl.DateTimeFormat('pt-BR', { timeZone: s }); } catch { return falha(p, 'fuso inválido'); }
  return s;
}
function referencia(v: unknown, p: string) {
  const o = objeto(v, p, 'title url'), url = texto(o.url, p + '.url', 2048);
  if (!/^https:\/\//i.test(url) || /[\s\\\u0000-\u001f\u007f]/.test(url)) falha(p + '.url', 'referência HTTPS inválida');
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) falha(p + '.url', 'referência HTTPS inválida');
  } catch { falha(p + '.url', 'referência HTTPS inválida'); }
  return { title: texto(o.title, p + '.title'), url };
}
function tipo(v: unknown, p: string) {
  const o = objeto(v, p, 'id name');
  return { id: id(o.id, p + '.id'), name: texto(o.name, p + '.name') };
}
function fase(v: unknown, p: string) {
  const o = objeto(v, p, 'id name fromDay toDay');
  const fromDay = inteiro(o.fromDay, p + '.fromDay', 3650), toDay = inteiro(o.toDay, p + '.toDay', 3650);
  if (toDay < fromDay) falha(p, 'intervalo invertido');
  return { id: id(o.id, p + '.id'), name: texto(o.name, p + '.name'), fromDay, toDay };
}
function metrica(v: unknown, p: string) {
  const o = objeto(v, p, 'id name kind unit min max direction frequency lowLabel highLabel target');
  const kind = escolha(o.kind, p + '.kind', ['rating', 'quantity', 'duration', 'count'] as const);
  const min = numero(o.min, p + '.min'), max = nulo(o.max, p + '.max', numero);
  const target = nulo(o.target, p + '.target', numero);
  if (max !== null && max < min) falha(p, 'intervalo invertido');
  if ((kind === 'count' || kind === 'duration') && min < 0) falha(p + '.min', 'mínimo não pode ser negativo');
  if (kind === 'count' && (!Number.isInteger(min) || (max !== null && !Number.isInteger(max)) || (target !== null && !Number.isInteger(target)))) falha(p, 'contagem requer inteiros');
  if (kind === 'rating' && (max === null || max <= min)) falha(p, 'escala requer limites distintos');
  if (target !== null && (target < min || (max !== null && target > max))) falha(p + '.target', 'alvo fora da escala');
  return {
    id: id(o.id, p + '.id'), name: texto(o.name, p + '.name'), kind,
    unit: texto(o.unit, p + '.unit', 40), min, max, target,
    direction: escolha(o.direction, p + '.direction', ['higher', 'lower', 'neutral'] as const),
    frequency: escolha(o.frequency, p + '.frequency', ['daily', 'weekly'] as const),
    lowLabel: texto(o.lowLabel, p + '.lowLabel', 160, kind !== 'rating'),
    highLabel: texto(o.highLabel, p + '.highLabel', 160, kind !== 'rating'),
  };
}
function atividade(v: unknown, p: string) {
  const o = objeto(v, p, 'id name dayTypeIds time durationMinutes fromDay toDay instructions recordMode metricId target unit optional requiresClearance reminder references');
  const dayTypeIds = lista(o.dayTypeIds, p + '.dayTypeIds', 32, id);
  unicos(dayTypeIds, p + '.dayTypeIds');
  const fromDay = inteiro(o.fromDay, p + '.fromDay', 3650);
  const toDay = nulo(o.toDay, p + '.toDay', (x, k) => inteiro(x, k, 3650));
  if (toDay !== null && toDay < fromDay) falha(p, 'intervalo invertido');
  return {
    id: id(o.id, p + '.id'), name: texto(o.name, p + '.name'), dayTypeIds,
    time: nulo(o.time, p + '.time', hora),
    durationMinutes: nulo(o.durationMinutes, p + '.durationMinutes', (x, k) => inteiro(x, k, 1440)),
    fromDay, toDay, instructions: texto(o.instructions, p + '.instructions', 4000, true),
    recordMode: escolha(o.recordMode, p + '.recordMode', ['none', 'done', 'quantity', 'minutes', 'link'] as const),
    metricId: nulo(o.metricId, p + '.metricId', id),
    target: nulo(o.target, p + '.target', numero),
    unit: nulo(o.unit, p + '.unit', (x, k) => texto(x, k, 40)),
    optional: bool(o.optional, p + '.optional'),
    requiresClearance: bool(o.requiresClearance, p + '.requiresClearance'),
    reminder: bool(o.reminder, p + '.reminder'),
    references: lista(o.references, p + '.references', 16, referencia),
  };
}
function plano(v: unknown, p: string) {
  const o = objeto(v, p, 'id name description durationDays startDate timezone recoveryMode dayTypes cycle cycleAnchorDate phases activities metrics checkInFrequency');
  const durationDays = nulo(o.durationDays, p + '.durationDays', (x, k) => inteiro(x, k, 3650));
  const dayTypes = lista(o.dayTypes, p + '.dayTypes', 32, tipo);
  const cycle = lista(o.cycle, p + '.cycle', 366, id);
  const phases = lista(o.phases, p + '.phases', 64, fase);
  const activities = lista(o.activities, p + '.activities', 256, atividade);
  const metrics = lista(o.metrics, p + '.metrics', 128, metrica);
  const tipos = unicos(dayTypes.map(x => x.id), p + '.dayTypes');
  unicos(phases.map(x => x.id), p + '.phases');
  unicos(activities.map(x => x.id), p + '.activities');
  const indicadores = unicos(metrics.map(x => x.id), p + '.metrics');
  if (!cycle.length || !dayTypes.length || cycle.some(x => !tipos.has(x))) falha(p + '.cycle', 'ciclo sem tipo válido');
  if (durationDays !== null && phases.some(x => x.toDay > durationDays)) falha(p + '.phases', 'fase fora da duração');
  activities.forEach((a, i) => {
    const k = p + '.activities[' + i + ']';
    if (a.dayTypeIds.some(x => !tipos.has(x))) falha(k + '.dayTypeIds', 'tipo de dia inexistente');
    if (a.metricId !== null && !indicadores.has(a.metricId)) falha(k + '.metricId', 'indicador inexistente');
    if (durationDays !== null && (a.fromDay > durationDays || (a.toDay !== null && a.toDay > durationDays))) falha(k, 'atividade fora da duração');
  });
  return {
    id: id(o.id, p + '.id'), name: texto(o.name, p + '.name'),
    description: texto(o.description, p + '.description', 4000, true),
    durationDays, startDate: nulo(o.startDate, p + '.startDate', data),
    timezone: fuso(o.timezone, p + '.timezone'), recoveryMode: bool(o.recoveryMode, p + '.recoveryMode'),
    dayTypes, cycle, cycleAnchorDate: nulo(o.cycleAnchorDate, p + '.cycleAnchorDate', data),
    phases, activities, metrics,
    checkInFrequency: escolha(o.checkInFrequency, p + '.checkInFrequency', ['daily', 'weekly', 'off'] as const),
  };
}
export type PlanoPessoalV1 = ReturnType<typeof plano>;
export type ArquivoPlanoV1 = { format: 'homya.personal-plan'; version: 1; plan: PlanoPessoalV1 };
export const LIMITE_PLANO_BYTES = 256 * 1024;
export function lerPlanoPessoal(json: string): ArquivoPlanoV1 {
  if (typeof json !== 'string' || json.length > LIMITE_PLANO_BYTES) falha('$', 'arquivo excede o limite');
  let bytes = 0;
  for (const c of json) {
    const n = c.codePointAt(0) ?? 0;
    bytes += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
    if (bytes > LIMITE_PLANO_BYTES) falha('$', 'arquivo excede o limite');
  }
  let valor: unknown;
  try { valor = JSON.parse(json); } catch { return falha('$', 'JSON inválido'); }
  const o = objeto(valor, '$', 'format version plan');
  if (o.format !== 'homya.personal-plan' || o.version !== 1) falha('$', 'formato ou versão incompatível');
  return { format: 'homya.personal-plan', version: 1, plan: plano(o.plan, '$.plan') };
}
/* Semântica do registro: zero é observação; null é ausência. A escala é inclusiva. */
export function valorDeMetrica(m: PlanoPessoalV1['metrics'][number], v: unknown): number | null {
  if (v === null) return null;
  const n = numero(v, 'valor');
  if (n < m.min || (m.max !== null && n > m.max)) falha('valor', 'fora da escala');
  if (m.kind === 'count' && !Number.isInteger(n)) falha('valor', 'contagem requer inteiro');
  return n;
}

/* Rascunho do editor: o chamador pode alterar todos os campos do modelo antes
   da confirmação. Sem gravar ou gerar IDs de banco a partir de IDs importados. */
export function validarRascunhoPlano(rascunho: unknown): ArquivoPlanoV1 {
  const p = plano(rascunho, '$.plan');
  return lerPlanoPessoal(JSON.stringify({ format: 'homya.personal-plan', version: 1, plan: p }));
}

type Identificado = { id: string };
function diferencaItens<T extends Identificado>(antes: T[], depois: T[]) {
  const original = new Map(antes.map(x => [x.id, x]));
  const atual = new Set(depois.map(x => x.id));
  return {
    novos: depois.filter(x => !original.has(x.id)).map(x => x.id),
    mantidos: depois.filter(x => original.has(x.id)).map(x => x.id),
    alterados: depois.filter(x => {
      const a = original.get(x.id);
      return a !== undefined && JSON.stringify(a) !== JSON.stringify(x);
    }).map(x => x.id),
    arquivar: antes.filter(x => !atual.has(x.id)).map(x => x.id),
    ordemAlterada: JSON.stringify(antes.map(x => x.id).filter(x => atual.has(x))) !==
      JSON.stringify(depois.map(x => x.id).filter(x => original.has(x))),
  };
}
type IndicadorPlano = PlanoPessoalV1['metrics'][number];
function mesmaEscala(a: IndicadorPlano, b: IndicadorPlano): boolean {
  return a.kind === b.kind && a.unit === b.unit && a.min === b.min && a.max === b.max &&
    a.direction === b.direction && a.lowLabel === b.lowLabel && a.highLabel === b.highLabel && a.frequency === b.frequency;
}
/* Prévia de edição de um único plano já identificado pelo chamador.
   Uma importação de modelo de terceiros nunca é atualização automática.
   Arquivar e nova série são instruções para o futuro persistidor, não ações. */
export function preverEdicaoPlano(anterior: unknown, rascunho: unknown) {
  const antes = validarRascunhoPlano(anterior).plan;
  const depois = validarRascunhoPlano(rascunho).plan;
  if (antes.id !== depois.id) falha('$.plan.id', 'edição requer a mesma identidade');
  const anteriores = new Map(antes.metrics.map(m => [m.id, m]));
  const novasSeries = depois.metrics.filter(m => {
    const a = anteriores.get(m.id);
    return a !== undefined && (!mesmaEscala(a, m) || antes.timezone !== depois.timezone);
  }).map(m => m.id);
  return {
    modelo: depois,
    atividades: diferencaItens(antes.activities, depois.activities),
    indicadores: diferencaItens(antes.metrics, depois.metrics),
    tipos: diferencaItens(antes.dayTypes, depois.dayTypes),
    fases: diferencaItens(antes.phases, depois.phases),
    novasSeries,
    escalaAlterada: antes.timezone !== depois.timezone ||
      antes.cycleAnchorDate !== depois.cycleAnchorDate || antes.startDate !== depois.startDate ||
      JSON.stringify(antes.cycle) !== JSON.stringify(depois.cycle),
    duracaoAlterada: antes.durationDays !== depois.durationDays,
  };
}

function diasCivis(a: string, b: string): number {
  return (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000;
}
/* Projeção do modelo ainda em prévia, não a rotina efetiva nem a agenda.
   A âncora deve ser confirmada; data civil evita saltos do horário de verão.
   Atividades condicionadas nunca aparecem como disponíveis automaticamente. */
export function preverDiaPlano(rascunho: unknown, dia: string) {
  const p = validarRascunhoPlano(rascunho).plan;
  const d = data(dia, 'dia');
  if (p.startDate === null || p.cycleAnchorDate === null) return { estado: 'confirmar-datas' as const };
  const numeroDia = diasCivis(p.startDate, d) + 1;
  if (numeroDia < 1 || (p.durationDays !== null && numeroDia > p.durationDays)) return { estado: 'fora-do-plano' as const };
  const deslocamento = diasCivis(p.cycleAnchorDate, d);
  const tipoId = p.cycle[((deslocamento % p.cycle.length) + p.cycle.length) % p.cycle.length];
  const atividades = p.activities.filter(a =>
    (a.dayTypeIds.length === 0 || a.dayTypeIds.includes(tipoId)) &&
    a.fromDay <= numeroDia && (a.toDay === null || numeroDia <= a.toDay));
  return {
    estado: 'previa' as const, numeroDia, tipo: p.dayTypes.find(t => t.id === tipoId)!,
    fases: p.phases.filter(f => f.fromDay <= numeroDia && numeroDia <= f.toDay),
    atividades: atividades.filter(a => !a.requiresClearance),
    condicionadas: atividades.filter(a => a.requiresClearance),
  };
}

/* Data civil no fuso escolhido, sem usar o fuso do aparelho. */
export function diaDoPlano(fuso: string, agora = new Date()): string {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(agora);
  return ['year','month','day'].map(k => (partes.find(p => p.type === k)?.value ?? '').padStart(k==='year'?4:2,'0')).join('-');
}
export function deslocarDiaPlano(dia: string, dias: number): string {
  const d = new Date(data(dia,'dia') + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0,10);
}
export function periodoDoIndicador(dia: string, frequencia: string): string {
  const d = new Date(data(dia,'dia') + 'T00:00:00Z');
  return frequencia === 'weekly' ? deslocarDiaPlano(dia, -((d.getUTCDay() + 6) % 7)) : dia;
}
export function resumoDoIndicador(entradas: { period_start: string; value: number }[]) {
  const xs = entradas.filter(e => Number.isFinite(e.value)).slice().sort((a,b) => a.period_start.localeCompare(b.period_start));
  const n = xs.length;
  return { n, media: n ? xs.reduce((s,e) => s+e.value,0)/n : null, ultimo: xs.at(-1)?.value ?? null,
    minimo: n ? Math.min(...xs.map(e => e.value)) : null, maximo: n ? Math.max(...xs.map(e => e.value)) : null };
}

/* Atalhos de preenchimento só para escalas inteiras curtas; tocar não salva. */
export function opcoesRapidasPlano(m:PlanoPessoalV1['metrics'][number]):number[] {
  if(m.kind!=='rating'||m.max===null||!Number.isInteger(m.min)||!Number.isInteger(m.max)||m.max-m.min>10){return [];}
  return Array.from({length:m.max-m.min+1},(_,i)=>m.min+i);
}
export function compararPrimeiroRegistro(primeiro:{period_start:string;value:number}|null, ultimo:{period_start:string;value:number}|null) {
  if(!primeiro||!ultimo||ultimo.period_start<=primeiro.period_start||!Number.isFinite(primeiro.value)||!Number.isFinite(ultimo.value)){return null;}
  return ultimo.value-primeiro.value;
}

/* Progresso de registro, não uma nota de saúde nem obrigação de completar opcionais. */
export function resumirDiaPlano(p: PlanoPessoalV1, dia: string, feitas: readonly string[], series: readonly {id:string;metric_id:string;frequency:string}[], registros: readonly {series_id:string;period_start:string}[], puladas:readonly string[]=[]) {
  const prev=preverDiaPlano(p,dia);
  if(prev.estado!=='previa'){return null;}
  const marcaveis=prev.atividades.filter(a=>a.recordMode==='done'&&!puladas.includes(a.id));
  const indicadores=series.filter(s=>s.frequency==='daily'&&p.metrics.some(m=>m.id===s.metric_id&&(p.checkInFrequency!=='off'||m.kind!=='rating')));
  return {numeroDia:prev.numeroDia,duracao:p.durationDays,fase:prev.fases.at(0)?.name??null,
    atividades:marcaveis.length,feitas:marcaveis.filter(a=>feitas.includes(a.id)).length,
    indicadores:indicadores.length,registrados:indicadores.filter(s=>registros.some(r=>r.series_id===s.id&&r.period_start===dia)).length};
}

/* P1: calendário por revisão efetiva. Projeta a configuração histórica, não
   o estado de pausa (a v1 não guarda histórico de mudanças de status). */
export type RevisaoCalendarioPlano = { revision:number; effective_on:string; plano:PlanoPessoalV1 };
export function calendarioPlano(revisoes:readonly RevisaoCalendarioPlano[], inicio:string, fim:string, hoje:string, atividades:readonly {on_day:string;activity_id:string}[]) {
  const de=data(inicio,'inicio'), ate=data(fim,'fim'), limite=data(hoje,'hoje');
  const dias=diasCivis(de,ate)+1;
  if(dias<1||dias>31){return falha('calendario','intervalo de 1 a 31 dias');}
  const ordenadas=[...revisoes].sort((a,b)=>b.effective_on.localeCompare(a.effective_on)||b.revision-a.revision);
  const feitas=new Map<string,Set<string>>();
  for(const a of atividades){const ids=feitas.get(a.on_day)??new Set<string>();ids.add(a.activity_id);feitas.set(a.on_day,ids);}
  return Array.from({length:dias},(_,i)=>{
    const dia=deslocarDiaPlano(de,i), futuro=dia>limite;
    const rev=ordenadas.find(r=>r.effective_on<=dia);
    const prev=rev?preverDiaPlano(rev.plano,dia):null;
    const registradas=futuro?null:(feitas.get(dia)?.size??0);
    if(prev?.estado!=='previa'||!rev){return {dia,futuro,revision:null,tipo:null,fases:[],previstas:null,marcadas:registradas};}
    return {dia,futuro,revision:rev.revision,tipo:prev.tipo.name,fases:prev.fases.map(p=>p.name),previstas:prev.atividades.filter(a=>a.recordMode==='done').length,marcadas:registradas};
  });
}

/* P1: comparação de uma única série. Períodos encerrados e não
   sobrepostos, sem imputação de lacunas ou divisão por zero. */
export function periodosComparacaoPlano(hoje:string,frequencia:'daily'|'weekly',janela:'semana'|'mes') {
  const d=data(hoje,'hoje');
  const semanal=frequencia==='weekly';
  const n=janela==='semana'?(semanal?1:7):(semanal?4:30);
  const passo=semanal?7:1;
  const fim=deslocarDiaPlano(semanal?periodoDoIndicador(d,'weekly'):d,-passo);
  const inicio=deslocarDiaPlano(fim,-(n-1)*passo);
  const anteriorFim=deslocarDiaPlano(inicio,-passo);
  return {n,passo,atual:{inicio,fim},anterior:{inicio:deslocarDiaPlano(anteriorFim,-(n-1)*passo),fim:anteriorFim}};
}
export function compararPeriodosPlano(entradas:readonly {period_start:string;value:number}[], hoje:string, frequencia:'daily'|'weekly', janela:'semana'|'mes') {
  const p=periodosComparacaoPlano(hoje,frequencia,janela);
  const observacoes=new Map<string,number>();
  for(const e of entradas){
    if(Number.isFinite(e.value)&&!observacoes.has(e.period_start)){observacoes.set(e.period_start,e.value);}
  }
  const resumir=(inicio:string)=>{
    const xs=Array.from({length:p.n},(_,i)=>deslocarDiaPlano(inicio,i*p.passo)).flatMap(d=>{const v=observacoes.get(d);return v===undefined?[]:[{period_start:d,value:v}];});
    return {...resumoDoIndicador(xs),possiveis:p.n};
  };
  const atual=resumir(p.atual.inicio), anterior=resumir(p.anterior.inicio);
  return {...p,atual:{...p.atual,...atual},anterior:{...p.anterior,...anterior},diferenca:atual.media===null||anterior.media===null?null:atual.media-anterior.media};
}

/* P1: seleção de indicadores por série efetiva, não por nome. Favoritos
   recebidos do chamador; persistência de preferências ainda não faz parte do v1. */
export function ordenarCheckInPlano<T extends {id:string;metric_id:string;frequency:string}>(p:PlanoPessoalV1,dia:string,series:readonly T[],registros:readonly {series_id:string;period_start:string}[],favoritos:readonly string[],filtro:'todos'|'pendentes'|'favoritos'|'diarios'|'semanais') {
  const metricas=new Map(p.metrics.map((m,i)=>[m.id,{m,i}]));
  const ordemFavoritos=new Map(favoritos.map((id,i)=>[id,i]));
  const ids=new Set<string>();
  const resultado=series.flatMap(s=>{
    const m=metricas.get(s.metric_id);
    if(!m||ids.has(s.id)||(p.checkInFrequency==='off'&&m.m.kind==='rating')){return [];}
    ids.add(s.id);
    const registrado=registros.some(r=>r.series_id===s.id&&r.period_start===periodoDoIndicador(dia,s.frequency));
    const favorito=ordemFavoritos.get(s.id);
    if((filtro==='pendentes'&&registrado)||(filtro==='favoritos'&&favorito===undefined)||(filtro==='diarios'&&s.frequency!=='daily')||(filtro==='semanais'&&s.frequency!=='weekly')){return [];}
    return [{serie:s,metrica:m.m,registrado,favorito:favorito!==undefined,ordem:favorito??Number.MAX_SAFE_INTEGER,indice:m.i}];
  });
  resultado.sort((a,b)=>a.ordem-b.ordem||Number(a.registrado)-Number(b.registrado)||a.indice-b.indice||a.serie.id.localeCompare(b.serie.id));
  return resultado.map(({serie,metrica,registrado,favorito})=>({serie,metrica,registrado,favorito}));
}

/* Preferências por ID de série, separadas da revisão e dos valores.
   O servidor ainda deverá validar a conta/plano e a série de cada ID. */
export function normalizarFavoritosPlano(ids:readonly string[], series:readonly {id:string}[]) {
  const validos=new Set(series.map(s=>s.id));
  return [...new Set(ids)].filter(id=>validos.has(id)).slice(0,128);
}

/* Primeiro adaptador de vínculo, somente leitura: água em ml por dia.
   Não usar progresso(), que representa ausência de água como zero.
   O servidor deve filtrar a fonte pelo dono e pela autorização atual. */
type FonteAguaPlano={id:string;created_by:string;household_id:string;private:boolean;kind:string;status:string};
type EntradaAguaPlano={goal_id:string;user_id:string;household_id:string;on_day:string;amount:number};
export function lerAguaVinculadaPlano(owner:string,fonte:FonteAguaPlano|null,vinculo:{goalId:string;householdId:string;timezone:string},fusoPlano:string,metrica:PlanoPessoalV1['metrics'][number],dia:string,entradas:readonly EntradaAguaPlano[]) {
  if(!fonte||fonte.id!==vinculo.goalId||fonte.household_id!==vinculo.householdId||fonte.created_by!==owner||!fonte.private||fonte.kind!=='water'||fonte.status!=='active'){return {estado:'indisponivel' as const,valor:null};}
  if(vinculo.timezone!==fusoPlano||metrica.kind!=='quantity'||metrica.frequency!=='daily'||metrica.unit!=='ml'){return {estado:'incompativel' as const,valor:null};}
  data(dia,'dia');
  const rows=entradas.filter(e=>e.goal_id===fonte.id&&e.user_id===owner&&e.household_id===fonte.household_id&&e.on_day===dia);
  if(!rows.length){return {estado:'sem-registro' as const,valor:null};}
  // A fonte Água possui um total por pessoa/dia. Duplicata é conflito, não soma.
  if(rows.length!==1||!Number.isFinite(rows[0].amount)||rows[0].amount<0){return {estado:'incompativel' as const,valor:null};}
  try{return {estado:'registrado' as const,valor:valorDeMetrica(metrica,rows[0].amount)};}
  catch{return {estado:'incompativel' as const,valor:null};}
}

/* As mesmas combinações explícitas validadas no banco; nunca por nome. */
export function fonteCompativelPlano(s:{kind:string;unit:string;frequency:string},tipo:string) {
  if(s.frequency!=='daily'){return false;}
  switch(tipo){
    case 'water':return s.kind==='quantity'&&['ml','L'].includes(s.unit);
    case 'sleep':return s.kind==='duration'&&['h','min'].includes(s.unit);
    case 'run':return s.kind==='quantity'&&s.unit==='km';
    case 'study':return s.kind==='duration'&&['min','h'].includes(s.unit);
    case 'calm':return s.kind==='count'&&['sessões','vezes'].includes(s.unit);
    case 'gym':return s.kind==='count'&&['dia','dias'].includes(s.unit);
    default:return false;
  }
}

/* Destino efêmero da navegação, sempre restrito a um plano da conta. */
export type DestinoPlano = {secao:'dia'|'indicadores'|'hist'|'ajustes';atividade?:string; indicador?:string; dia?:string; editarDia?:boolean};

/* O destino de registro usa o identificador do indicador, nunca o título. */
export function destinoAtividadePlano(p:{activityId?:string;metricId?:string;day?:string},registrar:boolean|'adiar'=false):DestinoPlano {
  if(registrar==='adiar'){return {secao:'dia',atividade:p.activityId,dia:p.day,editarDia:true};}
  return registrar&&p.metricId?{secao:'indicadores',indicador:p.metricId,dia:p.day}:{secao:'dia',atividade:p.activityId,dia:p.day};
}
export function focoAtividadePlano<T extends {id:string}>(itens:readonly T[],id?:string) {
  if(!id){return {itens:[...itens],encontrada:true};}
  const alvo=itens.find(x=>x.id===id);
  return {itens:alvo?[alvo]:[],encontrada:!!alvo};
}

/* Projeção de exceção: nunca altera a revisão base nem disponibiliza condicionadas. */
export type ExcecaoDiaPlano={activity_id:string;on_day:string;revision:number;active:boolean;time_of_day:string|null;duration_minutes:number|null};
export function projetarExcecoesPlano(p:PlanoPessoalV1,dia:string,revision:number,excecoes:readonly ExcecaoDiaPlano[]) {
  const prev=preverDiaPlano(p,dia);
  if(prev.estado!=='previa'){return prev;}
  const porId=new Map(excecoes.filter(x=>x.active&&x.on_day===dia&&x.revision===revision).map(x=>[x.activity_id,x]));
  return {...prev,atividades:prev.atividades.map(a=>{const x=porId.get(a.id);if(!x){return a;}return {...a,time:nulo(x.time_of_day,'horario',hora),durationMinutes:nulo(x.duration_minutes,'duracao',(v,k)=>inteiro(v,k,1440))};})};
}

/* Atalhos de rascunho: não gravam nem alteram valores vinculados. */
export function minutosNoIndicador(m:PlanoPessoalV1['metrics'][number]) {
  return m.kind==='duration' && /^(min|minuto|minutos)$/i.test(m.unit.trim());
}
export function incrementosRascunhoPlano(m:PlanoPessoalV1['metrics'][number]):number[] {
  return m.kind==='count'?[1]:minutosNoIndicador(m)?[1,5,10]:[];
}
export function somarRascunhoPlano(m:PlanoPessoalV1['metrics'][number],textoAtual:string,delta:number):number|null {
  if(!incrementosRascunhoPlano(m).includes(delta)){return null;}
  const base=textoAtual.trim()?Number(textoAtual.replace(',','.')):0;
  if(!Number.isFinite(base)||base<0){return null;}
  try{return valorDeMetrica(m,base+delta);}catch{return null;}
}
/* Prazo relativo ao instante atual no fuso do plano; jamais transfere o item para amanhã. */
export function horarioAdiadoPlano(fuso:string,dia:string,delta:number,agora=new Date()):string|null {
  if(![15,30,60].includes(delta)||diaDoPlano(fuso,agora)!==dia){return null;}
  const alvo=new Date(agora.getTime()+delta*60000);
  if(diaDoPlano(fuso,alvo)!==dia){return null;}
  const partes=new Intl.DateTimeFormat('pt-BR',{timeZone:fuso,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(alvo);
  return partes.find(p=>p.type==='hour')?.value+':'+partes.find(p=>p.type==='minute')?.value;
}

/* Tempo local de uma série num dia civil. Sem gravação de observações. */
export type TempoPrograma={plano:string;serie:string;revisao:number;dia:string;fuso:string;inicio:number|null;contado:number};
export function tempoProgramaValido(v:unknown):v is TempoPrograma {
  if(!v||typeof v!=='object'){return false;}
  const t=v as TempoPrograma;
  try{data(t.dia,'dia');fuso(t.fuso,'fuso');}catch{return false;}
  return typeof t.plano==='string'&&!!t.plano&&typeof t.serie==='string'&&!!t.serie&&Number.isSafeInteger(t.revisao)&&t.revisao>=1&&Number.isFinite(t.contado)&&t.contado>=0&&t.contado<=86400000&&(t.inicio===null||(Number.isSafeInteger(t.inicio)&&t.inicio>0&&t.inicio<=8640000000000000&&diaDoPlano(t.fuso,new Date(t.inicio))===t.dia));
}
export function tempoProgramaMs(t:TempoPrograma,agora=Date.now()):number {
  if(t.inicio===null){return t.contado;}
  const inicio=t.inicio;
  let fim=Math.max(inicio,Math.min(agora,inicio+86400000));
  if(diaDoPlano(t.fuso,new Date(fim))!==t.dia){
    let a=inicio,b=fim;
    while(b-a>1){const m=Math.floor((a+b)/2);if(diaDoPlano(t.fuso,new Date(m))===t.dia){a=m;}else{b=m;}}
    fim=b;
  }
  return Math.min(86400000,t.contado+Math.max(0,fim-inicio));
}
export function mesmoTempoPrograma(a:TempoPrograma,b:Pick<TempoPrograma,'plano'|'serie'|'revisao'|'dia'|'fuso'>):boolean {
  return a.plano===b.plano&&a.serie===b.serie&&a.revisao===b.revisao&&a.dia===b.dia&&a.fuso===b.fuso;
}

/* Pular não é concluir: a ocorrência permanece consultável no programa. */
export function atividadePuladaPlano(excecoes:readonly (ExcecaoDiaPlano&{skipped?:boolean})[],id:string,dia:string,revisao:number):boolean {
  return excecoes.some(x=>x.activity_id===id&&x.on_day===dia&&x.revision===revisao&&x.skipped===true);
}
