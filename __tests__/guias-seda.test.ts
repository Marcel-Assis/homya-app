/* O guia de uso das abas da Seda (Gus 06/12/2026): quem já usava vê a novidade; quem chegou depois, os guias; as chaves cabem na conta. */
import { CHAVE_DICA } from '../src/dados/regras/dicas';
import { CHAVES_DOS_GUIAS, jaUsava } from '../src/dados/regras/guias';

test('quem criou a conta antes da Seda já usava o app; quem chegou depois, não', () => {
  expect(jaUsava('2026-11-20T10:00:00Z')).toBe(true);
  expect(jaUsava('2026-12-04T23:59:00Z')).toBe(true);
  expect(jaUsava('2026-12-06T09:00:00Z')).toBe(false);
  expect(jaUsava(null)).toBe(false);
});

test('as chaves dos guias são válidas e não se repetem', () => {
  const v = Object.values(CHAVES_DOS_GUIAS);
  for (const c of v) expect(c).toMatch(CHAVE_DICA);
  expect(new Set(v).size).toBe(v.length);
});
