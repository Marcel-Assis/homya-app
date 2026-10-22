/* O pomodoro pelo relógio: a fase, o que falta, o ciclo e os minutos de foco; pausado, o relógio para; depois de 4 horas acaba. */
import { estadoPomodoro } from '../src/dados/regras/habitos/estudo';

const t0 = Date.parse('2026-10-22T10:00:00Z'),
  min = (n: number) => t0 + n * 60000,
  p = { gid: 'g', sid: 's', t0, f: 25, p: 5, done: 0 };

test('o foco conta para trás e vira pausa', () => {
  expect(estadoPomodoro(p, min(10))).toMatchObject({ foco: true, resta: 15 * 60, ciclo: 1, minutosDeFoco: 10 });
  expect(estadoPomodoro(p, min(27))).toMatchObject({ foco: false, resta: 3 * 60, ciclo: 1, minutosDeFoco: 25 });
  expect(estadoPomodoro(p, min(40))).toMatchObject({ foco: true, ciclo: 2, minutosDeFoco: 35 });
});

test('pausado, o relógio para; depois de 4 horas acaba', () => {
  expect(estadoPomodoro({ ...p, paused: min(10) }, min(90))).toMatchObject({ foco: true, minutosDeFoco: 10 });
  expect(estadoPomodoro(p, min(300)).acabou).toBe(true);
});
