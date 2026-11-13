/* Curadoria 01/11: o aviso do dia 2 das boas-vindas. */
import { avisoDoDia2, CINCO } from '../src/dados/regras/boasvindas';

test('o aviso do dia 2: no dia seguinte às 10h, com a lista de exemplo quando ela foi criada', () => {
  const a = avisoDoDia2(true, new Date(2026, 9, 31, 22, 15));
  expect(a.quando).toEqual(new Date(2026, 10, 1, 10, 0, 0));
  expect(a.texto).toContain(String(CINCO.length));
  expect(avisoDoDia2(false, new Date(2026, 9, 31)).titulo).toBe('Bom dia!');
});
