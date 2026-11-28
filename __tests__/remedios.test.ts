/* Remédio com horário e prazo: os horários a partir do primeiro, o prazo, uma tarefa por horário e a marca que junta os horários.
   Hoje é segunda, 16/11/2026, 10h. */
import { montarHoje, type Tarefa } from '../src/dados/regras/hoje';
import { usado } from '../src/dados/regras/planos';
import {
  detalheDoRemedio,
  doseDe,
  errosDoRemedio,
  fimDoPrazo,
  formDoRemedio,
  horariosAPartir,
  horariosDoRemedio,
  intervaloDe,
  linhasDoRemedio,
  proximoHorario,
  remedioDe,
  textoDoPrazo,
  type FormRemedio,
} from '../src/dados/regras/remedios';

const H = '2026-11-16';
const hr = (...hs: string[]) => hs.map(h => ({ h, d: '' }));
const f = (o: Partial<FormRemedio> = {}): FormRemedio => ({ nome: 'Amoxicilina', dose: '1 comprimido', modo: 'd', semana: [1], cada: 2, horarios: hr('08:00', '16:00', '00:00'), inicio: H, ate: fimDoPrazo(H, 7), como: '', aviso: 0, soEu: true, ...o });
const tarefas = (fo: FormRemedio, g = 'g1') => linhasDoRemedio(fo, g).map((r, i) => ({ ...r, id: `${g}-${i}`, household_id: 'c', status: 'open', created_by: 'eu' }) as Tarefa);

test('os horários seguem o intervalo a partir do primeiro, virando o dia', () => {
  expect(horariosAPartir('08:00', 3)).toEqual(['08:00', '16:00', '00:00']);
  expect(horariosAPartir('22:00', 3)).toEqual(['22:00', '06:00', '14:00']);
  expect(horariosAPartir('7:30', 2)).toEqual(['07:30', '19:30']);
  expect(horariosAPartir('09:00', 4)).toEqual(['09:00', '15:00', '21:00', '03:00']);
});

test('o prazo conta o dia de começar; uso contínuo não tem fim', () => {
  expect(fimDoPrazo(H, 7)).toBe('2026-11-22');
  expect(fimDoPrazo(H, 0)).toBe('');
  expect(textoDoPrazo('', H)).toBe('Uso contínuo');
  expect(textoDoPrazo('2026-11-22', H)).toBe('Até 22/11');
  expect(textoDoPrazo(H, H)).toBe('Termina hoje');
});

test('uma tarefa por horário, todo dia, só eu, com o fim e a marca do remédio', () => {
  const ts = tarefas(f());
  expect(ts.map(t => t.due_time)).toEqual(['00:00', '08:00', '16:00']);
  expect(ts.every(t => t.recurrence_days === 1 && t.repeat_until === '2026-11-22' && t.private && t.title === 'Amoxicilina')).toBe(true);
  expect(ts.map(t => remedioDe(t))).toEqual(Array(3).fill({ g: 'g1', s: '1 comprimido' }));
  expect(ts[0].opts).toMatchObject({ a: 0 });
});

test('começando hoje, o horário que já passou fica hoje (quem cadastra no meio do tratamento marca a que já tomou)', () => {
  const ts = tarefas(f());
  expect(Object.fromEntries(ts.map(t => [t.due_time, t.due_date]))).toEqual({ '00:00': H, '08:00': H, '16:00': H });
  /* começando amanhã, todos amanhã */
  expect(tarefas(f({ inicio: '2026-11-17', ate: '' })).every(t => t.due_date === '2026-11-17' && t.repeat_until === null)).toBe(true);
});

test('o formulário volta dos horários gravados e junta pelo id do remédio', () => {
  const ts = [...tarefas(f()), ...tarefas(f({ nome: 'Outro' }), 'g2')];
  const hs = horariosDoRemedio(ts, 'g1');
  expect(hs.map(t => t.due_time)).toEqual(['00:00', '08:00', '16:00']);
  const fo = formDoRemedio(hs, H);
  expect(fo).toMatchObject({ nome: 'Amoxicilina', dose: '1 comprimido', modo: 'd', inicio: H, ate: '2026-11-22', aviso: 0, soEu: true });
  /* o novo começa com o horário vazio, para escrever */
  expect(formDoRemedio([], H)).toMatchObject({ horarios: [{ h: '', d: '' }], modo: 'd', ate: '', aviso: 0, soEu: true });
});

test('erros embaixo do campo: sem nome, hora que não existe, horário repetido', () => {
  expect(errosDoRemedio(f({ nome: ' ' })).nome).toMatch(/nome do remédio/);
  expect(errosDoRemedio(f({ horarios: hr('25:00') })).horarios).toMatch(/08:00/);
  expect(errosDoRemedio(f({ horarios: hr('08:00', '8:00') })).horarios).toMatch(/iguais/);
  expect(errosDoRemedio(f())).toEqual({});
});

