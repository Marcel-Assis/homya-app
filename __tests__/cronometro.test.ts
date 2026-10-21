/* O cronômetro e o temporizador da tarefa: o tempo na tela, o fim do temporizador e o tempo médio da tarefa. */
jest.mock('expo-notifications', () => ({}));
jest.mock('@/lib/guardado', () => ({ ler: async () => null, gravar: async () => true }));
import { acabou, minutosDe, tempoMedio, textoDoTempo } from '../src/dados/cronometro';

test('o cronômetro conta para cima; o temporizador mostra o que falta e acaba', () => {
  const c = { tarefa: 't', titulo: 'Louça', inicio: 1000, contado: 60000 };
  expect(textoDoTempo(c, 1000 + 65000)).toBe('2:05');
  expect(minutosDe(c, 1000 + 65000)).toBe(2);
  const tm = { ...c, alvo: 10 * 60000 };
  expect(textoDoTempo(tm, 1000 + 65000)).toBe('7:55');
  expect(acabou(tm, 1000 + 9 * 60000)).toBe(true);
  expect(textoDoTempo(tm, 1000 + 20 * 60000)).toBe('0:00');
  expect(minutosDe({ ...c, inicio: null, contado: 0 })).toBe(1); // nunca grava zero
});

test('o tempo médio vem das últimas vezes da mesma tarefa', () => {
  expect(tempoMedio([{ title: 'Louça', minutes: 10 }, { title: 'louça ', minutes: 20 }, { title: 'Pó', minutes: 50 }, { title: 'Louça', minutes: null }], 'Louça')).toBe(15);
  expect(tempoMedio([], 'Louça')).toBeNull();
});
