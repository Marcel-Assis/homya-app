/* Com o cronômetro da tarefa ligado, marcar um passo guarda quanto ele levou desde o passo anterior; desmarcar tira o tempo. */
import { marcarComTempo, tempoDoPasso } from '../src/dados/regras/tarefas';

const L = [
  { id: 'a', t: 'Separar a roupa', done: false },
  { id: 'b', t: 'Lavar', done: false },
];

test('o tempo de cada passo vem da marca do cronômetro', () => {
  const um = marcarComTempo(L, 'a', 300);
  expect(um[0]).toMatchObject({ done: true, at: 300, s: 300 });
  const dois = marcarComTempo(um, 'b', 1500);
  expect(dois[1]).toMatchObject({ done: true, at: 1500, s: 1200 });
  expect(tempoDoPasso(dois[1])).toBe('20 min');
});

test('sem cronômetro só marca; desmarcar tira o tempo', () => {
  expect(marcarComTempo(L, 'a', null)[0]).toEqual({ id: 'a', t: 'Separar a roupa', done: true });
  const de = marcarComTempo(marcarComTempo(L, 'a', 300), 'a', 400)[0];
  expect(de).toEqual({ id: 'a', t: 'Separar a roupa', done: false });
  expect(tempoDoPasso({ done: true, s: 30 })).toBeNull();
});
