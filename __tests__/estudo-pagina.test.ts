/* Estudo: a página de cada matéria (sessões, questões, acerto), a prova e a parte do dia em que mais se estuda */
import '../src/dados/regras/habitos';
import { type Ctx, type Habito } from '../src/dados/regras/habitos';
import { acerto, assuntosDe, diasAteAProva, melhorParteDoDia, questoesDe, sessoesDaMateria } from '../src/dados/regras/habitos/estudo';

const g = (exam: string | null = null) =>
  ({ id: 's', kind: 'study', title: 'Estudo', target: 2, period: 'day', created_by: 'eu', status: 'active', created_at: '2026-10-01T10:00:00Z', cfg: { subj: [{ id: 'p', n: 'Português' }], exam } }) as unknown as Habito;
const e = (on_day: string, amount: number, note: string, hora: number, info: object | null = null) => ({
  id: on_day + note,
  goal_id: 's',
  user_id: 'eu',
  amount,
  note,
  on_day,
  created_at: new Date(`${on_day}T${String(hora).padStart(2, '0')}:00:00`).toISOString(),
  info,
});
const ctx = (entradas: object[]) => ({ eu: 'eu', hoje: '2026-10-25', habitos: [], entradas, conclusoes: [], membros: [{ user_id: 'eu' }] }) as unknown as Ctx;

test('as sessões da matéria, as questões e o acerto', () => {
  const c = ctx([e('2026-10-20', 50, 'p', 20, { q: 10, a: 8, r: ['Crase'] }), e('2026-10-22', 30, 'p', 21, { q: 10, a: 6 }), e('2026-10-23', 40, 'x', 9), e('2026-10-24', 0, 'p', 9)]);
  const L = sessoesDaMateria(g(), c, 'p');
  expect(L.map(x => x.on_day)).toEqual(['2026-10-22', '2026-10-20']);
  expect(questoesDe(L)).toEqual({ q: 20, a: 14 });
  expect(acerto({ q: 20, a: 14 })).toBe(0.7);
  expect(acerto({ q: 0, a: 0 })).toBeNull();
  expect(assuntosDe(L[1])).toEqual(['Crase']);
  expect(melhorParteDoDia(L)).toEqual({ parte: 'noite', min: 80 });
});

test('quantos dias faltam para a prova', () => {
  expect(diasAteAProva(g('2026-11-04'), '2026-10-25')).toBe(10);
  expect(diasAteAProva(g('2026-10-25'), '2026-10-25')).toBe(0);
  expect(diasAteAProva(g('2026-10-01'), '2026-10-25')).toBeNull();
  expect(diasAteAProva(g(), '2026-10-25')).toBeNull();
});
