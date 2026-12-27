/* Homya 2 — os blocos do lado pessoal do conector (supabase/functions/homya-mcp/modulos-pessoal.ts): o catálogo, a validação pura,
   a paridade com as regras do app (importadas de src/), a recusa sem o aceite de saúde, a privacidade e o fluxo com um banco falso. */
declare const __dirname: string;
const { readFileSync } = jest.requireActual('fs') as { readFileSync: (p: string, e: 'utf8') => string };
const join = (...p: string[]) => p.join('/');
/* o módulo entra por require: ele importa o executar.ts (que o tsc do app não lê, só o Deno; os tipos dele são conferidos com deno check) */
const P = require('../supabase/functions/homya-mcp/modulos-pessoal');
const {
  FERRAMENTAS_PESSOAL, NOMES_PESSOAL, SEM_ACEITE, acharPasso, argsDoMarcar, argsDoPular, argsDoRegistro, avisoDaTarefaVaiPara, cadaQuantosDias: cadaMcp,
  chamarPessoal, chaveTarefa, diaDoPlano: diaMcp, estruturaDoDiaDoPlano, fechaATarefa, lerDocumentoPlano, lerMudarAvisos, lerMudarPlanoPessoal, lerNovoHabito,
  linhaDaTarefaDoHabito, linhaDoHabito, marcarPasso, periodoDoIndicador: periodoMcp, podeMarcarPasso, podeMudarTarefa, prefsDe, preverDia, valorDoIndicador, HORAS_DA_MANHA, HORAS_DA_NOITE,
} = P;
type Passo = { id: string; t: string; done: boolean; u?: string; r?: boolean; [k: string]: unknown };
type Ferramenta = { name: string; title: string; description: string; inputSchema: Record<string, any>; outputSchema?: Record<string, any>; annotations: Record<string, any> };
const LISTA: Ferramenta[] = FERRAMENTAS_PESSOAL;
import { FERRAMENTAS } from '../supabase/functions/homya-mcp/blocos';
import { CRIAR_HABITO, lerHabito } from '../supabase/functions/homya-mcp/chat';
import { montarHabito, PADRAO_FORM, type FormHabito } from '../src/dados/regras/habitos/form';
import { cadaQuantosDias, mesmaTarefa } from '../src/dados/regras/habitos/base';
import { marcarComTempo, podeMudar } from '../src/dados/regras/tarefas';
import { diaDoPlano, lerPlanoPessoal, periodoDoIndicador, preverDiaPlano, valorDeMetrica } from '../src/dados/regras/planosPessoais';
import { QUANTOS_AVISOS } from '../src/dados/regras/perfilSeda';

const CASA = '11111111-1111-4111-8111-111111111111', EU = '22222222-2222-4222-8222-222222222222', OUTRA = '33333333-3333-4333-8333-333333333333';
const TAREFA = '44444444-4444-4444-8444-444444444444', PLANO = '55555555-5555-4555-8555-555555555555', SERIE = '66666666-6666-4666-8666-666666666666';
const HOJE = '2026-12-12';
const raiz = join(__dirname, '..');

/* ---------- um banco falso simples: from().select().eq()… e rpc(), com o que foi gravado no log ---------- */
type Consulta = { tabela: string; op: string; payload: unknown; filtros: unknown[][]; unico: boolean };
type Resp = { data: unknown; error: unknown; count?: number };
function bancoFalso(tabelas: Record<string, (q: Consulta) => Resp> = {}, rpcs: Record<string, (args: any) => Resp> = {}) {
  const consultas: Consulta[] = [], chamadas: { fn: string; args: any }[] = [];
  const from = (tabela: string) => {
    const q: Consulta = { tabela, op: 'select', payload: null, filtros: [], unico: false };
    consultas.push(q);
    const resp = () => Promise.resolve((tabelas[tabela] ?? (() => ({ data: q.op === 'select' ? [] : null, error: null })))(q));
    const cadeia: any = new Proxy({}, {
      get(_, k: string) {
        if (k === 'then') return (ok: any, ko: any) => resp().then(ok, ko);
        if (k === 'insert' || k === 'update' || k === 'delete' || k === 'upsert') return (p?: unknown) => ((q.op = k), (q.payload = p ?? null), cadeia);
        if (k === 'single' || k === 'maybeSingle') return () => ((q.unico = true), resp());
        return (...args: unknown[]) => (q.filtros.push([k, ...args]), cadeia);
      },
    });
    return cadeia;
  };
  const rpc = (fn: string, args?: any) => (chamadas.push({ fn, args }), Promise.resolve((rpcs[fn] ?? (() => ({ data: null, error: null })))(args)));
  return { db: { from, rpc } as any, consultas, chamadas };
}
const ctx = (db: any) => ({ db, eu: EU, casa: CASA, casas: [{ id: CASA, name: 'Casa' }], hoje: HOJE, tz: 'America/Sao_Paulo', cliente: 'teste' });
const filtro = (q: Consulta, k: string, col: string) => q.filtros.find(f => f[0] === k && f[1] === col)?.[2];
const gravadas = (cs: Consulta[], tabela: string, op = 'insert') => cs.filter(q => q.tabela === tabela && q.op === op);
const txt = (r: any) => r.content[0].text as string;

