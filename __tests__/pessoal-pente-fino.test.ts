/* Pente fino do Pessoal (13/12/2026): a comparação diz "a mais" ou "a menos", não só a seta */
import { variacaoTexto } from '@/dados/regras/habitos/mes';

test('a comparação com a semana anterior diz a direção em palavras', () => {
  expect(variacaoTexto(-10, 'a anterior')).toBe('▼ 10% a menos que a anterior');
  expect(variacaoTexto(30, 'a anterior')).toBe('▲ 30% a mais que a anterior');
  expect(variacaoTexto(0, 'a anterior')).toBe('igual à anterior');
  expect(variacaoTexto(5, 'novembro')).toBe('▲ 5% a mais que novembro');
  expect(variacaoTexto(null, 'novembro')).toBe('');
});