test('no Hoje, os horários de hoje aparecem com a hora, também os que já passaram; o detalhe traz a dose', () => {
  const ts = tarefas(f());
  const h = montarHoje({ tarefas: ts, conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: 'eu', display_name: 'Gus', avatar: null }] }, 'eu', H, 600);
  const it = h.itens.filter(i => i.tipo === 'tarefa');
  expect(it.map(i => i.titulo)).toEqual(['Amoxicilina', 'Amoxicilina', 'Amoxicilina']);
  expect(it.map(i => i.hora).sort()).toEqual(['00:00', '08:00', '16:00']);
  expect(detalheDoRemedio(ts[2], H)).toBe('1 comprimido');
  expect(detalheDoRemedio(tarefas(f({ dose: '' }))[0], H)).toBe('até 22/11');
});

test('o remédio não gasta o limite de tarefas que se repetem do Grátis', () => {
  const d = { tarefas: tarefas(f()) } as unknown as Parameters<typeof usado>[2];
  expect(usado('rotinas', 'eu', d, H)).toBe(0);
});

test('dias da semana: opts.w e a primeira vez no próximo dia escolhido', () => {
  /* segunda 16/11, 10h: seg e qui às 8h → as duas começam hoje (a das 8h também); terça e sexta → a primeira é sexta 20/11 */
  const ts = tarefas(f({ modo: 'w', semana: [1, 4], horarios: hr('08:00', '20:00'), ate: '' }));
  expect(ts.map(t => [t.due_time, t.due_date, t.recurrence_days])).toEqual([['08:00', H, 7], ['20:00', H, 7]]);
  expect(tarefas(f({ modo: 'w', semana: [2, 5], horarios: hr('08:00'), ate: '' }))[0].due_date).toBe('2026-11-17');
  expect(ts[0].opts).toMatchObject({ w: [1, 4] });
  expect(formDoRemedio(ts, H)).toMatchObject({ modo: 'w', semana: [1, 4] });
  expect(errosDoRemedio(f({ modo: 'w', semana: [] })).semana).toMatch(/dias/);
});

test('a cada X dias: conta do dia marcado (fix) e volta como "a cada"', () => {
  const ts = tarefas(f({ modo: 'n', cada: 3, horarios: hr('21:00'), ate: '' }));
  expect(ts.map(t => [t.due_date, t.recurrence_days, t.opts?.fix])).toEqual([[H, 3, true]]);
  expect(formDoRemedio(ts, H)).toMatchObject({ modo: 'n', cada: 3 });
  expect(errosDoRemedio(f({ modo: 'n', cada: 1 })).cada).toMatch(/2 a 90/);
});

test('dose própria num horário e como tomar no detalhe', () => {
  const ts = tarefas(f({ horarios: [{ h: '08:00', d: '2 comprimidos' }, { h: '20:00', d: '' }], como: 'jejum' }));
  expect(ts.map(t => doseDe(remedioDe(t)))).toEqual(['2 comprimidos', '1 comprimido']);
  expect(detalheDoRemedio(ts[0], H)).toBe('2 comprimidos, em jejum');
  const fo = formDoRemedio(ts, H);
  expect(fo.como).toBe('jejum');
  expect(fo.dose).toBe('1 comprimido');
  expect(fo.horarios.map(x => x.d)).toEqual(['2 comprimidos', '']);
});

test('o próximo horário fica no meio da maior folga', () => {
  expect(proximoHorario(['08:00'])).toBe('20:00');
  expect(proximoHorario(['08:00', '20:00'])).toBe('14:00');
  expect(proximoHorario([])).toBe('08:00');
});

test('a ficha do atalho acende quando os horários seguem o intervalo', () => {
  expect(intervaloDe(['22:00', '06:00', '14:00'])).toBe(3);
  expect(intervaloDe(['8:00', '20:00'])).toBe(2);
  expect(intervaloDe(['08:00'])).toBe(1);
  expect(intervaloDe(['08:00', '21:00'])).toBeNull();
  expect(intervaloDe([''])).toBeNull();
  expect(errosDoRemedio(f({ horarios: hr('') })).horarios).toMatch(/08:00/);
});

test('IA-051: tratamento semanal sem dia elegível no prazo é recusado, sem criar dose no fim', () => {
  const fo = f({ modo: 'w', semana: [4], inicio: H, ate: '2026-11-17', horarios: hr('08:00') });
  expect(errosDoRemedio(fo).ate).toMatch(/Não há dia escolhido/);
  expect(linhasDoRemedio(fo, 'g1')).toEqual([]);
});
test('IA-051: o próprio último dia pode ser uma ocorrência válida', () => {
  const fo = f({ modo: 'w', semana: [4], inicio: H, ate: '2026-11-19', horarios: hr('08:00') });
  expect(errosDoRemedio(fo)).toEqual({});
  expect(linhasDoRemedio(fo, 'g1')[0]).toMatchObject({ due_date: '2026-11-19', repeat_until: '2026-11-19' });
});