describe('catálogo', () => {
  test('nomes, esquema de objeto sem campo extra e as três anotações', () => {
    expect(NOMES_PESSOAL.size).toBe(LISTA.length);
    for (const f of LISTA) {
      expect(f.name).toMatch(/^[a-z_]{2,40}$/);
      expect(f.inputSchema.type).toBe('object');
      expect(f.inputSchema.additionalProperties).toBe(false);
      expect(Object.keys(f.annotations).sort()).toEqual(['destructiveHint', 'openWorldHint', 'readOnlyHint']);
      expect(typeof f.annotations.readOnlyHint).toBe('boolean');
      expect(f.annotations.openWorldHint).toBe(false);
      if (f.annotations.destructiveHint) expect(f.inputSchema.required).toContain('confirmado');
      if (f.annotations.readOnlyHint) expect(f.outputSchema?.type).toBe('object');
      else expect(f.outputSchema).toBeUndefined();
      expect(f.description.length).toBeLessThan(500); // cada token da lista custa em toda conversa
    }
    expect(LISTA.filter(f => f.annotations.readOnlyHint).map(f => f.name).sort()).toEqual(['ver_avisos', 'ver_planos_pessoais']);
  });
  test('nenhum nome repete os blocos que já existem', () => {
    const ja = new Set(FERRAMENTAS.map(f => f.name));
    for (const f of LISTA) expect(ja.has(f.name)).toBe(false);
  });
  test('criar_habito é compatível com o do chat (titulo, vezes, periodo, hora)', () => {
    const meu = LISTA.find(f => f.name === 'criar_habito')!.inputSchema.properties as Record<string, any>;
    for (const k of Object.keys(CRIAR_HABITO.inputSchema.properties)) expect(meu[k]).toBeDefined();
    const a = { titulo: 'Ler 20 minutos', vezes: 5, periodo: 'day', hora: '21:00' };
    const chat = lerHabito(a)!;
    const r = lerNovoHabito(a, HOJE);
    if ('erro' in r) throw new Error(r.erro);
    expect(r.row.target).toBe(chat.vezes); // o mesmo teto de 3 por dia
    expect(r.tarefa).toEqual({ nome: chat.titulo, hora: chat.hora });
  });
});

describe('criar_habito: a mesma linha que o formulário do app monta (montarHabito)', () => {
  const casos: [string, Record<string, unknown>, FormHabito][] = [
    ['habito', { titulo: 'Ler', vezes: 3, periodo: 'week', hora: '07:00' }, { kind: 'habit', title: 'Ler', target: '3', period: 'week', taskTitle: '@nova', newTime: '07:00', priv: true }],
    ['habito por mês', { titulo: 'Faxina geral', vezes: 2, periodo: 'month' }, { kind: 'habit', title: 'Faxina geral', target: '2', period: 'month', taskTitle: '@nova', priv: true }],
    ['contar', { titulo: 'Livros', tipo: 'contar', alvo: 12, unidade: 'livros' }, { kind: 'count', title: 'Livros', target: '12', unit: 'livros', priv: true }],
    ['peso', { titulo: 'Peso', tipo: 'peso', alvo: 75, inicio: 80 }, { kind: 'number', title: 'Peso', target: '75', start: '80', unit: 'kg', priv: true }],
    ['água', { titulo: 'Beber água', tipo: 'agua', alvo: 2500 }, { kind: 'water', title: 'Beber água', ...PADRAO_FORM.water, ml: '2500', priv: true }],
    ['leitura', { titulo: 'Leitura', tipo: 'leitura', alvo: 30 }, { kind: 'read', title: 'Leitura', pages: '30', priv: true }],
    ['sono', { titulo: 'Sono', tipo: 'sono', alvo: 7, hora: '06:30' }, { kind: 'sleep', title: 'Sono', smodeSono: 'hours', hours: '7', wake: '06:30', bed: '23:00', days: [0, 1, 2, 3, 4, 5, 6], priv: true }],
    ['respirar', { titulo: 'Respirar', tipo: 'respirar', minutos: 10, vezes: 2, periodo: 'day' }, { kind: 'calm', title: 'Respirar', cmode: 'breathe', cmin: '10', cfreq: '2d', priv: true }],
    ['respirar na semana', { titulo: 'Meditar', tipo: 'respirar', periodo: 'week' }, { kind: 'calm', title: 'Meditar', cmode: 'breathe', cmin: '5', cfreq: '5w', priv: true }],
    ['parar', { titulo: 'Parar de fumar', tipo: 'parar', alvo: 60 }, { kind: 'quit', title: 'Parar de fumar', qdays: '60', qcost: '', priv: true }],
    ['jejum', { titulo: 'Jejum', tipo: 'jejum', alvo: 16, vezes: 5 }, { kind: 'fast', title: 'Jejum', jh: '16', jd: '5', priv: true }],
    ['ciclo', { titulo: 'Ciclo', tipo: 'ciclo', alvo: 30 }, { kind: 'cycle', title: 'Ciclo', clen: '30', cdur: '5', bct: '', priv: true }],
  ];
  test.each(casos)('%s', (_, pedido, form) => {
    const app = montarHabito(form, null, false, HOJE);
    const meu = lerNovoHabito(pedido, HOJE);
    if ('erro' in app) throw new Error(app.erro.frase);
    if ('erro' in meu) throw new Error(meu.erro);
    expect(meu.row).toEqual(app.row);
    expect(meu.tarefa ?? undefined).toEqual(app.tarefa ? { nome: app.tarefa.nome, hora: app.tarefa.hora ?? null } : undefined);
  });
  test('estudo: a mesma linha, só os ids das matérias são novos', () => {
    const app = montarHabito({ kind: 'study', title: 'Estudo', subj: [{ n: 'Inglês' }, { n: 'Mat' }], sh: '2', focus: '25', pause: '5', smode: 'wd', rev: true, exam: '', priv: true }, null, false, HOJE);
    const meu = lerNovoHabito({ titulo: 'Estudo', tipo: 'estudo', alvo: 2, materias: ['Inglês', 'Mat'] }, HOJE);
    if ('erro' in app || 'erro' in meu) throw new Error('inválido');
    const semIds = (r: any) => ({ ...r, cfg: { ...r.cfg, subj: r.cfg.subj.map((x: any) => x.n) } });
    expect(semIds(meu.row)).toEqual(semIds(app.row));
  });
  test('só minha é o padrão; os de saúde e parar/jejum são sempre só da pessoa', () => {
    const h = lerNovoHabito({ titulo: 'Ler', vezes: 3, periodo: 'week' }, HOJE) as any;
    expect(h.row.private).toBe(true);
    const casa = lerNovoHabito({ titulo: 'Ler', vezes: 3, periodo: 'week', so_minha: false }, HOJE) as any;
    expect(casa.row.private).toBe(false);
    for (const tipo of ['ciclo', 'parar', 'jejum']) expect((lerNovoHabito({ titulo: 'X', tipo, so_minha: false }, HOJE) as any).row.private).toBe(true);
  });
  test('recusa o que o app recusa', () => {
    expect(lerNovoHabito({ titulo: '' }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Ler' }, HOJE)).toHaveProperty('erro'); // hábito sem vezes
    expect(lerNovoHabito({ titulo: 'Ler', vezes: 8, periodo: 'week' }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Ler', vezes: 3, periodo: 'week', hora: '25:00' }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Água', tipo: 'agua', alvo: 100 }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Peso', tipo: 'peso', alvo: 70 }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Estudo', tipo: 'estudo' }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Treino', tipo: 'treino' }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Ciclo', tipo: 'ciclo', alvo: 60 }, HOJE)).toHaveProperty('erro');
    expect(lerNovoHabito({ titulo: 'Humor', tipo: 'humor' }, HOJE)).toHaveProperty('erro'); // o humor saiu do app (DEC-M-200)
  });
  test('a tarefa que nasce junto repete no ritmo do hábito e o nome casa como no app', () => {
    for (const [n, p] of [[1, 'day'], [3, 'week'], [2, 'month'], [7, 'week']] as [number, string][]) expect(cadaMcp(n, p)).toBe(cadaQuantosDias(n, p));
    expect(chaveTarefa('  Ler   Livro ') === chaveTarefa('ler livro')).toBe(mesmaTarefa('  Ler   Livro ', 'ler livro'));
    expect(chaveTarefa('Água') === chaveTarefa('agua')).toBe(mesmaTarefa('Água', 'agua'));
    const h = lerNovoHabito({ titulo: 'Ler', vezes: 3, periodo: 'week', hora: '07:00' }, HOJE) as any;
    const t = linhaDaTarefaDoHabito(h.tarefa, h.row, CASA, EU, HOJE);
    expect(t).toEqual({ household_id: CASA, title: 'Ler', due_date: HOJE, due_time: '07:00', recurrence_days: 2, points: 10, created_by: EU, private: true, assigned_to: null, opts: null });
    const g = linhaDoHabito(h.row, 'Ler', { mk: ['Ler'] }, CASA, EU);
    expect(g).toMatchObject({ kind: 'habit', household_id: CASA, created_by: EU, status: 'active', task_title: 'Ler', cfg: { mk: ['Ler'] }, contrib: 'me', bill_id: null });
  });
});

