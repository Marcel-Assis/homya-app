/* A espera da fila quando o servidor está ocupado. */
import { esperaDaFila } from '../src/dados/fila-regras';

describe('esperaDaFila', () => {
  test('dobra a cada falha seguida e para em 5 min', () => {
    expect(esperaDaFila(1, 503, 0.5)).toBe(15000);
    expect(esperaDaFila(2, 503, 0.5)).toBe(30000);
    expect(esperaDaFila(3, 0, 0.5)).toBe(60000);
    expect(esperaDaFila(20, 500, 0.5)).toBe(300000);
  });
  test('429 começa em 1 min, e cada aparelho espera um pouco diferente', () => {
    expect(esperaDaFila(1, 429, 0.5)).toBe(60000);
    expect(esperaDaFila(1, 503, 0)).toBe(12000);
    expect(esperaDaFila(1, 503, 1)).toBe(18000);
  });
});
