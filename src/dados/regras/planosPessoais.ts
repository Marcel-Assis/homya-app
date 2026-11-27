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
  return typeof v === 'number' && Number.isFinite(v) ? v : falha(p, 'número inválido');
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