describe('criar_habito no banco (falso)', () => {
  test('sem o aceite de saúde, o ciclo para antes de gravar e não aceita pela pessoa', async () => {
    for (const tipo of ['ciclo']) {
      const b = bancoFalso({}, { aceite_saude: () => ({ data: { aceito: false, em: null }, error: null }) });
      const r: any = await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'X', tipo, alvo: 30 });
      expect(r.isError).toBe(true);
      expect(txt(r)).toBe(SEM_ACEITE);
      expect(gravadas(b.consultas, 'goals')).toHaveLength(0);
      expect(b.chamadas.map(c => c.fn)).toEqual(['aceite_saude']); // nunca set_aceite_saude
    }
  });
  test('sem saber do aceite (erro), também não grava', async () => {
    const b = bancoFalso({}, { aceite_saude: () => ({ data: null, error: { message: 'x' } }) });
    const r: any = await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'Ciclo', tipo: 'ciclo', alvo: 30 });
    expect(r.isError).toBe(true);
    expect(gravadas(b.consultas, 'goals')).toHaveLength(0);
  });
  test('o gatilho do banco recusando (42501) responde o mesmo aviso do aceite', async () => {
    const b = bancoFalso({ goals: q => (q.op === 'insert' ? { data: null, error: { code: '42501' } } : { data: [], error: null }) }, { aceite_saude: () => ({ data: { aceito: true }, error: null }) });
    const r: any = await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'Ciclo', tipo: 'ciclo', alvo: 30 });
    expect(txt(r)).toBe(SEM_ACEITE);
  });
  test('com o aceite, o ciclo nasce só da pessoa', async () => {
    const b = bancoFalso({ goals: q => (q.op === 'insert' ? { data: { id: 'g1' }, error: null } : { data: [], error: null }) }, { aceite_saude: () => ({ data: { aceito: true }, error: null }) });
    const r: any = await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'Ciclo', tipo: 'ciclo', alvo: 30, so_minha: false });
    expect(r.isError).toBe(false);
    expect(gravadas(b.consultas, 'goals')[0].payload).toMatchObject({ kind: 'cycle', private: true, created_by: EU, household_id: CASA });
  });
  test('hábito comum: a meta, a tarefa que repete e o registro, sem pedir aceite', async () => {
    const b = bancoFalso({
      goals: q => (q.op === 'insert' ? { data: { id: 'g1' }, error: null } : { data: [], error: null }),
      tasks: () => ({ data: [{ title: 'Lavar louça' }], error: null }),
    });
    const r: any = await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'Ler 20 minutos', vezes: 3, periodo: 'week', hora: '21:00' });
    expect(r.isError).toBe(false);
    expect(b.chamadas).toHaveLength(0);
    const g: any = gravadas(b.consultas, 'goals')[0].payload;
    expect(g).toMatchObject({ kind: 'habit', target: 3, period: 'week', private: true, task_title: 'Ler 20 minutos', cfg: { mk: ['Ler 20 minutos'] } });
    expect(gravadas(b.consultas, 'tasks')[0].payload).toMatchObject({ title: 'Ler 20 minutos', due_time: '21:00', recurrence_days: 2, private: true, assigned_to: null });
    const reg: any = gravadas(b.consultas, 'h2_registro')[0].payload;
    expect(reg.bloco).toBe('criar_habito');
    expect(reg.resumo.length).toBeLessThanOrEqual(200);
  });
  test('a tarefa de mesmo nome já aberta passa a contar, sem criar outra', async () => {
    const b = bancoFalso({
      goals: q => (q.op === 'insert' ? { data: { id: 'g1' }, error: null } : { data: [], error: null }),
      tasks: () => ({ data: [{ title: 'Ler 20 Minutos' }], error: null }),
    });
    await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'ler 20 minutos', vezes: 3, periodo: 'week' });
    expect(gravadas(b.consultas, 'tasks')).toHaveLength(0);
    expect((gravadas(b.consultas, 'goals')[0].payload as any).task_title).toBe('Ler 20 Minutos');
  });
  test('até 10 hábitos ativos, como no app', async () => {
    const dez = Array.from({ length: 10 }, (_, i) => ({ id: String(i), kind: 'habit' }));
    const b = bancoFalso({ goals: () => ({ data: [...dez, { id: 'r', kind: 'rotina' }], error: null }) });
    const r: any = await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'Ler', vezes: 3, periodo: 'week' });
    expect(r.isError).toBe(true);
    expect(gravadas(b.consultas, 'goals')).toHaveLength(0);
  });
  test('o humor antigo não ocupa vaga dos 10 (DEC-M-200)', async () => {
    const nove = Array.from({ length: 9 }, (_, i) => ({ id: String(i), kind: 'habit' }));
    const b = bancoFalso({ goals: q => (q.op === 'insert' ? { data: { id: 'g1' }, error: null } : { data: [...nove, { id: 'h', kind: 'mood' }], error: null }) });
    const r: any = await chamarPessoal(ctx(b.db), 'criar_habito', { titulo: 'Ler', vezes: 3, periodo: 'week' });
    expect(r.isError).toBe(false);
  });
});

