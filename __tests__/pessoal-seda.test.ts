/* Pessoal na Homya Seda (Gus, 04/12/2026): as sugestões do campo da IA e o formato das horas do cartão Você hoje. */
import { horas, sugestoesDoPessoal } from '../src/dados/regras/pessoalSeda';

test('as horas da noite', () => {
  expect(horas(7.5)).toBe('7h30');
  expect(horas(8)).toBe('8h00');
});

test('sugestões do campo da IA', () => {
  expect(sugestoesDoPessoal({ habito: 'Leitura' })[1]).toBe('Como fui em leitura este mês?');
  expect(sugestoesDoPessoal({})).toHaveLength(4);
});

test('as frases do campo seguem o que a pessoa já tem (Gus 10/12/2026)', () => {
  const L = sugestoesDoPessoal({ agua: true, treino: true });
  expect(L).not.toContain('Quero beber 2 litros de água por dia');
  expect(L).toContain('Quanta água bebi esta semana?');
  expect(L).toContain('Como foram os treinos este mês?');
});
