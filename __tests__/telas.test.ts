/* Editar Hoje: guarda só o que difere do padrão, com as mesmas chaves do PWA (user_state.orders.telas). */
import { ligadoNa, mudarNa, telaDe } from '../src/dados/regras/telas';

test('sem escolha, vale o padrão; desligar o que vem ligado guarda em off', () => {
  const c = telaDe(null, 'hoje');
  expect(ligadoNa(c, 'casa', true)).toBe(true);
  const d = mudarNa(c, 'casa', false, true, 5);
  expect(d).toEqual({ on: [], off: ['casa'], order: [], at: 5 });
  expect(ligadoNa(d, 'casa', true)).toBe(false);
  // religar volta ao padrão: nada guardado para a chave
  expect(mudarNa(d, 'casa', true, true, 6)).toMatchObject({ on: [], off: [] });
});

test('a escolha feita no PWA vale aqui (as chaves e a ordem ficam)', () => {
  const c = telaDe({ hoje: { on: ['proximos'], off: ['amanha'], order: ['anotar', 'hoje', 'casa'], at: 1 } }, 'hoje');
  expect(ligadoNa(c, 'amanha', true)).toBe(false);
  expect(mudarNa(c, 'passo', false, true, 2)).toEqual({ on: ['proximos'], off: ['amanha', 'passo'], order: ['anotar', 'hoje', 'casa'], at: 2 });
});