describe('marcar_passo', () => {
  const ps: Passo[] = [{ id: 'a', t: 'Separar caixas', done: false }, { id: 'b', t: 'Desligar a luz', done: true, s: 30, at: 30 }];
  test('marca e desmarca como o app (marcarComTempo sem cronômetro)', () => {
    expect(marcarPasso(ps, 'a', true)).toEqual(marcarComTempo(ps, 'a', null));
    expect(marcarPasso(ps, 'b', false)).toEqual(marcarComTempo(ps, 'b', null));
    expect(marcarPasso(ps, 'a', false)).toBeNull(); // já estava
  });
  test('acha o passo pelo id ou pelo texto, sem acento', () => {
    expect((acharPasso(ps, 'b') as Passo).id).toBe('b');
    expect((acharPasso(ps, 'desligar a LUZ') as Passo).id).toBe('b');
    expect(acharPasso(ps, 'outro')).toHaveProperty('erro');
  });
  test('quem pode mudar é o mesmo do app (podeMudar), mais o passo seu', () => {
    const membros = [{ user_id: EU, role: 'member' }, { user_id: OUTRA, role: 'member' }];
    const dep = [{ user_id: EU, role: 'owner' }, { user_id: OUTRA, role: 'dependent' }];
    const casos = [
      { private: false, created_by: EU, assigned_to: null }, { private: false, created_by: OUTRA, assigned_to: null }, { private: true, created_by: EU, assigned_to: null },
      { private: false, created_by: null, assigned_to: null }, { private: false, created_by: 'saiu', assigned_to: null },
    ];
    for (const ms of [membros, dep]) for (const t of casos) expect(podeMudarTarefa(t, EU, ms)).toBe(podeMudar({ ...t, id: 'x', title: 'x', due_date: HOJE, due_time: null, status: 'open', recurrence_days: null } as any, EU, ms as any));
    const deOutra = { private: false, created_by: OUTRA, assigned_to: null };
    expect(podeMarcarPasso(deOutra, { id: 'a', t: 'x', done: false }, EU, membros)).toBe(false);
    expect(podeMarcarPasso(deOutra, { id: 'a', t: 'x', done: false, u: EU }, EU, membros)).toBe(true);
    expect(podeMarcarPasso({ ...deOutra, assigned_to: EU }, { id: 'a', t: 'x', done: false }, EU, membros)).toBe(true);
  });
  test('vários cômodos: o último marcado conclui', () => {
    expect(fechaATarefa([{ id: 'a', t: 'Sala', done: true, r: true }, { id: 'b', t: 'Quarto', done: true, r: true }])).toBe(true);
    expect(fechaATarefa([{ id: 'a', t: 'Sala', done: true, r: true }])).toBe(false);
  });
  const tarefa = (extra: object) => ({ id: TAREFA, title: 'Faxina', status: 'open', private: false, created_by: EU, assigned_to: null, subtasks: ps, ...extra });
  test('grava os passos e o registro; o passo de outra pessoa é recusado', async () => {
    const b = bancoFalso({
      tasks: q => (q.op === 'update' ? { data: [{ id: TAREFA }], error: null } : { data: tarefa({}), error: null }),
      members: () => ({ data: [{ user_id: EU, role: 'member' }], error: null }),
    });
    const r: any = await chamarPessoal(ctx(b.db), 'marcar_passo', { tarefa_id: TAREFA, passo: 'Separar caixas' });
    expect(r.isError).toBe(false);
    const up = gravadas(b.consultas, 'tasks', 'update')[0];
    expect((up.payload as any).subtasks[0].done).toBe(true);
    expect(filtro(up, 'eq', 'id')).toBe(TAREFA);
    const b2 = bancoFalso({
      tasks: () => ({ data: tarefa({ created_by: OUTRA, subtasks: [{ id: 'a', t: 'X', done: false, u: OUTRA }] }), error: null }),
      members: () => ({ data: [{ user_id: EU, role: 'member' }, { user_id: OUTRA, role: 'member' }], error: null }),
    });
    const r2: any = await chamarPessoal(ctx(b2.db), 'marcar_passo', { tarefa_id: TAREFA, passo: 'a' });
    expect(r2.isError).toBe(true);
    expect(txt(r2)).not.toContain(OUTRA);
    expect(gravadas(b2.consultas, 'tasks', 'update')).toHaveLength(0);
  });
  test('o último cômodo conclui a tarefa (complete_task)', async () => {
    const b = bancoFalso({
      tasks: q => (q.op === 'update' ? { data: [{ id: TAREFA }], error: null } : { data: tarefa({ subtasks: [{ id: 'a', t: 'Sala', done: true, r: true }, { id: 'b', t: 'Quarto', done: false, r: true }] }), error: null }),
      members: () => ({ data: [], error: null }),
    });
    const r: any = await chamarPessoal(ctx(b.db), 'marcar_passo', { tarefa_id: TAREFA, passo: 'Quarto' });
    expect(txt(r)).toContain('concluída');
    expect(b.chamadas[0]).toMatchObject({ fn: 'complete_task', args: { p_task_id: TAREFA, p_today: HOJE } });
  });
});

