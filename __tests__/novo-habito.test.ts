/* O Novo hábito (Gus 14/12/2026, DEC-M-201): os 8 mais comuns em quadrados, os outros em pílulas e o tipo pelo que a pessoa escreveu */
import { MAIS_COMUNS, OUTROS_TIPOS, TIPOS, tipoDoTexto } from '../src/dados/regras/habitos/tipos';
import { principaisDoCriar, PRINCIPAIS_DO_CRIAR } from '../src/dados/regras/busca';

test('cada tipo aparece uma vez só, e o humor fica de fora', () => {
  const ids = [...MAIS_COMUNS.map(x => x[0]), ...OUTROS_TIPOS.map(x => x[0])];
  expect(MAIS_COMUNS).toHaveLength(8);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).not.toContain('mood');
  for (const k of ids) expect(TIPOS[k]).toBeDefined();
});

test.each([
  ['quero beber 2 litros de água', 'water'],
  ['Academia 4x', 'gym'],
  ['ler 20 páginas', 'read'],
  ['correr 5 km', 'run'],
  ['dormir melhor', 'sleep'],
  ['meditar', 'calm'],
  ['estudar para a prova', 'study'],
  ['parar de fumar', 'quit'],
  ['jejum 16:8', 'fast'],
  ['peso', 'number'],
  ['alongar', null],
  ['passear com o cachorro', null],
  ['', null],
])('"%s" vira %s', (t, k) => expect(tipoDoTexto(t)).toBe(k));

test('no Pessoal o + mostra o hábito no 1º quadrado, no lugar da conta; nas outras abas fica igual', () => {
  const eu = principaisDoCriar('eu').map(x => x[0]);
  expect(eu[0]).toBe('habito');
  expect(eu).not.toContain('conta');
  expect(eu).toHaveLength(6);
  expect(principaisDoCriar('casa')).toBe(PRINCIPAIS_DO_CRIAR);
});
