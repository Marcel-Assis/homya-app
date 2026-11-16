/* Remédio com horário e prazo: os horários a partir do primeiro, o prazo, uma tarefa por horário e a marca que junta os horários.
   Hoje é segunda, 16/11/2026, 10h. */
import { montarHoje, type Tarefa } from '../src/dados/regras/hoje';
import { usado } from '../src/dados/regras/planos';
import {
  detalheDoRemedio,
  errosDoRemedio,
  fimDoPrazo,
  formDoRemedio,
  horariosAPartir,
  horariosDoRemedio,
  linhasDoRemedio,
  remedioDe,
  textoDoPrazo,
  type FormRemedio,
} from '../src/dados/regras/remedios';

const H = '2026-11-16', AGORA = new Date(2026, 10, 16, 10, 0);
const f = (o: Partial<FormRemedio> = {}): FormRemedio => ({ nome: 'Amoxicilina', dose: '1 comprimido', vezes: 3, horarios: ['08:00', '16:00', '00:00'], inicio: H, ate: fimDoPrazo(H, 7), aviso: 0, soEu: true, ...o });
const tarefas = (fo: FormRemedio, g = 'g1') => linhasDoRemedio(fo, g, H, AGORA).map((r, i) => ({ ...r, id: `${g}-${i}`, household_id: 'c', status: 'open', created_by: 'eu' }) as Tarefa);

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
  expect(ts.map(t => remedioDe(t))).toEqual(Array(3).fill({ g: 'g1', d: '1 comprimido' }));
  expect(ts[0].opts).toMatchObject({ a: 0 });
});

test('começando hoje, o horário que já passou fica para amanhã (não nasce atrasado)', () => {
  const ts = tarefas(f());
  expect(Object.fromEntries(ts.map(t => [t.due_time, t.due_date]))).toEqual({ '00:00': '2026-11-17', '08:00': '2026-11-17', '16:00': H });
  /* começando amanhã, todos amanhã */
  expect(tarefas(f({ inicio: '2026-11-17', ate: '' })).every(t => t.due_date === '2026-11-17' && t.repeat_until === null)).toBe(true);
});

test('o formulário volta dos horários gravados e junta pelo id do remédio', () => {
  const ts = [...tarefas(f()), ...tarefas(f({ nome: 'Outro' }), 'g2')];
  const hs = horariosDoRemedio(ts, 'g1');
  expect(hs.map(t => t.due_time)).toEqual(['00:00', '08:00', '16:00']);
  const fo = formDoRemedio(hs, H);
  expect(fo).toMatchObject({ nome: 'Amoxicilina', dose: '1 comprimido', vezes: 3, inicio: H, ate: '2026-11-22', aviso: 0, soEu: true });
  /* o novo começa na próxima hora cheia */
  expect(formDoRemedio([], H, AGORA)).toMatchObject({ horarios: ['11:00'], vezes: 1, ate: '', aviso: 0, soEu: true });
});

test('erros embaixo do campo: sem nome, hora que não existe, horário repetido', () => {
  expect(errosDoRemedio(f({ nome: ' ' })).nome).toMatch(/nome do remédio/);
  expect(errosDoRemedio(f({ horarios: ['25:00'] })).horarios).toMatch(/08:00/);
  expect(errosDoRemedio(f({ horarios: ['08:00', '8:00'] })).horarios).toMatch(/iguais/);
  expect(errosDoRemedio(f())).toEqual({});
});

test('no Hoje, o horário de hoje aparece com a hora; o detalhe traz a dose', () => {
  const ts = tarefas(f());
  const h = montarHoje({ tarefas: ts, conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: 'eu', display_name: 'Gus', avatar: null }] }, 'eu', H, 600);
  const it = h.itens.filter(i => i.tipo === 'tarefa');
  expect(it.map(i => i.titulo)).toEqual(['Amoxicilina']);
  expect(it[0].hora).toBe('16:00');
  expect(detalheDoRemedio(ts[2], H)).toBe('1 comprimido');
  expect(detalheDoRemedio(tarefas(f({ dose: '' }))[0], H)).toBe('até 22/11');
});

test('o remédio não gasta o limite de tarefas que se repetem do Grátis', () => {
  const d = { tarefas: tarefas(f()) } as unknown as Parameters<typeof usado>[2];
  expect(usado('rotinas', 'eu', d, H)).toBe(0);
});