/* ---------- planos pessoais ---------- */
const FUSO = 'America/Sao_Paulo';
const modeloApp = (inicio: string) => ({
  format: 'homya.personal-plan', version: 1,
  plan: {
    id: 'p1', name: 'Volta à corrida', description: '', durationDays: null, startDate: inicio, timezone: FUSO, recoveryMode: false,
    dayTypes: [{ id: 'treino', name: 'Treino' }, { id: 'folga', name: 'Folga' }], cycle: ['treino', 'folga'], cycleAnchorDate: inicio,
    phases: [{ id: 'f1', name: 'Base', fromDay: 1, toDay: 3650 }],
    activities: [
      { id: 'correr', name: 'Correr 20 min', dayTypeIds: ['treino'], time: '07:00', durationMinutes: 20, fromDay: 1, toDay: null, instructions: '', recordMode: 'done', metricId: null, target: null, unit: null, optional: false, requiresClearance: false, reminder: true, references: [] },
      { id: 'alongar', name: 'Alongar', dayTypeIds: [], time: null, durationMinutes: null, fromDay: 1, toDay: null, instructions: '', recordMode: 'done', metricId: null, target: null, unit: null, optional: false, requiresClearance: false, reminder: false, references: [] },
      { id: 'tiro', name: 'Tiros', dayTypeIds: [], time: null, durationMinutes: null, fromDay: 1, toDay: null, instructions: '', recordMode: 'done', metricId: null, target: null, unit: null, optional: false, requiresClearance: true, reminder: false, references: [] },
    ],
    metrics: [{ id: 'dor', name: 'Dor', kind: 'count', unit: 'pontos', min: 0, max: 10, direction: 'lower', frequency: 'daily', lowLabel: '', highLabel: '', target: null }],
    checkInFrequency: 'daily',
  },
});

