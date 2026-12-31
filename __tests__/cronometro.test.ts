/* O cronômetro da tarefa (DEC-M-259): um conta por vez, pausar guarda o tempo, o esquecido não entra na conta. */
import { ESQUECIDO_MS, minutosDaTarefa, msContados, relogio, tocar, type Contagens } from '../src/dados/regras/cronometro';

const MIN = 60000;

test('tocar começa, pausa guardando o tempo e continua de onde parou', () => {
  let cs: Contagens = tocar({}, 'a', 0);
  cs = tocar(cs, 'a', 5 * MIN);
  expect(cs.a).toEqual({ inicio: null, contado: 5 * MIN });
  expect(minutosDaTarefa(cs, 'a', 60 * MIN)).toBe(5);
  cs = tocar(cs, 'a', 60 * MIN);
  expect(msContados(cs.a, 62 * MIN)).toBe(7 * MIN);
});

test('começar outra tarefa pausa a que contava, sem perder o tempo dela', () => {
  const cs = tocar(tocar({}, 'a', 0), 'b', 3 * MIN);
  expect(cs.a).toEqual({ inicio: null, contado: 3 * MIN });
  expect(cs.b).toEqual({ inicio: 3 * MIN, contado: 0 });
});

test('toque sem querer e cronômetro esquecido não viram tempo', () => {
  const cs = tocar({}, 'a', 0);
  expect(minutosDaTarefa(cs, 'a', 20000)).toBeNull();
  expect(minutosDaTarefa(cs, 'a', ESQUECIDO_MS)).toBeNull();
  expect(tocar(cs, 'a', ESQUECIDO_MS).a).toEqual({ inicio: ESQUECIDO_MS, contado: 0 });
  expect(minutosDaTarefa(cs, 'outra', MIN)).toBeNull();
});

test('o relógio', () => {
  expect(relogio(5000)).toBe('0:05');
  expect(relogio(12 * MIN + 34000)).toBe('12:34');
  expect(relogio(64 * MIN)).toBe('1:04:00');
});
