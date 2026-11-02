import { tarefasDeHoje } from '@/dados/regras/hoje';

const t = (title: string, due_date: string, o: Record<string, unknown> = {}) => ({ title, due_date, status: 'open', due_time: null, mine: true, ...o });
const k = (task_id: string | null, user_id: string, completed_at: string) => ({ id: task_id ?? 'x', task_id, title: '', user_id, completed_at });

describe('tarefasDeHoje (cartão Tarefas do Eu)', () => {
  const hoje = '2026-11-01';
  test('conta as suas abertas até hoje, as feitas hoje por você e as atrasadas primeiro', () => {
    const R = tarefasDeHoje(
      [t('Lavar', hoje), t('Lixo', '2026-10-31'), t('Amanhã', '2026-11-02'), t('Da Ana', hoje, { mine: false }), t('Feita', hoje, { status: 'done' })],
      [k('a', 'eu', new Date(2026, 10, 1, 9).toISOString()), k('b', 'ana', new Date(2026, 10, 1, 9).toISOString()), k('c', 'eu', new Date(2026, 9, 31, 9).toISOString()), k(null, 'eu', new Date(2026, 10, 1, 9).toISOString())],
      'eu',
      x => x.mine,
      hoje,
    );
    expect(R).toEqual({ feitas: 1, total: 3, atrasadas: 1, proxima: 'Lixo' });
  });
  test('atrasada pela regra de Tarefas: a limpeza por frequência e a mãe de tarefas dentro não contam', () => {
    const R = tarefasDeHoje(
      [t('Lixo', '2026-10-30'), t('Limpar a geladeira', '2026-10-28', { recurrence_days: 7, opts: { f: 1 } }), t('Rotina', '2026-10-29', { opts: { b: true } })],
      [],
      'eu',
      () => true,
      hoje,
    );
    expect(R.atrasadas).toBe(1);
  });
  test('sem nada', () => {
    expect(tarefasDeHoje([], [], 'eu', () => true, hoje)).toEqual({ feitas: 0, total: 0, atrasadas: 0, proxima: null });
  });
});