describe('planos pessoais: as regras do app', () => {
  const doc = modeloApp('2026-11-01');
  const app = lerPlanoPessoal(JSON.stringify(doc)).plan;
  const meu = lerDocumentoPlano(doc);
  test('o dia do plano: número, tipo, fases e atividades iguais aos do app', () => {
    for (let i = -3; i < 40; i++) {
      const d = new Date(Date.parse('2026-11-01T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
      const a: any = preverDiaPlano(app, d), m: any = preverDia(meu, d);
      expect(m.estado).toBe(a.estado);
      if (a.estado !== 'previa') continue;
      expect(m.numeroDia).toBe(a.numeroDia);
      expect(m.tipo).toEqual(a.tipo);
      expect(m.fases.map((x: any) => x.id)).toEqual(a.fases.map((x: any) => x.id));
      expect(m.atividades.map((x: any) => x.id)).toEqual(a.atividades.map((x: any) => x.id));
      expect(m.condicionadas.map((x: any) => x.id)).toEqual(a.condicionadas.map((x: any) => x.id));
    }
  });
  test('dia no fuso do plano, semana da segunda e a escala do indicador', () => {
    const agora = new Date('2026-12-13T02:30:00Z');
    expect(diaMcp(FUSO, agora)).toBe(diaDoPlano(FUSO, agora));
    expect(diaMcp('Asia/Tokyo', agora)).toBe(diaDoPlano('Asia/Tokyo', agora));
    for (const d of ['2026-12-07', '2026-12-12', '2026-12-13', '2027-01-01']) expect(periodoMcp(d, 'weekly')).toBe(periodoDoIndicador(d, 'weekly'));
    const m = app.metrics[0];
    for (const v of [0, 3, 10, 11, -1, 2.5]) {
      let esperado: number | null = null;
      try { esperado = valorDeMetrica(m, v); } catch { esperado = null; }
      const r = valorDoIndicador(m, v);
      expect(typeof r === 'number' ? r : null).toBe(esperado);
    }
  });
  test('o que falta: atividades marcáveis e indicadores diários, sem as puladas, as condicionadas e o futuro', () => {
    const base = { modelo: meu, series: [{ id: SERIE, metric_id: 'dor', frequency: 'daily', kind: 'count', unit: 'pontos', min_value: 0, max_value: 10 }], valores: new Map<string, number>(), feitas: new Set<string>(), puladas: new Map<string, number>(), horarios: new Map(), ligadas: new Set<string>() };
    const e = estruturaDoDiaDoPlano({ ...base, dia: '2026-11-01', hoje: '2026-11-01', feitas: new Set(['alongar']) });
    expect(e.atividades.map((a: any) => a.id)).toEqual(['correr', 'alongar']);
    expect(e.falta).toEqual(['Correr 20 min', 'Dor']);
    const pulada = estruturaDoDiaDoPlano({ ...base, dia: '2026-11-01', hoje: '2026-11-01', puladas: new Map([['correr', 1]]), valores: new Map([[SERIE, 2]]) });
    expect(pulada.falta).toEqual(['Alongar']);
    expect(estruturaDoDiaDoPlano({ ...base, dia: '2026-11-05', hoje: '2026-11-01' }).falta).toEqual([]);
  });
  test('a entrada de mudar_plano_pessoal', () => {
    expect(lerMudarPlanoPessoal({ plano_id: 'x', acao: 'marcar', atividade: 'a' })).toHaveProperty('erro');
    expect(lerMudarPlanoPessoal({ plano_id: PLANO, acao: 'apagar', atividade: 'a' })).toHaveProperty('erro');
    expect(lerMudarPlanoPessoal({ plano_id: PLANO, acao: 'marcar' })).toHaveProperty('erro');
    expect(lerMudarPlanoPessoal({ plano_id: PLANO, acao: 'registrar', indicador: 'dor' })).toHaveProperty('erro');
    expect(lerMudarPlanoPessoal({ plano_id: PLANO, acao: 'apagar_registro', indicador: 'dor' })).toHaveProperty('erro'); // sem confirmado
    expect(lerMudarPlanoPessoal({ plano_id: PLANO, acao: 'apagar_registro', indicador: 'dor', confirmado: true })).toMatchObject({ tipo: 'indicador', valor: null });
    expect(lerMudarPlanoPessoal({ plano_id: PLANO, acao: 'pular', atividade: 'correr', dia: '2026-13-01' })).toHaveProperty('erro');
  });
  test('os argumentos das RPCs têm os mesmos campos que o banco pede (v187, v188)', () => {
    const sql = (f: string) => readFileSync(join(raiz, 'supabase/migrations', f), 'utf8');
    const campos = (texto: string, fn: string) => new RegExp(`create function public\\.${fn}\\(([^)]*)\\)`).exec(texto)![1].split(',').map(x => x.trim().split(' ')[0]).sort();
    expect(Object.keys(argsDoMarcar(EU, PLANO, 1, HOJE, 'a', true, false, 'r')).sort()).toEqual(campos(sql('20261128164856_v188_planos_desfazer.sql'), 'personal_plan_compare_record'));
    expect(Object.keys(argsDoRegistro(EU, PLANO, 1, HOJE, SERIE, 3, null, 'r')).sort()).toEqual(campos(sql('20261128164856_v188_planos_desfazer.sql'), 'personal_plan_compare_record'));
    expect(Object.keys(argsDoPular(EU, PLANO, 1, HOJE, 'a', 0, true, 'r')).sort()).toEqual(campos(sql('20261128155209_v187_planos_pular.sql'), 'personal_plan_set_skipped'));
    // o payload exato que personal_plan_mutate confere (as chaves em ordem: activity,day,done / day,series,value / day,series)
    expect(Object.keys(argsDoMarcar(EU, PLANO, 1, HOJE, 'a', true, false, 'r').p_payload).sort()).toEqual(['activity', 'day', 'done']);
    expect(Object.keys(argsDoRegistro(EU, PLANO, 1, HOJE, SERIE, 3, null, 'r').p_payload).sort()).toEqual(['day', 'series', 'value']);
    expect(argsDoRegistro(EU, PLANO, 1, HOJE, SERIE, null, 3, 'r')).toMatchObject({ p_action: 'clear-record', p_payload: { series: SERIE, day: HOJE }, p_before: 3 });
  });
});

describe('planos pessoais no banco (falso): só da própria conta', () => {
  const hoje = diaDoPlano(FUSO);
  const inicio = new Date(Date.parse(hoje + 'T12:00:00Z') - 11 * 864e5).toISOString().slice(0, 10); // dia 12: tipo "folga" (alongar só)
  const doc = modeloApp(inicio);
  const banco = (extra: Record<string, (q: Consulta) => Resp> = {}, rpcs: Record<string, (a: any) => Resp> = {}) =>
    bancoFalso({
      personal_plans: () => ({ data: [{ id: PLANO, status: 'active', current_revision: 1, personal_plan_revisions: { nome: 'Volta à corrida' } }], error: null }),
      personal_plan_revisions: () => ({ data: { revision: 1, effective_on: inicio, document: doc }, error: null }),
      personal_plan_series: () => ({ data: [{ id: SERIE, metric_id: 'dor', frequency: 'daily', kind: 'count', unit: 'pontos', min_value: 0, max_value: 10 }], error: null }),
      personal_plan_entries: () => ({ data: [], error: null }),
      personal_plan_activity_entries: () => ({ data: [], error: null }),
      personal_plan_day_overrides: () => ({ data: [], error: null }),
      personal_plan_habit_links: () => ({ data: [], error: null }),
      ...extra,
    }, rpcs);
  test('ver_planos_pessoais: o único ativo, o dia e o que falta; toda consulta filtra a dona', async () => {
    const b = banco();
    const r: any = await chamarPessoal(ctx(b.db), 'ver_planos_pessoais', {});
    expect(r.isError).toBe(false);
    expect(r.structuredContent.planos).toEqual([{ id: PLANO, nome: 'Volta à corrida', ativo: true }]);
    expect(r.structuredContent.plano).toMatchObject({ id: PLANO, dia: hoje, numero_dia: 12, tipo_do_dia: 'Folga' });
    expect(r.structuredContent.plano.atividades.map((a: any) => a.id)).toEqual(['alongar']);
    expect(r.structuredContent.plano.falta).toEqual(['Alongar', 'Dor']);
    for (const q of b.consultas.filter(x => x.tabela.startsWith('personal_plan'))) expect(filtro(q, 'eq', 'owner_id')).toBe(EU);
  });
  test('marcar: compare_record com o estado de antes e a revisão do dia', async () => {
    const b = banco();
    const r: any = await chamarPessoal(ctx(b.db), 'mudar_plano_pessoal', { plano_id: PLANO, acao: 'marcar', atividade: 'Alongar' });
    expect(r.isError).toBe(false);
    expect(b.chamadas[0].fn).toBe('personal_plan_compare_record');
    expect(b.chamadas[0].args).toMatchObject({ p_owner: EU, p_plan: PLANO, p_revision: 1, p_action: 'activity', p_payload: { activity: 'alongar', day: hoje, done: true }, p_before: false, p_undo_of: null });
    expect(gravadas(b.consultas, 'h2_registro')).toHaveLength(1);
  });
  test('registrar o indicador, fora da escala e já feito', async () => {
    const b = banco();
    await chamarPessoal(ctx(b.db), 'mudar_plano_pessoal', { plano_id: PLANO, acao: 'registrar', indicador: 'Dor', valor: 3 });
    expect(b.chamadas[0].args).toMatchObject({ p_action: 'record', p_payload: { series: SERIE, day: hoje, value: 3 }, p_before: null });
    const b2 = banco();
    const r2: any = await chamarPessoal(ctx(b2.db), 'mudar_plano_pessoal', { plano_id: PLANO, acao: 'registrar', indicador: 'dor', valor: 11 });
    expect(r2.isError).toBe(true);
    expect(b2.chamadas).toHaveLength(0);
  });
  test('pular manda a versão da exceção; a condicionada e a atividade feita são recusadas', async () => {
    const b = banco({ personal_plan_day_overrides: () => ({ data: [{ activity_id: 'alongar', revision: 1, version: 2, active: false, skipped: false, time_of_day: null, duration_minutes: null }], error: null }) });
    await chamarPessoal(ctx(b.db), 'mudar_plano_pessoal', { plano_id: PLANO, acao: 'pular', atividade: 'alongar' });
    expect(b.chamadas[0]).toMatchObject({ fn: 'personal_plan_set_skipped', args: { p_owner: EU, p_plan: PLANO, p_revision: 1, p_day: hoje, p_activity: 'alongar', p_version: 2, p_skipped: true } });
    const b2 = banco({ personal_plan_activity_entries: () => ({ data: [{ activity_id: 'alongar' }], error: null }) });
    expect(((await chamarPessoal(ctx(b2.db), 'mudar_plano_pessoal', { plano_id: PLANO, acao: 'pular', atividade: 'alongar' })) as any).isError).toBe(true);
    const b3 = banco();
    const r3: any = await chamarPessoal(ctx(b3.db), 'mudar_plano_pessoal', { plano_id: PLANO, acao: 'marcar', atividade: 'tiro' });
    expect(txt(r3)).toContain('liberação');
    expect(b2.chamadas).toHaveLength(0);
    expect(b3.chamadas).toHaveLength(0);
  });
  test('a recusa de revisão do banco vira "leia de novo"', async () => {
    const b = banco({}, { personal_plan_compare_record: () => ({ data: null, error: { code: '40001', message: 'O registro mudou. Atualize.' } }) });
    const r: any = await chamarPessoal(ctx(b.db), 'mudar_plano_pessoal', { plano_id: PLANO, acao: 'marcar', atividade: 'alongar' });
    expect(txt(r)).toContain('ver_planos_pessoais');
  });
});

describe('avisos', () => {
  test('os padrões e as escolhas são os do app', () => {
    // os padrões do usePrefsAvisos (v225): resumo da manhã e fechar o dia ligados, fechar às 21h, avisos da casa "meu"
    expect(prefsDe(null)).toEqual({ nudges: true, notifyDone: true, pushOff: [], cap: 4, de: 22, ate: 7, manha: true, manhaAs: null, noite: true, noiteAs: 1260, casaFaz: 'meu' });
    expect(prefsDe({ morning: false, evening: false, evening_at: 1200, morning_at: 420, house_feed: 'tudo' })).toMatchObject({ manha: false, noite: false, noiteAs: 1200, manhaAs: 420, casaFaz: 'tudo' });
    // as horas oferecidas são as do app e cabem nas faixas que o banco aceita (v225)
    const eq = readFileSync(join(raiz, 'src/dados/equipe.ts'), 'utf8');
    expect(eq).toContain(`HORAS_DA_MANHA = [${HORAS_DA_MANHA.join(', ')}]`);
    expect(eq).toContain(`HORAS_DA_NOITE = [${HORAS_DA_NOITE.join(', ')}]`);
    expect(HORAS_DA_MANHA.every((m: number) => m >= 360 && m <= 600 && m % 30 === 0)).toBe(true);
    expect(HORAS_DA_NOITE.every((m: number) => m >= 1200 && m <= 1320 && m % 30 === 0)).toBe(true);
    const enumCap = (LISTA.find(f => f.name === 'mudar_avisos')!.inputSchema.properties as any).avisos_por_dia.enum;
    expect(enumCap).toEqual(QUANTOS_AVISOS.map(([n]) => Number(n)));
    // as categorias que set_push_cat aceita (v243, com o resumo da semana) e "lembretes" (set_nudges)
    const sql = readFileSync(join(raiz, 'supabase/migrations/20261227235000_v243_resumo_da_semana.sql'), 'utf8');
    const aceitas = /p_cat not in \(([^)]*)\)/.exec(sql)![1].replace(/'/g, '').split(',').map(x => x.trim());
    const cats = (LISTA.find(f => f.name === 'mudar_avisos')!.inputSchema.properties as any).categoria.enum as string[];
    expect([...cats.filter(c => c !== 'lembretes')].sort()).toEqual([...aceitas].sort());
  });
  test('mudar_avisos: só o que mudou, com as funções que o app chama', () => {
    const p = prefsDe({ push_off: ['compras'], morning: false });
    expect(lerMudarAvisos({ categoria: 'compras', ligado: true }, p)).toEqual({ chamadas: [{ fn: 'set_push_cat', args: { p_cat: 'compras', p_on: true } }], resumo: ['Compras ligado'] });
    expect(lerMudarAvisos({ categoria: 'lembretes', ligado: false }, p)).toMatchObject({ chamadas: [{ fn: 'set_nudges', args: { p_on: false } }] });
    expect(lerMudarAvisos({ silencio: '21-8' }, p)).toMatchObject({ chamadas: [{ fn: 'set_push_prefs', args: { p_cap: 4, p_from: 21, p_to: 8 } }] });
    expect(lerMudarAvisos({ avisos_por_dia: 6, resumo_da_manha: true }, p)).toMatchObject({ chamadas: [{ fn: 'set_push_prefs', args: { p_cap: 6, p_from: 22, p_to: 7 } }, { fn: 'set_morning', args: { p_on: true } }] });
    expect(lerMudarAvisos({ categoria: 'tarefas', ligado: true }, p)).toEqual({ chamadas: [], resumo: [] });
    expect(lerMudarAvisos({}, p)).toHaveProperty('erro');
    expect(lerMudarAvisos({ categoria: 'tarefas' }, p)).toHaveProperty('erro');
    expect(lerMudarAvisos({ silencio: '23-6' }, p)).toHaveProperty('erro');
    expect(lerMudarAvisos({ avisos_por_dia: 3 }, p)).toHaveProperty('erro');
  });
  test('mudar_avisos: o seu dia e a casa se mexendo (v225), com as funções que o app chama', () => {
    const p = prefsDe({});
    expect(lerMudarAvisos({ hora_resumo_da_manha: '07:00' }, p)).toEqual({ chamadas: [{ fn: 'set_morning_at', args: { p_min: 420 } }], resumo: ['resumo da manhã às 07:00'] });
    // sem hora escolhida, o resumo sai meia hora depois do silêncio (07:30): escolher 07:30 não muda nada
    expect(lerMudarAvisos({ hora_resumo_da_manha: '07:30' }, p)).toEqual({ chamadas: [], resumo: [] });
    expect(lerMudarAvisos({ hora_resumo_da_manha: '05:00' }, p)).toHaveProperty('erro');
    expect(lerMudarAvisos({ fechar_o_dia: false }, p)).toMatchObject({ chamadas: [{ fn: 'set_evening', args: { p_on: false, p_min: 1260 } }] });
    // escolher a hora liga o fechar o dia, como as fichas do app
    expect(lerMudarAvisos({ hora_fechar_o_dia: '20:30' }, prefsDe({ evening: false }))).toMatchObject({ chamadas: [{ fn: 'set_evening', args: { p_on: true, p_min: 1230 } }] });
    expect(lerMudarAvisos({ hora_fechar_o_dia: '23:00' }, p)).toHaveProperty('erro');
    expect(lerMudarAvisos({ casa_se_mexendo: 'tudo' }, p)).toMatchObject({ chamadas: [{ fn: 'set_house_feed', args: { p_mode: 'tudo' } }] });
    expect(lerMudarAvisos({ casa_se_mexendo: 'meu' }, p)).toEqual({ chamadas: [], resumo: [] });
    expect(lerMudarAvisos({ casa_se_mexendo: 'alguns' }, p)).toHaveProperty('erro');
  });
  test('para quem sai o lembrete da tarefa (como a função push)', () => {
    expect(avisoDaTarefaVaiPara({ private: true, created_by: EU, assigned_to: null }, EU)).toBe(true);
    expect(avisoDaTarefaVaiPara({ private: true, created_by: OUTRA, assigned_to: null }, EU)).toBe(false);
    expect(avisoDaTarefaVaiPara({ private: false, created_by: OUTRA, assigned_to: OUTRA }, EU)).toBe(false);
    expect(avisoDaTarefaVaiPara({ private: false, created_by: OUTRA, assigned_to: null }, EU)).toBe(true);
  });
  test('ver_avisos: só o que vai para a pessoa, sem id nem nada de outra pessoa, e nenhum push', async () => {
    const b = bancoFalso({
      tasks: () => ({ data: [
        { title: 'Remédio da Ana', due_date: '2026-12-14', due_time: '08:00:00', assigned_to: OUTRA, private: false, created_by: OUTRA, opts: null },
        { title: 'Pagar luz', due_date: '2026-12-14', due_time: '09:00:00', assigned_to: null, private: false, created_by: OUTRA, opts: { a: 30 } },
      ], error: null }),
      goals: () => ({ data: [{ title: 'Beber água', cfg: { every: 90, from: '08:00', to: '21:00' } }], error: null }),
      timed_alerts: () => ({ data: null, error: null }),
      personal_plan_reminder_settings: () => ({ data: [], error: null }),
    }, { get_prefs: () => ({ data: { push_off: ['mya'], push_cap: 2, morning: true }, error: null }) });
    const r: any = await chamarPessoal(ctx(b.db), 'ver_avisos', {});
    expect(r.isError).toBe(false);
    expect(r.structuredContent.proximos).toEqual([{ titulo: 'Pagar luz', dia: '2026-12-14', hora: '09:00', aviso_min_antes: 30, segundo_aviso_min_antes: null }]);
    expect(r.structuredContent.agua).toEqual([{ titulo: 'Beber água', a_cada_min: 90, de: '08:00', ate: '21:00' }]);
    expect(r.structuredContent.categorias.find((c: any) => c.chave === 'mya').ligado).toBe(false);
    expect(JSON.stringify(r)).not.toContain(OUTRA);
    expect(JSON.stringify(r)).not.toContain('Remédio da Ana');
    expect(filtro(b.consultas.find(q => q.tabela === 'timed_alerts')!, 'eq', 'user_id')).toBe(EU);
    expect(filtro(b.consultas.find(q => q.tabela === 'goals')!, 'eq', 'created_by')).toBe(EU);
    expect(b.chamadas.map(c => c.fn)).toEqual(['get_prefs']);
  });
  test('mudar_avisos grava pela função da própria pessoa e registra', async () => {
    const b = bancoFalso({}, { get_prefs: () => ({ data: {}, error: null }) });
    const r: any = await chamarPessoal(ctx(b.db), 'mudar_avisos', { categoria: 'contas', ligado: false });
    expect(r.isError).toBe(false);
    expect(b.chamadas.map(c => c.fn)).toEqual(['get_prefs', 'set_push_cat']);
    expect(gravadas(b.consultas, 'h2_registro')).toHaveLength(1);
  });
});

test('nome que não é deste módulo devolve null', async () => {
  expect(await chamarPessoal(ctx(bancoFalso().db), 'ver_dia', {})).toBeNull();
});
