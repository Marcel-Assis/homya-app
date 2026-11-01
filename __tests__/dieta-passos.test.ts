/* A dieta nova em etapas (31/10): cada erro volta para a etapa onde mora o campo. */
import { PASSOS_DIETA, passoDoErro } from '../src/dados/regras/habitos/dieta';

test('cinco etapas, cada uma com pergunta e frase curtas', () => {
  expect(PASSOS_DIETA).toHaveLength(5);
  for (const [p, f] of PASSOS_DIETA) {
    expect(p.endsWith('?')).toBe(true);
    expect(f.length).toBeLessThanOrEqual(90);
  }
});

test('o erro volta para a etapa dele', () => {
  expect(passoDoErro({ campo: 'q', frase: '', refeicao: 1, alimento: 0 })).toBe(0);
  expect(passoDoErro({ campo: 'add', frase: '' })).toBe(0);
  expect(passoDoErro({ campo: 'wd', frase: '' })).toBe(1);
  expect(passoDoErro({ campo: 'kg', frase: '' })).toBe(2);
  expect(passoDoErro({ campo: 'kt', frase: '' })).toBe(2);
  expect(passoDoErro({ campo: 'bud', frase: '' })).toBe(3);
});
